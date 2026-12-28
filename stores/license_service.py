"""Publisher-side WSGI application. Deploy behind HTTPS, never bundle with the client."""
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import threading
import time
from urllib.parse import urlencode
from urllib.request import build_opener, HTTPRedirectHandler, Request

STEAM = 'https://partner.steam-api.com/'
COLLECTIONS = 'https://collections.mp.microsoft.com/v6.0/collections/query'
AUDIENCE = 'https://onestore.microsoft.com'
CLIENT_AUDIENCE = AUDIENCE + '/b2b/keys/create/collections'


class InvalidRequest(ValueError):
    pass


def unique_fields(pairs):
    result = dict(pairs)
    if len(result)!=len(pairs):
        raise InvalidRequest()
    return result


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args):
        return None


def request_json(url, *, form=None, body=None, token=None):
    headers = {'Accept':'application/json'}
    data = None
    if form is not None:
        data = urlencode(form).encode('ascii')
    elif body is not None:
        data = json.dumps(body).encode()
        headers['Content-Type'] = 'application/json'
    if token:
        headers['Authorization'] = 'Bearer '+token
    with build_opener(NoRedirect()).open(Request(url,data,headers),timeout=6) as result:
        if result.status != 200:
            raise OSError('Unexpected provider response')
        raw = result.read(2*1024*1024+1)
        if len(raw)>2*1024*1024:
            raise OSError('Oversized provider response')
        return json.loads(raw)


class Licenses:
    def __init__(self, rights, config, send=request_json):
        self.rights, self.config, self.send = rights, config, send
        self.tokens = {}
        self.lock = threading.Lock()
        self.attempts = {}
        self.traffic_lock = threading.Lock()
        self.slots = threading.BoundedSemaphore(32)
        for identity, grant in rights.items():
            key = base64.b64decode(grant['key'],validate=True)
            if (len(key)!=32 or hashlib.sha256(key).hexdigest()!=identity or
                    grant['channel'] not in ('Microsoft','Steam')):
                raise ValueError('Invalid private license record')

    def token(self, resource):
        with self.lock:
            now = time.monotonic()
            cached, expires = self.tokens.get(resource, (None,0))
            if expires > now:
                return cached
            tenant = self.config['MS_TENANT_ID']
            if not re.fullmatch(r'[A-Za-z0-9.-]+',tenant):
                raise ValueError('Invalid tenant')
            response = self.send('https://login.microsoftonline.com/'+tenant+'/oauth2/token',
                form=dict(grant_type='client_credentials',client_id=self.config['MS_CLIENT_ID'],
                          client_secret=self.config['MS_CLIENT_SECRET'],resource=resource))
            value = response['access_token']
            self.tokens[resource] = (value,now+max(0,int(response['expires_in'])-120))
            return value

    def steam(self, grant, ticket):
        if not re.fullmatch(r'(?:[0-9a-fA-F]{2}){1,2560}',ticket):
            return False
        def call(method, **fields):
            fields['key'] = self.config['STEAM_PUBLISHER_KEY']
            return self.send(STEAM+method+'/?'+urlencode(fields))
        auth = call('ISteamUserAuth/AuthenticateUserTicket/v1',appid=grant['app'],
                    identity='sonomotion-dlc',ticket=ticket)['response']
        if 'params' not in auth and 'error' not in auth:
            raise OSError('Incomplete Steam response')
        params = auth.get('params',{})
        user = params.get('steamid','')
        if params.get('result')!='OK' or not re.fullmatch('[0-9]{1,20}',user):
            return False
        for app in (grant['app'],grant['product']):
            reply = call('ISteamUser/CheckAppOwnership/v4',steamid=user,appid=app)
            owns = reply['appownership']['ownsapp']
            if type(owns) is not bool:
                raise OSError('Incomplete ownership response')
            if not owns:
                return False
        return True

    def microsoft(self, grant, proof):
        query = dict(beneficiaries=[dict(identityType='b2b',identityValue=proof,
                    localTicketReference='sono')],validityType='Valid',
                    productTypes=['Durable'],maxPageSize=100)
        seen = set()
        for _ in range(10):
            data = self.send(COLLECTIONS,body=query,token=self.token(AUDIENCE))
            items = data.get('items')
            if (not isinstance(items,list) or any(not isinstance(item,dict)
                    or not isinstance(item.get('productId'),str) or not item['productId']
                    or not isinstance(item.get('status'),str) or not item['status'] for item in items)):
                raise OSError('Incomplete collections response')
            if any(item['status']=='Active' and item['productId']==grant['product'] for item in items):
                return True
            cursor = data.get('continuationToken')
            if cursor is None or cursor=='':
                return False
            if not isinstance(cursor,str) or cursor in seen:
                raise OSError('Invalid collections pagination')
            seen.add(cursor)
            query['continuationToken'] = cursor
        # No definitive denial when a valid response still has another page.
        raise OSError('Incomplete collections pagination')

    def authorize(self, path, data):
        identity = data.get('keyId')
        if not isinstance(identity,str) or not re.fullmatch('[a-f0-9]{64}',identity):
            raise PermissionError()
        grant = self.rights.get(identity)
        if not grant or grant['channel']!=data.get('channel'):
            raise PermissionError()
        if path=='/v1/collections-token' and grant['channel']=='Microsoft':
            return {'token':self.token(CLIENT_AUDIENCE)}
        proof = data.get('proof')
        if path!='/v1/grant' or not isinstance(proof,str) or not proof or len(proof)>16384:
            raise PermissionError()
        verify = self.steam if grant['channel']=='Steam' else self.microsoft
        if not verify(grant,proof):
            raise PermissionError()
        return {'key':grant['key']}

    def allowed(self, address):
        with self.traffic_lock:
            minute = int(time.monotonic()/60)
            if self.attempts.get(None)!=minute:
                self.attempts = {None:minute}
            if len(self.attempts)>10000 and address not in self.attempts:
                return False
            self.attempts[address] = self.attempts.get(address,0)+1
            return self.attempts[address]<=120

    def __call__(self, env, start):
        status, result = '400 Bad Request', {}
        try:
            size = int(env.get('CONTENT_LENGTH') or 0)
            if env.get('wsgi.url_scheme')!='https' or env.get('REQUEST_METHOD')!='POST':
                status = '403 Forbidden'
            elif not self.allowed(env.get('REMOTE_ADDR') or 'local'):
                status = '429 Too Many Requests'
            elif 0 < size <= 32768 and env.get('CONTENT_TYPE','').split(';')[0]=='application/json':
                raw = env['wsgi.input'].read(size)
                if len(raw)!=size:
                    raise InvalidRequest()
                try:
                    data = json.loads(raw,object_pairs_hook=unique_fields)
                except (json.JSONDecodeError,UnicodeDecodeError) as exc:
                    raise InvalidRequest() from exc
                if isinstance(data,dict):
                    if not self.slots.acquire(blocking=False):
                        status = '503 Service Unavailable'
                    else:
                        try:
                            result = self.authorize(env['PATH_INFO'],data)
                            status = '200 OK'
                        finally:
                            self.slots.release()
        except InvalidRequest:
            status = '400 Bad Request'
        except PermissionError:
            status = '403 Forbidden'
        except Exception:
            # Never return provider URLs, tokens, keys or raw exception messages.
            status = '503 Service Unavailable'
        start(status,[('Content-Type','application/json'),('Cache-Control','no-store')])
        return [json.dumps(result).encode()]


def create_app():
    rights = {}
    for name in os.environ['SONO_RIGHTS_FILES'].split(os.pathsep):
        records = json.loads(Path(name).read_text(encoding='utf-8'),object_pairs_hook=unique_fields)
        if records.keys() & rights.keys():
            raise ValueError('Duplicate key identifier')
        rights.update(records)
    return Licenses(rights,os.environ)

"""Seekable authenticated DLC archives. No plaintext extraction or global keys."""
import hashlib
import io
import os
import struct

MAGIC = b'SONODLC1'
HEADER = struct.Struct('>8s16sQ')
CHUNK = 256 * 1024
TAG = 16
LIMIT = 512 * 1024 * 1024


def cipher(key, salt, pid):
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    from cryptography.hazmat.primitives.kdf.hkdf import HKDF
    if len(key) != 32:
        raise ValueError('Invalid DLC key')
    file_key = HKDF(algorithm=hashes.SHA256(), length=32, salt=salt,
                    info=MAGIC + pid.encode('ascii')).derive(key)
    return AESGCM(file_key)


def key_id(key):
    return hashlib.sha256(key).hexdigest()


def encrypt(source, target, key, pid):
    size = os.fstat(source.fileno()).st_size
    if not 0 < size <= LIMIT:
        raise ValueError('Invalid DLC length')
    salt = os.urandom(16)
    header = HEADER.pack(MAGIC, salt, size)
    aes = cipher(key, salt, pid)
    target.write(header)
    for offset in range(0, size, CHUNK):
        expected = min(size-offset, CHUNK)
        data = source.read(expected)
        if len(data) != expected:
            raise ValueError('Changed DLC input')
        target.write(aes.encrypt((offset//CHUNK).to_bytes(12,'big'), data, header))
    if source.read(1):
        raise ValueError('Changed DLC input')


class Archive(io.RawIOBase):
    """One decrypted block per reader. The caller owns the underlying file."""
    def __init__(self, source, key, pid):
        super().__init__()
        self.source = source
        source.seek(0)
        self.header = source.read(HEADER.size)
        magic, salt, self.size = HEADER.unpack(self.header)
        total = HEADER.size + self.size + ((self.size+CHUNK-1)//CHUNK)*TAG
        if magic != MAGIC or not 0 < self.size <= LIMIT or total != os.fstat(source.fileno()).st_size:
            raise ValueError('Invalid encrypted archive')
        self.aes = cipher(key, salt, pid)
        self.pos = 0
        self.index = -1
        self.block = b''

    def fileno(self):
        return self.source.fileno()

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self.pos

    def seek(self, offset, whence=0):
        if whence not in (0,1,2):
            raise ValueError('Invalid seek')
        pos = (0,self.pos,self.size)[whence]+offset
        if pos < 0:
            raise OSError('Invalid offset')
        self.pos = pos
        return pos

    def readinto(self, target):
        dest = memoryview(target).cast('B')
        n = 0
        while n < len(dest) and self.pos < self.size:
            index, start = divmod(self.pos, CHUNK)
            if index != self.index:
                self.source.seek(HEADER.size+index*(CHUNK+TAG))
                size = min(CHUNK, self.size-index*CHUNK)
                raw = self.source.read(size+TAG)
                self.block = self.aes.decrypt(index.to_bytes(12,'big'),raw,self.header)
                self.index = index
            count = min(len(dest)-n, len(self.block)-start)
            dest[n:n+count] = self.block[start:start+count]
            self.pos += count
            n += count
        return n

    def close(self):
        self.block = b''
        self.aes = None
        super().close()

# The offline artwork key is unique to one build, unrelated to paid licenses.
# It prevents casual copying only. The desktop signature authenticates the package.
ART_MAGIC = b'SONOART1'
_ART_KEY = None


def artwork(data, pid, name):
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    if _ART_KEY is None or not data.startswith(ART_MAGIC):
        raise ValueError('Invalid stock artwork')
    start = len(ART_MAGIC)
    context = ART_MAGIC + pid.encode('utf-8') + b'\0' + name.encode('utf-8')
    return AESGCM(_ART_KEY).decrypt(data[start:start+12], data[start+12:], context)


_WEB_DIGESTS = None


def verified_web(path):
    """Verify the same buffer that is returned to the WebView, including on reload."""
    data = path.read_bytes()
    if _WEB_DIGESTS is not None and hashlib.sha256(data).digest() != _WEB_DIGESTS.get(path.name):
        raise ValueError('Нарушена целостность интерфейса SONOMOTION')
    return data

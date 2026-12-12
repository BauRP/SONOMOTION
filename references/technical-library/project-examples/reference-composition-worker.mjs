import {workerJob} from './reference-composition-kit.mjs';
import {workerProtocol} from './optimization-laboratory.mjs';
self.onmessage=({data})=>workerProtocol(data,(...args)=>self.postMessage(...args),workerJob);

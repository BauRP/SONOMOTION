import {workerJob} from './reference-composition-kit.mjs';
self.onmessage=({data})=>{try{const q=workerJob(data);self.postMessage(q,[q.result.buffer]);}catch(error){self.postMessage({id:data?.id,error:String(error.message)});}};

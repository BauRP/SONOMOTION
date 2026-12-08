// Bound external media checks independently of the overall CI job.
import {execFileSync} from 'node:child_process';

export const MEDIA_TIMEOUT_MS = 180000;
export function runMedia(command, args, {timeout=MEDIA_TIMEOUT_MS}={}) {
    if (!Number.isSafeInteger(timeout) || timeout <= 0) throw new RangeError('Invalid media process timeout');
    return execFileSync(command, args, {timeout, killSignal:'SIGKILL', windowsHide:true});
}

// The long export must finish completely, but slow CI machines may take longer.
export const HARD_LIMIT_MS=720000;
export const FRAME_IDLE_MS=90000;
export const FINALIZE_IDLE_MS=180000;
export function exportDeadlineError({started,advanced,finishing,now}) {
 if(now-started>=HARD_LIMIT_MS)return 'Long export exceeded hard limit';
 if(now-advanced>=(finishing?FINALIZE_IDLE_MS:FRAME_IDLE_MS))return 'Long export stopped making verified progress';
 return null;
}

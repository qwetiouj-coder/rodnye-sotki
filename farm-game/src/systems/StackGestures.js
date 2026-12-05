// Time is measured in real milliseconds, independent of the paused game clock.
export const DOUBLE_TAP_MS=350;
export const HOLD_START_MS=2000;
export const HOLD_FAST_MS=3000;
export const HOLD_FAST_INTERVAL_MS=100;
export function halfStack(count){return Math.max(1,Math.floor(count/2));}
export function heldStack(count,elapsed){
 if(!Number.isSafeInteger(count)||count<1||!Number.isFinite(elapsed)||elapsed<HOLD_START_MS)return 0;
 const slow=1+Math.floor((Math.min(elapsed,HOLD_FAST_MS)-HOLD_START_MS)/1000);
 const fast=Math.floor(Math.max(0,elapsed-HOLD_FAST_MS)/HOLD_FAST_INTERVAL_MS);
 return Math.min(count,slow+fast);
}

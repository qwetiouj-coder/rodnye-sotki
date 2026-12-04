// Independent, deterministic visual variation; never changes world generation.
export function winterGroundVariant(x,y){
 let n=(Math.imul(x+7391,0x9e3779b1)+Math.imul(y+193,0x85ebca77))>>>0;
 n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>30)&3;
}

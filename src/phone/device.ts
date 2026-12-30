/** Whether the page is held in the hands: a finger instead of a mouse. A laptop with a touch screen has
 * a mouse in the first place and keeps the ordinary page. `?phone` and `?desktop` in the address decide
 * for those who disagree, and for checks. */
export function inHand(search:string,asks:(query:string)=>boolean){
  const asked=new URLSearchParams(search);
  return asked.has('phone')||!asked.has('desktop')&&asks('(pointer: coarse)');
}
export const phone=typeof document!=='undefined'&&inHand(location.search,query=>matchMedia(query).matches);

/** Dots that are drawn at most. A phone has three times as many or more, too small to be told apart. */
const DOTS={low:.8e6,medium:1.3e6,high:2.4e6};
/** Points of the page for one drawn dot. */
export const sharpness=(width:number,height:number,ratio:number,quality:keyof typeof DOTS)=>Math.max(1/Math.max(1,ratio),Math.sqrt(width*height/DOTS[quality]));

/** The angle from top to bottom. Upright, a phone shows a narrow strip of the street, so it looks wider
 * there; on its side it would take in half the horizon, bent at the edges. */
export function viewAngle(aspect:number,usual=Math.PI/3){
  const across=(angle:number)=>2*Math.atan(Math.tan(angle/2)/aspect);
  return Math.min(80/180*Math.PI,Math.max(across(Math.PI/4),Math.min(usual,across(Math.PI/2))));
}

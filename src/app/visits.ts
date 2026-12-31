/** Counts that the site was opened and how long it was looked at, for the project's own server, which only
 * adds the numbers up for the day (`server/visits.mjs`). Nothing is stored in the browser and nothing is
 * sent that tells one visitor from another. */
export type Page='computer'|'phone'|'vr';
/** Without a touch, a key or a movement of the mouse for so long, nobody seems to be there. */
const AWAY=120_000;
/** Seconds after which the time is reported at the latest: a phone may close a page without a word. */
const REPORT=120;

/** The time during which somebody looks at the page. */
export class Attention{
  private acted:number;private checked:number;private seconds=0;
  constructor(now:number){this.acted=this.checked=now;}
  act(now:number){this.acted=now;}
  /** To be called every few seconds. A longer gap means that the computer slept. */
  check(now:number,seen:boolean,busy=false){
    if(seen&&(busy||now-this.acted<AWAY))this.seconds+=Math.min(15,Math.max(0,(now-this.checked)/1000));
    this.checked=now;return this.seconds;
  }
  /** Whole seconds not reported yet. */
  take(){const whole=Math.floor(this.seconds);this.seconds-=whole;return whole;}
}

/** Opening a page again or coming from another page of the site is the same visit. */
export const newVisit=(kind:string|undefined,from:string,site:string)=>kind!=='reload'&&!from.startsWith(site);

/** `busy`: somebody is there although no key is touched, as in a headset. */
export function countVisit(page:Page,busy=()=>false){
  // Only the published site knows the server. Browsers steered by a program are checks.
  const address=(import.meta.env.VITE_COMMENTS_API_URL as string|undefined)?.replace(/\/comments\/?$/,'/visits');
  if(!address||navigator.webdriver)return;
  const send=(what:{opened?:true;seconds?:number})=>{void fetch(address,{method:'POST',keepalive:true,credentials:'omit',body:JSON.stringify({page,...what})}).catch(()=>{});};
  const seen=()=>document.visibilityState==='visible',attention=new Attention(performance.now());
  const [arrival]=performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  let fresh=newVisit(arrival?.type,document.referrer,new URL(import.meta.env.BASE_URL,document.baseURI).href);
  // A page opened in the background counts once somebody looks at it.
  const open=()=>{if(fresh&&seen()){fresh=false;send({opened:true});}};
  const report=()=>{const seconds=attention.take();if(seconds)send({seconds});};
  open();
  for(const kind of ['pointerdown','pointermove','keydown','wheel','touchstart'])addEventListener(kind,()=>attention.act(performance.now()),{capture:true,passive:true});
  setInterval(()=>{if(attention.check(performance.now(),seen(),busy())>=REPORT)report();},5000);
  document.addEventListener('visibilitychange',()=>{
    const now=performance.now();
    // What was seen until now belongs to the page although it has just been hidden.
    if(seen()){attention.act(now);attention.check(now,false);open();}else{attention.check(now,true,busy());report();}
  });
  addEventListener('pagehide',()=>{attention.check(performance.now(),seen(),busy());report();});
}

import './style.css';
import {drive,type Mode,type Move} from './drive';

const PICTURES:Record<Mode,[string,string]>={
  run:['Бег','<circle cx="14.5" cy="4" r="1.8"/><path d="m7.5 9 4-2 3 2-2.6 4.6 3.6 2.6-1 5.3M11.6 13.4 9.4 17 5 17.6M14.4 9l1.6 2.6 3 .6"/>'],
  bike:['Велосипед','<circle cx="5.8" cy="16.4" r="3.6"/><circle cx="18.2" cy="16.4" r="3.6"/><path d="M5.8 16.4 9.4 9.4h6.2l2.6 7M9.4 9.4l3.4 7h-7M12.8 16.4l2.8-7-1-2.9h2.6M7.8 8.2h3"/>'],
  fly:['Полёт','<path d="M12 20V6M12 6 7.6 10.4M12 6l4.4 4.4M3 15.6c2.4 0 4-1 5-2.6M21 15.6c-2.4 0-4-1-5-2.6"/>']
};
/** A second finger makes no click while the first one holds the joystick: answer its touch instead. */
export function tap(button:HTMLElement,act:()=>void){
  button.addEventListener('click',act);
  button.addEventListener('pointerup',e=>{if(!e.isPrimary){e.preventDefault();act();}});
}

/** One joystick and the way of moving. Everything else is in the menu. */
export class PhoneControls{
  readonly root=document.createElement('div');
  private base:HTMLElement;private knob:HTMLElement;private finger?:number;private at:[number,number]=[0,0];
  private buttons=new Map<Mode,HTMLButtonElement>();private chosen:Mode='run';
  /** `move`: what the joystick asks for, or nothing once it is let go. */
  constructor(private move:(asked?:Move)=>void,choose:(mode:Mode)=>void){
    const {root}=this;root.id='phone-controls';
    root.innerHTML='<div id="joystick" role="application" aria-label="Джойстик: вперёд — двигаться, вбок — поворачивать"><i></i></div><div id="modes" role="radiogroup" aria-label="Как двигаться"></div>';
    this.base=root.querySelector('#joystick')!;this.knob=this.base.querySelector('i')!;
    for(const mode of ['run','bike','fly'] as const){
      const [name,lines]=PICTURES[mode],b=document.createElement('button');b.type='button';b.dataset.mode=mode;b.setAttribute('role','radio');
      b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+lines+'</svg><span>'+name+'</span>';
      tap(b,()=>choose(mode));this.buttons.set(mode,b);root.querySelector('#modes')!.append(b);
    }
    this.mode='run';
    const {base}=this;
    base.addEventListener('pointerdown',e=>{if(this.finger!==undefined)return;this.finger=e.pointerId;base.setPointerCapture(e.pointerId);this.follow(e);});
    base.addEventListener('pointermove',e=>{if(e.pointerId===this.finger)this.follow(e);});
    for(const end of ['pointerup','pointercancel','lostpointercapture'] as const)base.addEventListener(end,e=>{if(e.pointerId===this.finger)this.rest();});
    // Safari would show a magnifier or enlarge the page.
    for(const kind of ['touchstart','touchmove'] as const)base.addEventListener(kind,e=>{if(e.cancelable)e.preventDefault();},{passive:false});
    base.addEventListener('contextmenu',e=>e.preventDefault());
  }
  get mode(){return this.chosen;}
  set mode(mode:Mode){
    this.chosen=mode;
    for(const [m,b] of this.buttons){b.setAttribute('aria-checked',String(m===mode));}
    if(this.finger!==undefined)this.move(drive(...this.at,mode));
  }
  private follow(e:PointerEvent){
    const box=this.base.getBoundingClientRect(),reach=box.width/2-this.knob.offsetWidth/2+8;
    let x=(e.clientX-box.left-box.width/2)/reach,y=(e.clientY-box.top-box.height/2)/reach;
    const push=Math.hypot(x,y);if(push>1){x/=push;y/=push;}
    this.at=[x,-y];this.knob.style.transform=`translate(${x*reach}px,${y*reach}px)`;this.base.classList.add('held');
    this.move(drive(...this.at,this.chosen));
  }
  /** Nobody holds the joystick any more. */
  private rest(){this.finger=undefined;this.at=[0,0];this.knob.style.transform='';this.base.classList.remove('held');this.move();}
}

export interface Item {name:string;act:()=>void;/** Whether it is there at all. */ shown?:()=>boolean;/** Whether it is switched on. */ on?:()=>boolean}
/** What the ordinary page keeps on the screen all the time. */
export function phoneMenu(items:Item[]){
  const dialog=document.createElement('dialog');dialog.id='phone-menu';dialog.setAttribute('aria-label','Меню');
  dialog.innerHTML='<button class="close-button" data-close aria-label="Закрыть меню">×</button><div></div><p><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a></p>';
  const list=dialog.querySelector('div')!,buttons=items.map(item=>{
    const b=document.createElement('button');b.type='button';b.textContent=item.name;
    b.onclick=()=>{dialog.close();item.act();};list.append(b);return b;
  });
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  const opener=document.createElement('button');opener.id='phone-menu-toggle';opener.type='button';opener.setAttribute('aria-label','Меню');opener.setAttribute('aria-haspopup','dialog');
  opener.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  tap(opener,()=>{
    items.forEach(({shown,on},i)=>{buttons[i].hidden=!(shown?.()??true);if(on)buttons[i].setAttribute('aria-pressed',String(on()));});
    dialog.showModal();
  });
  return {dialog,opener};
}

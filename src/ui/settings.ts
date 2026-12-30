import type { Settings } from '../world/types';
import { phone } from '../phone/device';
export const defaults:Settings={sensitivity:1,distance:4.8,quality:'medium',renderDistance:500,shadows:true,vegetation:.6,volume:.35,adaptive:true};
/** A phone draws less at a time, and a finger has a shorter way to go than a mouse. */
export const phoneDefaults:Settings={...defaults,sensitivity:1.8,quality:'low',renderDistance:220,shadows:false,vegetation:.4};
const usual=phone?phoneDefaults:defaults,KEY=phone?'solnechnaya-settings-phone-v1':'solnechnaya-settings-v1';
export function loadSettings():Settings {
  try {
    const raw=JSON.parse(localStorage.getItem(KEY)??'{}'),s={...usual};
    for(const [key,min,max] of [['sensitivity',.3,2],['distance',2,8],['renderDistance',180,700],['vegetation',.2,1],['volume',0,1]] as const) {
      if(typeof raw[key]==='number'&&Number.isFinite(raw[key]))s[key]=Math.min(max,Math.max(min,raw[key]));
    }
    if(['low','medium','high'].includes(raw.quality))s.quality=raw.quality;
    for(const key of ['shadows','adaptive'] as const)if(typeof raw[key]==='boolean')s[key]=raw[key];
    return s;
  } catch{return {...usual};}
}
export function saveSettings(settings:Settings){try{localStorage.setItem(KEY,JSON.stringify(settings));}catch{/* Private browsing may disable persistence. */}}

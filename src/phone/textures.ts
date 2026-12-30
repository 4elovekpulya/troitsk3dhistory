import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture';
import type {Engine} from '@babylonjs/core/Engines/engine';
import type {Material} from '@babylonjs/core/Materials/material';

/** The longest side of a picture on the graphics card of a phone, in dots. */
const LIMIT=512;
/** A phone gives a page a small part of its memory and closes one that takes more. Large pictures go
 * to the graphics card at a quarter of their dots. */
export function smallTextures(engine:Engine){
  // Pictures from files are drawn smaller by Babylon itself when the card says that it takes no more.
  const caps=engine.getCaps();caps.maxTextureSize=Math.min(caps.maxTextureSize,LIMIT);
  const send=engine.updateDynamicTexture;let smaller:CanvasRenderingContext2D|undefined;
  engine.updateDynamicTexture=function(texture,source,...rest){
    const {width,height}=source as HTMLCanvasElement,share=LIMIT/Math.max(width,height);
    if(share<1){
      smaller??=document.createElement('canvas').getContext('2d')!;
      const {canvas}=smaller;canvas.width=Math.round(width*share);canvas.height=Math.max(1,Math.round(height*share));
      smaller.imageSmoothingQuality='high';smaller.drawImage(source as HTMLCanvasElement,0,0,canvas.width,canvas.height);
      source=canvas;
    }
    send.call(this,texture,source,...rest);
  };
}
/** The canvas on which a picture was painted is as large as the picture itself, and not needed again:
 * when the graphics card forgets everything, the city is painted anew. */
export function forgetCanvases(m:Material){
  for(const t of m.getActiveTextures())if(t instanceof DynamicTexture){
    const {canvas}=t.getContext() as CanvasRenderingContext2D;
    if(canvas.width>1)canvas.width=canvas.height=1;
  }
}

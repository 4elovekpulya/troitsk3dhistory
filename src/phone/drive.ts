import {movementConfig} from '../player/config';

export type Mode='run'|'bike'|'fly';
export interface Move {x:number;z:number;turn:number;running:boolean}
/** Movements of a thumb that mean nothing. */
const DEAD=.14;
/** On foot, half of the way is walking, the rest is running. */
const WALK=.6;
/** A bicycle goes backwards at a walking pace. */
const BACK=.12;

/** What the joystick asks for, from where its knob is: −1…1 to the right and forward.
 * Forward leads on, to the side turns, both together make a bend: one thumb is enough. */
export function drive(right:number,forward:number,mode:Mode):Move{
  const push=Math.min(1,Math.hypot(right,forward)),beyond=Math.max(0,push-DEAD)/(1-DEAD);
  if(!beyond)return {x:0,z:0,turn:0,running:false};
  // Within sixty degrees of straight ahead the pace is whole; straight to the side one only turns.
  const along=Math.abs(forward)/Math.hypot(right,forward),pace=beyond*Math.min(1,Math.max(0,(along-.15)/.35)),side=right/Math.hypot(right,forward)*beyond;
  const turn=side*Math.abs(side);
  if(mode!=='run')return {x:0,z:forward<0&&mode==='bike'?-pace*BACK:Math.sign(forward)*pace,turn,running:false};
  if(forward<0||pace<=WALK)return {x:0,z:Math.sign(forward)*Math.min(1,pace/WALK),turn,running:false};
  const {walkSpeed,runSpeed}=movementConfig,speed=walkSpeed+(runSpeed-walkSpeed)*(pace-WALK)/(1-WALK);
  return {x:0,z:speed/runSpeed,turn,running:true};
}

/** Metres above the ground at which one flies: a joystick knows only ahead and aside, so the height
 * keeps itself. Looking up with a finger leads higher, looking down lower. */
export const flightHeight=(pitch:number)=>Math.min(110,Math.max(10,35-(pitch-.18)*75));

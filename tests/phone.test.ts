import {describe,expect,it} from 'vitest';
import {inHand,sharpness,viewAngle} from '../src/phone/device';
import {drive,flightHeight} from '../src/phone/drive';
import {CollisionWorld} from '../src/player/collision';
import {Flight} from '../src/player/flight';
import {movementConfig} from '../src/player/config';
import {phoneDefaults,defaults} from '../src/ui/settings';
import {Ease} from '../src/vr/ease';

const pace=({z,running}:{z:number;running:boolean})=>z*(running?movementConfig.runSpeed:movementConfig.walkSpeed);

describe('which page a visitor gets',()=>{
  const finger=(q:string)=>q==='(pointer: coarse)',mouse=()=>false;
  it('asks whether a finger is the first pointer',()=>{expect(inHand('',finger)).toBe(true);expect(inHand('',mouse)).toBe(false);});
  it('lets the address decide',()=>{expect(inHand('?phone',mouse)).toBe(true);expect(inHand('?desktop',finger)).toBe(false);});
});

describe('the joystick',()=>{
  it('does nothing while the thumb only rests on it',()=>{expect(drive(.05,.08,'run')).toEqual({x:0,z:0,turn:0,running:false});});
  it('walks first and then runs, without a jump between them',()=>{
    let last=0;
    for(let push=.14;push<=1;push+=.01){const now=pace(drive(0,push,'run'));expect(now).toBeGreaterThanOrEqual(last-1e-9);expect(now-last).toBeLessThan(.12);last=now;}
    expect(drive(0,.5,'run').running).toBe(false);expect(pace(drive(0,1,'run'))).toBeCloseTo(movementConfig.runSpeed);
  });
  it('turns to the side it is pushed, and on the spot when pushed straight there',()=>{
    expect(drive(1,0,'run')).toMatchObject({z:0,turn:1});expect(drive(-1,0,'bike')).toMatchObject({z:0,turn:-1});
    const bend=drive(.7,.7,'run');expect(bend.turn).toBeGreaterThan(.3);expect(pace(bend)).toBeGreaterThan(6.5);
  });
  it('goes straight ahead under a thumb that is not quite straight',()=>{const m=drive(.15,1,'run');expect(m.turn).toBeLessThan(.03);expect(m.z).toBeGreaterThan(.95);});
  it('goes back slowly',()=>{
    expect(pace(drive(0,-1,'run'))).toBeCloseTo(-movementConfig.walkSpeed);
    expect(drive(0,-1,'bike').z*movementConfig.bikeSpeed).toBeGreaterThan(-3);
  });
});

describe('a flight by joystick',()=>{
  const fly=(world:CollisionWorld,seconds:number,cruise=35)=>{
    const flight=new Flight(world,()=>0),at={x:0,y:0,z:0};flight.cruise=cruise;flight.start(0);let top=0;
    for(let i=0;i<seconds*60;i++){flight.update(1/60,at,{x:0,z:1,running:false},0,.18);top=Math.max(top,at.y);}
    return {at,top};
  };
  const open=()=>{const w=new CollisionWorld();w.bounds=[-9000,-9000,9000,9000];return w;};
  it('rises by itself and keeps its height, though the camera looks down',()=>{const {at,top}=fly(open(),12);expect(at.y).toBeCloseTo(35,0);expect(top).toBeLessThan(37);expect(at.z).toBeGreaterThan(250);});
  it('climbs over a tower in the way',()=>{
    const w=open();w.colliders=[{id:'tower',polygon:[[-40,120],[40,120],[40,140],[-40,140]],bottom:-1,top:55}];
    const {at,top}=fly(w,16);expect(top).toBeGreaterThan(55);expect(at.z).toBeGreaterThan(200);
  });
  it('goes higher when one looks up',()=>{expect(flightHeight(-.4)).toBeGreaterThan(flightHeight(.18)+30);expect(flightHeight(1)).toBe(10);});
});

describe('the picture on a phone',()=>{
  it('has at most as many dots as a phone can fill',()=>{
    const scale=sharpness(390,844,3,'low');expect(390*844/scale**2).toBeLessThanOrEqual(.8e6+1);expect(scale).toBeLessThan(.7);
    // Never finer than the screen itself.
    expect(sharpness(320,480,1,'high')).toBe(1);
  });
  it('is wide enough upright and not bent on its side',()=>{
    const across=(aspect:number)=>2*Math.atan(Math.tan(viewAngle(aspect)/2)*aspect)*180/Math.PI;
    expect(across(390/844)).toBeGreaterThan(40);expect(across(844/390)).toBeLessThan(91);expect(viewAngle(4/3)).toBeCloseTo(Math.PI/3);
  });
  it('shows less of the city than a computer, and comes nearer only when a phone cannot keep up',()=>{
    expect(phoneDefaults.renderDistance).toBeLessThan(defaults.renderDistance/2);expect(phoneDefaults.shadows).toBe(false);
    const run=(ease:Ease,seconds:number,fps:number)=>{for(let i=0;i<seconds*fps;i++)ease.frame(1/fps,60);return ease.range;};
    // Thirty pictures a second are what an iPhone gives while it saves its battery.
    expect(run(new Ease(220,130,30),60,30)).toBe(220);expect(run(new Ease(220,130,30),60,18)).toBeCloseTo(130);
  });
});

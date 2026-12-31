import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {Attention,newVisit} from '../src/app/visits';

describe('time spent on the site',()=>{
  const look=(a:Attention,from:number,to:number,seen=true,busy=false)=>{for(let t=from+5000;t<=to;t+=5000)a.check(t,seen,busy);};
  it('runs while somebody is there and stops two minutes after the last touch',()=>{
    const a=new Attention(0);look(a,0,60_000);expect(a.take()).toBe(60);
    look(a,60_000,600_000);expect(a.take()).toBeLessThanOrEqual(60);
    a.act(600_000);look(a,600_000,630_000);expect(a.take()).toBe(30);
  });
  it('stands still behind another window and while the computer sleeps',()=>{
    const a=new Attention(0);look(a,0,50_000,false);expect(a.take()).toBe(0);
    a.act(9_000_000);a.check(9_000_000,true);expect(a.take()).toBeLessThanOrEqual(15);
  });
  it('goes on in a headset, where no key is touched',()=>{const a=new Attention(0);look(a,0,600_000,true,true);expect(a.take()).toBe(600);});
  it('reports every second once',()=>{const a=new Attention(0);a.check(2600,true);expect(a.take()).toBe(2);a.check(5200,true);expect(a.take()).toBe(3);expect(a.take()).toBe(0);});
});
it('counts a visit once, not every page of it',()=>{
  const site='https://example.org/troitsk/';
  expect(newVisit('navigate','',site)).toBe(true);expect(newVisit('navigate','https://example.org/',site)).toBe(true);
  expect(newVisit('reload','',site)).toBe(false);expect(newVisit('navigate',site+'vr/',site)).toBe(false);
});
it('keeps nothing in the browser',()=>{expect(readFileSync('src/app/visits.ts','utf8')).not.toMatch(/localStorage|sessionStorage|\.cookie|indexedDB|randomUUID/);});

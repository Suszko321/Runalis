import assert from 'node:assert/strict';
import {frameFocus,projectPoint,worldPoint,viewPadding} from '../src/worldView.js';

for(const [width,height] of [[375,812],[1280,720],[683,384],[1365,767],[1920,1080],[320,240]]){
 const camera={x:-44.25,y:1078.5},pad=viewPadding(width,height);
 for(const u of [0,.125,.5,.77,1])for(const v of [0,.23,.5,.89,1]){
  const x=u*width,y=v*height;
  const point=worldPoint(x,y,camera,width,height);
  assert(point.x>=camera.x-pad.x&&point.x<=camera.x+width+pad.x);
  assert(point.y>=camera.y-pad.y&&point.y<=camera.y+height+pad.y);
  const edge={x:camera.x+x,y:camera.y+y};
  const panel=frameFocus({...camera},edge,width,height);
  const safe=projectPoint(edge,panel,width,height);
  assert(safe.x>55&&safe.y>55&&safe.x<width-55&&safe.y<height-55);
  const screen=projectPoint(point,camera,width,height);
  assert(Math.hypot(screen.x-x,screen.y-y)<1e-7,'Pointer must hit the projected tile');
 }
}
console.log('PASS 150 aim round trips and viewport bounds, including portrait and split views');

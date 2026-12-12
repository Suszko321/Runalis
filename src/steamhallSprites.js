import {loadArtImage} from './worldArtLoading.js';

let atlas;
export const steamSprites={
 ship:[0,0,216,274,112,158],
 cat:[224,4,30,24,20,22],
 blink:[256,4,30,24,20,22],
 portrait:[224,40,64,72,32,72],
};

export function drawSteamSprite(c,key,x,y){
 if(typeof Image==='undefined')return false;
 atlas??=loadArtImage(new URL('../assets/environment/steamhall/discovery.png',import.meta.url).href);
 if(!atlas.ready)return false;
 const [sx,sy,w,h,ax,ay]=steamSprites[key];
 c.save();c.imageSmoothingEnabled=false;
 c.drawImage(atlas.image,sx,sy,w,h,Math.round(x-ax),Math.round(y-ay),w,h);
 c.restore();
 return true;
}

export function drawSylvesterPortrait(c,frame,speech){
 const scale=Math.min((frame.w-8)/64,(frame.h-8)/72);
 c.save();
 c.translate(Math.round(frame.x+frame.w/2),Math.round(frame.y+frame.h-4));
 c.scale(scale,scale);
 drawSteamSprite(c,'portrait',0,0);
 if(speech===2){c.fillStyle='#514142';c.fillRect(12,-27,4,1);}
 c.restore();
}

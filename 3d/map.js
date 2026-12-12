import {content} from './content.js';

const {sites,roads,rivers}=content.atlas;
const stops=[{name:'Orrakai',east:0,south:34},{name:'Old Well',east:16,south:57},...Object.values(sites)];

// Select a destination without moving the actor. The same projection is used
// for the full atlas and local survey. North is up, one unit is one metre.
export function openMap(frame,pin,onDone,stones=[]) {
  const landmarks=stops.concat(stones.map(id=>{
    const {name,x,z}=content.campaign.finds[id];
    return {name,east:x,south:z,stone:true};
  }));
  const dialog=document.getElementById('survey');
  const canvas=document.getElementById('chart');
  const ctx=canvas.getContext('2d');
  const jump=dialog.querySelector('select');
  const caption=dialog.querySelector('output');
  const home=[frame.px,frame.pz];
  let center=home, extent=440, selected=pin;
  jump.replaceChildren(new Option('Find a landmark…',''),...landmarks.map((a,i)=>new Option(a.name,i)));
  let bounds;
  const project=([x,z])=>[(x-center[0])*bounds.scale+bounds.w/2,(z-center[1])*bounds.scale+bounds.h/2];
  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const ratio=Math.min(devicePixelRatio,2);
    canvas.width=w*ratio;canvas.height=h*ratio;
    ctx.scale(ratio,ratio);
    bounds={w,h,scale:extent===2300?Math.min(w/2300,h/825):Math.min(w,h)/extent};
    ctx.fillStyle='#111d21';ctx.fillRect(0,0,w,h);
    function path(points,color,width){
      ctx.beginPath();
      for(const p of points) ctx.lineTo(...project(p));
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
    for(let x=-100;x<2200;x+=100)path([[x,-100],[x,700]],'#263133',1);
    for(let z=0;z<=700;z+=100)path([[-100,z],[2200,z]],'#263133',1);
    for(const r of rivers)path(r.points,'#38718c',Math.max(2,bounds.scale*r.width));
    path([[1938,-100],[1938,700]],'#080a11',Math.max(6,18*bounds.scale));
    for(const r of roads)path(r.points,'#a17c55',Math.max(1.5,4*bounds.scale));
    path([[0,0],[0,34],[16,57]],'#a17c55',2);
    function dot(p,c,size) {
      ctx.beginPath();ctx.arc(...project(p),size,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();ctx.strokeStyle='#09090b';ctx.lineWidth=2;ctx.stroke();
    }
    const labels=[];
    const reserved=[home,[frame.tx,frame.tz],...landmarks.map(a=>[a.east,a.south])];
    if(selected) reserved.push(selected);
    for(const p of reserved){
      const [x,y]=project(p);
      labels.push([x-7,x+7,y]);
    }
    ctx.font='bold 14px Garamond';ctx.textBaseline='middle';
    for(const a of landmarks) {
      const p=[a.east,a.south], [x,y]=project(p);
      dot(p,a.stone?'#74afce':'#d2ab65',4.5);
      if (x<0||x>w||y<0||y>h) continue;
      const width=ctx.measureText(a.name).width;
      for(const offset of [0,18,-18,36,-36,54,-54]){
        const top=y+offset;
        if(top<10 || top>h-10) continue;
        const left=[x+10,x-width-10].find(start=>start>=5&&start+width<w-5&&
          labels.every(([l,r,v])=>Math.abs(v-top)>16 || start+width<l-2 || start>r+2));
        if(left==null)continue;
        labels.push([left,left+width,top]);
        if(offset){
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(left>x?8:-8),top);
          ctx.lineWidth=1;ctx.strokeStyle='#d2ab65aa';ctx.stroke();
        }
        ctx.lineWidth=4;ctx.strokeStyle='#111d21';ctx.strokeText(a.name,left,top);
        ctx.fillStyle=a.stone?'#98dafa':'#f7d9a6';ctx.fillText(a.name,left,top);
        break;
      }
    }
    dot([frame.tx,frame.tz],'#ff8048',6);
    if(selected) dot(selected,'#ce83ff',7);
    dot(home,'#64f6f0',7);
    ctx.fillStyle='#ffeac3';ctx.fillText('N ↑',12,18);
    caption.textContent=selected?'Waypoint   ·   '+Math.round(Math.hypot(home[0]-selected[0],home[1]-selected[1]))+' m away':'You are in teal. Orange marks your objective. Tap anywhere to place a waypoint.';
  }
  jump.onchange=()=>{
    if(!jump.value) return;
    const a=landmarks[jump.value]; center=selected=[a.east,a.south];extent=300;draw();
  };
  canvas.onclick=e=>{
    const {w,h,scale}=bounds;
    selected=[center[0]+(e.offsetX-w/2)/scale,center[1]+(e.offsetY-h/2)/scale];
    if(selected[0]<-64||selected[0]>2168||selected[1]<-61||selected[1]>665) selected=null;
    jump.value='';draw();
  };
  const finish=value=>{window.removeEventListener('resize',draw);dialog.close();onDone(value);};
  dialog.querySelector('[data-map=local]').onclick=()=>{center=home;extent=320;draw();};
  dialog.querySelector('[data-map=all]').onclick=()=>{center=[1050,300];extent=2300;draw();};
  dialog.querySelector('[data-map=clear]').onclick=()=>finish(null);
  dialog.querySelector('[data-map=go]').onclick=()=>finish(selected);
  dialog.oncancel=e=>{e.preventDefault();finish(pin);};
  dialog.showModal();draw();window.addEventListener('resize',draw);
}

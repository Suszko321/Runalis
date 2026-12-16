// Each finger keeps its role until lift or cancellation, even outside its button.
export function touchControls(menu) {
  const zone=document.getElementById('touch');
  const stick=document.getElementById('stick');
  const pointers=new Map(),taps=new Set();
  const coarse=matchMedia('(pointer: coarse)');
  let x=0,y=0,dx=0,dy=0;
  function enable(on) {document.body.classList.toggle('touch',on);clear();}
  function release(e) {
    const p=pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(e.pointerId);
    p.element?.classList.remove('held');
    if (p.action==='walk') {
      x=y=0;
      stick.firstElementChild.style.transform='';
    }
  }
  function clear() {
    for (const pointerId of pointers.keys()) release({pointerId});
    taps.clear();dx=dy=0;
  }
  enable(coarse.matches||navigator.maxTouchPoints>0);
  window.addEventListener('blur',clear);
  document.addEventListener('visibilitychange',clear);
  zone.addEventListener('contextmenu',e=>e.preventDefault());
  zone.addEventListener('pointerdown',e=>{
    e.preventDefault();
    const element=e.target.closest('[data-action]');
    const action=element?.dataset.action||'look';
    if (action==='pause') return menu('Escape');
    if ([...pointers.values()].some(p=>p.action===action)) return;
    const rect=stick.getBoundingClientRect();
    zone.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{action,element,lastX:e.clientX,lastY:e.clientY,
      cx:rect.left+rect.width/2,cy:rect.top+rect.height/2,r:rect.width*.36});
    element?.classList.add('held');
    if (action==='walk') move(e);
    else if (action!=='look') taps.add(action);
  });
  function move(e) {
    const p=pointers.get(e.pointerId);
    if (!p) return;
    if (p.action==='walk') {
      const h=e.clientX-p.cx,v=e.clientY-p.cy;
      const scale=Math.max(p.r,Math.hypot(h,v));
      x=h/scale;y=-v/scale;
      stick.firstElementChild.style.transform='translate('+x*p.r+'px,'+(-y*p.r)+'px)';
    } else if (p.action==='look') {
      dx+=(e.clientX-p.lastX)*.009;
      dy+=(e.clientY-p.lastY)*.007;
      p.lastX=e.clientX;p.lastY=e.clientY;
    }
  }
  zone.addEventListener('pointermove',move);
  for (const type of ['pointerup','pointercancel','lostpointercapture']) zone.addEventListener(type,release);
  return {clear,enable,get active(){return document.body.classList.contains('touch');},apply(input){
    if (!this.active) return;
    input.forward+=y; input.right+=x;
    input.lookX+=dx;input.lookY+=dy;
    input.heldSkills=['strike','leap','third','fourth','fifth'].map((key,i)=>input.heldSkills[i]||[...pointers.values()].some(p=>p.action===key));
    input.channel=input.heldSkills[0];
    for(const action of taps) input[action]=true;
    for(const {action} of pointers.values()) if(['attack','guard','running'].includes(action)) input[action]=true;
    taps.clear();dx=dy=0;
  }};
}

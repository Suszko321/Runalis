import {dialogueVolume,setDialogueVolume} from './dialogueVoice.js';
import {bindingsFor,controls,controlName,bindControl,resetControls} from './controlBindings.js';
import {getGuardBinding,guardBindingOptions} from './abilityBindings.js';
import {cameraPreference,COOP_CAMERA_KEY} from './coopCamera.js';
import {perspectives,perspectiveName,setPerspective,perspectiveAvailable} from './orbitCamera.js';
import {menuDirection,directionalMenuItem} from './menuNavigation.js';

const actionNames=Object.fromEntries(controls.map(([id,name])=>[id,name]));
const padHelp=[
 ['Move','Left stick'],['Look / aim','Right stick'],['Cycle perspective','D-pad Up + Select'],
 ['Game menus','Select'],['Pause','Start'],['Navigate','D-pad'],['Confirm / back','A / B'],
 ['Switch tabs','LB / RB'],['Scroll lists','LT / RT'],['Join local co-op','A or Start on another pad']
];
const keyHelp=[
 ['Topdown movement','Move or look keys'],['Attack','Left click'],['Look / aim','Mouse'],
 ['Shoulder zoom','Wheel'],['Skill shortcuts','1 – 5'],['Game menus','Tab'],['Pause / back','Esc'],
 ['Dialogue choices','W / S or ↑ / ↓'],['Confirm dialogue','Enter, E or Space'],['Dialogue history','H or Tab']
];

export function openTitleSettings(){
 const dialog=document.createElement('dialog');
 dialog.id='mainSettingsPanel';
 dialog.setAttribute('aria-label','Settings');
 document.body.append(dialog);
 dialog.onclose=()=>dialog.remove();
 showSettings(dialog,null,()=>dialog.close());
 dialog.showModal();
 dialog.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
}

export function showSettings(root,game,close){
 const player=game?.pauseOwner||game?.player;
 let device=game?.primaryControllerActive?'controller':'keyboard';
 let listening=null;
 root.classList.add('game-settings');
 root.innerHTML=`
  <header><h2>Settings</h2><button type="button" data-done>Done</button></header>
  <div class="view-options">
   <h3>Perspective</h3>
   <div role="group" aria-label="Perspective">${perspectives.map(mode=>`<button type="button" data-view="${mode}">${mode}</button>`).join('')}</div>
  </div>
  <div class="camera-info"><span>Hold D-pad Up and press Select to cycle.</span>
   <button type="button" id="coopCameraToggle"></button>
  </div>
  ${game&&!perspectiveAvailable(game)?'<p>Topdown is active in this session. Your choice applies when the solo camera is available.</p>':''}
  <div class="view-options">
   <h3>Dialogue volume</h3>
   <div role="group" aria-label="Dialogue volume">
    <button type="button" data-voice="0">Off</button>
    <button type="button" data-voice="0.4">Low</button>
    <button type="button" data-voice="0.7">Medium</button>
    <button type="button" data-voice="1">Full</button>
   </div>
  </div>
  <div class="controls-heading"><h3>Controls</h3>
   <button type="button" data-device="keyboard">Keyboard &amp; mouse</button>
   <button type="button" data-device="controller">Controller</button>
  </div>
  <p role="status" aria-live="polite"></p>
  <div class="control-list"></div>
  <div class="fixed-controls"><h3>Other controls</h3><dl></dl></div>
  <footer><small>Gameplay controls are saved on this device.</small><button type="button" data-reset>Reset defaults</button></footer>`;
 const status=root.querySelector('[role="status"]'),list=root.querySelector('.control-list');
 const coop=root.querySelector('#coopCameraToggle');
 const help=()=>device==='keyboard'?'Select an action and press a key. Occupied keys swap actions.':'Select an action and press a button. Occupied buttons swap actions.';
 function refreshVoices(){
  for(const button of root.querySelectorAll('[data-voice]'))button.setAttribute('aria-pressed',String(Number(button.dataset.voice)===dialogueVolume()));
 }
 refreshVoices();
 function refreshCamera(){
  for(const button of root.querySelectorAll('[data-view]'))button.setAttribute('aria-pressed',String(button.dataset.view===perspectiveName(game)));
  coop.textContent='Co-op Camera: '+(cameraPreference()==='forced'?'Forced Splitscreen':'Join When Close');
 }
 function renderBindings(){
  for(const button of root.querySelectorAll('[data-device]'))button.setAttribute('aria-pressed',String(button.dataset.device===device));
  const values=bindingsFor(player)[device];
  list.innerHTML=controls.filter(([id])=>Object.hasOwn(values,id)).map(([id,name])=>
   `<button type="button" data-bind="${id}"><span>${name}</span><kbd></kbd></button>`).join('');
  for(const button of list.children)button.lastChild.textContent=controlName(device,values[button.dataset.bind]);
  if(device==='keyboard'&&player){
   list.insertAdjacentHTML('beforeend','<button type="button" data-guard-bind="guardMouse"><span>Mouse guard</span><kbd></kbd></button>');
   list.lastChild.lastChild.textContent=getGuardBinding(player,'guardMouse')[1];
  }
  const helpRows=device==='controller'?[...padHelp]:[...keyHelp];
  if(!player&&device==='keyboard')helpRows.push(['Guard','Right click by default']);
  if(device==='keyboard'&&getGuardBinding(player,'guardMouse')[0]!==1)helpRows.push(['Lock target','Middle click']);
  root.querySelector('dl').innerHTML=helpRows.map(([action,key])=>`<div><dt>${action}</dt><dd>${key}</dd></div>`).join('');
  status.textContent=help();
 }
 function cancel(){
  if(!listening)return;
  const key=listening.querySelector('kbd');
  key.textContent=controlName(device,bindingsFor(player)[device][listening.dataset.bind]);
  listening.classList.remove('listening');listening=null;
  status.textContent=help();
 }
 function capture(value){
  const id=listening.dataset.bind;
  const result=bindControl(player,device,id,value);
  if(!result){
   status.textContent=device==='keyboard'?'Choose another key. Skills keep 1 – 5. Esc cancels.':'Choose another button. Select, Start and D-pad Up are reserved.';
   return;
  }
  cancel();
  game?.blur();
  renderBindings();
  list.querySelector('[data-bind="'+id+'"]').focus({preventScroll:true});
  status.textContent=!result.persisted?'Storage unavailable. Changes apply for this session.':
    result.swapped?`${actionNames[id]} and ${actionNames[result.swapped]} swapped.`:`${actionNames[id]} · ${controlName(device,value)}`;
 }
 root.onclick=event=>{
  const button=event.target.closest('button');
  if(!button)return;
  const same=listening===button;
  cancel();
  if(same)return;
  const data=button.dataset;
  if('done' in data){close();return;}
  if('voice' in data){
   const stored=setDialogueVolume(data.voice);
   refreshVoices();
   status.textContent=stored?'Changing lines use an English voice installed on this device.':'Volume applies for this session.';
  }else if(data.view){
   const stored=setPerspective(game,data.view);refreshCamera();
   status.textContent=stored?help():'Camera preference could not be saved on this device.';
  }else if(button===coop){
   try{localStorage.setItem(COOP_CAMERA_KEY,cameraPreference()==='forced'?'join':'forced');}
   catch{status.textContent='Camera preference could not be saved on this device.';}
   refreshCamera();
  }else if(data.device){
   device=data.device;renderBindings();
  }else if(data.bind){
   listening=button;button.focus({preventScroll:true});
   button.classList.add('listening');
   button.lastChild.textContent=device==='keyboard'?'Press key…':'Press button…';
   status.textContent=device==='keyboard'?'Esc or select the action again to cancel.':'Press a controller button. Select or Esc cancels.';
  }else if(data.guardBind){
   const options=guardBindingOptions(player,'guardMouse');
   const i=options.findIndex(([value])=>value===getGuardBinding(player,'guardMouse')[0]);
   player.inputBindings={...player.inputBindings,guardMouse:options[(i+1)%options.length][0]};
   game.pointerBlockHeld=false;
   (game.getActorGameView?.(player)||game).save?.(false);
   renderBindings();
   list.lastChild.focus({preventScroll:true});
  }else if('reset' in data){
   const stored=resetControls(device);
   game?.blur();renderBindings();
   status.textContent=stored?'Default bindings restored.':'Defaults restored for this session.';
  }
 };
 function move(direction){
  const items=Array.from(root.querySelectorAll('button'));
  const target=directionalMenuItem(items,document.activeElement,direction);
  target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest'});
 }
 root.onfocusout=event=>{
  if(listening&&!root.contains(event.relatedTarget))cancel();
 };
 root.onkeydown=event=>{
  if(listening){
   event.preventDefault();event.stopPropagation();
   if(event.repeat)return;
   if(event.key==='Escape')cancel();
   else if(device==='keyboard')capture(event.key.toLowerCase());
  }else if(event.key.startsWith('Arrow')){
   event.preventDefault();event.stopPropagation();move(event.key.slice(5).toLowerCase());
  }
 };
 root.refreshCamera=refreshCamera;
 root.cancelCapture=cancel;
 root.readController=input=>{
  if(listening){
   if(input.backPressed||input.pausePressed)cancel();
   else if(device==='controller'&&input.buttonPressed>=0)capture(input.buttonPressed);
   else if(device==='keyboard'&&input.cancelPressed)cancel();
   return true;
  }
  if(input.cancelPressed||input.backPressed){close();return true;}
  if(input.pausePressed){if(!game)close();return !game;}
  const direction=menuDirection(input);
  if(direction)move(direction);
  else if(input.confirmPressed&&root.contains(document.activeElement))document.activeElement.click();
  return true;
 };
 refreshCamera();renderBindings();
}

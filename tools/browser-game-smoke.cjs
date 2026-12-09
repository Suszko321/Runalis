// Launch a normal isolated player profile; smoke tests must not depend on an
// authoring shortcut in the player's main menu.
module.exports=async function launchBrowserGame(page,base='http://127.0.0.1:8768',worldMode='capital',classId='oathkeeper'){
 await page.goto(base+'/');
 // The release loader starts main.js asynchronously. Seed only after the
 // profile menu has completed boot, rather than racing its first render.
 await page.waitForFunction(()=>document.querySelector('#profileList')?.childElementCount>0);
 const homeScreenContinue=page.locator('#homeScreenPrompt [data-home-screen-continue]');
 if(await homeScreenContinue.isVisible())await homeScreenContinue.click();
 await page.evaluate(async ({worldMode,classId})=>{
  const {createPlayer,chooseClass}=await import('/src/player.js'),{writeProfiles,createSaveState}=await import('/src/gameSave.js'),{createCapitalHubWorld}=await import('/src/hubSystem.js'),{createCaravanOpeningWorld}=await import('/src/act1OpeningSystem.js');
  const p=createPlayer('Player smoke review');chooseClass(p,classId);p.act1OpeningPending=worldMode==='act1Opening';p.capitalUnlocked=true;
  if(worldMode!=='act1Opening')p.story.flags.opening={introPlayed:true,maraConversationComplete:true};
  const world=worldMode==='act1Opening'?createCaravanOpeningWorld():createCapitalHubWorld();Object.assign(p,world.spawn);
  if(!writeProfiles({playerSmoke:{id:'playerSmoke',name:p.name,updated:1,state:createSaveState({player:p,world})}}))throw Error('Could not save the browser test profile');
 },{worldMode,classId});
 await page.reload();await page.locator('[data-load="playerSmoke"]').click();await page.waitForFunction(()=>document.querySelector('#app')?.classList.contains('active'),null,{timeout:60000});
};

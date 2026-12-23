import {isVeyreignHuman,VEYREIGN_HUMAN_SCALE} from './veyreignPresentation.js';
// Presentation only. The quest crew can change sides and the lord has a
// separate dialogue actor. Neither should acquire new inventory or drops.
const court={scale:VEYREIGN_HUMAN_SCALE,chest:'veyrCourtCoat',legs:'graveclothGreaves',cloth:'#812c42',cloak:'travelCloak',badge:'ruby'};
const watch={
 alda:{chest:'knightChest',legs:'ironGreaves',cloth:'#915345',cloak:'travelCloak',badge:'rank',hair:'#58453c',skin:'#cda07e'},
 renn:{chest:'roadwardenCoat',legs:'watcherGreaves',cloth:'#88643e',cloak:'shortCape',badge:'key',hair:'#43342a',skin:'#c79872'},
 mira:{chest:'battleMageCoat',legs:'graveclothGreaves',cloth:'#496578',cloak:'shortCape',badge:'pouch',hair:'#352e2e',skin:'#af806a'},
 brann:{chest:'rivetedIronCuirass',legs:'ironGreaves',cloth:'#6a6c63',cloak:'shoulderMantle',badge:'rank',hair:'#4c382d',skin:'#bf916c'},
 iven:{chest:'rogueLeathers',legs:'watcherGreaves',cloth:'#6e6746',cloak:'shortCape',badge:'rank',hair:'#5d482d',skin:'#af806a'}
};

export function storyOutfit(actor){
 if(isVeyreignHuman(actor))return court;
 if(actor.lastwatchCrew||actor.lastwatchBetrayer)return watch[actor.lastwatchNpc];
}

export function dressStoryActor(actor,outfit){
 const {chest,legs,cloth,cloak,skin,hair}=outfit;
 return {...actor,cloak,skin:skin||actor.skin,hair:hair||actor.hair,
  equipment:{...actor.equipment,chest,legs,trinket:null},
  appearance:{...actor.appearance,gearDyes:{[chest]:cloth,[legs]:outfit===court?'#433644':'#504939'}}};
}

const colours={i:'#1e141a',s:'#47282b',b:'#845138',g:'#bd8545',h:'#f3cf87',w:'#fff1c1',
 r:'#8d1331',f:'#f04b57',d:'#334145',a:'#929e9a',l:'#d4d1ae'};
const insignia={
 ruby:[-10,-23,[
  'igs..............sgi',
  'shgsi...ii...isghs',
  '..sghbishhbibghs..',
  '....isghffghgsi...',
  '......igwfrgi.....',
  '.......brrb.......',
  '........gg........',
  '........ii........'
 ]],
 rank:[-4,-21,[
  '..ihgi..',
  'ihgwwghi',
  'ighgghgi',
  '.ighhgi.',
  '..iggi..',
  '...ii...'
 ]],
 key:[5,-12,[
  '.iigi..',
  'igwhgi.',
  'ihsigh.',
  'igbigg.',
  '.iggg..',
  '..ihg..',
  '..ighgi',
  '..ihb..',
  '..igghi',
  '...iii.'
 ]],
 pouch:[1,-13,[
  '...isiiis...',
  '.iibgbbbgii.',
  'ibgggghgggbi',
  'igbhgggggbgi',
  'isbbighibssi',
  'ibssihgissbi',
  'igbbigbibbsi',
  'ibggbbbbbbsi',
  '.ibbbbsbssi.',
  '..iiiiiiii..'
 ]]
};
export function drawStoryInsignia(ctx,outfit,facing,bob){
 if(facing==='up')return;
 const side=facing==='left'||facing==='right';
 const [x,y,rows]=insignia[outfit.badge];
 if(side&&(outfit.badge==='ruby'||outfit.badge==='rank'))return;
 ctx.save();
 ctx.translate(side?(facing==='left'?4:-4):0,Math.round(bob));
 if(facing==='left')ctx.scale(-1,1);
 for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){
  const colour=colours[rows[j][i]];
  if(colour){ctx.fillStyle=colour;ctx.fillRect(x+i,y+j,1,1);}
 }
 ctx.restore();
}

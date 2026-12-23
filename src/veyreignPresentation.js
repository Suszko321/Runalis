// In-world art only. The encounter changes collision radius separately.
export const VEYREIGN_HUMAN_SCALE=4/3;
export const VEYREIGN_BEAST_SCALE=2/3;
export function isVeyreignHuman(actor){
 if(actor.veyreignFeral)return actor.veyreignTransform!=null&&actor.veyreignTransform<.7;
 return actor.veyreignLord||actor.npcId==='veyreignAlistair';
}

export function royalBeastScale(height,width=Infinity){
 const rows=Math.max(3,Math.min(4,Math.floor((height-150)/80)));
 const columns=Math.max(1,Math.floor((width-32)/112));
 return Math.min(rows,columns)*VEYREIGN_BEAST_SCALE;
}

// The first frame identifies the art its actual scene uses, including lazy
// equipment and region kits. Background atlases cannot delay entering a save.
let frameLoads=null;

export function watchArtLoad(task){
  let pending=true;
  const settle=()=>{pending=false;};
  const done=Promise.resolve(task).then(settle,settle);
  return ()=>{if(pending)frameLoads?.add(done);};
}

export function loadArtImage(url){
  const image=new Image();
  let decoded=false,failed=false;
  const settled=new Promise(resolve=>{
    image.onload=async()=>{
      try{await image.decode?.();}catch{}
      decoded=true;
      resolve();
    };
    image.onerror=()=>{failed=true;resolve();};
  });
  const watch=watchArtLoad(settled);
  image.src=url;
  return {image,settled,get ready(){watch();return decoded;},get decoded(){return decoded;},get failed(){return failed;}};
}

export async function prepareWorldArt(drawFrame){
  // Loading one sheet can expose another layer, such as a fitted chest atlas
  // that is only used once its actor's body is ready.
  while(true){
    const pending=new Set(),previous=frameLoads;
    frameLoads=pending;
    try{drawFrame();}finally{frameLoads=previous;}
    if(!pending.size)return;
    await Promise.all(pending);
  }
}

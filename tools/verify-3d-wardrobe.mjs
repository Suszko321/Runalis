// Check the actual Blender export before handing it to Godot.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const glb=readFileSync(new URL('../3d/game/wardrobe.glb',import.meta.url));
assert.equal(glb.toString('ascii',0,4),'glTF');
const end=20+glb.readUInt32LE(12);
const {nodes,skins,materials,meshes,accessors,bufferViews}=JSON.parse(glb.subarray(20,end));
assert.equal(skins.length,1);
const bones=skins[0].joints.map(i=>nodes[i].name);
const sides=[-1,1].flatMap(i=>['Arm','Elbow','Hand','Thigh','Shin','Foot'].map(k=>k+i));
assert.deepEqual([...bones].sort(),['Pelvis','Spine','Head',...sides].sort());

function vectors(index,component){
  const a=accessors[index],view=bufferViews[a.bufferView];
  assert.equal(a.type,'VEC4');
  assert.equal(a.componentType,component);
  const size=component===5121?1:4;
  const offset=end+8+(view.byteOffset||0)+(a.byteOffset||0);
  return Array.from({length:a.count},(_,row)=>Array.from({length:4},(_,i)=>{
    const pos=offset+row*(view.byteStride||size*4)+i*size;
    return size===1?glb.readUInt8(pos):glb.readFloatLE(pos);
  }));
}
const object=name=>nodes.find(n=>n.name===name);
let vertices=0,blends=0;
for(const name of ['Wayfarer','Travelcoat','Cuirass','Robe','Locks','Greaves','Watch','Cowl','Guild','Healer']){
  const node=object(name);
  assert.equal(node.skin,0,name);
  const dyes=new Set();
  for(const {attributes,material} of meshes[node.mesh].primitives){
    dyes.add(materials[material].name);
    const joints=vectors(attributes.JOINTS_0,5121);
    const weights=vectors(attributes.WEIGHTS_0,5126);
    assert.equal(weights.length,accessors[attributes.POSITION].count);
    assert.equal(joints.length,weights.length);
    weights.forEach((w,i)=>{
      assert.ok(joints[i].every(j=>j<bones.length));
      assert.ok(w.every(v=>v>=0&&v<=1)&&Math.abs(w.reduce((a,b)=>a+b)-1)<1e-5,name);
      if(w.filter(v=>v>0).length>1)blends++;
      vertices++;
    });
  }
  if(name==='Travelcoat')assert.ok(dyes.has('Weave')&&dyes.has('Lining'));
}
assert.ok(blends>0);
for(const name of ['Bow','Mace','Sword','Shield','Staff','Scythe']){
  const node=object(name);
  assert.equal(node.skin,undefined);
  assert.ok(meshes[node.mesh].primitives.length);
}
console.log('PASS wardrobe',bones.length,'bones,',vertices,'weighted vertices,',blends,'blended, six socket meshes');

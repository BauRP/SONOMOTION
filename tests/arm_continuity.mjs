import assert from 'node:assert/strict';

// Check the animated bones in the shipped GLB, including helper rotations.
// A sign flip at the half-angle branch can tear an otherwise valid shoulder.
export function armContinuity(scene){
 const joints=['L','R'].flatMap(side=>['Shoulder','Arm','Elbow','Forearm','Hand'].map(part=>{
  const joint=scene.getObjectByName(side+part);
  assert(joint?.isBone,side+part);
  return joint;
 }));
 const last=new Map();
 return ()=>{
  for(const joint of joints){
   const q=joint.quaternion;
   if(last.has(joint))assert(last.get(joint).angleTo(q)<.15,joint.name+' angular jump');
   last.set(joint,q.clone());
  }
 };
}

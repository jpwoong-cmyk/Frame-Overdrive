import assert from 'node:assert/strict'
import {Vector3 as V,Group,Matrix4 as M} from 'three'
import {armGrade01,heavyOffset,heavyWrists,heavyGun,heavySpeed} from './arm-arsenal.mjs'
import {item,catalogue,physicalMounts,fitOpponent} from './equipment.mjs'
import {rest,solve,heavyDeployment} from './kinematics.mjs'
import {magazines,trigger,launch,drive,livePose,stepShots,profiles} from './range.mjs'
import {damage,fighter,registerHit} from './combat.mjs'
import {startDash} from './dash.mjs'
const ids=Object.keys(armGrade01)
assert.deepEqual(catalogue[3].slice(2).map(x=>x[0]),ids)
assert.deepEqual(physicalMounts({armL:heavyGun,armR:heavyGun,cap:'pulse01',temple:'arc01'}).map(x=>x.key),['capL','capR','templeL','templeR','armHeavy'])
assert.deepEqual(physicalMounts({armL:heavyGun}),[])
assert.deepEqual(physicalMounts({armL:'boulder01',armR:'technician01'}).map(x=>x.key),['armL','armR'])
const heavy=fitOpponent(new Group(),{armL:heavyGun,armR:heavyGun},Array(13).fill(2),rest)
assert.equal(heavy.mounts().length,1);assert.equal(heavy.effects().mobility,heavySpeed)
for(const mode of ['idle','walk','run','jump','aim','fire','runFire']){
 for(let i=0;i<30;i++){
  const {matrices,p}=solve(mode,i/30,heavy.effects())
  heavy.update(matrices,0,0,0,0)
  const gun=heavy.mounts()[0].mesh
  assert(gun.geometry.boundingBox.clone().applyMatrix4(gun.matrix).min.y>.05,mode+' gun intersects floor')
  for(const s of ['L','R']){
   const wrist=new V(...heavyWrists[s]).applyMatrix4(gun.matrix)
   if(s==='R'||heavyDeployment(mode,i/30)>.999)assert(wrist.distanceTo(p['Hand.'+s])<.0001,mode+' '+s+' grip separated')
   for(const [a,b] of [['UpperArm','Forearm'],['Forearm','Hand']]){
    assert(rest[b+'.'+s].clone().applyMatrix4(matrices[a+'.'+s]).distanceTo(p[b+'.'+s])<1e-6,mode+' arm disconnected')
   }
  }
 }
}
function distance(mobility,sprint){const f=fighter(0,0);f.mobility=mobility;for(let i=0;i<120;i++){f.time+=1/60;drive(f,1/60,new V(0,0,1),sprint,false,0,22)}return f.position.z}
for(const running of [false,true])assert(Math.abs(distance(heavySpeed,running)/distance(1,running)-heavySpeed)<.015)
const f=fighter(0,0);f.mobility=heavySpeed;assert(startDash(f,new V(0,0,1)));assert(Math.abs(f.dash.length-4.6*heavySpeed)<.0001)
// Validate the weapon is at the outside of the right wrist while holstered,
// moves to the centre, catches the left hand, and cannot emit before deployment.
const parked=solve('idle',0,heavy.effects()),raised=solve('fire',.5,heavy.effects())
assert(parked.p.HeavyWeapon.x<-.9)
assert(Math.abs(raised.p.HeavyWeapon.x)<.3)
assert(parked.p['Hand.L'].distanceTo(new V(...heavyWrists.L).applyMatrix4(parked.matrices.HeavyWeapon))>.5)
assert(new V(...heavyWrists.L).applyMatrix4(raised.matrices.HeavyWeapon).distanceTo(raised.p['Hand.L'])<1e-6)
const pilot=fighter(0,0),heavyMag=magazines(heavy.mounts());let firstShot=0
for(let i=0;i<150;i++){
 pilot.time+=1/100
 const fire=i<100,result=livePose(pilot,heavyMag,'armHeavy',heavy.effects(),()=>1.3,{mode:'idle',phase:0},fire,.01)
 if(result.events.length&&!firstShot){firstShot=pilot.time;assert(pilot.heavyDeploy>=.999)}
}
assert(firstShot>=.65&&firstShot<.8&&pilot.heavyDeploy===0)
for(let i=0;i<60;i++){pilot.time+=.01;const r=livePose(pilot,heavyMag,'cap',heavy.effects(),()=>1.3,{mode:'idle',phase:0},true,.01);assert.equal(pilot.heavyDeploy,0)}
console.log('Right forearm mounted through all poses; support grip, deploy-before-fire, retraction, other-weapon isolation and 42% mobility verified.')
for(const id of ids){
 const spec=armGrade01[id],mesh=item(id);assert(mesh.geometry.userData.parts.length>7);assert.equal(profiles[id],spec);assert.equal(damage[id],spec.damage)
 const m=magazines([{key:id===heavyGun?'armHeavy':'armL',id,mesh}])
 const events=[];let locked=false
 for(let j=0;j<2200;j++){trigger(m,j/100,true,'',(gun,seq)=>events.push([gun,seq]));locked||=m[0].locked}
 if(['guard','repair'].includes(spec.kind)){assert(!events.length);continue}
 assert(events.length>0&&locked,id)
 for(let j=2200;j<3000;j++)trigger(m,j/100,false,'',()=>assert.fail('shot while released'))
 assert(m[0].heat<40&&!m[0].locked)
 const fired=[];launch(m[0],0,new V(0,0,80),s=>fired.push(s))
 assert.equal(fired.length,1);assert(fired[0].from.distanceTo(fired[0].to)<=spec.range+1e-6)
 if(spec.kind==='blade'){const s=fired[0];let hit=false;stepShots(fired,.05,[{position:s.from.clone().add(new V(0,0,4)),radius:.4}],()=>{},(_,target)=>{hit=!!target});assert(!hit,'blade reached ranged target')}
 console.log(id,'geometry, charge, heat, range, cooling verified')
}
import {syncUtilities,anticipateBoulder,blockRate,repairAllies,poseUtilities} from './utility.mjs'
const player=fighter(0,0),enemy=fighter(0,4),friend=fighter(2,0)
const guard=magazines([{key:'armL',id:'boulder01',mesh:item('boulder01')},{key:'armR',id:'technician01',mesh:item('technician01')}])
syncUtilities(player,guard);assert.equal(blockRate(player),.5)
const shot={id:'nova01',key:'armL',from:new V(0,0,4)}
anticipateBoulder(player,.2);poseUtilities(player,.16);assert.equal(player.utilities.armL.pose,1)
assert.equal(registerHit(enemy,player,shot),33);assert.equal(player.utilities.armL.remaining,267)
assert(blockRate(player)<.5);assert.equal(player.blockedTotal,33)
assert.equal(registerHit(enemy,player,shot),37)
for(let i=0;i<100&&player.utilities.armL.remaining;i++){player.hp=1000;registerHit(enemy,player,shot)}
assert.equal(player.utilities.armL.remaining,0);assert.equal(blockRate(player),0)
player.hp=1000;assert.equal(registerHit(enemy,player,shot),66)
const dual=fighter(0,0);syncUtilities(dual,magazines([{key:'armL',id:'boulder01'},{key:'armR',id:'boulder01'}]));assert.equal(blockRate(dual),.75)
friend.hp=420;player.hp=500
for(let i=0;i<60;i++)repairAllies(player,[player,friend],1/60)
assert.equal(friend.hp,450);assert.equal(player.hp,500);assert.equal(player.utilities.armR.remaining,330)
friend.position.set(5,0,0);repairAllies(player,[friend],1);assert.equal(friend.hp,450)
friend.position.set(2,0,0);repairAllies(player,[friend],11);assert.equal(friend.hp,780);assert.equal(player.utilities.armR.remaining,0)
repairAllies(player,[friend],1);assert.equal(friend.hp,780)
const poseGear={boulderLeft:true,techRight:true}
const idle=solve('idle',.5,poseGear),brace=solve('fire',.5,poseGear)
assert(brace.p['Hand.L'].y>idle.p['Hand.L'].y+.2)
for(const side of ['L','R'])for(const [a,b] of [['UpperArm','Forearm'],['Forearm','Hand']])assert(rest[b+'.'+side].clone().applyMatrix4(brace.matrices[a+'.'+side]).distanceTo(brace.p[b+'.'+side])<1e-6)
console.log('Boulder automatic guard, durability decay, depleted protection, dual stacking, technician ally-only range, supply and posed joints verified.')

// Street Run uses the same fixed-step input contract as the browser.
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {StreetRun} from './src/run.js'
import {range,dirTo} from './src/battle.js'
import {styles,buttonFor} from './src/combos.js'

const g=new StreetRun({play(){}},won=>results.push(won))
const results=[],buttons=new Set(),axis=new Vector3()
const input={buttons,axis,guard:false}
function step(n=1){while(n--)g.tick(.01,input)}
function start(id,level=1){
  results.length=0;buttons.clear();axis.set(0,0,0);input.guard=false
  g.start(id,level)
  assert.equal(g.state,'intro');assert.equal(g.kos+g.score+g.elapsed,0)
  assert.equal(g.pickups.length,0);assert.equal(g.hero.hp,100)
  step(96);assert.equal(g.state,'live')
}
function place(f,x,z){
  f.p.copy(g.hero.p);f.p.x+=x;f.p.z+=z
}

// Directional lock, a low-power guard and a paid 360-degree counter.
start(6)
place(g.foes[0],1.3,0);place(g.foes[1],-1.3,0)
axis.set(-1,0,0);step();assert.equal(g.target,g.foes[1])
axis.set(1,0,0);step();assert.equal(g.target,g.foes[0])
g.hero.power=20;input.guard=true;buttons.add('dash');step()
assert.equal(g.hero.act,'block');assert.equal(g.sweep,null)
g.hero.power=25;buttons.add('dash');step()
assert.equal(g.hero.power,0);assert.equal(g.hero.act,'burst')
assert.ok(g.foes.every(f=>f.falling&&f.hp===f.maxHp-7))
assert.ok(g.foes[0].v.dot(g.foes[1].v)<0)

// Threat indicators precede strikes. A timed guard can stop a charging mob.
start(2)
while(!g.foes.some(f=>f.warning>0)&&g.elapsed<3)step()
assert.equal(g.hero.hp,100)
const foe=g.foes.find(f=>f.warning>0)
assert.ok(foe)
while(foe.warning>.08)step()
input.guard=true;step(13)
assert.equal(g.notice?.type,'parry');assert.equal(g.hero.hp,100)

// A clear pauses progression for scavenging. No invisible enemy may
// drain a super or take a hit between packs.
start(4)
g.hero.hp=47;g.hero.power=0
for(const f of g.foes)f.hp=0
step(110)
assert.equal(g.kos,2);assert.equal(g.wave,1);assert.equal(g.target,null)
assert.equal(g.goX,-7)
const health=g.pickups.find(d=>d.type==='health')
g.hero.p.copy(health.p);step()
assert.equal(g.hero.hp,65);assert.equal(g.collected.type,'health')
g.hero.power=100;buttons.add('crossfire');step()
assert.equal(g.super,null);assert.equal(g.hero.power,100)
axis.x=1;step(60)
assert.equal(g.wave,2);assert.equal(g.hero.hp,65)

for(const [id,style] of styles.entries()){
  // Isolate a high-health opponent to exercise every complete pursuit.
  start(id)
  g.cooldown=20
  place(g.foes[0],1.24,0);g.foes[0].hp=g.foes[0].maxHp=99
  g.foes[1].hp=0
  const route=style.launch+' '+style.air
  let best=0
  for(let i=0;i<550;i++){
    const key=route[i/22]
    if(key)buttons.add(key===' '?'jump':buttonFor(key))
    step();best=Math.max(best,g.hero.combo)
  }
  assert.equal(best,12,'air string '+id)

  for(const key of ['rush','fall','crossfire']){
    start(id)
    place(g.foes[0],1.21,0);place(g.foes[1],1.61,.85)
    buttons.add(key);step()
    assert.equal(g.super?.type,id===6&&key==='crossfire'?'sonic':key)
    for(let i=0;i<500&&g.super;i++)step()
    assert.equal(g.super,null)
    assert.ok(g.foes.every(f=>f.hp<f.maxHp),'crowd hit '+key+' '+id)
  }

  // Play from start to finish without touching the combat state. This
  // exercises boss substitution, pack transitions, scoring and restart.
  start(id,0)
  let next=0,index=0
  const waveSizes=[]
  for(let i=0;i<12000&&g.state!=='ended';i++){
    const a=g.hero,b=g.target
    if(!waveSizes[g.wave-1]){
      waveSizes[g.wave-1]=g.foes.length
      assert.equal(new Set(g.pair.map(f=>f.id)).size,g.pair.length)
      assert.equal(g.foes.filter(f=>f.boss).length,g.wave===4?1:0)
    }
    if(!b){axis.set(1,0,0);index=0}
    else{
      const d=range(a,b)
      if(d>1.29&&!a.falling)axis.copy(dirTo(a,b))
      else axis.set(0,0,0)
      if(!g.super&&d<2.4&&!a.falling&&a.queue.length<2&&g.elapsed>next){
        next=g.elapsed+.225
        const key=style.ground[index++%style.ground.length]
        buttons.add(a.power>=100?'crossfire':buttonFor(key))
      }
    }
    step()
    for(const f of g.pair){
      assert.ok(Number.isFinite(f.p.y+f.phase+f.hp))
      assert.ok(Math.abs(f.p.x)<=18&&Math.abs(f.p.z)<=4.8)
    }
  }
  assert.deepEqual(waveSizes,[2,3,5,3])
  assert.deepEqual(results,[true])
  assert.equal(g.kos,13);assert.ok(g.score>0)
  assert.equal(g.state,'ended')
}

start(3)
step(4200)
assert.deepEqual(results,[false]);assert.equal(g.hero.hp,0)
assert.equal(g.state,'ended')
console.log('Street Run passed for all seven fighters, 21 specials, four waves, pickups, sweep, parry and defeat.')

// London Tour progression, standalone sprints and the shared boss attack.
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {StreetRun} from './src/run.js'
import {range,dirTo} from './src/battle.js'
import {styles,buttonFor} from './src/combos.js'
import {tourCount} from './src/tour.js'

const stops=[[2,3,2],[3,4,3],[3,4,3],[4,5,3]]
const guardians=[2,4,5,3]
const sprint=[2,3,5,3]
const results=[],g=new StreetRun({play(){}},won=>results.push(won))
const axis=new Vector3(),buttons=new Set(),input={axis,buttons,guard:false}
const step=()=>g.tick(.01,input)
function start(id,level,venue,checkpoint){
  axis.set(0,0,0);buttons.clear();input.guard=false;input.frozenAxis=null
  results.length=0
  g.start(id,level,venue,checkpoint)
  assert.equal(g.state,'intro')
  assert.equal(g.tour,venue===-1)
  assert.equal(g.total,g.tour?39:13)
  assert.equal(g.waves,g.tour?12:4)
  assert.equal(g.stageWaves,g.tour?3:4)
  assert.equal(g.kos,checkpoint?.kos??0)
  assert.equal(g.elapsed,checkpoint?.elapsed??0)
  assert.equal(g.score,checkpoint?.score??0)
  assert.equal(g.hero.hp,checkpoint?.hp??100)
  assert.equal(g.hero.power,checkpoint?.power??100)
  if(!g.tour)assert.equal(g.checkpoint,null)
}

// Drive only the normal controls. Pick up green drops if hurt, use the
// fighter's string, spend full power on specials and sweep a surrounding pack.
function pilot(){
  let next=0,index=0
  const string=styles[g.id].ground
  return ()=>{
    input.guard=false
    axis.set(0,0,0)
    if(g.state!=='live')return
    const a=g.hero,b=g.target
    if(!b){
      const pickup=g.pickups.find(d=>d.type==='health')
      if(pickup&&a.hp<95)axis.copy(dirTo(a,pickup))
      else axis.x=1
      index=0
      return
    }
    const d=range(a,b)
    if(d>1.29&&!a.falling)axis.copy(dirTo(a,b))
    if(g.super)return
    if(g.pulse&&!g.pulse.fired&&g.pulse.wind-g.pulse.t<.6){
      if(!a.timer&&!a.p.y&&!a.queue.length)buttons.add('jump')
    }else if(d<2.4&&!a.falling&&a.queue.length<2&&g.elapsed>next){
      next=g.elapsed+.225
      if(a.power>=100)buttons.add('crossfire')
      else if(a.power>=25&&g.foes.filter(f=>f.hp>0&&range(a,f)<3.2).length>=3&&g.foes.some(f=>f.warning>0)){
        input.guard=true;buttons.add('dash')
      }else buttons.add(buttonFor(string[index++%string.length]))
    }
  }
}

function checkPack(venue,local,size,last){
  assert.equal(g.venue,venue)
  assert.equal(g.localWave,local)
  assert.equal(g.remaining,size)
  assert.equal(g.foes.length,size)
  assert.equal(new Set(g.pair.map(f=>f.id)).size,size+1)
  assert.equal(g.foes.filter(f=>f.boss).length,last?1:0)
  // Brixton keeps the original Big Narstie finale in its standalone sprint.
  if(last){
    const headliner=!g.tour&&!venue?3:guardians[venue]
    const boss=g.foes.find(f=>f.boss)
    if(g.id!==headliner)assert.equal(boss.id,headliner)
    else assert.notEqual(boss.id,g.id)
    assert.ok(styles[boss.id]&&g.pair.includes(boss))
    assert.equal(boss.role,'boss')
    assert.ok(boss.hp===boss.maxHp&&boss.hp>0&&boss.act!=='down')
  }
}

function clear(id,level,venue){
  start(id,level,venue)
  const act=pilot(),label='hero '+id+' difficulty '+level+' route '+venue
  let wave=0,defeated=0,travel=null,bonus=0
  const bosses=[]
  const districtEntries=[]
  for(let i=0;i<24000&&g.state!=='ended';i++){
    if(wave!==g.wave){
      assert.equal(g.wave,++wave)
      const district=g.tour?Math.floor((wave-1)/3):venue
      const local=g.tour?(wave-1)%3+1:wave
      const packs=g.tour?stops[district]:sprint
      const size=packs[local-1]
      checkPack(district,local,size,local===packs.length)
      if(local===packs.length)bosses.push(g.foes.find(f=>f.boss))
      assert.equal(g.kos,defeated)
      defeated+=size
      if(local===1){
        districtEntries.push(g.venue)
        assert.equal(g.state,'intro')
        assert.equal(g.hero.p.x,-14)
        assert.equal(g.hero.queue.length,0)
        assert.equal(g.pickups.length+g.particles.length+g.impacts.length,0)
        if(travel){
          assert.deepEqual(g.checkpoint,travel)
          assert.equal(g.hero.hp,travel.hp)
          assert.equal(g.hero.power,travel.power)
          assert.equal(g.score,travel.score)
          assert.equal(g.elapsed,travel.elapsed)
          travel=null
        }else assert.equal(wave,1)
      }
    }
    if(g.state==='travel'){
      assert.equal(g.remaining,0)
      assert.equal(g.nextVenue,g.venue+1)
      travel??={wave:wave+1,kos:g.kos,hp:Math.min(100,g.hero.hp+25),power:g.hero.power,score:g.score,elapsed:g.elapsed}
      assert.equal(g.elapsed,travel.elapsed)
      buttons.add('heavy')
    }
    act()
    const score=g.score,live=g.state==='live'
    step()
    if(live&&g.state==='outro')bonus=g.score-score
    assert.ok(g.score>=score&&g.hero.hp<=100&&g.hero.power>=0&&g.hero.power<=100,label)
    assert.equal(g.clock,g.elapsed)
  }
  assert.deepEqual(results,[true],label)
  assert.deepEqual(districtEntries,g.tour?[0,1,2,3]:[venue])
  assert.equal(bosses.length,districtEntries.length)
  assert.ok(bosses.every(f=>f.hp===0&&f.defeated),label)
  assert.equal(g.kos,g.total)
  assert.equal(g.winner,0)
  assert.equal(g.state,'ended')
  assert.equal(bonus,Math.round(g.hero.hp)*10+Math.max(0,(g.tour?5400:1800)-Math.floor(g.elapsed)*10))
  step()
  assert.deepEqual(results,[true])
}

assert.equal(tourCount,39)
for(const id of styles.keys()){
  for(let level=0;level<3;level++)clear(id,level,-1)
  for(let venue=0;venue<4;venue++)clear(id,1,venue)
}

// Lose at Peckham and retry the saved district. No extra health or points
// for a retry, and the entry snapshot cannot absorb later combat damage.
start(4,1,-1)
const advance=pilot()
for(let i=0;i<8000&&g.venue===0;i++){advance();step()}
const checkpoint={...g.checkpoint}
assert.equal(checkpoint.wave,4)
assert.equal(checkpoint.kos,7)
assert.ok(checkpoint.score>0&&checkpoint.elapsed>0&&checkpoint.power<100)
axis.set(0,0,0);input.guard=false
for(let i=0;i<5000&&g.state!=='ended';i++)step()
assert.deepEqual(results,[false])
assert.equal(g.winner,1)
assert.equal(g.hero.hp,0)
assert.deepEqual(g.checkpoint,checkpoint)
start(4,1,-1,g.checkpoint)
checkPack(1,1,3,false)
assert.equal(g.pulse,null)
const retry=pilot()
for(let i=0;i<20000&&g.state!=='ended';i++){retry();step()}
assert.deepEqual(results,[true])
assert.equal(g.kos,39)

// Isolate one boss at the pulse threshold. The windup, jump physics,
// hit reaction and score all advance through normal simulation ticks.
for(const level of [0,1,2])for(const response of ['stay','guard','jump']){
  start(6,level,-1)
  g.spawn(3)
  const boss=g.foes.find(f=>f.boss)
  boss.hp=Math.floor(boss.maxHp*.55)
  boss.p.copy(g.hero.p);boss.p.x+=1.6
  for(let i=0;i<200&&!g.pulse;i++)step()
  assert.ok(g.pulse)
  for(let i=0;i<150&&g.pulse.t<g.pulse.wind-.27;i++)step()
  if(response==='jump')buttons.add('jump')
  if(response==='guard')input.guard=true
  for(let i=0;i<35&&!g.pulse.fired;i++)step()
  assert.ok(g.pulse.fired)
  const damage=response==='jump'?0:response==='guard'?2:[7,10,13][level]
  assert.equal(g.hero.hp,100-damage)
  assert.equal(g.hero.falling,response==='stay')
  assert.equal(g.score,response==='jump'?150:0)
  for(let i=0;i<45;i++)step()
  assert.equal(g.pulse,null)
}
console.log('London Tour passed 21 full clears, 28 district sprints, defeat and retry, and boss pulse responses.')

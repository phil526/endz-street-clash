// Authored real-time keyframes, mapped to the shared FX clock.
// The same clock drives hands, camera shots, impacts and illustrated cut-ins.
const beats={
 // Breath, two rising calls, the stutter and the stressed last syllable.
 sonic:[[0,0],[.11,.12],[1.04,.59],[1.27,.72],[2.23,1.18],[2.55,1.28],[2.95,1.55],[3.18,1.72],[3.42,1.95],[3.94,2.36],[4.49,2.65]],
 rush:[[0,0],[.45,.52],[.91,1.15],[1.19,1.37],[1.67,1.81],[2.02,1.87],[2.1,1.95],[2.26,2.03],[3.06,2.65]],
 fall:[[0,0],[.64,.63],[1.39,1.15],[1.9,1.39],[2.39,1.77],[2.51,1.95],[2.9,2.11],[3.68,2.47],[4.05,2.65]],
 crossfire:[[0,0],[.95,.89],[1.16,1.15],[1.67,1.54],[2.04,1.81],[2.61,1.89],[2.7,1.95],[3.13,2.15],[3.82,2.65]]
}
export function beat(move,seconds){
 const curve=beats[move]
 for(let i=1;i<curve.length;i++){
   const [end,q]=curve[i], [start,p]=curve[i-1]
   if(seconds<end)return p+(q-p)*(seconds-start)/(end-start)
 }
 return 2.65
}
export function eyeCut(s){
 // Clear the eye cut before the first contact so the full string reads.
 const [from,duration]=s.type==='sonic'?[2.17,.47]:s.type==='rush'?[.48,.39]:s.type==='fall'?[.52,.53]:[.64,.46]
 return (s.elapsed-from)/duration
}

// Seconds on the knockout clock are independent of the slowed simulation.
// Start at contact, hold for a few frames, and ramp back to real time.
export const closingDuration=special=>special?1.8:1.1
export function closingHit(hero,loser,type,point){
 const special=type!=='normal'
 return {hero,loser,type,special,point:point.clone(),dir:hero.facing.clone(),
   elapsed:0,speed:0,titleAt:closingDuration(special),released:false}
}
export function closingSpeed(f){
 const t=f.elapsed,hold=f.special ? .103 : .069
 if(t<hold)return 0
 const crawl=f.special ? .224 : .16
 const q=Math.max(0,Math.min(1,(t-f.titleAt+.29)/.39))
 return crawl+(1-crawl)*q*q*(3-2*q)
}
export function winnerShot(f){
 return !!f && f.elapsed>f.titleAt+.84
}

// Three encounters per district. Vary the flanks, which fighters pressure
// the player, and the boss's support while keeping every pack mirror-free.
const circuit=[
  [[0,1],[4,5,6],[2,1]],
  [[5,0,1],[1,3,2,6],[4,0,5]],
  [[2,1,6],[4,5,1,0],[5,2,4]],
  [[4,6,1,5],[6,0,1,4,5],[3,2,6]]
]
const formations=[
  ['scout','runner','runner','scout'],
  ['bruiser','scout','runner','runner','scout'],
  ['boss','bruiser','runner']
]
export const tour=circuit.flatMap((groups,venue)=>groups.map((ids,i)=>({
  venue,at:[-14,-5,5][i],foes:ids.map((id,n)=>[id,formations[i][n]])
})))
export const tourCount=tour.reduce((n,p)=>n+p.foes.length,0)
export const guardians=[2,4,5,3]
export const waveSize=formations.length
export function singleDistrict(venue,packs){
  // Preserve the original 13-fighter sprint. Each district gets its own
  // headliner and two escorts, even when the player chose that headliner.
  const lineup=[guardians[venue],...[[4,6],[2,1],[0,4],[2,6]][venue]]
  return packs.map(({at,foes},i)=>({venue,at,foes:!venue||i!==packs.length-1?foes:
    foes.map(([,role],slot)=>[lineup[slot],role])}))
}

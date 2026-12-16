export function makeArt(){
 const img=id=>document.getElementById(id)
 const sheet=img('trio'),originalPair=img('originalPair')
 const art=[
   [originalPair,.045,.068,.3,.535,.527,.555],
   [originalPair,.653,.073,.3,.535,.43,.535,true],
   [sheet,.003,0,.327,1,.657,.376],
   [sheet,.336,0,.328,1,.646,.31],
   [sheet,.669,0,.328,1,.60,.365],
   [img('dizzee'),0,0,1,1,.566,.31],
   [img('double'),0,0,1,1,.52,.28]
 ]
 function paint(canvas,id,hud=false){
   const [im,x,y,width,height,ox,oy,mirror]=art[id]
   const c=canvas.getContext('2d')
   const r=canvas.width=canvas.height=hud?200:620
   if(mirror){c.translate(r,0);c.scale(-1,1)}
   c.drawImage(im,x*im.naturalWidth,y*im.naturalHeight,width*im.naturalWidth,height*im.naturalHeight,0,0,r,r)
 }
 function cutIn(c,id,offset,t,u){
   const [im,x,y,width,height,ox,oy,mirror]=art[id]
   const size=offset*2.27
   const pos=(ox-.5)*.7
   c.save()
   if(mirror)c.scale(-1,1)
   c.drawImage(im,x*im.naturalWidth,y*im.naturalHeight,width*im.naturalWidth,height*im.naturalHeight,
      -size*(.5+pos*.42)+(t-.5)*u*.19,-oy*size,size,size)
   c.restore()
 }
 return {paint,cutIn}
}

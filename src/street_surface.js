// The wet asphalt reflects the opposite terrace through a glancing, rippled view ray.
// Only the road uses this shader, with an atlas baked from the same shop canvases.
export function rainwash({THREE,ctx,rnd,rect,glazing,signs,shops,bricks,windows}){
  const wet=ctx(2048,512);
  rect(wet,'#190000',0,0,2048,512);
  // Irregular puddles in shallow depressions. Embedded green noise ripples the image.
  for(let j=0;j<92;j++){
    let x=rnd()*2048,y=rnd()*512,r=7+rnd()*40;
    if(j<40)y=(j%2===0?1:0)*512+(j%2===0?-1:1)*(13+44*rnd());
    for(let k=0;k<11;k++){
      let cx=x+(rnd()-.5)*r*2,cy=y+(rnd()-.5)*r*.73;
      wet.beginPath();wet.ellipse(cx,cy,r*(.2+rnd()*.6),r*(.03+rnd()*.31),rnd()*.5-.25,0,Math.PI*2);
      wet.fillStyle=k>2?'#f00000b8':'#9200008a';wet.fill();
    }
  }
  for(let j=0;j<6800;j++){
    let x=rnd()*2048,y=rnd()*512;
    rect(wet,j%2?'#21000092':'#c0000052',x,y,1+rnd()*11,1+rnd()*1.7);
  }
  const grain=ctx(256,128);
  for(let i=0;i<5600;i++)rect(grain,i%2?'#00d80085':'#00470088',rnd()*256,rnd()*128,2+rnd()*9,1+rnd()*3);
  wet.globalCompositeOperation='lighter';rect(wet,wet.createPattern(grain.canvas,'repeat'),0,0,2048,512);
  const surface=new THREE.CanvasTexture(wet.canvas);
  surface.wrapS=THREE.RepeatWrapping;
  const skyline=ctx(2048,1024);
  rect(skyline,'#85c9fc',0,0,2048,1024);
  for(let shop of shops){
    let {x,side,id}=shop;
    if(Math.abs(x)>28.01)continue;
    let w=2048/9;
    skyline.save();skyline.translate((x/7+4.5)*w,side===1?512:1024);skyline.scale(side,1);
    skyline.drawImage(bricks.canvas,-w/2,-455,w,299);
    for(let i=0;i<2;i++)for(let j=-1;j<=1;j++)skyline.drawImage(windows[i],w*j/3-24,-398+137*i,48,88);
    skyline.drawImage(signs[id],-w/2,-168,w,41);skyline.drawImage(glazing[id],-w/2,-127,w,127);
    skyline.restore();
  }
  const reflected=new THREE.CanvasTexture(skyline.canvas);reflected.colorSpace=THREE.SRGBColorSpace;
  reflected.wrapS=THREE.RepeatWrapping;
  function asphalt(shader){
    shader.uniforms.tWet={value:surface};shader.uniforms.tReflect={value:reflected};
    shader.vertexShader='varying vec3 vRoad;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoad=position;');
    shader.fragmentShader='uniform sampler2D tWet,tReflect; varying vec3 vRoad;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 eye=normalize(cameraPosition-vRoad);
      vec3 ray=vec3(-eye.x,abs(eye.y),-eye.z);
      vec2 damp=texture2D(tWet,vMapUv).rg;
      float depth=(9.2-sign(ray.z)*vRoad.z)/max(.02,abs(ray.z));
      vec3 intersection=vRoad+ray*depth;
      vec2 uvReflect=vec2(.5+intersection.x/63.,intersection.y/23.);
      uvReflect+=vec2((damp.g-.39)*.016,(damp.g-.42)*.061);
      uvReflect.y=clamp(uvReflect.y,.012,.495)+(ray.z<0.?.5:0.);
      vec3 reflection=texture2D(tReflect,uvReflect).rgb;
      reflection=mix(reflection,vec3(.173,.259,.39),smoothstep(9.,13.,intersection.y));
      float glint=pow(max(0.,dot(ray,normalize(vec3(-.63,.29,.72)))),34.);
      float edge=1.-clamp(eye.y,0.,1.);
      float pool=smoothstep(.21,.55,damp.r);
      vec3 tar=diffuseColor.rgb*mix(vec3(.84,.89,1.02),vec3(.41,.53,.69),pool);
      diffuseColor.rgb=mix(tar,reflection,(.085+.41*pool)*edge);
      diffuseColor.rgb+=vec3(1.,.71,.27)*glint*(.09+damp.r*.66+damp.g*.19);
      diffuseColor.rgb+=vec3(.23,.3,.41)*edge*max(0.,damp.g-.5)*pool;
    `);
  }
  return Object.assign(asphalt,{surface,reflected})
}

// A perforated foreground cut keeps both fighters visible near either pavement.
// Camera clipping runs only on the district, leaving particles and the fighter rigs intact.
export function streetCut(THREE,scene){
  const cut=new THREE.Vector4(0,0,0,0),aim=new THREE.Vector3();
  scene.userData.streetHidden=function(x,y,z){
    if(y<.163)return false;
    if(cut.w>0&&x>19.61&&z>1.8&&z<5.2&&y<4.7)return true;
    return (z*cut.x>4.95&&x>cut.y&&x<cut.z);
  };
  function update(camera,point,g){
    if(!camera)return;
    let {x,y,z}=camera.position;
    aim.copy(point||new THREE.Vector3());
    let lo=aim.x,hi=aim.x;
    if(g?.pair)for(let f of g.pair){
      lo=Math.min(lo,f.p.x);hi=Math.max(hi,f.p.x);
    }
    let deep=Math.abs(z),side=deep>4.88 ? Math.sign(z):0;
    let margin=3+Math.abs(x-aim.x)*.22+deep*.68;
    if((y>14&&deep<6)||(y>13&&aim.y>10.5))side=0;
    cut.set(side,Math.min(x,lo)-margin,Math.max(x,hi)+margin,x>19.24&&z>1.63&&y<8.7?1:0);
  }
  function clip(shader){
    shader.uniforms.uStreetCut={value:cut};
    shader.vertexShader='varying vec3 vStreet;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvStreet=position;');
    shader.fragmentShader='uniform vec4 uStreetCut; varying vec3 vStreet;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
      #include <clipping_planes_fragment>
      vec4 cut=uStreetCut;
      if(vStreet.y>.175 || (vStreet.y>.163&&abs(vStreet.z)>5.59)){
        if(cut.w>.5&&vStreet.x>19.61&&vStreet.z>1.8&&vStreet.z<5.2&&vStreet.y<4.7)discard;
        if(vStreet.z*cut.x>4.95 || (vStreet.y>3.18&&vStreet.z*cut.x>3.75&&vStreet.x<19.61)){
          float margin=min(vStreet.x-cut.y,cut.z-vStreet.x);
          if(margin>0.&&margin>1.3*fract(dot(floor(gl_FragCoord.xy),vec2(.5,.375))))discard;
        }
      }
    `);
  }
  return {update,clip};
}

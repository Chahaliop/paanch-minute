"use strict";
// [upper sky, middle, horizon], [stone light, shade], [plaster light, shade].
// The clock only moves while the street rises. No timer during combat.
const EVENING = [
  {name:"Last sun", sky:[0x5D7F8C,0xA9A892,0xF0BE88],stone:[0x7A6051,0x4C3A33],wall:[0xD9A673,0x6B4A3C],sun:1,shop:.096,lamps:0,strings:0},
  {name:"Sundown",sky:[0x2C5564,0x6F9592,0xE6C193],stone:[0x66605B,0x3C3B3C],wall:[0xA8957F,0x4A4744],sun:0,shop:.67,lamps:0,strings:0},
  {name:"Street lamps",sky:[0x12283A,0x2B5164,0x5E8589],stone:[0x504A49,0x2F2E33],wall:[0x8A7259,0x3A3634],sun:0,shop:1,lamps:1,strings:0},
  {name:"The lane",sky:[0x0B1826,0x14303F,0x2B4A55],stone:[0x6B4F3E,0x352B28],wall:[0xB98A5C,0x4A382F],sun:0,shop:1,lamps:.86,strings:1},
  {name:"Rooftop",sky:[0x0B1A2B,0x173449,0x3E6474],stone:[0xA67F5F,0x38302E],wall:[0x9E625B,0x442833],sun:0,shop:0,lamps:1,strings:0}
];
const windowLights={
  pmTime:{value:1}, pmTop:{value:new THREE.Vector3()}, pmMid:{value:new THREE.Vector3()}, pmLow:{value:new THREE.Vector3()},
  pmLit:{value:new THREE.Vector3()}, pmShade:{value:new THREE.Vector3()},
  pmSand:{value:new THREE.Vector3()}, pmBase:{value:new THREE.Vector3()}, pmLamps:{value:{x:1,y:0,z:0,w:0,set(x,y,z,w){this.x=x;this.y=y;this.z=z;this.w=w}}}
};
function eveningLight(f,t=0){
  f=clamp(f,1,5);t=f===5?0:t;
  const u=windowLights,a=EVENING[f-1],b=EVENING[Math.min(f,4)];
  if(u.pmTime.value===f+t&&u.pmTop.value.x>0)return;
  u.pmTime.value=f+t;
  const give=(dst,key,j)=>{
    const A=a[key][j],B=b[key][j],channel=s=>mix((A>>s)&255,(B>>s)&255,t)/255;
    dst.value.set(channel(16),channel(8),channel(0));
  };
  give(u.pmTop,"sky",0);give(u.pmMid,"sky",1);give(u.pmLow,"sky",2);
  give(u.pmLit,"stone",0);give(u.pmShade,"stone",1);
  give(u.pmSand,"wall",0);give(u.pmBase,"wall",1);
  u.pmLamps.value.set(mix(a.sun,b.sun,t),mix(a.shop,b.shop,t),mix(a.lamps,b.lamps,t),mix(a.strings,b.strings,t));
}
eveningLight(1);
const skyPaint=`
  uniform vec3 pmTop,pmMid,pmLow;
  uniform float pmTime;
  vec3 skyKey(sampler2D atlas, float x, float height){
    float a=floor(pmTime)-1., b=min(4.,a+1.);
    float h=clamp(height,0.,1.);
    float v=.006+.188*h;
    vec3 cloud=mix(texture2D(atlas,vec2(x,.8-.2*a+v)).rgb,
                   texture2D(atlas,vec2(x,.8-.2*b+v)).rgb,fract(pmTime));
    vec3 base=mix(mix(pmLow,pmMid,smoothstep(-.03,.47,h)),pmTop,smoothstep(.47,1.,h));
    return mix(sRGBTransferEOTF(vec4(base,1.)).rgb,cloud,.71);
  }`;
// Shadows are analytic in local metres. Signs, actors, pickups and HUD never
// enter the scenery shader, so an open jaw always has the same ice-blue.
function sunOn(mat,key){
  const stone=key==="road"||key==="roofstone";
  const code=stone?`
    vec2 at=pmWorld.xz;
    vec2 l=vec2(abs(at.x)-5.98,mod(at.y+11.04,6.03)-3.015);
    float pools=(1.-smoothstep(.026,1.64,dot(l,l*vec2(.132,.169))))*pmLamps.z;
    float eave=smoothstep(4.15,6.92,abs(at.x))*(.37+.38*pmLamps.y);
    float rim=smoothstep(-.055,.11,at.y+2.42-.43*at.x-.19*step(1.,at.x));
    float shade=clamp(.40+eave*.48+pmLamps.x*(.40*rim-.28),0.,1.);
    shade+=.08*pmLamps.w;
    if(pmTime>4.9){
      vec2 d=(at+vec2(4.1,.28))*vec2(.108,.128);
      shade=1.-smoothstep(.05,1.33,dot(d,d));
      pools=shade*.126;
    }
    float rough=(lum-.402)*1.476;
    if(pmTime>4.9)rough=(lum-.426)*1.56;
    vec3 rock=mix(pmShade,pmLit,clamp(shade+pools*.63,0.,1.));
    outRGB=rock*max(.16,1.+rough)+pools*vec3(.117,.068,.018)+
      smoothstep(5.04,6.98,abs(at.x))*vec3(.086,.045,.013)*pmLamps.y;
    outRGB*=mix(.19,1.,smoothstep(.065,.207,lum));
    // A lamp appears *in* the puddle at the reflected angle to the eye.
    // Distort the reflection with the same paving grain, so it stays in
    // its slab instead of gliding like a graphic stuck to the camera.
    if(pmTime < 4.92&&pmWorld.y<.48){
      float chips=src.r-src.b;
      float cool=1.-smoothstep(-.027,.217,chips);
      // Map samples are linear. Evaluate the grain in the same colour space
      // as the painted stone, or nearly every ripple clips to black.
      vec2 ripple=sRGBTransferOETF(texture2D(map,vMapUv*vec2(2.77,3.16)+vec2(.021))).rg;
      float broken=clamp(.415+1.58*(ripple.x-ripple.y)+2.42*(ripple.y-.46)+2.23*(lum-.392),.061,1.);
      float face=clamp(.41+at.y*.08,0.,1.);
      float sun=pmLamps.x,stage=1.-pmLamps.z*.68;
      vec2 mir=at+(at-cameraPosition.xz)*vec2(3.25/max(1.,cameraPosition.y));
      mir+=vec2((ripple.y-.418)*.78,(ripple.x-.485)*3.4);
      vec2 spot=vec2(abs(mir.x)-6.363,mod(mir.y+11.055,6.03)-3.015);
      float blob=dot(spot,spot*vec2(10.6,.147));
      float strip=dot(spot,spot*vec2(1.,.093));
      float glint=(.875/(1.+blob*3.26)+.248/(1.+strip*2.34))*(.32+.68*pmLamps.z);
      glint+=max(.0,src.r-src.g*1.269)*.96;
      float sky=(.036+.79*cool)*(.30+.44*broken+.133*stage);
      vec3 reflected=mix(pmMid*vec3(.85,1.,1.08),pmTop,face*.39)*(.917+.537*broken);
      vec3 dye=mix(vec3(1.06,1.021,1.0),vec3(1.135,.93,.797),sun);
      outRGB=mix(outRGB*dye,reflected,sky);
      float skyWash=(.07+.109*broken)*(.39+cool*.88)*(1.-sun);
      outRGB+=vec3(.07,.071,.079)*(.35+.56*shade)+skyWash*vec3(.78,.99,1.07);
      outRGB+=vec3(1.,.637,.304)*glint*broken*(.935+pmLamps.z*.33+.24*sun);
      // A pool of reflected gold from the shop windows and pale sky in
      // the gaps. Both are broken across the slab joints and uneven grain.
      float shop=.51/(1.+dot(spot,spot*vec2(.216,.056)));
      outRGB+=vec3(.63,.37,.108)*shop*pmLamps.y*(.15+broken*.57);
      outRGB*=mix(.438,1.042,smoothstep(.151,.358,lum));
    }`:
    key==="wall"?`
    float front=smoothstep(2.1,2.75,pmWorld.y-.16*pmWorld.x);
    float fall=smoothstep(4.41,6.33,abs(pmWorld.x));
    outRGB=mix(pmBase,pmSand,.082+.32*pmLamps.x*front+fall*.15*pmLamps.z);
    outRGB*=max(.116,1.+(lum-.284)*3.01);
    outRGB*=vec3(1.12,.941,.85);
    outRGB+=vec3(.118,.054,.009)*pow(abs(pmWorld.x/8.),3.2);
    if(pmTime>4.9)outRGB=vec3(src.r*.94,src.g*.89,src.b*.76);`:
    key==="flat"?`
    outRGB=vec3(src.r,src.g*.98,min(src.b,src.g*.99));
    if(src.r>.8)outRGB=mix(vec3(.17,.13,.10),outRGB,pmLamps.y);
    else outRGB*=.96-.15*pmLamps.z;`:`
    float lime=clamp(.52+pmWorld.x*.033+(pmWorld.y-5.)*.091,0.,1.);
    vec3 bounce=mix(pmBase*1.18,pmSand,lime);
    outRGB=src*bounce*vec3(1.62,1.86,2.05);
    float lit=pmLamps.z*smoothstep(4.24,7.13,abs(pmWorld.x))*(1.-smoothstep(2.46,5.64,pmWorld.y));
    outRGB+=vec3(.145,.08,.031)*lit*(.43+lum);
    vec2 shop=vec2((pmWorld.y-3.17)*.81,mod(pmWorld.z+11.055,6.03)-3.015);
    float lantern=1./(1.+dot(shop,shop)*1.501);
    outRGB+=vec3(1.,.49,.131)*lantern*(.11+.11*pmLamps.x+.40*pmLamps.z);
    outRGB*=smoothstep(.0,.26,lum)*.35+.663;
    if(pmWorld.z< -15.)outRGB=mix(outRGB,pmTop,.13);
    `;
  mat.customProgramCacheKey=()=>"evening-"+key;
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,windowLights);
    shader.vertexShader="varying vec3 pmWorld;\n"+shader.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\npmWorld=(modelMatrix*vec4(transformed,1.)).xyz;");
    shader.fragmentShader="varying vec3 pmWorld;uniform vec3 pmLit,pmShade,pmSand,pmBase,pmTop,pmMid;uniform vec4 pmLamps;uniform float pmTime;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",
      "#include <opaque_fragment>\nvec3 src=sRGBTransferOETF(gl_FragColor).rgb, outRGB;float lum=dot(src,vec3(.3,.57,.13));\n"+code+"\ngl_FragColor.rgb=sRGBTransferEOTF(vec4(clamp(outRGB,0.,1.),1.)).rgb;\n");
  };
  return mat;
}
// Each pair of stalls shares a pool of tungsten light. The festival strings
// are scenery for floor 4, still reserved. No new fight is inserted here.

// Gel the existing rooftop backdrops once as the cels are cached. This leaves
// warm skin, hands, kick poses and food alone. It is never part of the RAF loop.
function moonlit(c,key,w,h){
  const home=key==="home", clock=EVENING[4].sky;
  const at=(i,k)=>(clock[i]>>k)&255;
  const sx=home?Math.floor(w*.774):0, sy=0, width=home?Math.ceil(w*.152):w;
  const height=home?Math.ceil(.86*h):h;
  const img=c.getImageData(sx,sy,width,height),data=img.data;
  const low=[at(0,16),at(0,8),at(0,0)],high=[at(2,16),at(2,8),at(2,0)];
  for(let i=0;i<data.length;i+=4){
    const r=data[i],g=data[i+1],b=data[i+2];
    if(b<=g||b<=r*.8||g>=214)continue;
    const weight=Math.min(1,(b-g)*.139,(b-.8*r)*.083);
    const l=r*.254+g*.562+b*.184;
    const t=Math.max(0,(l-29)*.0123),m=Math.min(1,l*.036);
    const amount=home?.70:1;
    data[i]=r+weight*(amount*(m*low[0]+t*(high[0]-low[0]))-r);
    data[i+1]=g+weight*(amount*(m*low[1]+t*(high[1]-low[1]))-g);
    data[i+2]=b+weight*(amount*(m*low[2]+t*(high[2]-low[2]))-b);
  }
  c.putImageData(img,sx,sy);
}
function lampHalo(s,x,y,z,span){
  if(!s.geom.halo){
    s.geom.halo=()=>new THREE.PlaneGeometry(1,1);
    const q=document.createElement("canvas");q.width=q.height=96;
    const c=q.getContext("2d"),g=c.createRadialGradient(48,48,0,48,48,48);
    for(const [t,v] of [[0,1],[.18,.72],[.32,.37],[.55,.14],[.79,.05],[1,0]])g.addColorStop(t,"rgba(255,255,255,"+v+")");
    c.fillStyle=g;c.fillRect(0,0,96,96);
    s.trans[.438]=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.438,map:new THREE.CanvasTexture(q)});
  }
  s.form("halo",x,y,z+.088,span,span,1,0xffb03b,0,0,0,.438);
}
function lampsOn(s,floor,view){
  const lamps=windowLights.pmLamps.value;
  const on=lamps.z;
  // Keep the bulbs, shade and cable clear of the face, including a loss
  // close-up and portrait crops that see more sky than the landscape lens.
  const eye=view.project(1.42,4.95,-10.92);
  const pad=Math.max(9,Math.abs(eye.y-view.project(1.42,5.58,-10.92).y));
  const covers=(x,y,z)=>{
    const pos=view.project(x,y,z);
    return Math.abs(eye.x-pos.x)<pad*1.52&&Math.abs(eye.y-pos.y)<pad*1.45;
  };
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const z=-8.04+i*6.03,x=side*6.363;
    if(covers(x,3.39,z))continue;
    s.rod(side*7.33,3.96,z,x,3.98,z,.049,0x291c16);
    s.rod(x,3.98,z,x,3.38,z,.031,0x291c16);
    s.form("cone",x,3.33,z,.49,.198,.49,0x332720);
    s.ball(x,3.226,z,.182,.214,.182,on>.29?0xffefbc:0x987e5d);
    if(on>.04)lampHalo(s,x,3.23,z,1.25*on+.35);
  }
  if(lamps.w>.01){
    for(const z of [-9,-3.6]){
      let last=null,high=view.portrait?7.38:z< -6?6.68:6.16;
      const drop=z< -6?.756:.845;
      for(let j=0;j<6;j++){
        if(view.project(1.42,high-drop-.3,z).y<eye.y-pad*1.33)break;
        high+=.48;
      }
      for(let i=0;i<=24;i++){
        const t=i/24,x=(t-.5)*14.26,y=high-4*t*(1-t)*drop;
        if(last)s.rod(last[0],last[1],z,x,y,z,.022,0x261f1a);
        last=[x,y];
        if(i%2&&!covers(x,y-.18,z)){
          s.cyl(x,y-.055,z,.054,.13,.054,0x31251a);
          s.ball(x,y-.181,z,.153,.174,.153,0xffedb0);
          lampHalo(s,x,y-.166,z,.987);
        }
      }
    }
  }
}

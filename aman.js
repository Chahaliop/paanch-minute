"use strict";
// Measurements from the supplied move sheets. The figure is articulated
// in metres, with hands in chest space and boots in the platform frame.
const FIGHT_POSES={"poses":{"stand":{"h":[0,1.15,0],"c":[-0.07,0.1,0],"n":[-0.06,0.16],"L":[-0.36,0.1,-0.34],"R":[0.38,0.02,-0.16],"l":[-0.27,0,-0.16,0],"r":[0.29,0,0.16,-0.1],"k":0.34},"crouch":{"h":[0,0.74,0.08],"c":[-0.74,0,0],"n":[0,0.62],"L":[-0.5,0.1,0.44],"R":[0.5,0.1,0.44],"l":[-0.26,0,-0.05,0],"r":[0.26,0,0.12,-0.12],"k":0.7},"push":{"h":[0,1.27,-0.1],"c":[-0.06,0,0],"n":[0,0.1],"L":[-0.4,0.8,-0.42],"R":[0.4,0.8,-0.42],"l":[-0.15,0,0.12,-1],"r":[0.15,0,0.2,-1.1],"k":0.2},"rise":{"h":[0,1.2,0],"c":[-0.1,-0.22,0],"n":[0.12,0.02],"L":[-0.44,0.92,-0.28],"R":[0.52,0.12,0.3],"l":[-0.13,0.1,0.4,-1.15],"r":[0.14,0.56,-0.4,-0.45],"k":0.16},"top":{"h":[0,1.16,0],"c":[-0.24,0.1,0],"n":[-0.06,0.4],"L":[-0.66,0.52,-0.06],"R":[0.66,0.56,0.02],"l":[-0.17,0.62,-0.2,-0.7],"r":[0.17,0.52,0.1,-0.95],"k":0.42},"fall":{"h":[0,1.18,0],"c":[-0.2,0.1,0],"n":[-0.05,0.55],"L":[-0.56,0.8,0.06],"R":[0.58,0.76,0.1],"l":[-0.18,0.1,-0.26,-0.35],"r":[0.18,0.28,0.24,-0.85],"k":0.3},"toes":{"h":[0,1.1,0],"c":[-0.26,0.05,0],"n":[0,0.5],"L":[-0.62,0.58,0.02],"R":[0.6,0.4,-0.06],"l":[-0.24,0,-0.2,-0.35],"r":[0.24,0,0.16,-0.8],"k":0.36},"knees":{"h":[0,0.5,0.08],"c":[-1.08,-0.12,0],"n":[0.05,0.98],"L":[-0.62,0.34,0.36],"R":[0.3,0.05,-0.56],"s":1,"l":[-0.33,0,-0.3,0],"r":[0.27,0,0.34,-1],"k":0.78},"up":{"h":[0,0.88,0.02],"c":[-0.46,-0.04,0],"n":[0,0.52],"L":[-0.5,0.1,-0.1],"R":[0.46,0.04,-0.12],"l":[-0.31,0,-0.24,0],"r":[0.28,0,0.26,-0.55],"k":0.5},"coil":{"h":[0,1.16,0.06],"c":[0.34,0.98,0.1],"n":[-0.8,-0.02],"L":[-0.34,0.52,-0.58],"R":[0.42,0.98,0.2],"l":[-0.15,0.58,-0.36,-0.55],"r":[0.16,0.46,0.26,-1.1],"k":0.34},"dive":{"h":[0,1.12,0],"c":[-0.62,-0.34,0],"n":[0.24,0.66],"L":[-0.6,0.4,0.42],"R":[0.2,0.62,-0.62],"l":[-0.14,0.32,0.4,-1.3],"r":[0.16,0.66,0.3,-1.45],"k":0.22,"f":-1.22},"hit":{"h":[0,0.47,0.06],"c":[-1.16,-0.46,0.06],"n":[0.34,0.92],"L":[-0.66,0.5,0.3],"R":[0.12,0.05,-0.62],"s":1,"l":[-0.38,0,-0.3,0],"r":[0.25,0,0.46,-1.05],"k":0.82},"hold":{"h":[0,0.44,0.05],"c":[-1.2,-0.52,0.08],"n":[0.38,1.04],"L":[-0.68,0.46,0.26],"R":[0.12,0.05,-0.62],"s":1,"l":[-0.39,0,-0.31,0],"r":[0.25,0,0.48,-1.05],"k":0.84},"load":{"h":[0.1,0.86,0.3],"c":[0.14,1.12,-0.1],"n":[-0.98,0.1],"L":[-0.3,0.44,-0.6],"R":[0.62,0.26,0.4],"l":[-0.24,0,-0.52,0.16],"r":[0.36,0,0.4,0],"k":0.66},"tight":{"h":[0.13,0.78,0.36],"c":[0.2,1.3,-0.13],"n":[-1.12,0.12],"L":[-0.28,0.46,-0.6],"R":[0.62,0.18,0.44],"l":[-0.24,0,-0.54,0.24],"r":[0.37,0,0.42,0],"k":0.74},"stride":{"h":[0,0.98,-0.22],"c":[-0.18,0.86,0],"n":[-0.74,0.2],"L":[-0.44,0.36,-0.48],"R":[0.6,0.4,0.34],"l":[-0.22,0.26,-0.66,0.22],"r":[0.3,0,0.52,-0.75],"k":0.4},"blow":{"h":[-0.04,0.84,-0.24],"c":[-0.44,-0.62,0.05],"n":[0.46,0.34],"L":[-0.62,0.18,0.3],"R":[0.18,0.56,-0.66],"l":[-0.3,0,-0.64,0],"r":[0.24,0,0.7,-0.95],"k":0.52},"through":{"h":[-0.06,0.74,-0.3],"c":[-0.72,-1.02,0.1],"n":[0.72,0.5],"L":[-0.62,0.22,0.34],"R":[-0.12,0.3,-0.66],"l":[-0.32,0,-0.62,0],"r":[0.2,0,0.66,-1.05],"k":0.58},"wallA":{"h":[0,1.02,0],"c":[-0.42,-0.18,0],"n":[0.05,-0.3],"L":[-0.42,0.52,-0.42],"R":[0.52,0.02,0.34],"l":[-0.15,0.52,-0.3,0.25],"r":[0.15,0,0.1,0.35],"k":0.3,"f":0.78},"wallB":{"h":[0,1.02,0],"c":[-0.42,0.18,0],"n":[-0.05,-0.3],"L":[-0.52,0.02,0.34],"R":[0.42,0.52,-0.42],"l":[-0.15,0,0.1,0.35],"r":[0.15,0.52,-0.3,0.25],"k":0.3,"f":0.86},"kick":{"h":[0,0.78,0.02],"c":[-0.5,0.1,0],"n":[0,-0.2],"L":[-0.54,0.1,0.4],"R":[0.54,0.1,0.4],"l":[-0.2,0,0.06,0.45],"r":[0.2,0.06,-0.02,0.45],"k":0.62,"f":0.95},"arch":{"h":[0,1.2,0],"c":[0.3,0.3,0],"n":[-0.2,-0.1],"L":[-0.56,0.86,0.06],"R":[0.5,0.98,0.14],"l":[-0.15,0.24,0.42,-1.1],"r":[0.15,0.52,0.16,-1.1],"k":0.24}},"clocks":{"jump":[[0,"stand"],[0.08,"crouch","o"],[0.12,"push","i"],[0.22,"rise","o"],[0.3,"rise"],[0.45,"top","s"],[0.52,"top"],[0.66,"fall","s"],[0.755,"toes","s"],[0.83,"knees","o"],[0.89,"knees"],[1.02,"up","s"],[1.15,"stand","s"]],"smash":[[0,"top"],[0.13,"coil","o"],[0.18,"coil"],[0.23,"dive","o"],[0.32,"dive"],[0.35,"hit","i"],[0.45,"hit"],[0.53,"hold","o"],[0.66,"hold"],[0.82,"up","s"],[0.97,"stand","s"]],"big":[[0,"stand"],[0.08,"crouch","o"],[0.12,"push","i"],[0.2,"rise","o"],[0.32,"wallA","s"],[0.43,"wallB","s"],[0.53,"kick","o"],[0.57,"kick"],[0.66,"arch","o"],[0.8,"arch"],[0.98,"top","s"],[1.13,"coil","o"],[1.2,"coil"],[1.25,"dive","o"],[1.37,"dive"]],"hammer":[[0,"stand"],[0.14,"load","o"],[0.55,"tight","s"],[0.6,"tight"],[0.68,"stride","s"],[0.76,"blow","i"],[0.86,"blow"],[0.96,"through","o"],[1.08,"through"],[1.24,"up","s"],[1.38,"stand","s"]]}};
function motionPose(g){
  const a=g.airMove,b=g.p.attack,p=g.p,l=g.landing;
  if(g.visitor||g.finisher||g.phase!=='play'||p.dashLeft>0||g.action)return;
  let track,time;
  if(b?.smash){
    track='smash';time=b.contact?.45+(b.age-b.cfg.contact):.35*b.age/b.cfg.contact;
  }else if(b?.held){
    track='hammer';time=.6+b.age;
  }else if(b)return;
  else if(a){
    if(a.kind==='high'){
      if(a.age>.98){track='jump';time=.51+Math.min(1,(a.age-.98)/.59)*.245}
      else {track='big';time=.20+a.age*.796}
    }else {track='jump';time=a.kind==='leap'?.12+.635*a.age/.50:a.age}
  }else if(g.charging){
    track='hammer';time=Math.min(.6,.05+g.reelTime-g.handAt-MOVES.wind);
  }else if(l&&g.heroTime-l.at<.395&&p.pose!=='run'){
    track='jump';time=.755+g.heroTime-l.at;
  }else if(g.runFast&&p.pose==='run'){
    const w=p.walk/3.5,leg=side=>{
      const t=(w+(side>0?.5:0))%1,u=Math.max(0,(t-.31)/.69),lift=Math.sin(PI*u);
      return [side*.172,.51*lift*lift,t<.31?3.5*(t-.155):.5425*Math.cos(PI*u)+.18*Math.sin(TAU*u),-1.04*lift];
    };
    const L=leg(-1),R=leg(1),s=Math.cos(TAU*(w+.095));
    const arm=n=>[n*.32,.30-.26*s*n,-.14+.46*s*n];
    return {h:[0,1.045+.075*ramp(Math.min(L[1],R[1]),0,.079),.04],c:[-.40,.24*s,.04*s],n:[-.16*s,.28],L:arm(-1),R:arm(1),l:L,r:R,k:.19,f:0,s:0};
  }else return;
  const list=FIGHT_POSES.clocks[track],poses=FIGHT_POSES.poses;
  let i=1;while(i<list.length-1&&list[i][0]<time)i++;
  const [t0,key]=list[i-1],[t1,dest,mode]=list[i],A=poses[key],B=poses[dest];
  const u=clamp((time-t0)/(t1-t0),0,1),w=mode==='o'?1-(1-u)**2.6:mode==='i'?u**2.1:u*u*(3-2*u);
  const q={};for(const k of ['h','c','n','L','R','l','r'])q[k]=A[k].map((v,j)=>mix(v,B[k][j],w));
  for(const k of ['f','s','k'])q[k]=mix(A[k]||0,B[k]||0,w);
  if(a?.kind==='leap')q.c[2]+=.31*Math.sin(PI*a.age/.5)*a.dx;
  return q;
}
function drawMove(actor,q,g,state,target){
  const r=actor.rig,m=actor.draw(g,{...state,pose:'idle'}),b=g.p.attack;
  const [x,y,z]=q.h,[tilt,turn,bank]=q.c,flip=q.f;
  r.pose(0,-1,state.x,state.y+y-y*Math.cos(flip),state.z-y*Math.sin(flip),state.yaw,flip,0);
  // Rotate around the moving belt without dragging his feet across the yard.
  const pivot=V3(x,y,z).applyMatrix4(r.bones[0]),base=r.bones[0].elements;
  const dst=V3(x,y,z).applyAxisAngle(V3(0,1,0),state.yaw).add(V3(state.x,state.y,state.z));
  base[12]+=dst.x-pivot.x;base[13]+=dst.y-pivot.y;base[14]+=dst.z-pivot.z;
  r.pose(1,0,x,y,z,turn,tilt,bank);r.pose(2,1,0,.731,-.019,q.n[0],q.n[1],-.15*bank,.68);
  r.pose(3,2,0,.012*Math.sin(g.heroTime*18),0,.03,-.04,.06*bank);
  for(let j=0;j<3;j++)r.pose(37+j,3,0,0,0,0,.051*Math.sin(g.heroTime*17+j),0);
  r.pose(4,1,0,0,0,0,.045*Math.sin(g.heroTime*14),0);
  r.pose(42,0,x,y-.069,z,turn*.46,tilt*.167,bank*.176,.788,.734,.801);r.pose(5,1,0,.052,0);
  m.head.set(0,.051,.009).applyMatrix4(r.bones[2]);m.waist.setFromMatrixPosition(r.bones[5]);
  m.nose.set(0,-.04,-.178).applyMatrix4(r.bones[2]);m.eye.set(.054,.016,-.144).applyMatrix4(r.bones[2]);
  const inv=new THREE.Matrix4().copy(r.bones[1]).invert();
  for(const side of [-1,1]){
    const [fx,fy,fz,heel]=side<0?q.l:q.r;
    actor.leg(side,fx,fy,fz,-side*.09,heel,0,x,y,z,q.k,0);
    const grip=V3(...(side<0?q.L:q.R));
    if(side>0&&q.s){
      const low=grip.clone().applyMatrix4(r.bones[0]);low.y=Math.max(.07,low.y);
      grip.lerp(low.applyMatrix4(inv),q.s);
    }
    if(side>0&&target&&b?.inReach&&!b.stone){
      const weight=ramp(b.age,b.cfg.contact-.083,b.cfg.contact)*(1-ramp(b.age-b.cfg.contact,.045,.19));
      const s=V3(.198,.42,.005),v=target.clone().applyMatrix4(inv).sub(s);
      if(v.length()>.79)v.setLength(.79);
      grip.lerp(v.add(s),weight);
    }
    const elbow=grip.y>.58?-.45:.55;
    actor.arm(side,grip.x,grip.y,grip.z,.65*side,-.8,elbow,.17*side);
  }
  return m;
}



// Aman's fight rig. The old street puppet and its poses are untouched.
// The animator supplies absolute pose time, travel and facing. This file
// draws the contact poses and reports grip locations to the rope painter.
const Aman=(()=>{
  const sin=Math.sin,cos=Math.cos,pi=Math.PI,tau=2*pi;
  const sat=x=>Math.max(0,Math.min(1,x));
  const ease=x=>{x=sat(x);return x*x*(3-2*x)};
  const step=(a,b,t)=>ease((t-a)/(b-a));
  const peak=(u,a,b,c)=>step(a,b,u)*(1-step(b,c,u));
  const durations={idle:1,run:1,hold:1.5,throw:.33,dodge:.22,hurt:.4,pull:.7,rise:1.1,land:.5,shoe:.9};
  const sides=[-1,1],origin=V3(),up=V3(0,1,0);
  let art,soles;
  const PANTS=0x2c2a2e,DEEP=0x1a191b;
  const light=0xdb6234,shadow=0x8a381d,seam=0x582220,trap=0x1b171b;
  function coat(d){
    d.on(1);
    // A gathered waist below a wide yoke. The two faces of the shirt
    // get separate folds because the audience sees him in reverse on pull.
    d.loft([[-.086,.217,.153],[.002,.219,.157], [.056,.236,.171],
      [.097,.223,.162],[.173,.236,.171],[.294,.26,.167],[.365,.273,.168],
      [.443,.292,.173],[.494,.29,.168],[.526,.269,.159],[.552,.219,.134],
      [.577,.169,.111],[.591,.119,.086]],light,shadow,.84,26,
      (i,a)=>1+.017*cos(a*5+i*.32)+.008*sin(7*a-i*.44));
    // Stand collar with separate folded edges, following the base of the neck.
    d.loft([[.537,.169,.125],[.573,.153,.129],[.609,.122,.111],
      [.632,.11,.102],[.648,.1,.083]],0xad401d,0x722419,.71,20);
    d.loft([[.609,.089,.084],[.632,.086,.082],[.684,.078,.075,0,-.01],
      [.749,.077,.079,0,-.011],[.864,.079,.074,0,-.024]],SKIN,REDSKIN,.45,19);
    d.tube([[-.231,.504,.112,.002],[-.151,.505,.159,.004],
      [.001,.505,.179,.003],[.137,.505,.15,.004],[.245,.496,.107,.001]],seam,seam,0,5);
    d.tube([[-.139,.58,.074,.002],[-.086,.57,.116,.004],
      [.007,.568,.134,.005],[.116,.573,.098,.004],[.137,.581,.077,.002]],seam,seam,0,5);
    d.patch([[-.191,.022,.106],[-.078,.044,.167],[.112,.063,.157],[-.073,.072,.168]],shadow);
    d.patch([[-.174,.076,.126],[-.123,.103,.14],[.044,.141,.189],[-.047,.113,.184]],0x962f17);
    // Long diagonal pull between the far shoulder and the opposite hip.
    const ribbon=(path,c)=>{
      for(let j=1;j<path.length;j++){
        const pt=(k,s)=>[path[k][0]+s*path[k][3],path[k][1],path[k][2]];
        d.patch([pt(j-1,0),pt(j,0),pt(j,1),pt(j-1,1)],c);
      }
    };
    ribbon([[-.174,.078,.129,.016],[-.084,.114,.171,.054],
      [.01,.166,.185,.045],[.077,.225,.177,.038],[.131,.293,.152,.025],
      [.191,.403,.134,.002]],0x853019);
    ribbon([[.079,.089,.17,-.017],[.155,.163,.145,-.047],
      [.183,.261,.131,-.031],[.215,.444,.125,-.001]],shadow);
    ribbon([[-.199,.472,.117,.001],[-.196,.334,.126,.038],
      [-.165,.253,.139,.02],[-.109,.199,.155,.001]],0x933619);
    ribbon([[-.199,.042,.088,.012],[-.106,.087,.168,.076],
      [-.024,.114,.18,.086],[.046,.176,.179,.047],[.098,.244,.165,.004]],0x712517);
    for(const s of sides){
      const r=(x,y,z,w)=>[s*x,y,z,w];
      d.tube([r(.225,.541,.095,.002),r(.221,.462,.123,.0035),r(.221,.366,.115,.003),
        r(.195,.301,.122,.001)],seam,seam,0,5);
    }
    d.on(4);
    d.loft([[-.169,.269,.209,.002,.002,.007,-.012],[-.151,.271,.215,0,.002,.007,-.013],
      [-.109,.251,.183],[-.046,.235,.172],[-.012,.258,.184],
      [.036,.243,.176],[.087,.217,.158]],light,shadow,.77,24,
      (i,a)=>1+.019*sin(a*4+.17*i)+.018*cos(5*a));
    d.patch([[-.179,.012,.153],[.131,.045,.147],[.024,.011,.195],[-.101,-.013,.18]],0x852819);
    d.tube([[-.22,-.163,.142,.002],[-.142,-.175,.188,.004],[-.03,-.184,.213,.003],
      [.07,-.181,.205,.003],[.17,-.171,.174,.002],[.236,-.154,.108,.001]],seam,seam,.12,5);
    d.patch([[.124,-.079,.188],[.192,-.148,.155],[.081,-.106,.199]],0x8b2a17);
    // A wide rolled hem. The inside edge remains beneath the back of the
    // shirt. Only its far edge turns up as the air follows the rope.
    for(const s of sides){
      d.on(s<0?6:7);
      const sections=[[0,.021,.002,.071,.022],[.084,.018,.028,.088,.041],
        [.157,.005,.036,.094,.056],[.233,-.006,.021,.092,.061],
        [.317,-.018,.013,.074,.064],[.384,-.024,-.004,.047,.054],
        [.424,-.044,-.023,.022,.028],[.471,-.075,-.067,.004,.005]];
      const at=(i,a,r=0)=>{
        const [x,y,z,w,h]=sections[i];
        return [s*x,y+(w+r)*sin(a)-.031*cos(a),z+(h+r)*cos(a)];
      };
      d.rings(sections.map((v,k)=>(j,n)=>at(k,-s*j*tau/n)),light,shadow,.67,16);
      for(let i=1;i<6;i++)d.patch([at(i,.114,.002),at(i+1,-.029,.002),
        at(i+1,-.557,.002),at(i,-.47,.002)],0x9f351b);
      d.tube(sections.map((v,k)=>at(k,-1.18,.003).concat(k===7?.0003:.0024)),seam,seam,0,5);
    }
  }
  function head(d){
    d.on(2);
    d.loft([[-.143,.034,.048,0,-.074],[-.128,.073,.083,0,-.05],
      [-.105,.098,.105,0,-.04],[-.069,.121,.118,0,-.023],
      [-.043,.138,.131,0,-.014],[-.014,.144,.139,0,-.006],
      [.02,.143,.137,0,.001],[.063,.149,.138],[.121,.144,.137,0,.007],
      [.155,.119,.118,0,.011],[.187,.075,.092,0,.012]],SKIN,0xa95639,.87,24);
    // Side profile is held for a fraction of a second in the slow dodge.
    // The brow, nose bridge and chin must all read on that single exposure.
    d.tube([[0,.041,-.129,.011],[0,.017,-.134,.015],[0,-.021,-.147,.017],
      [0,-.04,-.168,.011],[0,-.048,-.149,.015]],0xe7925a,0xb9613d,.26,9);
    d.patch([[-.023,-.051,-.143],[.002,-.05,-.171],[.036,-.047,-.139]],0xae4d30);
    d.tube([[-.04,-.083,-.137,.001],[-.021,-.08,-.143,.003],[0,-.078,-.146,.0023],
      [.027,-.079,-.142,.0027],[.045,-.081,-.137,.001]],0x692d25,0x5c2925,0,5);
    d.tube([[-.02,-.094,-.141,.001],[0,-.092,-.145,.0028],[.021,-.094,-.14,.001]],0xd47953,0xb65d39,0,4);
    for(const s of sides){
      d.egg(s*.143,-.011,.012,.029,.053,.028,SKIN,REDSKIN,.55,10,7);
      d.egg(s*.154,-.009,.029,.011,.029,.009,0xc16a47,0x98422c,.24,9,6);
      d.tube([[s*.154,.011,.001,.002],[s*.165,-.002,-.009,.004],[s*.165,-.021,.007,.002]],0x8e412c,0x8e412c,0,4);
      const f=(x,y,z)=>[x*s,y,z];
      const eye=[f(.019,.015,-.142),f(.043,.026,-.141),f(.077,.025,-.123),
        f(.099,.024,-.105),f(.081,.009,-.12),f(.056,.004,-.136),f(.031,.007,-.144)];
      d.patch(eye,0xffe6cb);
      d.egg(s*.061,.015,-.136,.013,.013,.008,0x442621,0x25171a,.21,13,8);
      d.egg(s*.064,.016,-.141,.006,.009,.004,0x1c1719,0x1b1517,0,9,5);
      d.egg(s*.066,.019,-.145,.003,.003,.002,Paper,Paper,0,6,4);
      d.tube([f(.017,.014,-.146).concat(.0015),f(.045,.027,-.146).concat(.004),
        f(.077,.029,-.131).concat(.0045),f(.106,.027,-.106).concat(.002)],0x37191a,0x37191a,0,6);
      d.tube([f(.013,.033,-.148).concat(.001),f(.052,.049,-.14).concat(.008),
        f(.087,.059,-.121).concat(.009),f(.115,.055,-.092).concat(.002)],trap,trap,0,6,.68);
      d.patch([f(.101,.007,-.104),f(.074,-.019,-.129),f(.095,-.007,-.113)],0xc76740);
    }
    // The root is still in the scalp when the individual curls lag behind.
    const black=0x1d1c22,deep=0x111218;
    d.on(3);
    d.egg(0,.102,.036,.166,.127,.155,black,deep,.75,25,13);
    d.egg(0,.012,.074,.143,.094,.101,black,deep,.57,19,10);
    const lock=(bone,root,bend,end,w,col=black,gilt=false)=>{
      d.on(bone);const path=[];
      for(let i=0;i<6;i++){
        const u=i/5,k=1-u,p=(a)=>k*k*root[a]+2*u*k*bend[a]+u*u*end[a];
        path.push([p(0),p(1),p(2),Math.max(.001,w*(1-u*u)*(.85+.25*sin(pi*u)))]);
      }
      d.tube(path,col,deep,.48,7,.65);
      if(gilt)d.tube(path.map(([x,y,z,r],k)=>[x-.32*r,y+.45*r,z+.55*r,k===0||k===5?.0006:.00196]),
         0x625554,0x413a3d,.0,4,.66);
    };
    for(const s of sides){
      for(let i=0;i<5;i++){
        const t=i/4;
        lock(i<2?37:38,[s*.057,.166-.094*t,.073],[s*(.186+.023*sin(i)),.198-.149*t,.134],
          [s*(.205+.018*cos(i)),.117-.156*t+.025*sin(i*2.1),.045+.033*t],.041-.007*t,
          i%3===0?0x27242a:black,i%2===0);
      }
      lock(3,[s*.115,.114,-.047],[s*.155,.067,-.051],[s*.126,-.036,-.055],.034);
      lock(3,[s*.131,.066,.014],[s*.166,.006,.018],[s*.142,-.049,-.013],.031);
      lock(37,[s*.053,.157,.046],[s*.133,.229,.092],[s*.201,.204+.035*s,.114],.027,0x28252b);
    }
    for(let i=0;i<10;i++){
      const t=(i-4.5)/4.5,side=t<0?-1:1;
      lock(39,[.087*t,.073,.109],[.151*t,.025,.191-.034*t*t],
        [.137*t+.009*sin(i*1.37),-.09+.019*Math.abs(t)+.023*sin(i*1.9),.086+.029*cos(i*3)],
        .024+.006*cos(i),i%4===0?0x242228:black,i%3===1);
      lock(i%2?37:38,[.072*t,.154,.104],[.14*t+.023,.14,.197],
        [.158*t-.025*side,.012+.016*sin(i*3),.164-.052*t*t],.031+.005*sin(i),i%3?black:0x28252b,i%4===2);
    }
    for(let i=0;i<8;i++){
      const t=(i-3.5)/3.5;
      lock(i%3?3:37,[.095*t,.158,-.062],[.13*t-.033,.111,-.175+.055*t*t],
        [.156*t+.022,.037+.032*sin(i*2.83)+.025*t*t,-.166+.061*t*t],.026+.004*cos(i));
    }
    lock(37,[-.048,.158,.046],[-.088,.265,.052],[-.011,.27,.077],.035,0x252329,true);
    lock(38,[.037,.164,.096],[.111,.257,.076],[.077,.267,.086],.027,black,true);
    lock(38,[-.031,.159,.059],[.03,.217,.137],[.148,.24,.125],.032);
    lock(37,[.042,.182,.011],[-.026,.27,.013],[-.071,.224,.083],.028,0x28252b);
    lock(39,[.031,.056,.12],[.186,.128,.177],[.201,.078,.163],.022);
  }
  // Reuse the original joint ids and the rolled sleeves. Keep this
  // version's footwear local to the duel and the tower opening.
  class FightDrawing extends Drawing{
    patch(v,c){
      // The old street cels used short triangular scrunch marks. Only
      // the longer, surface-following strokes below belong on this rig.
      if(this.limbs&&[10,11,13,16,17,19].includes(this.j))return;
      super.patch(v,c);
    }
    part(v,i,c,s,w){
      if(this.limbs&&[12,15,18,21,40,41].includes(this.j))return;
      // Keep the original hand, foot and hit targets. Shape each piece
      // in its rest frame so lengths and rotations remain independent.
      const j=this.j;
      if(j===1)v=v.map(([x,y,z])=>[x*.776,Math.max(y*.89,-.046),z*.824]);
      else if(j===4)v=v.map(([x,y,z])=>[x*.754,.025+y*.424,z*.773]);
      else if(j===6||j===7)v=v.map(([x,y,z])=>[x*.84,y*.832,z*.876]);
      else if(j===12||j===18)v=v.map(([x,y,z])=>[x*.76,y*.811,z*.788]);
      else if(j===13||j===19){
        if(c===0xd56333)c=0xc35429;
        if(c===CUFF)c=light;
        if(s===BURNT)s=shadow;
      }
      else if(j===10||j===11||j===16||j===17){
        const tint=h=>h===0x382e37||h===PANTS?PANTS:(h===0x231e28?DEEP:0x19181a);
        if(this.limbs){c=tint(c);s=tint(s)}w*=.83;
      }
      super.part(v,i,c,s,w);
    }
    loft(rows,c,s,w,n,p){
      if(this.limbs&&[10,11,13,14,16,17,19,20].includes(this.j))n=Math.max(23,n||0);
      super.loft(rows,c,s,w,n,p);
    }
  }
  function trainers(d,s){
    d.on(s<0?12:18);
    // Dark tread and worn layered rubber. The left sole turns towards
    // the camera for a few exposures when he throws his weight sideways.
    const brown=0x474345,ink=0x282629,cream=0xe4dac5,stitch=0xd5cfc0;
    const sole=[[.011,.107,.204,0,-.052],[.016,.117,.219,0,-.056],
      [.027,.121,.222,0,-.056],[.032,.122,.224,0,-.056]];
    d.loft(sole,brown,ink,.59,32);
    for(let i=-4;i<=4;i++){
      const z=-.052+i*.041,w=.096*Math.sqrt(1-(i*.209)**2);
      d.tube([[-w,.01,z,.003],[-w*.53,.009,z+.013,.005],[0,.009,z,.006],
        [w*.53,.009,z+.013,.005],[w,.01,z,.003]],0x76605a,0x483534,0,5,.59);
    }
    d.loft([[.026,.122,.222,0,-.056],[.031,.125,.224,0,-.056],
      [.058,.124,.224,0,-.056],[.073,.121,.218,0,-.052],[.079,.116,.211,0,-.051]],
      cream,0xb09d88,.67,32);
    d.loft([[.039,.1254,.225,0,-.056],[.043,.1254,.225,0,-.056]],0x987d67,0x675450,0,32);
    d.loft([[.067,.123,.223,0,-.055],[.074,.122,.221,0,-.055]],brown,ink,.21,32);
    // All small seams follow the same measured sections as the canvas.
    const rows=[[.071,.12,.216,0,-.053],[.091,.119,.211,0,-.048],
      [.112,.116,.198,0,-.038],[.133,.113,.171,0,-.015],
      [.153,.111,.148,0,.005],[.174,.111,.127,0,.019],
      [.19,.105,.117,0,.021],[.21,.101,.104,0,.017],[.223,.094,.101,0,.013]];
    d.loft(rows,0x8c8c8a,0x58575a,.87,30);
    const on=(i,a,h=.001)=>{
      const k=Math.floor(i),row=rows[k],next=rows[Math.min(rows.length-1,k+1)];
      const get=n=>mix(row[n],next[n],i-k);
      return [(get(1)+h)*sin(a),get(0),get(4)+(get(2)+h)*cos(a)];
    };
    function panel(y1,y2,start,end,steps,c,h){
      const edge=(a,b,k)=>mix(a,b,k/steps);
      for(let k=0;k<steps;k++){
        const a=edge(start,end,k),b=edge(start,end,k+1);
        d.patch([on(y1,a,h),on(y1,b,h),on(y2,b,h),on(y2,a,h)],c);
      }
    }
    // Tonal heel panels wrap around the shoe above the pale rubber.
    for(let i=0;i<4;i++){
      panel(i,i+1,-1.39,1.39,18,0x737373,.002);
      panel(i,i+1,-.89,.89,12,0x848481,.0034);
    }
    for(let i=4;i<7;i++)panel(i,i+1,-1.49,1.49,20,0x656568,.0031);
    for(const side of sides){
      const trim=[on(.3,1.38*side,.0036),on(1.45,1.13*side,.004),
        on(2.39,.99*side,.004),on(3.82,.69*side,.005)];
      d.tube(trim.map((p,k)=>p.concat(k===3?.0017:.0029)),cream,0x907266,.16,5);
      for(let i=0;i<4;i++){
        const a=.231+i*.197;
        d.tube([on(3.56,side*a,.0048).concat(.0014),
          on(3.53,side*(a+.113),.0048).concat(.0012)],stitch,stitch,0,4);
      }
      d.tube([on(1.1,side*.87,.004).concat(.0018),on(2.7,side*.743,.0045).concat(.0018),
        on(3.9,side*.533,.005).concat(.001)],0x3b2b30,0x3b2b30,0,4);
    }
    for(let k=0;k<16;k++){
      const a=-1.08+k*.14;
      d.tube([[.1248*sin(a),.057,-.056+.225*cos(a),.0013],
        [.1248*sin(a+.077),.056,-.056+.225*cos(a+.077),.0015]],0x6e5550,0x6e5550,0,4);
    }
    // Scrapes in rubber differ between the two feet.
    for(let k=0;k<9;k++){
      const a=.62*sin(k*6.762+s*2.34)+.22*s,y=.031+.019*(.5+.5*sin(k*3.15+.4*s));
      const mark=(u,h)=>[.1256*sin(u),h,.2259*cos(u)-.056];
      d.patch([mark(a,y),mark(a+.032,y+.0047),mark(a+.129*sin(k+.25),y+.0022)],0x9b7863);
    }
    d.loft([[.095,.065,.089,0,-.129],[.127,.077,.055,0,-.129],
      [.166,.067,.059,0,-.074],[.186,.059,.034,0,-.071]],
      0x7e7f7c,0x4b4b4c,.41,18);
    for(let i=0;i<4;i++){
      const z=-.171+.028*i,y=.129+.014*i;
      for(const a of sides){
        d.egg(.053*a,y-.004,z,.009,.008,.009,0x3a2b30,ink,0,8,4);
        if(i<3)d.tube([[-.054*a,y,z,.0046],[.001,y+.011,z+.013,.0045],
          [.053*a,y+.013,z+.026,.0047]],0xdcd7ca,0x94918e,.11,6);
      }
    }
    // Small ankle folds tuck into the back behind the heel loop.
    d.loft([[.162,.089,.094,0,.01],[.183,.097,.105,0,.009],
      [.196,.114,.116,0,.007],[.209,.119,.123,0,.006],
      [.234,.107,.119,0,.009],[.26,.086,.089]],PANTS,DEEP,.8,23);
  }
  // Local +Y follows the line as it leaves the cuff. The four fingers
  // close around that line, the thumb crosses the index knuckle, and the
  // dark crease on the palm never shares a plane with the outer skin.
  function grip(d,s){
    d.on(s===1?21:15);
    const nail=0xe9a077,low=0x8c422a;
    d.loft([[-.04,.029,.026],[-.019,.034,.032],[.014,.039,.035],
      [.043,.05,.034,0,.009],[.082,.06,.028,0,.022],
      [.122,.056,.024,.002*s,.022],[.157,.041,.015,.013*s,.023]],
      SKIN,REDSKIN,.59,19);
    d.egg(-s*.036,.057,.017,.024,.046,.024,SKIN,REDSKIN,.58,14,8);
    for(let i=0;i<4;i++){
      const y=.063+i*.026,span=.048-.003*Math.abs(i-1.5),r=.0156-.0012*Math.abs(i-2);
      const p=(x,h,z,k)=>[s*x,y+h,z,k*r];
      d.egg(.033*s,y,.02,.023,r*1.06,.021,SKIN,REDSKIN,.57,12,8);
      d.tube([p(.014,.002,.03,.93),p(.035,.004,.023,1.1),
        p(span,.005,.003,1.08),p(span+.002,.002,-.021,1),
        p(.04,.001,-.046,.96),p(.025,-.003,-.06,.95),
        p(-.001,-.005,-.066,.9),p(-.019,-.006,-.057,.75)],
        SKIN,REDSKIN,.45,9);
      d.egg(.003*s,y-.004,-.078,.011,.008,.0035,nail,low,.16,9,6);
      if(i>0)d.tube([p(.021,-.009,.041,.026),p(.04,-.008,.042,.136),
        p(.051,-.009,.016,.091),p(.051,-.01,.007,.026)],low,low,0,5);
    }
    d.tube([[-.029*s,.027,.008,.023],[-.05*s,.054,-.01,.024],
      [-.056*s,.086,-.032,.02],[-.046*s,.121,-.054,.0185],
      [-.028*s,.135,-.063,.015],[-.016*s,.134,-.066,.011]],0xe89359,REDSKIN,.48,11);
    d.egg(-.027*s,.131,-.078,.013,.008,.003,nail,low,.22,9,6);
  }
  // The same crease changes length with the elbow or knee. Small,
  // tapered facets are laid just above the curved legs and sleeves.
  function creases(d,s){
    const base=s<0?10:16;
    const panel=(profile,phase)=>{
      return (a0,v0,a1,v1,width,curve,colour)=>{
        const sample=(k,outer)=>{
          const t=k/8,v=mix(v0,v1,t);
          let i=1;while(i<profile.length-1&&profile[i][0]<v)i++;
          const lo=profile[i-1],hi=profile[i],pct=sat((v-lo[0])/(hi[0]-lo[0]));
          const get=j=>mix(lo[j]||0,hi[j]||0,pct);
          const a=s*(mix(a0,a1,t)+sin(pi*t)*(curve+outer*width));
          const r=phase(a,i-1+pct);
          return [get(3)+(get(1)*r+.0031)*sin(a),v,(get(2)*r+.0031)*cos(a)];
        };
        for(let k=0;k<8;k++)d.patch([sample(k,0),sample(k+1,0),sample(k+1,1),sample(k,1)],colour);
      };
    };
    d.on(base);
    const thigh=panel([[-.12,.14,.121],[.01,.164,.145],[.29,.149,.145],[.59,.126,.115],
      [.85,.109,.117],[.94,.119,.106],[1.07,.084,.098]],(a,i)=>1+.05*sin(5*a+i*.71));
    thigh(.68,.087,-1.094,.539,.297,.08,0x1d1b1e);
    thigh(-1.42,.269,-.285,.924,-.314,.067,0x373437);
    thigh(.911,.467,-.798,.918,.249,.15,0x19181b);
    thigh(2.217,.181,3.86,.74,.274,-.137,0x1c1a1f);
    thigh(-1.438,.207,-1.59,.886,.049,.073,0x171619);
    d.on(base+1);
    const calf=panel([[-.113,.084,.094],[.039,.124,.116],[.15,.117,.125],
      [.39,.124,.111],[.65,.099,.096],[.73,.11,.107,.012],[.825,.102,.116,-.006],
      [.89,.122,.113],[.969,.104,.093],[1.032,.089,.092]],(a,i)=>1+.055*cos(a*4-i*.88));
    calf(.631,.032,-.919,.461,.249,-.088,0x171619);
    calf(-1.27,.117,-.642,.634,-.221,-.109,0x3c393c);
    calf(.858,.367,-1.117,.868,-.226,-.247,0x19181b);
    calf(2.337,.327,3.491,.855,.26,.273,0x1c1a20);
    d.on(base+3);
    const sleeve=panel([[-.19,.073,.093],[-.055,.128,.13],[.13,.138,.137],[.44,.107,.111,.007],
      [.59,.11,.097,-s*.014],[.68,.12,.115,s*.013],[.78,.093,.091],[.83,.111,.113],
      [.94,.091,.098]],(a,i)=>1+.04*sin(4*a+i));
    sleeve(-.975,.029,.436,.514,-.21,-.243,0x7b2819);
    sleeve(.821,.198,-.794,.659,-.307,.193,0x732619);
    sleeve(-1.326,.293,-.08,.711,-.284,-.073,0x6e2515);
    sleeve(2.685,.047,3.48,.544,.326,-.058,0x852c19);
    sleeve(3.976,.217,2.149,.657,.261,-.018,0x732617);
  }
  // One static lighting field for each broad mass. Only the paint uses
  // it. Silhouette, collision, rope sockets and cloth still use the
  // original detailed geometry. Alpha is where the cloth occludes itself.
  function drapeGeometry(geo){
    const {normal,position,joint}=geo.attributes,field=new Float32Array(position.count*4);
    const simple=V3(),actual=V3();
    for(let i=0;i<position.count;i++){
      const j=joint.getX(i),x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      actual.fromBufferAttribute(normal,i);
      let cover=0;
      if(j===1){
        simple.set(x/.049,(y-.239)/.143,z/.021);
        const collar=step(.47,.542,y)*(1-step(.557,.605,y));
        const side=step(.127,.199,Math.abs(x))*step(.05,.22,y)*(1-step(.336,.442,y));
        cover=Math.max(collar*(1-step(.053,.128,Math.hypot(x,z)))*.89,side*.83);
      }else if(j===4){
        simple.set(x/.043,.5+1.6*y,z/.022);
        cover=.44*(1-step(-.054,-.021,y));
      }else if(j===3||j>=37&&j<=39){
        simple.set(x/.028,(y-.073)/.029,(z-.023)/.027);
        cover=.46*(1-step(-.091,.026,y));
      }else if(j===10||j===11||j===16||j===17){
        const top=j===10||j===16,s=j<16?-1:1;
        simple.set(x,0,z);
        cover=step(.017,.102,x*s)*(top?.86:.63);
        if(top)cover=Math.max(cover,.72*(1-step(.01,.246,y)));
      }else if(j===13||j===19){
        simple.set(x,0,z);
        cover=step(.026,.09,x*(j===13?-1:1))*(1-step(.08,.456,y))*.78;
      }else if(j===42){
        simple.set(x/.069,y/.027,z/.031);
        cover=.74*(1-step(-.139,.012,y))+.17;
      }else simple.copy(actual);
      if(simple.lengthSq()<.000001)simple.copy(actual);
      if(simple.lengthSq()<.000001)simple.set(0,0,1);
      simple.normalize().multiplyScalar(.85).addScaledVector(actual,.15).normalize();
      field[4*i]=simple.x;field[4*i+1]=simple.y;field[4*i+2]=simple.z;field[4*i+3]=sat(cover);
    }
    geo.setAttribute('drape',new THREE.Float32BufferAttribute(field,4));
    return geo;
  }
  function makeArt(){
    const d=new FightDrawing();
    coat(d);head(d);
    d.limbs=true;cutLimbs(d,10,-1);cutLimbs(d,16,1);d.limbs=false;
    for(const s of sides){trainers(d,s);grip(d,s);creases(d,s)}
    // The pelvis follows the hips, not the contact feet, in a deep dodge.
    d.on(42);d.egg(0,0,0,.263,.163,.177,PANTS,DEEP,.92,23,13);
    for(const s of sides){
      d.tube([[.06*s,.039,.17,.001],[.143*s,.022,.151,.003],
        [.229*s,.044,.09,.002]],0x141416,0x141416,0,5);
      d.patch([[.023*s,.011,.178],[.215*s,.026,.105],[.116*s,-.033,.164]],0x222024);
    }
    d.tube([[0,.077,.154,.0024],[0,.009,.178,.0035],[0,-.04,.175,.003],
      [0,-.102,.14,.001]],0x151416,0x151416,0,5);
    // A front seam and two collar wings become visible when he turns to pull.
    d.on(1);
    d.patch([[-.113,.559,-.125],[0,.459,-.187],[.123,.557,-.126],[0,.596,-.105]],0x98361e);
    for(const s of sides){
      d.patch([[.096*s,.604,-.08],[.187*s,.548,-.138],[.102*s,.466,-.183],[.024*s,.529,-.168]],0xe17039);
      d.tube([[.183*s,.543,-.14,.003],[.106*s,.461,-.184,.005],[.023*s,.529,-.17,.002]],0x662921,0x662921,0,4);
      d.patch([[s*.259,.484,-.102],[s*.219,.361,-.136],[s*.152,.304,-.168]],0x93371f);
      d.patch([[s*.198,.203,-.128],[s*.126,.163,-.169],[s*.065,.073,-.179]],0x9e3e23);
      d.patch([[s*.168,.55,.095],[s*.248,.502,.089],[s*.127,.543,.122]],0xe97542);
    }
    d.tube([[.009,.473,-.184,.003],[.004,.325,-.188,.005],[.012,.185,-.198,.004],[.015,.069,-.177,.003]],0x8c321d,0x773025,0,5);
    for(const [y,z] of [[.393,-.186],[.245,-.19],[.118,-.189]])
      d.egg(-.002,y,z,.011,.011,.008,0xdf9258,0x85371d,.23,8,5);
    // A little volume under the shirt remains after he puts away the shoe.
    d.on(43);
    d.loft([[-.094,.032,.018],[-.068,.074,.035],[-.022,.085,.059],[.06,.079,.069],
      [.118,.065,.049],[.16,.023,.011]],0xc6582d,0x89321f,.44,15);
    d.tube([[-.082,-.034,-.031,.002],[-.062,.054,-.045,.004],[-.011,.129,-.042,.001]],0x873623,0x873623,0,4);
    d.patch([[-.066,.011,-.044],[-.027,.023,-.073],[.046,.043,-.062]],0xa24021);
    d.on(44);
    d.loft([[-.03,.07,.155],[.004,.078,.161],[.02,.075,.158]],0xe9dac0,0xb99374,.84,15);
    d.loft([[.013,.076,.151],[.041,.069,.149],[.061,.068,.115,0,.021],[.106,.061,.064,0,.062]],
      0x98744f,0x604736,.71,15);
    d.loft([[.105,.056,.062,0,.062],[.11,.051,.056,0,.062]],Black,Black,.38,12);
    d.egg(0,.041,-.113,.063,.029,.044,Paper,0x957c62,.38,10,6);
    for(let j=0;j<3;j++)d.tube([[-.031,.067+j*.01,-.078+j*.031,.006],[.028,.068+j*.01,-.068+j*.031,.005]],Paper,Paper,0,5);
    // Keep the low rings of the soles to solve heel and toe contact exactly.
    soles=[[],[]];
    for(let i=0;i<d.labels.length;i++){
      const j=d.labels[i];if(j!==12&&j!==18)continue;
      if(d.points[i*3+1]>.131)continue;
      soles[j===12?0:1].push(d.points[i*3],d.points[i*3+1],d.points[i*3+2]);
    }
    art=drapeGeometry(d.bake());
  }
  // Left and right grips, left and right boot lift / setback, chest pitch / yaw / bank.
  const airRows=[
    [-.15,.713,-.614, .31,.07,-.16, .03,.40, .42,-.20, -.72,-.19,-.17],
    [-.31,.09,-.16, .16,1.066,-.255, .40,-.20, .03,.20, -.36,.235,.15],
    [-.123,.374,-.673, .123,.374,-.673, .05,.38, .36,-.04, -1.02,0,-.035],
    [-.47,.17,-.13, .46,.19,-.15, .30,-.12, .06,.14, -.30,.051,.129]
  ];
  return class Aman{
    constructor(scene){
      if(!art)makeArt();
      const r=this.rig=new Puppet(scene,art,.81);
      this.mesh=r.mesh;this.mesh.name="Aman / fight cel";
      if(typeof Laugher!=="undefined")Laugher.atNight(r,'canvas');
      this.marks={handL:V3(),handR:V3(),nose:V3(),eye:V3(),head:V3(),waist:V3(),footL:V3(),footR:V3(),
        shoulderL:V3(),shoulderR:V3(),elbowL:V3(),elbowR:V3(),kneeL:V3(),kneeR:V3(),
        waistMatrix:r.bones[5],waistR:.263,waistDepth:.208,shoe:V3()};
      this.scale=V3();this.vec=V3();this.axis=V3();this.joint=V3();
      this.pole=V3();this.begin=V3();this.end=V3();
      this.axisX=V3();this.axisY=V3();this.axisZ=V3();this.wrist=V3();
      this.basis=new THREE.Matrix4();
    }
    hide(){this.mesh.visible=false}
    segment(id,parent,a,b,width=1){
      const v=this.vec.copy(b).sub(a),len=Math.max(.001,v.length());
      const long=v.multiplyScalar(1/len);
      // Keep each shin crease in the plane of the knee. A shortest-arc
      // quaternion can flip 180° when the leg points straight down.
      const x=this.axisX.set(long.y,-long.x,0);
      if(x.lengthSq()<.001)x.set(1,0,0);
      x.normalize();
      const z=this.axisZ.crossVectors(x,long).normalize();
      this.basis.makeBasis(x,long,z).scale(this.scale.set(width,len,width)).setPosition(a);
      this.rig.bones[id].multiplyMatrices(this.rig.bones[parent],this.basis);
    }
    // Analytic two-link placement means the palm or planted heel can stay
    // at its target while the shoulder or hip leads into the next action.
    bend(a,b,hint,upper,lower){
      const v=this.axis.copy(b).sub(a),len=Math.max(.025,v.length());
      v.multiplyScalar(1/len);
      const mid=Math.min(len*.73,Math.max(len*.26,(len*len+upper*upper-lower*lower)/(2*len)));
      const extra=Math.sqrt(Math.max(.0018,upper*upper-mid*mid));
      hint.addScaledVector(v,-hint.dot(v));
      if(hint.lengthSq()<.00003)hint.set(v.z,0,-v.x);
      return this.joint.copy(a).addScaledVector(v,mid).addScaledVector(hint.normalize(),extra);
    }
    leg(side,footX,lift,footZ,angle,heel,edge,hipX,hipY,hipZ,kneeOut,brace){
      const r=this.rig,m=this.marks,b=side<0?10:16,id=b+2,foot=r.bones[id];
      r.pose(id,0,footX,lift,footZ,angle,heel,edge);
      const e=foot.elements,sole=soles[side<0?0:1];
      let lowest=Infinity;
      for(let k=0;k<sole.length;k+=3)lowest=Math.min(lowest,e[1]*sole[k]+e[5]*sole[k+1]+e[9]*sole[k+2]);
      const corrected=.005-lowest;
      e[13]+=corrected;
      const contact=side<0?m.footL:m.footR;
      contact.set(0,0,-.022).applyMatrix4(foot);
      contact.y=e[13]+lowest;
      const ankle=this.end.set(0,.13,.009).applyMatrix4(r.obj.matrix);
      ankle.y+=corrected;
      const root=this.begin.set(hipX+side*.097,hipY-.053,hipZ);
      const knee=this.bend(root,ankle,this.pole.set(side*kneeOut,-.022,-1),.455+.049*brace,.468+.058*brace);
      (side<0?m.kneeL:m.kneeR).copy(knee).applyMatrix4(r.bones[0]);
      this.segment(b,0,root,knee,.724);
      this.segment(b+1,0,knee,ankle,.69);
    }
    arm(side,x,y,z,hintX,hintY,hintZ,twist,pocket=false){
      const r=this.rig,m=this.marks,b=side<0?13:19;
      const base=this.begin.set(side*.198,.42,.005),grip=this.end.set(x,y,z);
      if(!pocket){
        // Keep both constraints true, including where the shoulder sphere
        // and the shirt touch. Push across the fabric, never through it.
        for(let k=0;k<3;k++){
          const len=grip.distanceTo(base);
          if(len<.255){
            if(len<.0001)grip.set(base.x+side*.244,base.y-.093,base.z);
            else grip.sub(base).multiplyScalar(.255/len).add(base);
          }
          if(grip.y<-.2||grip.y>.56)break;
          const d=Math.hypot(grip.x/.30,grip.z/.225);
          if(d>=1)break;
          if(d<.001){grip.x=side*.30;grip.z=0}
          else{grip.x/=d;grip.z/=d}
        }
        if(grip.distanceToSquared(base)<.255*.255){
          const dy=grip.y-base.y;
          grip.z=base.z-Math.sqrt(Math.max(0,.255**2-(grip.x-base.x)**2-dy*dy));
        }
      }
      const elbow=this.bend(base,grip,this.pole.set(hintX,hintY,hintZ),.315,.397);
      (side<0?m.elbowL:m.elbowR).copy(elbow).applyMatrix4(r.bones[1]);
      (side<0?m.shoulderL:m.shoulderR).copy(base).applyMatrix4(r.bones[1]);
      const yy=this.axisY.copy(grip).sub(elbow).normalize();
      const xx=this.axisX.set(side*cos(twist),-.169,sin(twist)).cross(yy).negate();
      if(xx.lengthSq()<.0002)xx.set(0,0,1).cross(yy);
      xx.normalize();
      const zz=this.axisZ.crossVectors(xx,yy).normalize();
      const wrist=this.wrist.copy(grip).addScaledVector(yy,-.104).addScaledVector(zz,.023);
      // The knuckle frame is built around the forearm axis rather than a
      // yaw interpolation which would flip when a hand points straight down.
      this.basis.makeBasis(xx,yy,zz).setPosition(wrist);
      r.bones[b+2].multiplyMatrices(r.bones[1],this.basis);
      (side<0?m.handL:m.handR).copy(grip).applyMatrix4(r.bones[1]);
      this.segment(b,1,base,elbow,.679);
      this.segment(b+1,1,elbow,wrist,.65);
    }
    // Four poses in the same rig. Hands are local to the chest, boots to
    // the hips. A shared turn about the belt carries the shirt and curls.
    fly(g,state,target){
      const b=g.p.attack,which=b?.type??3;
      const u=b?Math.min(1,b.age/b.cfg.contact):0;
      const rel=b?Math.max(0,b.age-b.cfg.contact):0;
      const q=b?(b.wasAir?1:step(0,.52,u)):step(0,.60,state.y);
      const strike=b?step(.025,.94,u)*(1-step(.012,.174,rel)):0;
      const m=this.draw(g,{...state,x:0,y:0,z:0,yaw:0,pose:"idle",wind:1.38});
      const rig=this.rig,r=rig.bones,hip=m.waist;
      const A=airRows[which],B=airRows[3],v=i=>mix(B[i],A[i],strike);
      const tuck=(b&&which===2?Math.sin(Math.PI*u):0);
      const dive=(b?.type===2&&!state.less?-TAU*step(.061,.875,u):0);
      const rot=dive+v(10)*q,twist=v(11)*q,roll=v(12)*q;
      for(const side of [-1,1]){
        const j=side<0?0:3;
        this.arm(side,mix(side*.31,v(j),q),mix(.018,v(j+1),q),mix(-.28,v(j+2),q),
          side*(which===3?.5:which===2||side===(which?1:-1)?.5:.25),
          which===3?-.6:which===2||side===(which?1:-1)?-1:-.12,
          which===3?.8:which===2||side===(which?1:-1)?.25:1,side*.14);
        const k=side<0?6:8;
        this.leg(side,side*(.194-.07*q),q*(v(k)+.224*tuck),q*(v(k+1)+.084*tuck),
          side*.11,-.57*q,side*.06,hip.x,hip.y-.052,hip.z,.29,0);
      }
      const turn=this.flightMatrix??=new THREE.Matrix4();
      const axis=this.flightAngles??=rig.obj.rotation.clone();
      const shift=this.flightShift??=V3();
      turn.makeRotationFromEuler(axis.set(rot,state.yaw+twist,roll,"YXZ"));
      shift.copy(hip).applyMatrix4(turn).negate().add(hip);
      shift.x+=state.x;shift.z+=state.z;shift.y+=state.y;
      turn.setPosition(shift);
      if(target&&b.inReach){
        const pin=this.pin??=V3();
        pin.copy(which===1?m.handR:m.handL);
        if(which===2)pin.lerp(m.handR,.5);
        pin.applyMatrix4(turn);
        const join=step(.16,1,u)*(1-step(.002,b.cfg.duration-b.cfg.contact,rel));
        const correction=this.flightAlign??=V3();
        correction.copy(target).sub(pin);
        if(b.landed){
          correction.x+=state.x-b.x;correction.z+=state.z-b.z;correction.y+=state.y-b.y;
        }
        shift.addScaledVector(correction,join);turn.setPosition(shift);
      }
      let low=Infinity;
      for(let i=0;i<2;i++){
        const shoe=this.flightSole??=new THREE.Matrix4();
        const e=shoe.multiplyMatrices(turn,r[i?18:12]).elements,pts=soles[i];
        for(let j=0;j<pts.length;j+=3)low=Math.min(low,e[1]*pts[j]+e[5]*pts[j+1]+e[9]*pts[j+2]+e[13]);
      }
      if(low<.005)turn.elements[13]+=.005-low;
      for(const bone of r)bone.premultiply(turn);
      for(const key in m)if(m[key]?.isVector3)m[key].applyMatrix4(turn);
      return m;
    }
    draw(g,state={}){
      const {x=0,y=0,z=0,yaw=0,time=0,pose='idle',age=0,less=false,
        charge=0,hold=false,dx=0,dz=0,walk=0,shoe=false,wind=1}=state;
      const r=this.rig,m=this.marks,p=g?.p,duel=g?.duel;
      const duration=state.duration||durations[pose]||1;
      const a=Math.max(0,age),t=time;
      const u=sat(a/duration),motion=less?.4:1;
      const breath=.009*sin(t*3.43)*motion;
      const turn=cos(yaw),side=sin(yaw);
      const wx=clamp(wind,0,1.55)*turn*motion;
      const stride=walk*3.813,stepL=sin(stride),stepR=-stepL;
      const turnL=cos(stride),turnR=-turnL;
      const run=pose==='run',charging=pose==='hold',toss=pose==='throw',look=pose==='lookUp';
      const dodge=pose==='dodge',hurt=pose==='hurt',pull=pose==='pull';
      const rise=pose==='rise',land=pose==='land',catchShoe=pose==='shoe';
      const rawSlide=dodge?Math.hypot(dx,dz):0;
      const dirX=rawSlide>.001?(turn*dx-side*dz)/rawSlide:1;
      const dirZ=rawSlide>.001?(turn*dz+side*dx)/rawSlide:0;
      const sign=dirX<0?-1:1;
      const fast=run||charging&&Math.hypot(p?.vx??0,p?.vz??0)>.25;
      const slip=fast?run?1:.53:0;
      const against=charging||dodge&&hold||toss;
      const windAge=charging?age:toss?2:dodge&&hold?(p?.heldFor??2):0;
      const load=against?step(.016,.333,windAge):0;
      const carry=load*(toss?1-step(.004,.106,a):dodge?1-peak(u,0,.24,.98):1);
      const weight=sat(toss?(duel?.volley?.full?1:.68):charge);
      const rotational=p?.orbit??t*(3.55+4.25*weight);
      const phase=rotational-(3.55+4.25*weight)*(time-t);
      const tight=.64+.36*weight;
      const swing=sin(phase),sweep=cos(phase);
      const recoil=toss?peak(a,0,.116,.33):0;
      const reach=toss?peak(a,.012,.096,.329):0;
      const stumble=toss?step(.005,.156,a)*(1-step(.19,.33,a)):0;
      const impact=hurt?peak(u,0,.218,.948):0;
      const tug=pull?step(.084,.363,a):0;
      const strain=pull?step(.341,.689,a):0;
      const pullBack=pull?peak(a,.078,.278,.571):0;
      const riseTime=rise?sat(age/1.357):0;
      const up=rise?step(0,.18,age)*(1-step(1.194,1.355,age)):0;
      const high=rise?step(.516,1.11,age):0;
      const accept=land?peak(age,0,.076,.347):0;
      const surprised=catchShoe?peak(a,.024,.32,.763):0;
      const stow=catchShoe?step(.479,.831,a):0;
      // Solve directly at simulation time, including the slow close-up.
      const low=dodge?step(0,.066,age)*(1-step(.118,.22,age)):0;
      const plant=dodge?peak(age,.015,.059,.109):0;
      const flick=dodge?peak(age,.027,.109,.209):0;
      const whip=dodge?peak(age,.099,.154,.216):0;
      const launch=rise?peak(age,0,.134,.537):0;
      const airborne=rise?step(0,.212,age)*(1-step(1.016,1.351,age)):0;

      let hx=.012*sin(t*1.67)*motion,hy=1.163+breath,hz=0;
      let tilt=-.034,twist=.024*sin(t*2.3)*motion,roll=.01*sin(t*2.08)*motion;
      let headYaw=0,nod=.194,bank=0;
      let legWidth=.319,knee=.342,ankleSlide=0;
      let leftX=-.407,leftY=-.246,leftZ=-.062;
      let rightX=.406,rightY=-.237,rightZ=-.058;
      let bendLX=.151,bendLY=-.042,bendLZ=.563;
      let bendRX=-.151,bendRY=-.042,bendRZ=.563;
      let twistL=.18,twistR=.129;
      if(look){
        // A broad silhouette under the tower, the chin lifting ahead of
        // the chest, with the weight on one foot and slack in both arms.
        hx+=.064;hy-=.027;hz+=.012;tilt+=.083+breath;
        twist+=.093;roll+=.037;headYaw-=.108;
        nod+=.394+.061*sin(t*.87)*motion;bank-=.029;
        legWidth-=.037;leftX=-.389;leftY=-.128;leftZ=-.127;
        rightX=.363;rightY=-.116;rightZ=-.097;
        bendLX=-.594;bendRX=.695;
      }
      if(fast){
        hy+=.036*slip*(Math.abs(turnL)-.531);tilt-=.196*slip;
        hx+=.052*stepL*slip;roll-=.045*stepL*slip;
        twist+=.106*stepL*slip;headYaw-=.086*stepL*slip;
        legWidth-=.168*slip;
        if(run){
          bendLX=-.574;bendRX=.574;leftX=-.382;leftY=-.017+.12*stepL;leftZ=-.154-.425*stepL;
          rightX=.382;rightY=-.017+.12*stepR;rightZ=-.154-.425*stepR;
          bendLZ=bendRZ=1.2;
        }
      }
      if(carry>0){
        // He braces over the left foot. A diagonal arc brings both
        // fists up past the right temple without crossing his jaw.
        const away=carry*4*(1-carry);
        const spring=motion*(.6+.4*weight);
        roll+=carry*(.409+.043*sweep*spring);
        tilt+=carry*(.106+.077*swing*spring);
        twist+=carry*(.146+.11*swing*spring);
        hx-=.086*carry;hy-=.128*carry;hz+=.026*carry;
        legWidth+=.281*carry;knee+=.375*carry;
        headYaw-=.141*carry;nod+=.125*carry;bank-=.201*carry;
        const gripX=.017+.034*sweep*spring,gripY=.902+.046*swing*spring;
        leftX=mix(leftX,gripX-.285,carry)-.161*away;
        leftY=mix(leftY,gripY-.096,carry);
        leftZ=mix(leftZ,-.106+.047*swing*spring,carry)-.362*away;
        rightX=mix(rightX,gripX+.201,carry)+.262*away;
        rightY=mix(rightY,gripY+.111,carry);
        rightZ=mix(rightZ,-.122+.047*swing*spring,carry)-.121*away;
        bendLX-=1.751*carry;bendLY+=.281*carry;bendLZ-=.393*carry;
        bendRX+=1.31*carry;bendRY-=.134*carry;bendRZ-=.116*carry;
        twistL+=.355*carry;twistR-=.117*carry;
      }
      if(toss){
        // Weight leaves the hands in two drawings. The lead foot takes
        // one step to catch the body's momentum as the back heel rises.
        hx-=.076*stumble;hy-=.111*recoil;hz-=.272*stumble;
        tilt-=.433*recoil;twist-=.376*recoil;roll-=.073*recoil;
        nod+=.177*recoil;headYaw+=.178*recoil;bank+=.111*recoil;
        leftX=mix(leftX,-.337,reach);leftY=mix(leftY,.802,reach);leftZ=mix(leftZ,-.53,reach);
        rightX=mix(rightX,.242,reach);rightY=mix(rightY,.896,reach);rightZ=mix(rightZ,-.54,reach);
        bendLY-=.612*reach;bendRY-=.766*reach;bendRX+=.286*stumble;legWidth+=.024*stumble;
      }
      if(dodge){
        // Sink first, turn towards the incoming blow, then drive away.
        // The head lags behind the planted hip. Both hands stay low,
        // trailing the travel direction instead of cutting across the nose.
        const across=low*Math.abs(dirX);
        hy-=.559*low+.034*plant;
        hx+=dirX*(.168*plant-.046*flick+.143*whip);
        hz+=.078*low+dirZ*(.105*plant+.091*whip);
        twist=twist*(1-low)+sign*(.932*across-.122*whip);
        tilt-=.158*low+.111*whip-dirZ*.141*flick;
        roll+=dirX*(.089*flick-.066*plant-.461*whip);
        headYaw+=sign*(.705*across-.11*whip);nod-=.127*low;bank+=.036*dirX*flick;
        knee+=.661*low;legWidth+=.201*low;ankleSlide=.254*low;
        const fold=step(.002,.048,age)*(1-step(.141,.218,age));
        const l=sign<0;
        leftX=mix(leftX,l?-.38:-.302,fold);
        leftY=mix(leftY,l?.194:-.052,fold);
        leftZ=mix(leftZ,l?.474:.356,fold);
        rightX=mix(rightX,l?.302:.38,fold);
        rightY=mix(rightY,l?-.052:.194,fold);
        rightZ=mix(rightZ,l?.356:.474,fold);
        // The hand returning from behind the back must come around the
        // shoulder, not cut through it on the way to the overhead grip.
        // Route the crossing arm around the left flank first. The rear
        // hand cannot take a straight line through his midriff on recovery.
        const arc=4*fold*(1-fold)*carry;
        leftX-=.299*arc;leftZ-=.119*arc;
        rightX+=.365*arc;
        bendLX=mix(mix(bendLX,-.492,step(0,.13,fold)),-.37,fold)-1.33*4*fold*(1-fold)*carry;bendLY-=(l?.282:.674)*fold;
        bendRX=mix(mix(bendRX,.492,step(0,.13,fold)),.37,fold)+1.343*4*fold*(1-fold)*carry;bendRY-=(l?.674:.282)*fold;
        bendLZ=mix(bendLZ,.76,step(0,.13,fold));bendRZ=mix(bendRZ,.76,step(0,.13,fold));
      }
      if(hurt){
        hy-=.136*impact;hz+=.06*impact;tilt+=.524*impact;
        roll+=.136*impact;headYaw-=.237*impact;nod+=.269*impact;
        leftX-=.22*impact;rightX+=.13*impact;
        leftY+=.45*impact;rightY+=.237*impact;
        leftZ-=.229*impact;rightZ-=.338*impact;
      }
      if(pull){
        hy-=.202*strain+.044*pullBack;hx+=.064*strain;
        tilt+=.163*pullBack-.624*strain;
        twist+=.473*pullBack-.359*strain;
        roll-=.165*strain;
        headYaw+=.66*tug-.345*strain;
        nod-=.332*tug-.134*strain;bank+=.169*strain;
        legWidth+=.138*strain;knee+=.56*strain;
        leftX=mix(leftX,.289-.082*strain,tug)-.079*sin(pi*tug);
        leftY=mix(leftY,.592-.165*strain,tug);
        leftZ=mix(leftZ,-.338-.018*strain,tug)-.277*sin(pi*tug);
        rightX=mix(rightX,.428+.035*strain,tug);
        rightY=mix(rightY,.79-.192*strain,tug);
        rightZ=mix(rightZ,.172-.136*strain,tug);
        // Lead the rising hand with the elbow. Hold the upper arm
        // to the outside when the forearm passes through horizontal.
        const brace=step(0,.153,a);
        bendLX=mix(bendLX,-.77,brace);bendLY=mix(bendLY,-1.09,brace);
        bendLZ=mix(bendLZ,-2.04,step(.079,.196,a));
        bendRX=mix(bendRX,.826,brace);bendRY=mix(bendRY,-.484,brace);
        bendRZ=mix(bendRZ,-.457+.677*tug,brace);
        twistR=mix(twistR,-.466,brace);twistL=mix(twistL,.61,brace);
      }
      if(rise){
        hy+=.084*airborne-.056*launch;
        tilt+=.227*airborne-.097*high;
        roll-=.072*up;twist-=.189*up;nod+=.376*up;
        legWidth-=.14*airborne;
        leftX=mix(leftX,-.096,up);
        leftY=mix(leftY,1.057,up);
        leftZ=mix(leftZ,-.357,up);
        rightX=mix(rightX,.073,up);
        rightY=mix(rightY,1.116,up);
        rightZ=mix(rightZ,-.349,up);
        bendLX=-.96;bendRX=.96;bendLY=bendRY=-.273;
      }
      if(land){
        hy-=.338*accept;hz-=.016*accept;tilt-=.441*accept;
        knee+=.487*accept;legWidth+=.07*accept;
        leftX-=.311*accept;rightX+=.313*accept;
        leftY+=.177*accept;rightY+=.249*accept;
      }
      if(catchShoe){
        nod-=.559*step(0,.257,a);twist+=.135*surprised;
        rightX=mix(rightX,.174,surprised+stow*(1-surprised));
        rightY=mix(rightY,.373,surprised+stow*(1-surprised));
        rightZ=mix(rightZ,-.509,surprised)+stow*(-.239+mix(.057,.509,surprised));
        leftX=mix(leftX,-.097,surprised);leftY=mix(leftY,.214,surprised);
        leftZ=mix(leftZ,-.34,surprised);
        bendLX=-.741;bendRX=.574;bendLY=bendRY=-1.01;
      }

      const lean=state.lean||0;
      if(lean){hy-=.075*lean;hz-=.10*lean;tilt+=.42*lean;knee+=.10*lean}
      // The duel with Lucky is a short step and a jab, never a launch.
      const jab=state.jab,drive=jab?.drive||0,planting=jab?.stance||0;
      if(jab){
        hy-=.12*planting;hz-=.095*drive;knee+=.145*planting;
        twist+=jab.side*.32*drive;headYaw=-twist;nod=-.06-.09*drive;tilt-=.097*drive;
        roll*=.24;legWidth+=.041*planting;
      }
      const force=state.liftPress||0,updraft=state.updraft||0;
      if(force>0){hy-=.136*force;tilt-=.089*force;knee+=.071*force}
      this.mesh.visible=true;
      for(let k=22;k<=36;k++)r.off(k);
      r.off(8);r.off(9);r.off(40);r.off(41);r.off(43);r.off(44);
      r.pose(0,-1,x,y,z,yaw);
      r.pose(1,0,hx,hy,hz,twist,tilt,roll);
      r.pose(2,1,0,.731+.024*low,-.019,headYaw,nod,bank,.68+.227*low);
      m.nose.set(0,-.04,-.178).applyMatrix4(r.bones[2]);
      const contact=state.deflect??p?.deflect??0;
      if(dodge&&contact>0&&Math.abs(dirX)>.77){
        // The nose holds its distance from the danger line as the hips
        // pass through. This adjustment is local to the pose; no change
        // to the game collision, travel, cooldown or danger window.
        const catchTime=step(0,.064,age)*(1-step(.113,.191,age));
        const shift=clamp(.851+.164*(age-contact)/.083,-1.34,1.34);
        const px=(p?.fromX??x)+dx*shift;
        const pz=(p?.fromZ??z)+dz*shift;
        const nx=(px-m.nose.x)*turn-(pz-m.nose.z)*side;
        const nz=(px-m.nose.x)*side+(pz-m.nose.z)*turn;
        hx+=catchTime*clamp(nx,-.249,.248);
        hz+=catchTime*clamp(nz,-.128,.169);
        hy+=catchTime*clamp(1.238+y-m.nose.y,-.065,.052);
        r.pose(1,0,hx,hy,hz,twist,tilt,roll);
        r.pose(2,1,0,.731+.024*low,-.019,headYaw,nod,bank,.68+.227*low);
        m.nose.set(0,-.04,-.178).applyMatrix4(r.bones[2]);
      }
      m.eye.set(.054*sign,.016,-.144).applyMatrix4(r.bones[2]);
      m.head.set(0,.051,.009).applyMatrix4(r.bones[2]);
      r.pose(42,0,hx,hy-.069,hz,.46*twist,.167*tilt,.176*roll,.788,.734,.801);
      r.pose(5,1,0,.052,0);
      m.waist.setFromMatrixPosition(r.bones[5]);
      // Separate clocks: 120 ms of drag on the hem and individual curls,
      // with a lateral breeze that always drifts towards world +X.
      const late=against?step(.136,.452,windAge)*(toss?1-step(.117,.304,age):1):0;
      const trail=phase-.12*(3.55+4.25*weight);
      const gust=wx*(.079+.028*sin((t-.12)*3.3))+.17*late*sin(trail)-.24*dirX*whip;
      r.pose(3,2,0,.011*updraft-.009*force,0,.104*gust,.017*cos((t-.12)*4.7)*motion,-.116*gust);
      for(let k=0;k<3;k++){
        const shift=.274*gust+.035*sin((t-.12)*5.2+k)*motion+.092*late;
        r.pose(37+k,3,shift*.052,.013*updraft-.014*force,0,shift*.46,-.064*late*cos(trail-.24*k),-shift,1+.115*late,1,.997);
      }
      r.pose(4,1,.036*gust,.014*updraft-.013*force,.005,-.06*late*swing,.064*late-.086*recoil,.091*gust);
      for(const s of sides){
        const id=s<0?6:7;
        const flying=late*(.517+.198*s*sin(trail)+.204*wx*s)+.34*whip+.217*up;
        if(flying>.001)r.pose(id,4,.046*s,-.009,.078,.184*s,
          -.111*late,s*(.017+.097*flying),.24+.733*flying,
          .211+.767*flying,.266+.602*flying);
        else r.off(id);
      }
      for(const s of sides){
        const strideS=s<0?stepL:stepR,liftS=s<0?turnL:turnR;
        const lead=sign===s?1:0;
        let fx=legWidth*s,fy=0,fz=.047*s;
        let turnFoot=-.612*s,heel=0,edge=0;
        if(carry){fz+=(s<0?-.031:.064)*carry;turnFoot-=(s<0?-.251:.008)*carry;}
        fz-=.412*(liftS<0?Math.asin(clamp(strideS,-1,1))*.6366:strideS)*slip;fy+=Math.max(0,liftS)*.24*slip;
        heel-=Math.max(0,liftS)*.49*slip;
        if(toss){
          fz-=s<0?.449*stumble:.046*stumble;
          fy+=s<0?.129*peak(age,.024,.084,.156)+.077*peak(age,.194,.271,.322):.006*recoil;
          heel+=s>0?-.467*recoil:.183*stumble;
        }
        if(dodge){
          turnFoot+=s*.311*low;
          fx+=dirX*((lead?.068:-.051)*plant+.075*whip+(lead?0:.111)*low);
          fz+=ankleSlide*(lead?-.67:1.87)+dirZ*(.411*low)*s;
          fy+=(lead?.06*plant:.215*whip);
          heel-=(lead?.12:.571)*flick;edge-=.083*dirX*plant;
          turnFoot-=.184*dirX*flick;
        }
        if(pull){
          fz+=s*.294*strain;heel-=s>0?.63*strain:.074*strain;
          turnFoot-=.169*s*strain;
        }
        if(rise){
          fy+=airborne*(.029+.044*s+.053*sin(6.283*riseTime+s));
          fy=Math.max(0,fy);
          fz+=airborne*(.184+.157*s);heel-=airborne*(.534+.161*s);
        }
        if(jab){
          const back=s===jab.side;
          fz=mix(fz,back?.288:-.269,planting);
          turnFoot=mix(turnFoot,-s*(back?.34:.081),planting);
          heel-=back?.345*drive:0;
        }
        this.leg(s,fx,fy,fz,turnFoot,heel,edge,hx,hy,hz,knee-(lead?0:.324)*low,s<0?carry:0);
      }
      this.arm(-1,leftX,leftY,leftZ,bendLX,bendLY,bendLZ,twistL);
      this.arm(1,rightX,rightY,rightZ,bendRX,bendRY,bendRZ,twistR);
      if(jab){
        const end=this.boxPoint??=V3(),inv=this.boxInv??=new THREE.Matrix4();
        end.copy(jab.to).applyMatrix4(inv.copy(r.bones[1]).invert());
        end.x=clamp(end.x,-.19,.19);end.y=clamp(end.y,.605,.85);end.z=clamp(end.z,-.78,-.53);
        const s=jab.side;
        this.arm(s,mix(s*.30,end.x,drive),mix(.205,end.y,drive),mix(-.267,end.z,drive),s*.61,-1,.29,.17*s);
        this.arm(-s,-s*.154,.551,-.314,-s*.84,-1,.25,-s*.17);
      }
      if(shoe||stow>.31)r.pose(43,1,.081,.186,-.132,0,0,-.594);
      if(catchShoe&&stow<.841){
        const place=step(.02,.276,a);
        const top=m.shoe.copy(m.handR).lerp(m.handL,.34);
        top.y+=(1-place)*1.622+.093;
        r.pose(44,-1,top.x,top.y,top.z,yaw+1.37+(1-place)*4.17,.111+.737*stow,.17*(1-place),1-.73*stow);
      }else m.shoe.set(.081,.186,-.136).applyMatrix4(r.bones[1]);
      return m;
    }
  };
})();

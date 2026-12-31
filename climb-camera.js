"use strict";
// Each view uses [distance from Aman, shoulder, eye height, vertical field, bearing].
// Bearings are measured from the live line of attack.
const CLIMB_SHOTS={
  launch:{wide:[13,0,5,66,0],phone:[15,0,5,70,0],duration:1.2,world:1,hero:1},
  normal:{wide:[6.7,.7,2.35,53,0],phone:[9.8,.6,2.7,66,0],ease:.5,world:1,hero:1},
  white:{wide:[8.9,.7,3.5,60,0],phone:[10.6,.6,3.6,66,0],ease:.25,world:1,hero:1},
  heavy:{wide:[5.5,0,.5,46,78],phone:[6.5,0,.5,60,30],duration:.30,world:1,hero:1},
  finisher:{wide:[3.7,0,1.5,46,64],phone:[5.6,0,1.5,58,36]},
  slip:{wide:[3.15,.6,1.24,51,41],phone:[5.25,.45,1.41,65,28],duration:.60,world:.2,hero:.45}
};
class ShotClock{
  static speed(shot,clock){return CLIMB_SHOTS[shot.name]||CLIMB_SHOTS.normal}
  constructor(){
    this.cam=new THREE.PerspectiveCamera(50,1,.048,185);this.cam.rotation.order='YXZ';
    this.read=0;this.at=-100;this.pan=0;this.extra=0;this.tilt=.22;this.lift=0;
  }
  // A single physical camera fence for the home shot, all cuts and the
  // return interpolation. Re-aim rather than merely clamping the eye.
  safeCamera(aim){
    const c=this.cam,edge=FLOOR_RULES.cameraWall;
    if(c.position.z>=edge)return;
    const r=Math.max(1,c.position.distanceTo(aim)),rise=c.position.y-aim.y;
    const side=c.position.x>=aim.x?1:-1;
    const dz=Math.max(.42,edge-aim.z+.12);
    c.position.z=aim.z+dz;
    c.position.x=aim.x+side*Math.sqrt(Math.max(.25,r*r-rise*rise-dz*dz));
    c.lookAt(aim);
  }
  keepOutside(){
    const c=this.cam,eye=c.position,dir=this.guardDir??=V3(),ab=this.guardAxis??=V3(),n=this.guardN??=V3();
    const aim=this.guardAim??=V3();c.getWorldDirection(dir);
    aim.copy(eye).addScaledVector(dir,Math.max(1,eye.distanceTo(this.pivot)));
    let moved=false;
    for(let pass=0;pass<6;pass++){
      let clear=true;
      for(const cap of this.caps){
        if(!cap.r)continue;
        ab.subVectors(cap.b,cap.a);n.subVectors(eye,cap.a);
        n.addScaledVector(ab,-clamp(n.dot(ab)/Math.max(.00001,ab.lengthSq()),0,1));
        const d=n.length(),gap=cap.r+.6-d;
        if(gap<=.00001)continue;
        if(d<.00001)n.copy(dir).negate();else n.multiplyScalar(1/d);
        eye.addScaledVector(n,gap+.001);moved=true;clear=false;
      }
      if(clear)break;
    }
    if(moved||eye.z<FLOOR_RULES.cameraWall){
      this.safeCamera(aim);c.lookAt(aim);c.updateMatrixWorld(true);
    }
  }
  towerFrame(g,h,m,phone){
    // Track the two moving bodies against the lit windows. During a lift
    // the strike lens yields for its entire travel, including the overshoot.
    const c=this.cam,v=g.liftView,age=v?g.clock-v.start:999,up=v&&age<v.span+.25;
    const lift=up?1-ramp(age,v.span,v.span+.25):0;
    const normal=g.torn&&!g.action&&!g.p.attack&&!g.viewMove&&(g.autoLook||!g.mouseUsed);
    const delta=clamp(g.clock-(this.bridgeAt??g.clock),0,.06);this.bridgeAt=g.clock;
    const back=g.torn&&normal?1:0;
    if(!g.torn||g.action||g.viewMove?.name==='slip')this.towerMix=0;
    else this.towerMix=mix(this.towerMix||0,back,1-Math.exp(-delta*(back?5:24)));
    const blend=Math.max(lift,this.towerMix||0);
    if(blend<.001||g.action&&!lift)return;
    const a=h.waist,b=m.waist,center=a.clone().lerp(b,.49);
    const follow=Math.atan2(center.x,Math.max(7,center.z+20));
    const dx=a.x-b.x,dz=a.z-b.z;
    const cross=dx*Math.cos(follow)-dz*Math.sin(follow);
    if(Math.abs(cross)>1.6||!this.shoulder)this.shoulder=cross<0?-1:1;
    const side=this.shoulder*(dz>=0?-1:1);
    if(this.nearSide==null||Math.abs(dx)>=1.2)this.nearSide=dx<0?-1:1;
    const extra=ramp(-dz,0,1.6),offset=(phone?.13:.31)*(1-ramp(Math.abs(cross),.08,2.88));
    const spread=mix(side*offset,this.nearSide*(phone?1.05:1.35),extra);
    const entry=v&&v.span===FLOOR_RULES.tearTime;
    const pitch=lift*(1-ramp(age,.01,entry?1.1:.55));
    const want=follow+spread+side*(phone?.05:.085)*pitch;
    if(this.towerYaw==null||this.towerMix<.01)this.towerYaw=want;
    this.towerYaw+=clamp(foldAngle(want-this.towerYaw)*(1-Math.exp(-delta*6)),-3*delta,3*delta);
    const yaw=this.towerYaw,sx=Math.sin(yaw),cz=Math.cos(yaw);
    const lens=phone?62:50,H=Math.tan(lens*PI/360),W=H*c.aspect;
    const tip=Math.max(m.mouth.y+.39,m.top.y,h.head.y+.23);
    const toe=Math.max(0,Math.min(h.footL.y,h.footR.y));
    center.y=mix(toe,tip,phone?.50:.49);
    const highCap=g.kind===3&&lift&&!entry&&g.lastImpact?.stage===2;
    const height=mix(phone?2.33:1.88,entry?4.64:highCap?a.y+4:.72,pitch);
    let backDist=phone?6.5:5.25;
    for(const x of [h.footL,h.footR,h.head,h.handL,h.handR,m.waist,m.mouth,m.top]){
      const rx=x.x-center.x,rz=x.z-center.z;
      const margin=x===m.waist?1.27:x===m.top?[.86,1.45,1.06,1.61][g.kind]:.38,depth=rx*sx+rz*cz;
      backDist=Math.max(backDist,depth+(Math.abs(rx*cz-rz*sx)+margin)/(W*.9),
        depth+(Math.abs(x.y-center.y)+.41)/(H*.88));
    }
    const wide=entry?1+lift*.41:1;
    if(!this.range||age<.018)this.range=backDist;
    this.range=Math.max(backDist,mix(this.range,backDist,1-Math.exp(-delta*7.5)));
    const radius=this.range*wide+(g.duel.e.state==='gloat'?1.12*Math.sin(PI*clamp((g.time-g.halfAt)/.6,0,1)):0);
    const pos=c.position.clone(),quat=c.quaternion.clone();
    c.position.set(center.x+sx*radius,height,center.z+cz*radius);
    c.lookAt(center);c.rotation.z=-.4*g.yardTilt;c.fov=mix(c.fov,lens,blend);
    c.position.lerp(pos,1-blend);c.quaternion.slerp(quat,1-blend);
  }
  // Five moving capsules plus the current head. Keep all probes in the
  // camera's world space even when the suspended courtyard tilts.
  // Fifteen bone-space pieces. Predict both the occluder and the player
  // in platform space, so travelling up the tower doesn't count as a jump.
  prepare(stage,g,h){
    stage.platform.updateMatrixWorld(true);
    const rig=stage.giant,space=this.space=stage.platform.matrixWorld,rows=stage.bodies.live;
    const fresh=this.tracked!==g.duel||this.lastKind!==g.kind;
    const dt=fresh?0:g.reelTime-this.lastFrame;
    this.lastFrame=g.reelTime;this.tracked=g.duel;this.lastKind=g.kind;
    const ahead=(future,q,old,max)=>{
      future.copy(q);
      if(dt>.001&&dt<.19){
        const v=(this.speedV??=V3()).subVectors(q,old);
        if(v.lengthSq()<2.25){
          v.multiplyScalar(.20/dt);if(v.lengthSq()>max*max)v.setLength(max);
          future.add(v);
        }
      }
      old.copy(q);
    };
    const caps=this.caps??=Array.from({length:15},()=>({a:V3(),b:V3(),pa:V3(),pb:V3(),r:0}));
    const next=this.futureCaps??=caps.map(()=>({a:V3(),b:V3(),r:0}));
    const span=(i,id,j,k)=>{
      const c=caps[i],n=next[i],d=rows.find(s=>s.id===id);
      if(!d||d.center.y< -25){n.r=c.r=0;return}
      const bone=rig.bones[id],s=bone.elements;
      const width=Math.hypot(s[0],s[1],s[2]),depth=Math.hypot(s[8],s[9],s[10]),sy=Math.hypot(s[4],s[5],s[6]);
      let radius=.03;
      for(let r=j;r<=k;r++){
        radius=Math.max(radius,d.rows[r].a*width,d.rows[r].c*depth);
      }
      const half=d.size*(k-j+1)*.5,off=Math.min(half,.68*radius/Math.max(.01,sy));
      const put=(p,y)=>{
        const row=d.rows[clamp(Math.floor(y/d.size),0,11)];
        p.set(row.x,d.lo+y,row.z).applyMatrix4(bone).applyMatrix4(space);
      };
      put(c.a,j*d.size+off);put(c.b,(k+1)*d.size-off);
      n.r=c.r=radius*.955;
      ahead(n.a,c.a,c.pa,1.5);ahead(n.b,c.b,c.pb,1.5);
    };
    span(0,1,0,7);span(1,1,7,11);span(2,10,0,11);span(3,16,0,11);
    for(let i=0;i<8;i++)span(4+i,[5,6,14,15,17,18,19,20][i],0,11);
    span(12,rig.head[0],0,11);span(13,rig.head[3],0,11);span(14,rig.head[1],0,11);
    const pts=this.focusPts??=Array.from({length:5},()=>V3());
    const old=this.focusOld??=pts.map(()=>V3()),forecast=this.forecast??=pts.map(()=>V3());
    this.skull=pts[0].copy(h.head).applyMatrix4(space);
    this.chest=pts[1].copy(h.waist).lerp(h.head,.53).applyMatrix4(space);
    this.hip=pts[2].copy(h.waist).applyMatrix4(space);
    pts[3].copy(h.kneeL).applyMatrix4(space);pts[4].copy(h.kneeR).applyMatrix4(space);
    for(let i=0;i<5;i++)ahead(forecast[i],pts[i],old[i],1.2);
    (this.pivot??=V3()).copy(this.chest).lerp(this.skull,.18);
    this.occluder=rig.mesh.visible&&!stage.ink.two&&!g.absent();
    this.flashNow=stage.powers.flash&&!g.visitor;
    if(this.flashing&&!this.flashNow){this.out=null;this.at=-100;this.avoid=null;this.towerMix=0}
    this.flashing=this.flashNow;
  }
  // Closest distance between the finite sight line and a bone segment.
  blocked(eye,target,margin=.11,caps=this.caps){
    if(!this.occluder)return false;
    const d=(this.ray??=V3()).subVectors(target,eye),length=d.length();
    if(length<=margin)return false;
    d.multiplyScalar(1/length);
    const axis=this.axis??=V3(),w=this.gap??=V3();
    for(const {a,b,r} of caps){
      if(!r)continue;
      axis.subVectors(b,a);w.subVectors(eye,a);
      const uu=axis.lengthSq(),du=d.dot(axis),dw=d.dot(w),uw=axis.dot(w);
      const den=uu-du*du;
      let s=den>1e-7?clamp((du*uw-dw*uu)/den,0,length-margin):0;
      const u=uu>1e-7?clamp((uw+du*s)/uu,0,1):0;
      s=clamp(du*u-dw,0,length-margin);
      if(w.addScaledVector(d,s).addScaledVector(axis,-u).lengthSq()<r*r)return true;
    }
    return false;
  }
  cover(q,predict=false){
    const pts=predict?this.forecast:this.focusPts,caps=predict?this.futureCaps:this.caps;
    let cost=0;
    for(let i=0;i<5;i++)if(this.blocked(q,pts[i],.13,caps))cost+=i<2?5:i===2?2:1;
    return cost;
  }
  guardHero(g,h,m){
    const cam=this.cam,now=g.reelTime,eye=cam.position,anchor=this.pivot;
    if(this.run!==g.duel||now<this.sightTime){
      this.run=g.duel;this.sightTime=now;this.blockAge=0;this.align=0;this.avoid=null;this.sideUntil=-10;this.prefer=1;
    }
    const dt=clamp(now-this.sightTime,0,.15);this.sightTime=now;
    if(g.action?.id==='stop'||g.clock-g.aimed<.8||g.wideShot||!this.occluder||this.flashNow){
      this.avoid=null;this.blockAge=this.occluder&&!g.wideShot&&this.cover(eye)>0?this.blockAge+dt:0;return;
    }
    const up=this.upAxis??=V3(0,1,0),candidate=this.candidate??=V3();
    const offset=(this.boom??=V3()).subVectors(eye,anchor),edge=FLOOR_RULES.cameraWall+.05;
    const orbit=(a,y)=>{candidate.copy(offset).applyAxisAngle(up,a).add(anchor);candidate.y+=y;return candidate};
    const cut=g.action||g.finisher||g.p.attack||g.viewMove||null;
    const v=this.avoid??={a:0,y:0,to:0,lift:0,stay:-1,cut:null};
    const start=cut&&v.cut!==cut;
    const active=orbit(v.a,v.y),cost=this.cover(active),future=this.cover(active,true);
    if(start||!cut&&now>=v.stay&&(cost||future>=4||v.to||v.lift)){
      let score=Infinity,best=0,rise=0;
      search:for(const y of [0,1.5,3]){
        for(let i=0;i<=12;i++)for(let sign=1;sign>=-1;sign-=2){
          if(sign<0&&(!i||now<this.sideUntil))continue;
          const a=this.prefer*sign*i*PI/15,q=orbit(a,y);
          if(q.z<edge)continue;
          const c=this.cover(q),n=this.cover(q,true);
          const price=c*12+n*2+i*.17+y*.59+(!start?Math.abs(a-v.a)*.11:0);
          if(price<score){score=price;best=a;rise=y}
          if(!c&&!n)break search;
        }
      }
      if(best&&Math.sign(best)!==this.prefer){this.prefer=Math.sign(best);this.sideUntil=now+.6}
      else if(best&&!v.to)this.sideUntil=Math.max(this.sideUntil,now+.6);
      v.to=best;v.lift=rise;v.stay=now+.23;
      if(start){v.a=best;v.y=rise}
    }
    v.cut=cut;
    const rate=1-Math.exp(-11*dt),step=dt*2*PI/3;
    v.a+=clamp((v.to-v.a)*rate,-step,step);v.y+=clamp((v.lift-v.y)*rate,-6*dt,6*dt);
    if(Math.abs(v.a)+v.y>.0003){
      eye.copy(orbit(v.a,v.y));eye.z=Math.max(edge,eye.z);
      const spin=(this.spin??=cam.quaternion.clone()).setFromAxisAngle(up,v.a);
      cam.quaternion.premultiply(spin);
      if(v.y>.001){
        const q=(this.savedAim??=cam.quaternion.clone()).copy(cam.quaternion);
        cam.lookAt(anchor);cam.quaternion.slerp(q,1-clamp(v.y/3,0,1));
      }
      cam.updateMatrixWorld(true);
    }
    this.blockAge=this.cover(eye)>0?this.blockAge+dt:0;


    // Keep the head and belt in the central 80%. Ease only when near a
    // border. On a cut behind the eye, aim at Aman on that very frame.
    const screen=this.screen??=V3();
    let extent=0;
    for(const p of [this.skull,this.chest,this.hip]){
      const q=screen.copy(p).project(cam);
      extent=Math.max(extent,q.z>=1||q.z<=-1?3:Math.max(Math.abs(q.x),Math.abs(q.y)));
    }
    this.align=clamp(this.align+(extent>.78?dt/.15:-dt/.25),0,1);
    if(extent>.78||this.align>0){
      const goal=(this.sightGoal??=V3()).copy(this.skull).lerp(this.hip,.5);
      const old=(this.savedAim??=cam.quaternion.clone()).copy(cam.quaternion);
      const need=.58*this.skull.distanceTo(this.hip)/(Math.tan(cam.fov*PI/360)*Math.min(cam.aspect,1)*.8);
      const dist=eye.distanceTo(goal);
      if(dist<need&&dist>.001)eye.sub(goal).multiplyScalar(need/dist).add(goal);
      this.safeCamera(goal);cam.lookAt(goal);
      const k=Math.max(this.align,clamp(1-.75/Math.max(extent,.001),0,1));
      cam.quaternion.slerp(old,extent>=1.12?0:1-k);cam.updateMatrixWorld(true);
    }
    g.screenYaw=cam.rotation.y;
  }
  wallShot(g,phone){
    const a=g.airMove,b=g.p.attack,up=a?.kind==='high',down=b?.high;
    if(!up&&!down){this.wallYaw=null;return false}
    const c=this.cam,base=this.pivot,yaw=up?a.dir:Math.atan2(g.duel.e.x-g.p.x,g.duel.e.z-g.p.z);
    const landing=down?ramp(b.age,.08,b.cfg.contact):0;
    const high=up?ramp(a.age,.18,.96):1;
    const lift=mix(-Math.min(5.8,base.y-.64),1.31,landing);
    const r=(5.1+high*1.1+landing*.95)*(phone?1.25:1);
    let best=Infinity,win=0;
    const pos=angle=>V3(base.x+r*Math.sin(angle),Math.max(.52,base.y+lift),base.z+r*Math.cos(angle));
    const preferred=this.wallYaw??(yaw+1.17);
    for(const k of [0,1,-1,2,-2,3,-3,4,-4,5,-5,6]){
      const angle=preferred+k*PI/6,eye=pos(angle);
      if(eye.z<FLOOR_RULES.cameraWall+.3)continue;
      const price=5*this.cover(eye)+this.cover(eye,true)+.11*Math.abs(k);
      if(price<best){best=price;win=angle}
      if(!price)break;
    }
    this.wallYaw=win;c.position.copy(pos(win));
    c.fov=phone?55:48;c.lookAt(base);c.updateProjectionMatrix();c.updateMatrixWorld(true);
    this.blockAge=0;this.avoid=null;g.screenYaw=c.rotation.y;
    return true;
  }
  frameAction(g,h,m,phone){
    const cam=this.cam,p=g.p,e=g.duel.e,active=g.action;
    const home=cam.position.clone(),homeLens=cam.fov,straight=cam.quaternion.clone();
    const centre=h.waist.clone().lerp(h.head,.38);
    const focal=m.mouth.clone().lerp(m.waist,.49);
    const points={hero:centre,giant:m.waist,mark:m.mark||focal,torso:focal,middle:focal.clone().lerp(centre,.40)};
    const b=p.attack,last=g.lastImpact,ago=last?g.clock-last.at:1e4;
    const point=(location,deg,radius,height)=>{
      const a=deg*PI/180+(active?.angle??towards(e,p));
      return V3(location.x+Math.sin(a)*radius,height,location.z+Math.cos(a)*radius);
    };
    let desired=null,target=null,fov=homeLens,tilt=0,k=1;
    const film=active?.film&&!active.returned;
    if(b?.stone){
      const a=b.facing+1.02;
      target=centre.clone();target.y=Math.max(.75,centre.y-.15);
      desired=V3(centre.x+4.32*Math.sin(a),target.y+.91,centre.z+4.32*Math.cos(a));fov=phone?61:51;
    }else if(g.finisher){
      const f=g.finisher,r=CLIMB_SHOTS.finisher[phone?'phone':'wide'];
      const flip=ramp(f.age,1.18,1.45);
      const head=m.mouth.clone().lerp(m.top,.15+.65*flip);
      const focus=V3(e.x+2.12*Math.sin(f.angle),4.96,e.z+2.12*Math.cos(f.angle));
      focus.lerp(centre,.21+.51*flip);
      target=focus.clone().lerp(head,phone?.24:.27);
      const sign=Math.cos(f.angle+r[4]*PI/180)<Math.cos(f.angle-r[4]*PI/180)?-1:1;
      desired=point(focus,sign*r[4],r[0]+.65*flip,focus.y+r[2]);
      fov=r[3];this.towerMix=0;
    }else if(film){
      const rows=POWER_ROWS[active.id].shots,r=rows[active.key],s=rows[Math.min(rows.length-1,active.key+1)];
      const mode=phone?'phone':'wide',v=r[mode],u=s[mode],t=active.blend;
      const pivot=points[r.who].clone().lerp(points[s.who],t);
      const blend=i=>mix(v[i],u[i],t);
      desired=point(pivot,blend(0),blend(1),blend(2));
      target=points[r.target].clone().lerp(points[s.target],t);fov=blend(3);tilt=blend(4)*PI/180;
      if(active.id==='flash'&&active.hits){
        const facing=desired.clone().sub(target).normalize();
        desired.copy(target).addScaledVector(facing,3.7);
      }else if(active.id==='stop'){
        // Choose the clear shoulder on entry, then stay on that arc.
        const base=active.stopView??=towards(e,p);
        target=centre.clone().lerp(focal,.25);
        const side=sign=>{
          const a=base+sign*(26+17*ramp(active.age,0,3.72))*PI/180;
          desired.set(centre.x+Math.sin(a)*(phone?5.6:4.9),centre.y+1.31,centre.z+Math.cos(a)*(phone?5.6:4.9));
          return this.cover(desired)+(desired.z<FLOOR_RULES.cameraWall?40:0);
        };
        if(!active.shoulder)active.shoulder=side(1)<=side(-1)?1:-1;
        if(side(active.shoulder)>0){
          const a=base+active.shoulder*PI/16;
          desired.set(centre.x+Math.sin(a)*5.4,centre.y+1.54,centre.z+Math.cos(a)*5.4);
        }
        fov=phone?56:44;
      }
      if(active.quake){
        desired.y+=Math.sin(active.age*131)*.046*active.quake;
        desired.x+=Math.cos(active.age*103)*.028*active.quake;
      }
    }else if(!active&&!g.armoured()&&g.viewMove?.name!=='launch'&&g.viewMove?.name!=='slip'&&
        (b||last?.stage===2&&ago<.36)){
      const heavy=last?.stage===2&&ago<.36&&(!b||b.type===2);
      const type=b?.type??2,sign=type===0?-1:1;
      const blend=b?clamp(b.age/b.cfg.duration,0,1):1;
      const aim=type===2?m.top:type===1?m.mouth:m.waist;
      const u=b?clamp(b.age/b.cfg.contact,0,1):1;
      const strike=centre.clone().lerp(h.handL,type===0?.31:.14).lerp(h.handR,type===1?.31:.14);
      target=strike.clone().lerp(aim,(b?.inReach||heavy)?.115:.02);
      const dist=phone?4.32:3.55;
      const angle=sign*(26+27*u+6*blend);
      const sidePoint=(turn,d,y)=>{
        const l=point(centre,turn,d,y),r=point(centre,-turn,d,y);
        return l.z<FLOOR_RULES.cameraWall+.5||l.z<centre.z&&r.z>l.z?r:l;
      };
      desired=sidePoint(angle,dist-.49*blend,type===2&&g.kind===3?centre.y+4:Math.max(.58,centre.y-.39-.47*u));
      fov=phone?53:44;
      k=b?ramp(b.age,0,.086)*(1-ramp(blend,.57,1)):0;
      if(heavy){
        desired=sidePoint(phone?37:58,phone?4.9:4.18,g.kind===3?centre.y+4:.5);
        k=1-ramp(ago,.30,.36);target=centre.clone().lerp(focal,.14);
        fov=phone?46:38;
      }
      if(last&&ago<.28)desired.addScaledVector(V3(-Math.sin(last.angle),0,-Math.cos(last.angle)),(last.stage===2?.35:.15)*ramp(ago,0,.03)*(1-ramp(ago,.03,.28)));
    }
    if(desired){
      cam.position.copy(desired);cam.lookAt(target);cam.rotation.z+=tilt;
      cam.position.lerp(home,1-k);cam.quaternion.slerp(straight,1-k);cam.fov=mix(homeLens,fov,k);
      if(film){
        const saved=this.out??={pos:V3(),q:cam.quaternion.clone(),lens:cam.fov};
        saved.pos.copy(cam.position);saved.q.copy(cam.quaternion);saved.lens=cam.fov;
      }
    }
    if(!film&&this.out){
      const t=ramp(g.clock-g.rejoin,0,.25);
      cam.position.lerp(this.out.pos,1-t);cam.quaternion.slerp(this.out.q,1-t);
      cam.fov=mix(this.out.lens,cam.fov,t);
      if(t>=1)this.out=null;
    }
    if(!g.finisher)this.towerFrame(g,h,m,phone);
    this.safeCamera((film||g.finisher)&&target?target:centre.clone().lerp(focal,.42));
    cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    g.screenYaw=cam.rotation.y;
  }
  fit(g,h,m){
    const cam=this.cam,p=g.p,e=g.duel.e,phone=g.phone||cam.aspect<.82;
    const dt=Math.max(0,Math.min(.25,g.clock-this.at));this.at=g.clock;
    const mode=phone?'phone':'wide',white=g.white(),cut=g.viewMove;
    const shot=cut&&!(cut.name==='heavy'&&white)?CLIMB_SHOTS[cut.name]:null;
    const home=g.homeAt!=null&&g.clock-g.homeAt<.017;
    if(home||shot?.duration&&cut.name==='heavy')this.read=0;
    else this.read=clamp(this.read+dt*(white?1/CLIMB_SHOTS.white.ease:-1/CLIMB_SHOTS.normal.ease),0,1);
    const read=ramp(this.read),base=CLIMB_SHOTS.normal[mode],high=CLIMB_SHOTS.white[mode];
    const n=i=>shot?shot[mode][i]:mix(base[i],high[i],read);
    const slipped=shot&&cut.name==='slip',cTime=shot?(g.clock-cut.start)/cut.duration:0;
    const launch=cut?.name==='launch',airage=g.clock-g.breakAt;
    const pushOut=launch?ramp(airage,0,.16)*(1-ramp(airage,.88,1.2)):0;
    let bearing=shot?cut.angle+n(4)*(slipped?cut.sign:1)*PI/180:g.look;
    let back=n(0),offset=n(1),elevation=n(2),lens=n(3);
    if(slipped){back+=.66*(1-ramp(cTime,0,.49));offset*=cut.sign}
    if(launch){
      const u=clamp(airage/1.2,0,1);
      bearing=turnFace(g.look,.49-.68*u,pushOut);
      back=mix(base[0],back,pushOut);offset=mix(base[1],offset,pushOut);
      elevation=mix(base[2],elevation,pushOut);lens=mix(base[3],lens,pushOut);
    }
    const since=g.clock-g.dropAt,fall=ramp(since,0,.1)*(1-ramp(since,.1,.7));
    if(fall>0&&!launch)lens=mix(lens,72,fall);
    const sx=Math.sin(bearing),sz=Math.cos(bearing),face=towards(e,p);
    if(!shot&&(!g.mouseUsed||g.autoLook)){
      // Keep an open line past the shoulder. Ease after a steering change.
      const lead=clamp(Math.sin(foldAngle(bearing-face))*spaceFrom(p,e),-1,1);
      offset+=lead*.29;
    }
    let ax=p.x,az=p.z;
    if(shot){
      const a=slipped?.45:.24;
      ax=mix(p.x,slipped?cut.x:e.x,a);az=mix(p.z,slipped?cut.z:e.z,a);
    }

    const impact=g.lastImpact;
    if(impact){
      const secs=g.clock-impact.at,f=ramp(secs,0,.03)*(1-ramp(secs,.03,.28));
      const push=f*(impact.stage===2?.35:.15);
      ax-=Math.sin(impact.angle)*push;az-=Math.cos(impact.angle)*push;
    }
    const followAir=clamp((h.waist.y-.86)*.38,0,3.15);
    this.lift=shot||home?0:mix(this.lift,followAir,1-Math.exp(-dt*16));
    const lag=clamp(g.liftSpeed*.10,-.85,1.18);
    elevation=Math.max(.51,elevation+this.lift*(1-pushOut)-lag*(1-pushOut));
    let cx=ax+sx*back+sz*offset,cz=az+sz*back-sx*offset;
    if(!shot&&g.mouseUsed&&!g.autoLook){
      const orbit=Math.sin(g.elevation);
      elevation+=back*orbit;cx-=sx*back*(1-Math.cos(g.elevation));cz-=sz*back*(1-Math.cos(g.elevation));
    }
    elevation=Math.max(.38,elevation);
    // Use the actual posed limbs for the lens limits, including the apex of the flip.
    const pts=[h.footL,h.footR,h.head,h.handL,h.handR,m.mouth,m.top,m.footL,m.footR,m.waist];
    if(white||slipped)pts.push(m.fist);
    if(white&&e.atk==='blow')pts.push({x:e.ax,y:0,z:e.az});
    const H=lens*PI/360,W=Math.atan(Math.tan(H)*cam.aspect);
    g.manualLimit=Math.atan(.70*Math.tan(W));
    const aiming=!shot&&g.mouseUsed&&!g.autoLook;
    const focus=phone?.57:shot?.51:.46;
    const tx=mix(h.waist.x,m.waist.x,focus),tz=mix(h.waist.z,m.waist.z,focus);
    const look=Math.atan2(cx-tx,cz-tz);
    let yaw=aiming?bearing:look;
    if(!shot&&!aiming){
      const correction=foldAngle(yaw-bearing);
      yaw=bearing+clamp(correction,-.60,.60);
    }
    const ux=Math.sin(yaw),uz=Math.cos(yaw);
    const bounds=pull=>{
      let lo=Infinity,hi=-Infinity,le=-Infinity,ri=Infinity;
      for(const pt of pts){
        const dx=cx-pt.x,dz=cz-pt.z;
        const distance=dx*ux+dz*uz+pull;
        const side=dx*uz-dz*ux;
        const hPad=pt===m.top?.21:pt===h.head?.18:.11;
        const dy=pt.y-elevation,D=Math.max(.015,distance);
        lo=Math.min(lo,Math.atan2(dy-hPad,D));hi=Math.max(hi,Math.atan2(dy+hPad,D));
        const x=Math.atan2(side,D);
        le=Math.max(le,x-W*.865);ri=Math.min(ri,x+W*.865);
        if(distance<.36){le=PI;ri=-PI}
      }
      return {lo,hi,le,ri};
    };
    const vPad=phone?.83:.895;
    const inside=b=>b.hi-b.lo<2*H*vPad&&b.le<=b.ri;
    let needed=0,box=bounds(0);
    if(!aiming&&!inside(box)){
      let a=0,b=13;for(let i=0;i<7;i++){const q=(a+b)*.5;if(inside(bounds(q)))b=q;else a=q}
      needed=b;
    }
    this.extra=shot||home||aiming?needed:Math.max(needed,this.extra-dt*7.5);
    if(this.extra){box=bounds(this.extra);cx+=ux*this.extra;cz+=uz*this.extra}
    const target=(box.hi+box.lo)*.5-.114*pushOut;
    const angle=aiming?Math.atan2(1.65-elevation,back):target;
    const speed=1-Math.exp(-dt*15);
    if(shot||home||this.at<.01){this.tilt=angle;this.pan=0}
    else this.tilt=mix(this.tilt,angle,speed);
    if(!aiming){
      this.tilt=clamp(this.tilt,box.hi-H*vPad,box.lo+H*vPad);
      this.pan=clamp(mix(this.pan,0,speed),box.le,box.ri);
      yaw+=this.pan;
    }else this.pan=0;
    cam.position.set(cx,elevation,cz);
    cam.rotation.set(this.tilt,yaw,-g.yardTilt*.5,'YXZ');
    cam.far=430;
    cam.fov=lens;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    const rest=this.normalPose??={p:V3(),q:cam.quaternion.clone()};
    rest.p.copy(cam.position);rest.q.copy(cam.quaternion);rest.lens=cam.fov;
    if(!g.visitor&&!this.skipGuard&&this.wallShot(g,phone))return cam;
    this.frameAction(g,h,m,phone);
    if(!g.visitor&&!this.skipGuard)this.guardHero(g,h,m);
    if(!g.autoLook&&!g.action&&!cut&&!g.visitor&&!g.finisher){
      const pt=(this.giantScreen??=V3()).copy(m.waist).lerp(m.mouth,.32).project(cam);
      g.outOfFrame=Math.abs(pt.x)>.70||Math.abs(pt.y)>.70||pt.z>1;
    }
    return cam;
  }
}

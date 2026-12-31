"use strict";
// The clock for the finish is independent of the score and the fight clock.
// Play the approach at 1/3 speed, stop both actors together, then let go.
class LastCatch{
  constructor(stage){this.s=stage;this.active=false;this.inv=new THREE.Matrix4()}
  clear(){
    const s=this.s;
    s.powers.wind.rig.mesh.visible=false;s.guest.pose({visitor:null},null);
    s.shots.at=-100;s.yard.best=-1;this.active=false;
  }
  // Solve from the animated knuckles to the blocking hand. Wrist and cuff
  // share one point, even as Lucky yields the last quarter metre of his step.
  hand(guest,fist,u){
    const actor=guest.actor,r=actor.rig,m=actor.marks,wear=guest.extra;
    if(u<=0)return;
    const pocket=V3(-.15,-.067,-.134).applyMatrix4(r.bones[1]);
    const palm=fist.clone().add(V3(0,-.072,-.083));
    const wrist=pocket.lerp(palm,u);
    wrist.x+=.162*Math.sin(PI*u);wrist.z+=.118*Math.sin(PI*u);
    const local=wrist.clone().applyMatrix4(this.inv.copy(r.bones[1]).invert());
    actor.arm(-1,local.x,local.y,local.z,-.63,-.84,.22,-.14);
    r.off(15);
    const elbow=m.elbowL.clone().applyMatrix4(this.inv);
    actor.segment(14,1,elbow,local,.65);
    m.handL.copy(wrist);m.handL.y+=.072*u;
    wear.pose(6,-1,wrist.x,wrist.y,wrist.z,-.23*(1-u),.09*(1-u),-1.55*(1-u),.35+.65*ramp(u,0,.60));
  }
  storm(c,t){
    const {rig,items}=this.s.powers.wind;
    rig.mesh.visible=t>=0&&t<1.05;
    if(!rig.mesh.visible)return;
    // Use the same pots, onions and milk tins. They spiral up from outside
    // the stance, tighten at the glove, and tumble clear when time resumes.
    const fall=ramp(t,1.55,2.56),rise=Math.min(.9,t);
    for(let i=0;i<items.length;i++){
      const item=items[i];
      if(i>=16||item.kind==='awning'){rig.off(i);continue}
      const f=i/16,angle=TAU*(f+rise*(.76+.16*(i%2))+.15*fall);
      const lift=ramp(rise,.009*i,.58+.017*i);
      const weight=(.047+.014*(i%3))/item.w;
      const radius=.235+.088*(i%2)+fall*.72;
      const x=c.x+.196+radius*Math.cos(angle),y=c.y+radius*Math.sin(angle);
      const z=c.z+.11*Math.sin(angle*2)-.085+.05*(i%3);
      const side=i%2?1:-1;
      const level=.081+fall*.015;
      const px=mix(side*(.62+.31*Math.cos(f*TAU)),x,lift)+.37*fall*side;
      const py=Math.max(level,mix(level,y,lift)-fall*fall*2.57);
      const pz=mix(.37*Math.sin(f*TAU),z,lift)+.19*fall*side;
      const size=weight*ramp(t,.008*i,.008*i+.15)*(1-ramp(t,.85,1.05));
      rig.pose(i,-1,px,py,pz,angle,f*7+rise+fall*4,angle*.78,size);
    }
  }
  draw(g){
    const s=this.s,guest=s.guest,aman=s.man,cam=s.camera,wide=cam.aspect>=.82;
    const T=g.punchAge,waiting=T<0,elapsed=waiting?0:Math.min(1.05,T)+Math.max(0,T-1.55);
    const k=waiting?g.endAge:g.punchAt+elapsed/3;
    const arm=T>=1.05-EPS?1:ramp(elapsed,.887,1.05),turn=ramp(elapsed,.19,.99);
    const release=ramp(T,1.55,1.82),slide=ramp(T,2.6,2.9);
    const wind=ramp(T,1.6,1.81)*(1-ramp(T,2.39,2.6));
    const at=elapsed;
    const time=g.time+k;
    if(!this.active){
      this.active=true;
      s.powers.after(g,s.hm,s.gm,cam);
      s.ink.mesh.visible=s.giant.mesh.visible=false;
      s.platform.visible=s.powers.moon.visible=true;
      if(s.sky)s.sky.visible=false;
      if(s.tree)s.tree.visible=false;
    }
    s.yard.follow(g);
    s.yard.tower.u.clock.value=time;
    s.yard.mark.visible=false;
    g.lightPower=arm>=1?.55:1;
    const recoil=Math.sin(PI*ramp(g.endAge,0,.32));
    const hero={x:0,y:0,z:.80-.13*turn-.042*slide,yaw:0,time,age:k,
      pose:'idle',wind:1+wind,updraft:wind*.51,liftPress:.5*turn-.20*release,less:s.less};
    const h=s.hm=aman.draw(null,hero);
    const load=ramp(at,0,.54)*(1-ramp(at,.54,.95));
    const drive=ramp(at,.44,1.05);
    aman.arm(1,.32+.102*load-.112*drive,-.235+.473*load+.693*drive,
      -.14+.237*load-.538*drive,.81,-.57,.47,.25+.49*drive);
    aman.arm(-1,-.32-.04*drive,-.24+.45*turn,-.112-.23*turn,-.74,-.47,.28,-.49);
    const v={stage:'final',time,age:k,missAt:-10,side:1,walk:0,
      x:0,y:0,z:-.667-.069*slide,yaw:PI};
    const l=guest.pose(g,s.gm,v);
    if(recoil>0){
      const delta=V3(0,-.112*recoil,0);
      moveActor(guest.actor,l,delta);
      for(const b of guest.extra.bones)b.elements[13]+=delta.y;
    }
    const hip=l.waist.clone().applyMatrix4(this.inv.copy(guest.actor.rig.bones[0]).invert());
    for(const side of [-1,1]){
      guest.actor.leg(side,.214*side,0,side<0?.022+.25*slide:.019,-side*.16,
        side<0?-.042*Math.sin(slide*PI):0,0,hip.x,hip.y-.052,hip.z,.258,0);
    }
    this.hand(guest,h.handR,arm);
    this.storm(h.handR,waiting?-1:T<1.55?Math.min(T,1.05):T);
    // Both faces and the tiny gap between the hands are in the same plane.
    // Follow the recoil down to the shoe, then stay wide for the last line.
    const push=ramp(at,.05,1.05)*(1-ramp(T,1.72,2.53));
    const ground=wide?ramp(T,2.48,2.6)*(1-ramp(T,2.95,3.23)):0;
    const aim=V3(.11,mix(1.12,1.705,push)-.846*ground,-.024-.08*ground);
    const distance=mix(wide?3.46:3.76,wide?2.26:2.69,push)-ground*1.55;
    const angle=.22-.143*turn-.25*ground;
    cam.position.set(aim.x+distance*Math.cos(angle),mix(1.03,1.54,push)-.75*ground-.034*recoil,
      aim.z+distance*Math.sin(angle));
    cam.far=460;cam.near=.04;
    const height=Math.max(mix(2.63,1.32,push)-1.22*ground,(2.31-.32*push-.93*ground)/cam.aspect);
    const tight=ramp(T,.975,1.05)*(1-ramp(T,1.55,1.75));
    aim.lerp(h.handR,tight);
    const viewHeight=mix(height,.93/cam.aspect,tight);
    cam.fov=360/PI*Math.atan(viewHeight/(2*cam.position.distanceTo(aim)));cam.lookAt(aim);
    cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    s.court.draw({time,hero:{...hero,footL:h.footL,footR:h.footR},enemy:{...v,footL:l.footL,footR:l.footR},
      events:[],effects:false,camera:cam,wind:1+wind,elevator:g,reduced:s.less});
    s.renderer.render(s.scene,cam);
  }
}

// A small, locally drawn scoreboard. Redraw only once for a completed run.
function chalkTime(canvas,word){
  const glyphs=[
    'M33 4C9 1 3 38 4 65Q4 102 24 98C45 96 56 63 54 28Q52 3 33 4Z',
    'M8 26L34 5L26 96M10 97L44 96',
    'M7 27C18 -10 65 1 49 33Q43 47 4 95L54 94',
    'M8 16Q50 -12 51 18Q49 34 22 48C80 45 41 119 2 90',
    'M43 98L50 5L3 64L56 62',
    'M54 5L14 7L8 46C60 23 64 100 22 97Q9 97 4 90',
    'M49 7C18 -8 -3 55 7 84C23 117 61 84 48 57Q36 36 8 60',
    'M5 8L54 5Q25 56 13 98M12 51L42 49',
    'M25 48C-11 35 16 -6 43 7Q69 22 25 48C-29 78 29 122 49 82Q57 61 25 48Z',
    'M47 48C19 70 -3 43 12 17C30 -11 57 9 50 41Q45 81 13 97'
  ];
  const w=word.length*72-32;
  canvas.width=w*4;canvas.height=456;
  const ctx=canvas.getContext('2d');ctx.scale(4,4);ctx.translate(9,6);ctx.lineCap='round';ctx.lineJoin='round';
  let seed=4153;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>0)/4294967296;
  ctx.strokeStyle=ctx.fillStyle='#fff3d8';
  for(const c of word){
    if(c===':'){
      for(const y of [34,73]){ctx.beginPath();ctx.arc(10,y,5.3,0,TAU);ctx.fill()}
      ctx.translate(34,0);continue;
    }
    const path=new Path2D(glyphs[+c]);
    ctx.save();ctx.rotate(.018*rand()-.009);
    for(let j=0;j<9;j++){
      ctx.save();ctx.translate(3*rand()-1.5,rand()*2-1);ctx.globalAlpha=.3;
      ctx.lineWidth=4+rand()*3.6;ctx.stroke(path);ctx.restore();
    }
    ctx.restore();ctx.translate(72,0);
  }
  ctx.globalCompositeOperation='destination-out';
  for(let i=0;i<6900;i++){ctx.globalAlpha=rand()*.74;ctx.fillRect(rand()*w-8,rand()*110-6,rand()*1.6,.25+rand()*.5)}
}

"use strict";
// Lucky uses Aman's joint lengths, but his clothing and timing are independent.
function guestWardrobe(actor,scene){
  const source=actor.mesh.geometry,geo=source.clone(),a=geo.attributes;
  for(let i=0;i<a.position.count;i++){
    const j=a.joint.getX(i),red=a.lit.getX(i),green=a.lit.getY(i);
    if(a.stroke.getX(i)<0)continue;
    let day,shade;
    if([10,11,16,17,42].includes(j)){
      day=red>.145?0x232634:0x141624;shade=0x0b101b;
    }else if(j===12||j===18){
      day=red>.23?0xf4eee0:0x91aac1;shade=red>.23?0x9eb4be:0x3c5163;
    }else if([1,4,6,7,13,19].includes(j)&&!(j===1&&a.position.getY(i)>.541&&green>.4)){
      day=red>.58?0xfff6df:red>.39?0xd8e0da:0x828f98;
      shade=red>.58?0xb7cbd2:0x667b8c;
    }
    if(day!=null){a.lit.setXYZ(i,...lineRGB(day));a.shade.setXYZ(i,...lineRGB(shade))}
  }
  actor.mesh.geometry=geo;actor.mesh.name='Lucky / white shirt';actor.rig.pen(1.16);
  const d=new Drawing(),dark=0x131624,blue=0x88cbe6;
  // The lining peeks out from behind both open sides. Jacket panels have
  // individual pivots so the hem trails the jump without crossing the legs.
  d.on(0);
  d.tube([[-.129,.506,-.079,.007],[-.098,.435,-.136,.007],[0,.374,-.168,.007],[.098,.435,-.136,.007],[.129,.506,-.079,.007]],0xffda91,0x907457,.4,7);
  d.egg(0,.369,-.172,.015,.022,.006,0xffdc92,0xcaa977,.22,7,4);
  d.loft([[.415,.31,.09,0,.121],[.518,.266,.119,0,.074],[.57,.152,.101,0,.043]],dark,0x080c17,.96,20);
  for(const side of [-1,1]){
    d.on(0);
    d.egg(.233*side,.413,.042,.122,.107,.164,0x242a39,0x0f111b,.87,16,9);
    d.patch([[.094*side,.516,-.083],[.165*side,.418,-.147],[.198*side,.195,-.109],[.278*side,.448,-.103],[.177*side,.523,-.051]],dark);
    d.tube([[.101*side,.515,-.088,.005],[.168*side,.418,-.151,.005],[.199*side,.211,-.114,.005]],0xb3dfea,blue,0,4);
    d.on(side<0?1:2);
    const corner=(x,y,z)=>[x*side,y,z];
    for(let j=0;j<7;j++){
      const panel=(i,v,ex=0)=>{
        const f=i/7,flutter=.023*Math.sin(f*3.5*PI)*v;
        return corner((.315+v*.139)*f,.45-.94*v+.072*v*(1-f),.21+.108*v-.164*f*f+flutter+ex);
      };
      for(let k=0;k<4;k++){
        const t=k*.25,l=t+.25;
        const strip=q=>[panel(j,t,q),panel(j+1,t,q),panel(j+1,l,q),panel(j,l,q)];
        d.patch(strip(-.007),j%2?0x5ba1c2:blue);
        d.patch(strip(.008),j%3===1?0x262c3d:dark);
      }
    }
    d.tube([corner(.285,.421,.049).concat(.092),corner(.324,.129,.135).concat(.078),corner(.389,-.107,.211).concat(.063),corner(.426,-.317,.246).concat(.066)],0x202638,0x0b1221,.88,10);
    d.tube([corner(.388,-.119,.129).concat(.007),corner(.424,-.319,.182).concat(.006)],blue,0x416f8f,.17,5);
  }
  // Stitched welt at the exact place where the sleeve disappears.
  d.on(0);
  d.patch([[-.231,.006,-.129],[-.201,.071,-.128],[-.128,.042,-.161],[-.16,-.056,-.149]],0x191f2b);
  d.tube([[-.225,.006,-.134,.006],[-.18,.032,-.151,.006],[-.135,.046,-.166,.005]],0x56616c,0x161922,.26,6);
  d.on(3);
  for(let i=0;i<5;i++){
    const x=i*.032-.011;
    d.tube([[x-.104,.151,-.057,.044],[x-.033,.102,-.14,.042],[x+.019,.049,-.153,.025],
      [x+.023,-.039+.02*Math.abs(i-2),-.148,.001]],i%2?0x171b27:0x252635,0x10111d,.54,7,.7);
  }
  d.on(4);
  d.egg(0,0,0,1,1,1,0xff9fbb,0xc55c80,.75,20,11);
  d.egg(-.28,.39,-.851,.158,.093,.082,0xffe0da,0xffc9cc,0,8,4);
  d.on(5);
  d.tube([[0,0,0,.018],[0,.53,0,.015],[0,.94,0,.013],[0,1,0,.004]],0xeaa777,0x964a33,.39,7);
  // Open left hand. The wrist is its pivot and +Z is the catching surface.
  d.on(6);
  const skin=0xf5b47f,shade=0xa04c32;
  d.loft([[-.018,.028,.022],[.014,.036,.024],[.045,.054,.027],[.082,.058,.026],[.104,.048,.021]],skin,shade,.53,14);
  d.egg(.032,.049,.014,.026,.039,.017,skin,shade,.37,10,7);
  for(let i=0;i<4;i++){
    const start=.039-.026*i,far=start*1.46,tip=[.194,.207,.193,.167][i],width=.014-i*.0008;
    d.tube([[start,.085,0,width],[start*1.21,.125,.003,width],[far,(tip+.13)/2,.009,width*.91],
      [far,tip-.006,.018,width*.82],[far,tip,.019,.005]],skin,shade,.46,9);
    d.tube([[start*1.21-.006,.126,.016,.0015],[start*1.21+.006,.127,.016,.001]],shade,shade,0,4);
  }
  d.tube([[.031,.044,.005,.023],[.067,.072,.019,.019],[.084,.09,.023,.016],[.095,.113,.029,.011],[.095,.12,.03,.005]],skin,shade,.44,9);
  d.tube([[-.043,.081,.022,.001],[.001,.073,.028,.002],[.019,.054,.03,.001]],shade,shade,0,5);
  // Aman's gripping hand opens flat over the lip. The fingertips share
  // the paving plane, while his wrist remains just outside the wall.
  d.on(7);
  d.egg(0,.003,-.052,.056,.026,.075,skin,shade,.57,12,7);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.026,len=[.188,.20,.185,.158][i];
    d.tube([[x,.004,-.082,.015],[x*1.2,-.005,-.138,.014],
      [x*1.35,-.014,-len+.008,.012],[x*1.35,-.017,-len,.007]],skin,shade,.44,8);
  }
  d.tube([[-.026,0,-.025,.024],[-.068,-.004,-.049,.018],[-.084,-.013,-.092,.012]],skin,shade,.49,8);
  const r=new Puppet(scene,d.bake(),1.02);Laugher.atNight(r);r.mesh.name='Lucky / jacket, chain and gum';return r;
}
function moveActor(actor,m,delta){
  for(const bone of actor.rig.bones){
    const a=bone.elements;a[12]+=delta.x;a[13]+=delta.y;a[14]+=delta.z;
  }
  for(const v of Object.values(m))if(v?.isVector3)v.add(delta);
}
class LuckyGuest{
  constructor(stage){
    this.stage=stage;this.active=false;this.actor=new Aman(stage.platform);
    this.extra=guestWardrobe(this.actor,stage.platform);
    Laugher.useLights(this.actor.rig,stage.court.u);Laugher.useLights(this.extra,stage.court.u);
    this.marks=this.actor.marks;this.inv=new THREE.Matrix4();
  }
  seated(side,k){
    const a=this.actor,r=a.rig,b=side<0?10:16,m=a.marks;
    const hip=V3(side*.097,-.07,.016);
    const knee=side<0?V3(-.128,-.17,-.477):V3(.205,-.006,-.41);
    const foot=side<0?V3(-.138,-.605,-.53):V3(-.231,-.132,-.567);
    const local=(id,v)=>v.clone().applyMatrix4(r.bones[id]).applyMatrix4(this.inv.copy(r.bones[0]).invert());
    const root=local(5,hip),mid=local(5,knee),sole=local(5,foot);
    const joint=side<0?m.kneeL:m.kneeR,shoe=side<0?m.footL:m.footR;
    mid.lerp(joint.clone().applyMatrix4(this.inv),1-k);
    sole.lerp(shoe.clone().applyMatrix4(this.inv).add(V3(0,.10,0)),1-k);
    a.segment(b,0,root,mid,.724);a.segment(b+1,0,mid,sole,.69);
    r.pose(b+2,0,sole.x,sole.y-.106,sole.z,side<0?.06:-.63,.12*k,-.18*side*k);
    joint.copy(mid).applyMatrix4(r.bones[0]);shoe.set(0,0,-.022).applyMatrix4(r.bones[b+2]);
  }
  vanish(g){
    const v=g.visitor;
    if(!v)return 0;
    if(v.stage==='taunt'&&v.pop)return ramp(v.age,.99,1.14);
    const t=v.age-v.blinkAt;
    return v.stage==='duel'&&t<.19?ramp(t,0,.062)*(1-ramp(t,.092,.19)):0;
  }
  pose(g,giant,final=null){
    const v=final||g.visitor,body=this.actor,r=body.rig,wear=this.extra;
    this.active=!!v;
    if(!v){body.hide();wear.mesh.visible=false;return}
    const e=final||g.duel.e,p=g.p,m=this.marks,state=v.stage;
    const sitting=state==='seat',jump=state==='jump',duel=state==='duel';
    const u=sitting?0:jump?clamp(v.age/.41,0,1):1,k=1-ramp(u,.04,.83);
    if(!final&&(sitting||!this.seat||this.seatFor!==v)){
      this.seat=giant.fist.clone();this.seatFor=v;
      // The valve end slopes down towards the viewer. Seat him on the
      // outer lip, away from the cuff rather than above the wrist joint.
      if(v.cooker){
        const forward=this.seat.clone().sub(giant.elbow);forward.y=0;
        this.seat.addScaledVector(forward.normalize(),.48);
        this.seat.y-=.104;
      }
    }
    const hand=final||this.seat;
    const x=mix(hand.x,e.x,u),z=mix(hand.z,e.z,u);
    if(sitting)this.seatYaw=Math.atan2(giant.elbow.x-giant.fist.x,giant.elbow.z-giant.fist.z);
    const yaw=sitting?this.seatYaw:jump?turnFace(this.seatYaw??towards(p,{x,z}),towards(p,{x,z}),ramp(u,0,.6)):e.yaw;
    const time=v.time,miss=v.age-v.missAt;
    const dodge=duel?(p.attack?.inReach&&!p.attack.contact?ramp(p.attack.age,p.attack.cfg.contact-.1,p.attack.cfg.contact):
       1-ramp(miss,0,.30)):0;
    const study=duel?(1-ramp(miss,1.01,1.28))*ramp(miss,.41,.72):0;
    const flick=state==='lift'?ramp(v.age,.198,.408):state==='tick'||state==='stop'?1:state==='fly'?1-ramp(v.age,.01,.192):0;
    const kick=duel?(p.attack&&!p.attack.contact?-v.side:v.side)*dodge:0;
    body.draw(null,{x,y:0,z,yaw,pose:duel&&!p.attack?'run':'idle',age:v.age,time,walk:e.walk*.63,wind:.65,lean:dodge});
    if(k>0){this.seated(-1,k);this.seated(1,k)}
    if(u<1){
      const y=(hand.y+.866-m.waist.y)*(1-u)+Math.sin(PI*u)*1.158;
      moveActor(body,m,V3(0,y,0));
    }
    // His left wrist remains in the hip seam, even while he is seated.
    body.arm(-1,-.15,-.076,-.134,-.67,-.22,.47,-.21,true);
    r.off(15);
    body.arm(1,.287-.079*study,-.263+.714*study,-.067-.325*study+.045*Math.sin(time*4),.65,-.48,.34,.48+.76*study);
    const tilt=.025*kick;
    r.pose(2,1,tilt,.731-.057*study-.015*dodge,-.019+.02*dodge,-.17*study-.18*kick,.23*study-.043,-.09*kick,.684);
    r.pose(3,2,.043*kick,.005,.009,-.15*kick,.045*Math.cos(time*5),-.21*kick);
    const gust=duel?v.side*(1-ramp(miss,.016,.21))*ramp(miss,-.012,.05):0;
    for(let i=0;i<3;i++){
      const lift=gust*(1-i*.18);
      r.pose(37+i,3,.023*kick+.034*lift,.018*Math.abs(lift),.004,.06*kick+.24*lift,.18*lift,-.078*kick-.32*lift);
    }
    m.head.set(0,.051,.009).applyMatrix4(r.bones[2]);m.nose.set(0,-.04,-.178).applyMatrix4(r.bones[2]);
    const b=wear.bones;
    b[0].copy(r.bones[1]);
    const breeze=.08*Math.sin(time*5)+.21*Math.sin(PI*u)+.13*dodge;
    for(let i=1;i<=2;i++)wear.pose(i,0,0,0,.053+.066*k,0,-.07-.17*Math.sin(PI*u),breeze*(i===1?.46:-.36));
    b[3].copy(r.bones[2]);wear.pose(3,3,.031*kick,0,-.002,.106*kick,.03,-.18*kick);
    const gum=v.time<2?.017+.021*ramp(v.time,0,1.55):sitting?.038:
      .027+.044*(.5+.5*Math.sin(time*5.22))**1.32+.045*(state==='taunt'?1:0)+.052*k;
    const lip=V3(-.018,-.079,-.14).applyMatrix4(r.bones[2]);
    const out=V3(-Math.sin(yaw),0,-Math.cos(yaw));
    lip.addScaledVector(out,gum*.82);
    if(v.pop)wear.off(4);else wear.pose(4,-1,lip.x,lip.y,lip.z,yaw,0,0,gum);
    wear.off(5);wear.off(6);wear.off(7);this.flick=flick;
    this.show=1-this.vanish(g);
    wear.mesh.visible=body.mesh.visible=this.show>.12;
    return m;
  }
  adjust(g,h){
    const v=g.visitor;if(!v)return;
    if(this.flick>0){
      const body=this.actor,m=this.marks,forehead=h.head.clone();forehead.y+=.009;
      const n=V3(Math.sin(v.yaw),0,Math.cos(v.yaw));
      forehead.addScaledVector(n,-.105);
      if(v.stage==='stop')v.tip=forehead.clone();
      if(v.stage==='fly'&&v.tip)forehead.copy(v.tip);
      const to=forehead.clone().addScaledVector(n,-.097).applyMatrix4(this.inv.copy(body.rig.bones[1]).invert());
      const u=this.flick;
      body.arm(1,mix(.287,to.x,u),mix(-.263,to.y,u),mix(-.067,to.z,u),.61,-.73,-.27,.42);
      const p=m.handR,q=p.clone().addScaledVector(n,.105);q.lerp(forehead,u);
      const dir=q.clone().sub(p),len=Math.max(.01,dir.length());dir.normalize();
      const side=V3(0,1,0).cross(dir).normalize(),up=dir.clone().cross(side).normalize();
      this.extra.bones[5].makeBasis(side,dir.multiplyScalar(len),up).setPosition(p);
    }
  }
  near(g){
    const m=this.marks,e=g.duel.e,v=g.visitor;
    // A five-centimetre knuckle sits beyond the wrist target.
    const theta=e.yaw;
    return m.nose.clone().add(V3(-Math.sin(theta)*.30,0,-Math.cos(theta)*.30));
  }
  overEdge(g,state,a){
    const v=g.visitor,t=v.age,fly=v.stage==='fly',grip=v.stage==='hang',rise=v.stage==='climb';
    const u=fly?clamp(t/.595,0,1):1,air=fly?ramp(u,0,.135)*(1-ramp(u,.72,.935)):0;
    const pend=grip?Math.sin(PI*clamp(t/.43,0,1)):0;
    const pull=rise?ramp(t,0,.28):0,land=rise?ramp(t,.21,.46):0;
    const reach=fly?ramp(u,.77,.99):1-land,hang=fly?ramp(u,.91,1):1-pull;
    const yaw=turnFace(v.yaw,Math.atan2(v.normal.x,v.normal.z),ramp(u,.64,.9));
    const m=a.draw(g,{...state,pose:'idle',x:0,y:0,z:0,yaw:0,age:0});
    const r=a.rig,b=r.bones,belt=m.waist.clone();
    const rx=new THREE.Matrix4(),center=V3(),spin=(matrix,pivot)=>{
      center.copy(pivot).applyMatrix4(matrix).negate().add(pivot);return matrix.setPosition(center);
    };
    // The torso takes the flick first. Both boots and sleeves lag behind it.
    const crouch=rise?Math.sin(PI*clamp(t/.56,0,1)):0;
    const chest=spin(rx.makeRotationX(.87*air-.48*crouch-.20*hang),belt);
    for(const i of [1,2,3,4,5,37,38,39])b[i].premultiply(chest);
    const tilt=spin(new THREE.Matrix4().makeRotationX(.38*air-.27*hang),V3(0,.605,0).applyMatrix4(b[1]));
    for(const i of [2,3,37,38,39])b[i].premultiply(tilt);
    m.nose.set(0,-.04,-.178).applyMatrix4(b[2]);m.head.set(0,.051,.009).applyMatrix4(b[2]);
    const bodyY=state.y-.20*crouch;
    const orient=a.rig.obj.rotation.clone().set(.30*pend,.0,.081*air-.09*hang,'YXZ');
    orient.y=yaw;
    const body=spin(new THREE.Matrix4().makeRotationFromEuler(orient),belt);
    const shift=body.elements;shift[12]+=state.x+v.normal.x*pend*.11;
    shift[13]+=bodyY;shift[14]+=state.z+v.normal.z*pend*.11;
    for(const side of [-1,1]){
      const high=side===1?1:.72;
      const lift=air*(.16+.11*high)+hang*.096*high+crouch*(side<0?.43:.32);
      const z=-air*(.43+.18*high)+.24*hang+.22*pend-.19*crouch;
      a.leg(side,side*(.178+.12*air),lift,z,side*.14,-.62*air-.26*hang,.045*side,
        belt.x,belt.y-.052,belt.z,.27,0);
    }
    // Pin one hand in world space. The hip swings around that fixed point.
    const gripWorld=V3(v.rim.x-v.normal.x*.318+.198*Math.cos(yaw),.027,
      v.rim.z-v.normal.z*.318-.198*Math.sin(yaw));
    const target=gripWorld.clone().applyMatrix4(this.inv.multiplyMatrices(body,b[1]).invert());
    const locked=hang*(1-ramp(pull,.36,.88));
    const hand=V3(.29+.11*air,-.22+.205*air+.55*reach,-.13-.526*air-.39*reach).lerp(target,locked);
    a.arm(1,hand.x,hand.y,hand.z,.51,-.24,.39,-.37);
    a.arm(-1,-.28-.138*air,-.269+.286*air,-.08-.521*air+.104*pend-.204*crouch,-.58,-.6,.27,.14);
    for(const bone of b)bone.premultiply(body);
    for(const mark of Object.values(m))if(mark?.isVector3)mark.applyMatrix4(body);
    if(locked>.56){
      const wrist=m.handR.clone().lerp(gripWorld,ramp(locked,.56,.97));
      const inv=this.inv.copy(b[1]).invert();
      a.segment(20,1,m.elbowR.clone().applyMatrix4(inv),wrist.clone().applyMatrix4(inv),.65);
      r.off(21);this.extra.pose(7,-1,wrist.x,wrist.y,wrist.z,Math.atan2(v.normal.x,v.normal.z));
      m.handR.set(0,-.012,-.105).applyMatrix4(this.extra.bones[7]);
    }
    return m;
  }
  hero(g,state,giant){
    const v=g.visitor,b=g.p.attack,a=g.action,actor=this.stage.man;
    const flash=this.stage.powers.flash;
    let m;
    if(flash){
      const q=giant.mark=this.near(g),theta=g.duel.e.yaw+PI;
      const type=a.hits%2,cfg=FIGHT_RULES.blows[type];
      const hit={cfg,type,inReach:true,age:cfg.contact,wasAir:true};
      const id=a.hits-1;if(id>=0)a.marks[id].point=q.clone();
      m=actor.fly({p:{...g.p,attack:hit},duel:g.duel},
        {...state,x:q.x+Math.sin(theta)*.92,y:.24,z:q.z+Math.cos(theta)*.92,yaw:theta},q);
    }else if(v.stage==='fly'||v.stage==='hang'||v.stage==='climb'){
      m=this.overEdge(g,state,actor);
    }else if(v.stage==='duel'&&b){
      const t=b.age,c=b.cfg.contact,d=b.cfg.duration;
      const drive=ramp(t,.012,c)*(1-ramp(t,c+.014,d));
      m=actor.draw(g,{...state,y:0,pose:'idle',jab:{
        drive,stance:ramp(t,0,c*.65)*(1-ramp(t,c+.016,d)),
        side:b.type?1:-1,to:this.near(g)
      }});
    }else if(b||g.p.pose==='air'){
      m=actor.fly(g,state,b?.inReach?this.near(g):null);
    }else m=actor.draw(g,state);
    this.stage.powers.moon.visible=actor.mesh.visible=!flash||a.hits>0;
    if(['lift','tick','stop','duel'].includes(v.stage)&&this.show>.12){
      const other=this.marks.nose,dx=m.nose.x-other.x,dz=m.nose.z-other.z;
      const d=Math.hypot(dx,dz),gap=v.stage==='duel'?.68:1.10;
      if(d<gap){
        const k=(gap-d)/Math.max(d,.0001);
        moveActor(actor,m,V3(dx*k,0,dz*k));
      }
    }
    this.adjust(g,m);return m;
  }
  giantPose(g,enemy){
    const v=g.visitor;
    if(!v){
      if(enemy.standAt!=null)enemy.kneel=1-ramp(g.time-enemy.standAt,0,.43);
      return enemy;
    }
    if(!v.wall){
      if(v.cooker)enemy.kneel=1;
      return enemy;
    }
    const t=v.time-v.backAt,step=FLOOR_RULES.retreat*.5;
    const progress=(ramp(t,0,step)+ramp(t,step,2*step))*.5;
    const pull=ramp(t,0,.29),kneel=ramp(t,step*1.69,step*2+.29);
    const dest=v.wall,from=v.giant;
    enemy.x=mix(from.x,dest.x,progress);enemy.z=mix(from.z,dest.z,progress);
    enemy.yaw=turnFace(from.yaw,dest.yaw,ramp(t,0,.65));
    enemy.time=from.time+t;enemy.kneel=v.cooker?Math.max(1-pull,kneel):kneel;enemy.retreat=pull;
    enemy.walk=3.44*(1-progress);
    enemy.steps=ramp(t,0,.13)*(1-ramp(t,step*1.72,step*2));
    return enemy;
  }
  clearLens(g,h,giant,cam){
    // A retreating shoulder must never cross the line to either face. Test in
    // three dimensions so the camera can still see a kneeling giant behind them.
    const mesh=this.stage.giant.mesh;
    if(!mesh.visible)return;
    const eye=cam.position,axis=V3(),offset=V3();
    for(const target of [h.head,h.waist,this.marks.head,this.marks.waist]){
      axis.subVectors(target,eye);const d=axis.length();axis.normalize();
      for(const [point,r] of [[giant.waist,2.9],[giant.mouth,1.52],[giant.elbow,1.29],[giant.fist,1.18],[giant.footR,1.26],[giant.footL,1.26]]){
        offset.subVectors(point,eye);const u=axis.dot(offset);
        if(u>-.4&&u<d-.11&&offset.lengthSq()-u*u<r*r){mesh.visible=false;return}
      }
    }
  }
  view(g,h,giant,cam){
    const v=g.visitor,k=this.marks,state=v.stage,phone=cam.aspect<.82;
    const hero=h.head.clone().lerp(h.waist,.39);
    const other=k.head.clone().lerp(k.waist,.34);
    const close=state==='lift'||state==='tick'||state==='stop';
    const frame=(eye,focus,lens,guard=true)=>{
      cam.position.copy(eye);cam.fov=lens;cam.lookAt(focus);this.stage.shots.safeCamera(focus);
      cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
      if(guard)this.clearLens(g,h,giant,cam);
      g.screenYaw=cam.rotation.y;
    };
    const shots=this.stage.shots,world=shots.space;
    const front=V3(0,0,-1).transformDirection(this.actor.rig.bones[2]).transformDirection(world);
    const bearing=Math.atan2(front.x,front.z),face=k.head.clone().applyMatrix4(world);
    if(state==='seat'){
      // Only the seated boy and his supporting fist are in this insert.
      const feet=k.footL.clone().lerp(k.footR,.5).applyMatrix4(world);
      const focus=face.clone().lerp(feet,.46);
      const arm=giant.fist.clone().sub(giant.elbow).transformDirection(world);
      const free=Math.atan2(arm.x,arm.z),eye=V3(),radius=phone?3.85:3.95;
      const side=a=>{
        eye.set(focus.x+radius*Math.sin(a),focus.y+.48,focus.z+radius*Math.cos(a));
        return (eye.z<FLOOR_RULES.cameraWall+.2?70:0)+(shots.blocked(eye,face,.06)?30:0)+
          (shots.blocked(eye,focus,.14)?15:0)+(shots.blocked(eye,feet,.24)?3:0)+
          Math.abs(foldAngle(a-free))*1.55+Math.abs(foldAngle(a-bearing));
      };
      if(v.seatView==null||side(v.seatView)>=15){
        let cost=Infinity;
        for(let i=-8;i<=8;i++){
          const a=free+PI*i/8,c=side(a);
          if(c<cost){cost=c;v.seatView=a}
        }
      }
      if(side(v.seatView)>=30)this.stage.giant.mesh.visible=false;
      frame(eye,focus,phone?52:40,false);
      this.stage.man.mesh.visible=this.stage.powers.moon.visible=false;
      return;
    }
    if(state==='duel'&&g.reelTime<v.profileUntil&&!g.action){
      const hand=(h.handR.distanceToSquared(k.nose)<h.handL.distanceToSquared(k.nose)?h.handR:h.handL).clone().applyMatrix4(world);
      const dy=clamp(hand.y-face.y,-.48,.24),r=Math.sqrt(2.6*2.6-dy*dy);
      const eye=V3(),target=face.clone().lerp(shots.skull,.40);
      target.y-=.127;
      const side=s=>eye.set(face.x+r*Math.sin(bearing+s*PI/2),face.y+dy,face.z+r*Math.cos(bearing+s*PI/2));
      if(v.angleFor!==v.profileMiss){
        v.angleFor=v.profileMiss;v.cameraSide=1;
        const score=sign=>{
          const pos=side(sign),line=face.clone().sub(pos).normalize(),to=shots.skull.clone().sub(pos);
          return to.cross(line).length()-(shots.blocked(pos,face)?5:0)-(pos.z<FLOOR_RULES.cameraWall?10:0);
        };
        if(score(-1)>score(1))v.cameraSide=-1;
      }
      side(v.cameraSide);
      const dir=target.clone().sub(eye).normalize();
      const across=V3().crossVectors(dir,V3(0,1,0)).normalize(),up=V3().crossVectors(across,dir);
      let tangent=phone?.46:.27;
      for(const point of [face,shots.skull,hand]){
        const q=point.clone().sub(eye),d=Math.max(.65,q.dot(dir));
        tangent=Math.max(tangent,(Math.abs(q.dot(across))+.185)/(cam.aspect*d*.89),(Math.abs(q.dot(up))+.20)/(d*.91));
      }
      frame(eye,target,360/PI*Math.atan(tangent));return;
    }
    if(state==='fly'||state==='hang'||state==='climb'){
      const q=state==='fly'?v.age/.595:1,n=v.normal;
      const side=V3(n.z,0,-n.x),edge=V3(v.rim.x,.02,v.rim.z).applyMatrix4(world);
      const look=hero.clone().lerp(h.waist,.30).applyMatrix4(world);
      if(state==='fly'){
        const lateral=V3(Math.cos(v.yaw),0,-Math.sin(v.yaw)).transformDirection(world);
        if(v.flightSide==null){
          v.flightSide=lateral.x*n.x+lateral.z*n.z<0?-1:1;
          if(Math.min(v.rim.z,v.origin.z)+lateral.z*7*v.flightSide<FLOOR_RULES.cameraWall+.22)v.flightSide*=-1;
        }
        const eye=look.clone().addScaledVector(lateral,7*v.flightSide);
        frame(eye,look,phone?49:31);
      }else{
        const eye=edge.clone().add(V3(n.x*2.56,.67,n.z*2.56)).addScaledVector(side,phone?2.85:2.16);
        const up=state==='climb'?ramp(v.age,.04,.56):0;
        eye.y+=up*1.51;
        look.lerp(edge,.16);look.y-=.20*(1-up);
        frame(eye,look,phone?59:46);
      }
      return;
    }
    const run=state==='duel',sitting=state==='seat'||state==='jump';
    const aim=hero.clone().lerp(other,.52),dist=hero.distanceTo(other);
    let lens=phone?60:45,angle=towards(other,hero),back=phone?4.37:3.54,level=aim.y+.18;
    if(sitting){
      level=aim.y+.33;angle+=.29;back=dist*.71+(phone?3.5:2.62);
    }else if(run){
      const swing=g.p.attack;
      const tight=swing?ramp(swing.age,0,.097)*(1-ramp(swing.age,.165,.315)):0;
      const behind=v.age-v.blinkAt;
      if(behind>=0&&behind<.19)angle+=.32*Math.sin(PI*behind/.19);
      const base=clamp(dist-1,0,4.5);
      angle+=(phone?.42:.79)+tight*.33;
      back+=base*.56-tight*(phone?1.15:1.36);
      lens-=tight*6;level=aim.y+.21-.19*tight;
    }else if(close){
      angle=v.yaw+(phone?1.31:1.36);level=aim.y+.208;
      aim.lerp(h.head,.19);back=(phone?2.94:2.18)+.26*(1-ramp(v.age,0,.32))*(state==='lift'?1:0);
      if(state==='stop')back+=.088*Math.sin(v.age*89)*(1-ramp(v.age,0,.158));
    }else if(state==='taunt'){
      angle=towards(other,hero)+.18;back=dist*.64+(phone?4.24:2.6);level=2.21;
    }else{
      const q=state==='fly'?ramp(v.age,.24,.59):1;
      aim.lerp(hero,q);level=mix(aim.y+1.24,1.28,q);
      angle=turnFace(v.yaw+.72,Math.atan2(v.normal.x,v.normal.z)+.68,q);
      back=(phone?4.46:3.49)+(1-q)*dist*.52;
    }
    cam.position.set(aim.x+Math.sin(angle)*back,Math.max(.37,level),aim.z+Math.cos(angle)*back);
    cam.lookAt(aim);cam.fov=lens;this.stage.shots.safeCamera(aim);
    cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    const check=hero.clone().project(cam);
    if(Math.abs(check.x)>.80||Math.abs(check.y)>.8||check.z>1||check.z<0){
      const ref=hero.clone().lerp(other,.46);
      const min=dist*.6+(phone?3.9:3.11);
      cam.position.set(ref.x+Math.sin(towards(other,hero)+.21)*min,Math.max(1.39,ref.y+.7),
        ref.z+Math.cos(towards(other,hero)+.21)*min);cam.lookAt(ref);
      this.stage.shots.safeCamera(ref);cam.updateMatrixWorld(true);
    }
    this.stage.shots.guardHero(g,h,giant,phone);
    if(close){
      // A side view keeps the space between their profiles legible.
      const mid=face.clone().lerp(shots.skull,.5);
      const axis=shots.skull.clone().sub(face);axis.y=0;axis.normalize();
      const side=V3(axis.z,0,-axis.x);
      if(v.closeSide==null)v.closeSide=side.z<0?-1:1;
      side.multiplyScalar(v.closeSide);
      const radius=phone?Math.max(4.52,2.13/cam.aspect):2.22;
      const eye=mid.clone().addScaledVector(side,radius).addScaledVector(axis,phone?.40:.22);
      eye.y+=.065;mid.y-=.16;
      frame(eye,mid,phone?56:40);return;
    }
    const fromFace=cam.position.clone().sub(face);
    if(fromFace.length()<5&&fromFace.clone().normalize().dot(front)<.44){
      const target=shots.chest.clone().lerp(face,.41);
      cam.position.copy(face).addScaledVector(fromFace.normalize(),5.06);
      cam.lookAt(target);this.stage.shots.safeCamera(target);cam.updateMatrixWorld(true);
    }
    g.screenYaw=cam.rotation.y;
    this.clearLens(g,h,giant,cam);
  }
  ink(g,batch,h,cam){
    const v=g.visitor;if(!v)return;
    if(this.show<.99){
      const pos=this.marks.waist,d=V3(1,0,0).applyQuaternion(cam.quaternion);
      for(let i=-4;i<=4;i++){
        const c=pos.clone().addScaledVector(d,.077*i);
        const len=.91-Math.abs(i)*.127,sz=.058+.01*Math.sin(i);
        const top=c.clone().add(V3(.16,len,0)),base=c.clone().add(V3(-.114,-len,0));
        batch.strip(top.clone().addScaledVector(d,sz),top.clone().addScaledVector(d,-sz),base.clone().addScaledVector(d,.024),base.clone().addScaledVector(d,-.024),[.047,.079,.105],1-this.show,.73*(1-this.show));
      }
    }
    if(v.stage==='stop'){
      const r=.62+1.58*ramp(v.age,0,.22);
      batch.arc(g.p.x,g.p.z,r-.107,r,.12,2.31,.7*(1-v.age/.3));
      batch.arc(g.p.x,g.p.z,r-.071,r,3.1,2.71,.67*(1-v.age/.3));
    }
  }
}

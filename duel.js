"use strict";
// The new fights use the street's fixed 5 ms tick and its own input queue.
// No draw functions here – bots use this exact file without a renderer.
const ramp=(u,a=0,b=1)=>{const t=clamp((u-a)/(b-a),0,1);return t*t*(3-2*t)};
const goAngle=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const DUEL_ROWS={
  1:{name:'laugher',beats:3,distance:4,radius:.90,watch:1.4,stripe:.90,run:.167,reach:1.70,last:.167,disappear:.9,return:.2,extra:.20}
};
class Duel extends StreetGame{
  reset(n,play=false,checkpoint=0){
    const row=DUEL_ROWS[n],ok=super.reset(row?1:n,play||!!row,checkpoint);
    if(!ok)return false;
    this.duel=null;
    if(!row)return true;
    const intro=!play&&!this.book.sawTower;
    this.lesson=this.line=null;this.lineEnd=-1;this.line=[];
    this.shots.length=this.loose.length=this.enemies.length=this.effects.length=0;
    this.roundLength=row.beats;
    this.p.x=this.p.px=0;this.p.z=this.p.pz=1.5;
    this.p.yaw=0;this.p.step=0;this.p.pose="idle";this.p.age=0;
    this.p.carry=0;this.p.swing=0;this.p.effort=0;
    const e={state:"idle",age:0,duration:1.5,x:0,z:1.5-row.distance,yaw:0,life:3*row.beats,open:false,
       ax:0,az:1.5,real:1,wind:0,inhale:0,shadow:1};
    const d=this.duel={
       number:n,row,e,age:0,live:0,elapsed:0,events:[],seq:0,turns:0,rounds:0,hurts:0,
       read:0,aperture:0,shoulder:0,focus:0,turnTime:-100,lastStrike:-100,lastSlam:-100,lastHop:-100,release:-100,
       tension:-100,miss:-100,drift:0,shot:null,slowAt:-100,focusAge:100,flow:"",begun:false,eye:0,
       lastFull:-100,heroHit:-100,avoid:-100,snap:-100,step:-1,shout:-100,slip:0,wasFull:false,
       holdAt:-100,holdDone:false,used:0,vanishes:0,poseAt:0,steps:0,start:this.clock,
       late:0,crush:0,pullFrom:null,previous:null
    };
    this.phase=intro?"tower":"play";
    this.enemies.push(e);
    this.event(intro?"tower":"ready");this.timer=0;
    return true;
  }
  event(kind,info={},actor=this.duel.e){
    const d=this.duel,record={kind,seq:++d.seq,time:this.time,clock:this.clock,x:actor.x,z:actor.z,...info};
    d.events.push(record);
    if(d.events.length>230)d.events.splice(0,45);
    return record;
  }
  opponent(state,duration){
    const e=this.duel.e;
    e.state=state;e.age=0;e.duration=duration;e.open=state==="laugh";e.inhale=0;e.wind=state==="wind"?duration:0;
  }
  skipDuel(){
    if(!this.duel)return;
    if(this.phase==="tower"){this.beginDuel();return true}
    if(this.phase==="pull"){this.endDuel();return true}
    if(this.phase==="lost"){this.reset(this.duel.number,true);return true}
    return false;
  }
  beginDuel(){
    this.book.sawTower=true;this.phase="play";this.timer=0;
    this.holdQueue.length=0;this.dodgeQueue=null;
    this.event("ready");
  }
  endDuel(){
    const d=this.duel;
    this.book.history.push({floor:d.number,time:this.levelTime,clean:this.p.hearts===3});
    this.book.learnt=true;this.book.shoe=true;this.book.sawTower=true;
    this.windUnits+=60;this.strength+=5;
    this.reset(d.number===40?5:2);
  }
  startWin(){
    const d=this.duel,e=d.e,p=this.p;
    this.phase="pull";this.timer=0;this.freeze=0;this.slow=0;
    d.exit={x:p.x,z:p.z,yaw:p.yaw,ax:e.x,az:e.z,ay:e.yaw};
    p.hold=false;p.heldFor=0;this.held.length=0;p.dashLeft=0;
    this.opponent("turn",.7);this.event("home");this.wonAt=this.clock;
  }
  winTick(){
    const p=this.p,d=this.duel,e=d.e,q=d.exit;
    const u=this.timer;
    // Smear, two ink drawings, cut wide. The scene clock holds the last pose.
    this.dt=u>.70&&u<=1.10?0:tick;
    this.time+=this.dt;e.age+=this.dt;
    const bend=ramp(u,.008,.276),drag=ramp(u,.241,.463),jerk=ramp(u,.574,.698);
    p.yaw=q.yaw+Math.PI*bend;
    const pull=.19*drag+.965*jerk+.029*Math.sin(u*88)*drag*(1-jerk);
    p.x=q.x+Math.sin(q.yaw)*pull;p.z=q.z+Math.cos(q.yaw)*pull;
    p.pose="pull";p.age=.342*bend+.291*drag+.067*jerk;p.lift=0;
    e.x=q.ax+Math.sin(q.ay)*(.215*drag+.446*jerk);
    e.z=q.az+Math.cos(q.ay)*(.215*drag+.446*jerk);
    e.y=.606*jerk;
    if(u>=.50&&u-tick<.50)this.event("pull",{},p);
    if(u>=.7&&u-tick<.7)this.event("ink");
    if(u>=1.1&&u-tick<1.1){this.opponent("spin",.54);this.event("spin")}
    if(u>=1.1){
      const r=clamp((u-1.1)/.54,0,1),fall=clamp((u-1.708)/.145,0,1);
      e.y=(.62+.43*Math.sin(r*PI))*(1-r**4)-8.06*fall*fall;e.shadow=1-fall;
      const recoil=.661-1.442*ramp(r,0,.60);
      e.x=q.ax+Math.sin(q.ay)*recoil;e.z=q.az+Math.cos(q.ay)*recoil;
      e.yaw=q.ay+3*TAU*(.244*r+.756*r*r);
      const plunge=ramp(u,1.844,1.903);p.lift=.43*plunge;
      const fraction=.531*plunge/Math.max(1.28,Math.hypot(p.x-e.x,p.z-e.z));p.z=mix(p.z,e.z,fraction);p.x=mix(p.x,e.x,fraction);
    }
    if(u>=1.64&&u-tick<1.64)this.event("drill",{radius:2.61});
    if(u>=1.803&&u-tick<1.803)this.event("taut");
    if(u>=1.903&&u-tick<1.903)this.event("ride");
    if(u>=1.903){
      p.pose=u<3.254?"rise":"land";p.age=Math.max(0,u-(u<3.254?1.903:3.254));
    }
    if(u>=3.254&&u-tick<3.254)this.event("land");
    if(u>=3.504&&u-tick<3.504)this.event("tally");
    if(u>=4.504&&u-tick<4.504)this.event("shoe");
    if(u>=8.004)this.endDuel();
  }
  duelFlick(x,z){
    const d=this.duel,p=this.p,e=d.e;
    if(p.cd>EPS||this.time-d.heroHit<.13)return;
    if(Math.hypot(x,z)<.2){x=p.x>.9?-1:1;z=0}
    let a=norm(x,z);
    if((p.x>3.97&&a.x>.55)||(p.x< -3.97&&a.x<-.55))a.x*=-1;
    p.dx=a.x;p.dz=a.z;p.dashLeft=.22;p.cd=.60;
    p.fromX=p.x;p.fromZ=p.z;
    const left=this.contactIn();
    const last=left>0&&left<=d.row.last+EPS&&Math.hypot(p.x-e.ax,p.z-e.az)<1.27;
    p.deflect=last?clamp(left-.013,.052,.16):0;
    this.stats.dodges++;
    if(last){
      this.slow=.50;d.slowAt=this.clock;d.focusAge=0;d.late++;this.stats.perfect++;
      if(p.hold)this.fillRing(this.hold.limit);
    }
    d.avoid=this.time;this.lastDodge={at:this.time,full:p.hold,last,left};
    this.event(last?"close":"flick",{dx:a.x,dz:a.z,left},p);
  }
  contactIn(){
    const {e,row}=this.duel;
    return e.state==="wind"?e.wind+row.run+.033:e.state==="dash"?e.duration-e.age+.033:e.state==="slam"&&!e.cracked?.033-e.age:Infinity;
  }
  fillRing(num){
    while(this.held.length<num){
      const j=this.held.length;
      this.held.push({at:this.time,j});this.stats.onions++;
      this.event("pick",{j},this.p);
    }
  }
  castDuel(){
    const d=this.duel,p=this.p,e=d.e;
    if(!p.hold)return;
    p.hold=false;
    let count=this.held.length;
    if(count>0&&!d.shot&&p.heldFor>=.12){
      const full=p.heldFor>=this.hold.full-EPS;
      const catchable=e.open;
      const gone=e.state==="vanish"||e.state==="rise";
      const result=catchable?"hit":gone?"shirt":"miss";
      d.shot={result,full,count,at:this.time,x:p.x,z:p.z,yaw:p.yaw,alpha:p.orbit,
        tx:e.x,tz:e.z,rot:e.yaw,turns:d.turns,items:this.held.slice(),contact:false};
      d.volley=d.shot;
      d.release=this.time;d.used++;this.stats.throws++;
      if(full)this.stats.fullThrows++;
      this.lastThrow={full,held:count,time:this.time,result};
      this.event("letgo",{result,full,tx:e.x,tz:e.z},p);
      if(!catchable){
        d.miss=this.time;this.mistakes.early++;
        // Once the attack sign is up it is a promise. A mistimed shot may
        // skip under the pot, but never cancels the blow or a vanishing act.
        if(!gone&&["idle","look","hop"].includes(e.state)){
          d.lastHop=this.time;this.opponent("hop",.30);this.event("hop");
        }
      }
    }
    p.heldFor=p.fullAge=p.picked=0;this.held.length=0;
  }
  hitTick(){
    const d=this.duel,e=d.e,f=d.shot,age=this.time-f.at;
    if(!f.contact&&age>=.23-EPS){
      f.contact=true;
      if(f.result==="hit"){
        this.event("first");
      }else this.event(f.result);
    }
    if(age<.294-EPS)return;
    d.shot=null;
    if(f.result!=="hit")return;
    d.lastStrike=this.time;d.lastStrikeClock=this.clock;
    const before=d.turns;
    e.life=Math.max(0,e.life-(f.full?3:1));
    d.turns=Math.floor((d.row.beats*3-e.life)/3);
    if(d.turns>before)d.turnTime=this.time;
    this.kills=d.turns;this.eye=.11;
    e.ox=e.x;e.oz=e.z;e.hitYaw=e.yaw;
    d.stagger=e.life===0?"turn":d.turns===2?"fold":"back";
    this.event("hit",{strength:f.full?1:.55,fromX:f.x,fromZ:f.z,turns:d.turns});
    this.freeze=f.full?[.13,.17,.23][Math.min(2,before)]:.074;
    if(e.life===0){d.flow="won";this.opponent("turn",.70);return}
    this.opponent(d.stagger,d.stagger==="fold"?.77:.42);

  }
  danger(){
    const d=this.duel,e=d.e,p=this.p;
    e.cracked=true;d.lastSlam=this.time;
    e.rx=e.x;e.rz=e.z;e.ryaw=e.yaw;
    e.bx=clamp(.44*p.x+.56*e.ax,-1.89,1.89);e.bz=clamp(e.az-d.row.distance,-5.12,.18);
    const touching=Math.hypot(p.x-e.ax,p.z-e.az)<d.row.radius+.38;
    const hurts=touching&&p.dashLeft<=EPS;
    this.event("slam",{x:e.ax,z:e.az,hurts});this.freeze=.10;
    if(!hurts)return;
    this.mistakes.dodge++;
    if(p.hearts>1||d.live>=15-EPS)p.hearts--;
    d.heroHit=this.time;d.hurts++;p.kx=Math.sin(e.yaw)*1.55;p.kz=Math.cos(e.yaw)*1.55;
    const n=Math.min(3,this.held.length);
    this.stats.spilt+=n;this.held.length-=n;p.heldFor=Math.max(0,p.heldFor-.5);
    d.wasFull=false;
    this.event("hurt",{n},p);
    if(p.hearts<1){
      this.phase="lost";this.timer=1.72;this.losses[d.number]=(this.losses[d.number]||0)+1;this.stats.losses++;
      this.event("loss");
    }
  }
  summon(){
    const d=this.duel,e=d.e,p=this.p;
    d.vanishes++;e.vanishX=e.x;e.vanishZ=e.z;e.vanishYaw=e.yaw;
    // Telegraph by porcelain movement. No random roll decides a hit.
    e.real=(d.vanishes*2+(p.x<-.4?1:0))%3;
    const sx=clamp(p.x,-1.48,1.48),sz=clamp(p.z-d.row.distance,-4.5,.05);
    e.pots=[-.1,0,.1].map((a,i)=>({
       x:clamp(sx+[-1.45,0,1.44][i],-3.4,3.4)-e.x,
       z:sz-e.z+[.23,.01,.26][i]
    }));
    this.opponent("vanish",d.row.disappear);this.event("vanish");
  }
  attack(delay=0){
    const d=this.duel;
    this.opponent("wind",d.row.stripe+delay);
    this.aimDuel();this.event("mark",{duration:d.e.duration});
  }
  aimDuel(){
    const e=this.duel.e,p=this.p;
    e.ax=p.x;e.az=p.z;
    e.yaw=Math.atan2(p.x-e.x,p.z-e.z);
  }
  grin(){
    const d=this.duel;
    this.opponent("laugh",1.4);this.event("laugh");d.clacks=0;
  }
  monsterTick(dt){
    const d=this.duel,e=d.e,p=this.p,t=e.age+=dt,span=e.duration,over=t+EPS>=span;
    const hx=this.time-d.lastStrike;
    const turn=()=>{e.yaw=goAngle(e.yaw,Math.atan2(p.x-e.x,p.z-e.z),Math.min(1,dt*6))};
    switch(e.state){
      case "idle":
        turn();
        e.inhale=ramp(t,span-.4,span);
        if(over)this.grin();break;
      case "laugh":
        turn();
        if(d.clacks<5&&t>=[0,.158,.318,.542,.782][d.clacks])this.event("clack",{i:d.clacks++});
        if(over&&d.turns&&!d.shot)this.attack();
        break;
      case "back": case "fold":{
        const r=ramp(t,0,.20);
        e.x=e.ox-Math.sin(e.hitYaw)*r*.26;e.z=e.oz-Math.cos(e.hitYaw)*r*.26;
        if(over){
          if(!d.turns)this.grin();
          else if(d.turns===2&&d.vanishes===0)this.summon();
          else this.opponent("look",1.135);
        }break;
      }
      case "look":
        turn();if(over)this.attack();break;
      case "hop":if(over)this.grin();break;
      case "wind":
        e.wind=Math.max(0,span-t);
        if(e.wind>.15)this.aimDuel();
        if(over){
          const i=1-Math.min(1.25,d.row.reach/Math.max(.01,Math.hypot(e.ax-e.x,e.az-e.z)));
          e.ox=e.x;e.oz=e.z;e.tx=mix(e.x,e.ax,i);e.tz=mix(e.z,e.az,i);
          this.opponent("dash",d.row.run);
          this.event("dash",{toX:e.tx,toZ:e.tz,duration:e.duration});
        }break;
      case "dash":{
        const go=clamp(t/span,0,1);
        const a=1-Math.pow(1-go,1.42);
        e.x=mix(e.ox,e.tx,a);e.z=mix(e.oz,e.tz,a);
        if(over){this.opponent("slam",.34);e.cracked=false}
        break;
      }
      case "slam":{
        if(!e.cracked&&t>=.033-EPS)this.danger();
        if(e.cracked&&t>.143){
          const hop=ramp(t,.143,.354);e.x=mix(e.rx,e.bx,hop);e.z=mix(e.rz,e.bz,hop);e.y=.283*Math.sin(hop*PI);
          e.yaw=goAngle(e.ryaw,Math.atan2(p.x-e.bx,p.z-e.bz),hop);
        }
        if(over&&this.phase==="play"){
          e.y=0;d.rounds++;this.grin();this.event("foot");
        }
        break;
      }
      case "vanish":{
        if(t>.27&&t-dt<=.27)this.event("tell",{i:e.real});
        if(over){
          e.x+=e.pots[e.real].x;e.z+=e.pots[e.real].z;
          e.yaw=Math.atan2(p.x-e.x,p.z-e.z);
          this.opponent("rise",d.row.return);this.event("rise");
        }break;
      }
      case "rise":if(over){this.event("step");this.attack(d.row.extra)}break;
    }
    if(d.turns===1&&!this.book.tukka&&hx>.115){
      this.book.tukka=true;d.shout=this.clock;this.event("tukka");
    }
  }

  inputDuel(dt){
    const d=this.duel,p=this.p,e=d.e;
    const q=this.dodgeQueue;this.dodgeQueue=null;
    if(q)this.duelFlick(q.x,q.z);
    for(const key of this.holdQueue){
      if(key&&!p.hold){
        p.hold=true;d.holdAt=this.time;d.wasFull=false;
        p.picked=p.heldFor=0;this.event("turn",{},p);
      }else if(!key)this.castDuel();
    }
    this.holdQueue.length=0;
    p.cd=Math.max(0,p.cd-dt);
    if(p.hold){
      p.heldFor+=dt;
      p.carry=Math.min(1,p.heldFor/this.hold.full);
      const count=clamp(Math.floor(p.heldFor*this.hold.perSecond+.88+EPS),0,this.hold.limit);
      if(count>this.held.length)this.fillRing(count);
      p.orbit+=dt*(3.55+4.25*p.carry);
      if(p.heldFor+EPS>=this.hold.full&&!d.wasFull){
        d.wasFull=true;d.lastFull=d.snap=this.time;this.event("tight",{},p);
        this.stats.charges++;
      }
    }else p.carry=0;
    const target=p.hold?RULES.player.carrySpeed:RULES.player.speed;
    const hitT=this.time-d.heroHit;
    const speed=target*(1-ramp(.23-hitT,0,.19));
    const u=1-Math.exp(-dt*18);
    p.vx=mix(p.vx,this.mx*speed,u);p.vz=mix(p.vz,this.mz*speed,u);
    if(p.dashLeft>0){
      p.dashLeft=Math.max(0,p.dashLeft-dt);
      const a=.22-p.dashLeft,slow=p.deflect;
      // A quick lateral plant before the lunge. Put the moving shoulder
      // just beyond the rim of the fist, then drive the trailing foot out.
      let f=ramp(a,0,.22);
      if(slow){
        const v=.375;
        const w=clamp(a<=slow?v*a/slow:v+(1-v)*(a-slow)/(.22-slow),0,1);
        f=ramp(w);
      }
      p.x=p.fromX+p.dx*f*this.dash.metres;p.z=p.fromZ+p.dz*f*this.dash.metres;
    }else{
      p.x+=p.vx*dt;p.z+=p.vz*dt;
      p.walking+=dt*Math.hypot(p.vx,p.vz);
      if(hitT<=.41){
        const change=ramp(hitT,0,.39)-ramp(hitT-dt,0,.39);
        p.x+=p.kx*change;p.z+=p.kz*change;
      }
    }
    // The forecourt ends at the shutters. Stop walking into the feet, but
    // do not correct or slide a dodge under the descending fist.
    const stop=e.state==="dash"||e.state==="slam"||e.state==="wind"?1.52:2.48;
    p.x=clamp(p.x,-4.95,4.95);p.z=clamp(p.z,-.92,5.25);
    if(e.state!=="vanish"&&p.z<e.z+stop&&Math.abs(p.x-e.x)<2.25){
      p.z=Math.min(e.z+stop,p.z+dt*7.5);
    }
    p.yaw=goAngle(p.yaw,Math.atan2(p.x-e.x,p.z-e.z),1-Math.exp(-dt*10));
    const flickT=this.time-d.avoid,shotT=this.time-d.release;
    let pose="idle",age=this.time;
    if(hitT<.40){pose="hurt";age=hitT}
    else if(flickT<.22){pose="dodge";age=flickT}
    else if(shotT<.478){pose="throw";age=.045*ramp(shotT,.002,.053)+.067*ramp(shotT,.053,.122)+.218*ramp(shotT,.306,.48)}
    else if(p.hold){pose="hold";age=this.time-d.holdAt}
    else if(Math.hypot(p.vx,p.vz)>.19){pose="run";age=p.walking*.19}
    p.pose=pose;p.age=age;
  }
  playRate(){return this.duel?(this.slow>EPS?.25:1):super.playRate()}
  step(){
    const d=this.duel;
    if(!d)return super.step();
    this.clock+=tick;d.elapsed+=tick;
    d.age+=tick;
    if(this.phase==="pull"){this.timer+=tick;this.winTick();return}
    if(this.phase==="tower"){
      if(this.timer<EPS)this.event("call");
      this.timer+=tick;
      if(this.timer>=2.38&&this.timer-tick<2.38)this.event("step",{time:-1.015});
      if(this.timer+EPS>=3.4)this.beginDuel();
      return;
    }
    if(this.phase==="lost"){
      this.timer-=tick;
      if(this.timer<=EPS)this.reset(d.number,true);
      return;
    }
    this.total+=tick;this.levelTime+=tick;d.live+=tick;
    if(this.freeze>EPS){
      this.freeze=Math.max(0,this.freeze-tick);
      this.dt=0;return;
    }
    if(d.flow==="won"){this.startWin();return}
    d.focusAge+=tick;
    this.slow=Math.max(0,this.slow-tick);
    const dt=this.dt=tick*this.playRate();this.time+=dt;
    this.inputDuel(dt);
    if(d.shot)this.hitTick();
    if(this.freeze<=EPS)this.monsterTick(dt);
    const e=d.e,up=(e.state==="look"||(e.state==="laugh"&&d.turns>0&&!d.shot))&&e.age+.35>=e.duration||e.state==="wind"||e.state==="dash"||e.state==="vanish"||e.state==="rise"||e.state==="slam";
    d.read=clamp(d.read+dt*(up?1:-1)/.35,0,1);
    const castNow=this.time-d.release<.297;
    d.shoulder=clamp(d.shoulder+(this.p.hold||castNow?dt/.89:-dt/.716),0,1);
    d.aperture=clamp(d.aperture+(e.open?dt/.29:-dt/.32),0,1);
  }
  state(){
    if(!this.duel)return super.state();
    const d=this.duel,e=d.e,p=this.p;
    const r=x=>Math.round(1000*x)/1000;
    return {floor:d.number,screen:"street",phase:this.phase,sceneTime:r(this.timer),
      time:r(this.levelTime),total:r(this.total),gameTime:r(this.time),fps:Math.round(this.fps),
      hearts:p.hearts,enemiesLeft:+(e.life>0),thingsHeld:this.held.length,charge:r(p.carry),
      x:r(p.x),z:r(p.z),pose:p.pose,holding:p.hold,heldSeconds:r(p.heldFor),full:p.heldFor+EPS>=this.hold.full,
      safe:p.dashLeft>EPS,slow:r(this.slow),dodgeReady:p.cd<=EPS,attached:d.turns,open:e.open,
      contactIn:r(this.contactIn()),lastDodge:this.lastDodge,lastThrow:this.lastThrow,
      enemies:[{type:d.row.name,x:r(e.x),z:r(e.z),action:e.state,age:r(e.age),life:e.life,
        closed:!e.open,warning:r(e.wind),locked:e.wind<=.15,ax:r(e.ax),az:r(e.az)}],
      strength:this.strength,losses:this.losses[d.number]||0,stats:this.stats,
      stopMs:Math.round(this.freeze*1000),speed:this.playRate(),slots:0};
  }
}

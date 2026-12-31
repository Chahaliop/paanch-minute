
"use strict";
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
const mix=(a,b,t)=>a+(b-a)*t;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const norm=(x,z)=>{const m=Math.hypot(x,z)||1;return {x:x/m,z:z/m}};
const PI=Math.PI, TAU=PI*2, EPS=.00001;
const tick=RULES.tick;
const halfW=RULES.street.width/2, halfL=RULES.street.length/2;
function inside(p,r) {
  p.x=clamp(p.x,r-halfW,halfW-r);
  p.z=clamp(p.z,r-halfL,halfL-r);
}
function wallDistance(x,z,dx,dz,r=0){
  return Math.min((halfW-r-Math.sign(dx)*x)/(Math.abs(dx)||1e-9),
                  (halfL-r-Math.sign(dz)*z)/(Math.abs(dz)||1e-9));
}
function place(x,z){return {x,z,px:x,pz:z}}
function savePose(p){p.px=p.x;p.pz=p.z}
function moveTo(p,x,z){p.x=p.px=x;p.z=p.pz=z}
function aimAt(a,b){return norm(b.x-a.x,b.z-a.z)}
const FACE={chill:0,laugh:1,focus:2};
// First time a moving circle would touch another one, in game seconds.
function contactTime(x,z,vx,vz,r){
  const a=vx*vx+vz*vz,b=x*vx+z*vz,c=x*x+z*z-r*r;
  if(c<=0)return 0;
  if(b>=0||a<1e-7)return Infinity;
  const delta=b*b-a*c;
  return delta<0?Infinity:(-b-Math.sqrt(delta))/a;
}
class StreetGame {

  constructor(sound=()=>{},seed=Math.floor(Math.random()*4294967296)){
    this.sound=sound;this.seed=seed>>>0;
    this.total=0;this.clock=0;this.seq=1;this.fps=0;this.dt=tick;
    this.book={history:[],both:false,clean:true,checkpoint:1};this.initGrowth();this.losses={};this.lastExcuse=-1;this.firstThrow=false;
    this.stats={onions:0,coughs:0,rows:0,missedRows:0,catches:0,lastCatches:0,coinCatches:0,twoFingers:0,counters:0,losses:0,dodges:0,perfect:0,blocks:0,heavyBreaks:0,dodgedRushes:0,
      throws:0,fullThrows:0,bursts:0,emptyDodges:0,spilt:0,peakAttacks:0,fatigueDrops:0,lidsBroken:0,charges:0};
    this.reset(1);
  }

  initGrowth(){
    this.strength=RULES.growth.start;
    this.windUnits=0;
    this.retryWind={};
    this.earned=new Set();this.answerCount=0;
    this.skills={arms:0,shoulder:0,legs:0};
    this.focusPart=null;this.spent=0;this.up=null;
    this.firstOnFloor=new Set();
    this.pocketAt=-Infinity;
  }
  refreshPowers(){
    const {arms,shoulder,legs}=this.skills,v=RULES.growth;
    const h=RULES.powers[this.floor.pullPower||"hold"],d=RULES.powers[this.floor.dodgePower||"dodge"];
    this.hold={...h,limit:v.capacity[arms],perSecond:v.capacity[arms]/h.full,
      strongDamage:v.damage[shoulder],damage:v.damage[shoulder]/2,push:v.push[shoulder]};
    this.dash={...d,metres:v.metres[legs],duration:v.safe[legs],cooldown:v.cooldown[legs]};
  }
  weakest(){
    const a=RULES.growth.parts.filter(k=>this.skills[k]<5);
    return a.sort((x,y)=>this.skills[x]-this.skills[y])[0];
  }
  spend(){
    const v=RULES.growth;
    if(!this.focusPart)return;
    while(this.spent<Math.floor(this.windUnits/(12*v.step))&&this.spent<15){
      let k=this.focusPart;
      if(!k||this.skills[k]===5)k=this.weakest();
      if(!k)break;
      this.spent++;this.skills[k]++;
      this.refreshPowers();
      this.up={part:k,level:this.skills[k],at:this.clock};
      this.sound("grow",this.skills[k]);
      if(this.skills[k]===5){
        this.pocketAt=this.clock;this.say(LINES.copy,2);this.sound("pocket");
      }
    }
  }
  gain(units){
    const g=RULES.growth;
    this.windUnits=Math.min(12*(g.max-g.start),this.windUnits+units);
    this.strength=g.start+Math.floor(this.windUnits/12);
  }
  breakWind(e){
    const f=this.floor,id=f.number+"-"+this.wave+"-"+e.slot+"-"+e.stage;
    this.fx("wind",e.liftPos?.x??e.x,e.liftPos?.z??e.z,.67,1,
       {h:e.liftPos?.h??(e.type==="jar"?1.99:e.r+.41),slot:e.slot});
    if(this.earned.has(id))return;
    this.earned.add(id);
    this.gain(Math.round(12*f.wind/(f.stages?.length||this.roundLength)));
    this.spend();
  }
  beginChoice(){
    if(!this.weakest()){this.phase="play";this.choice=null;return}
    this.phase="choice";
    this.choice={start:this.clock,elapsed:0,kind:this.floor.starter,first:this.answerCount===0,
      ready:false,downAt:null,selection:null};
  }
  choose(k){
    const choice=this.choice;
    if(!choice?.ready||this.phase!=="choice"||!Object.hasOwn(this.skills,k)||this.skills[k]>=5)return false;
    this.focusPart=k;this.answerCount++;
    choice.selection=k;choice.chosenAt=this.clock;choice.ready=false;
    this.phase="play";this.spend();
    if(this.lesson)this.lesson.start=this.clock;
    this.sound("answer",RULES.growth.parts.indexOf(k));
    if(this.clock-this.pocketAt>.8)this.say(this.floorLine(),2);
    this.move(0,0);this.holdQueue.length=0;this.dodgeQueue=null;
    return true;
  }
  choiceStep(){
    const c=this.choice,v=RULES.growth;
    c.elapsed=this.clock-c.start;
    if(c.elapsed+EPS<v.reveal){
      if(c.elapsed>.22&&c.elapsed<=.22+tick&&this.floor.number===2)this.sound("side");
      if(c.elapsed>.415&&c.elapsed<=.415+tick)this.sound("toss");
      this.holdQueue.length=0;this.dodgeQueue=null;return;
    }
    if(!c.ready){c.ready=true;this.sound("nose")}
    if(this.dodgeQueue)this.choose("legs");
    for(const down of this.holdQueue){
      if(down)c.downAt=this.clock;
      else if(c.downAt!==null){
        this.choose(this.clock-c.downAt<=v.tap+EPS?"shoulder":"arms");c.downAt=null;
      }
    }
    this.dodgeQueue=null;this.holdQueue.length=0;
    if(c.downAt!==null&&this.clock-c.downAt>v.tap+EPS){
      this.choose("arms");c.downAt=null;
    }
    if(this.phase==="choice"&&!c.first&&c.elapsed+EPS>=v.reveal+v.choose)this.choose(this.weakest());
  }
  floorLine(){return [null,LINES.first,LINES.second,LINES.third,null,["Shh. So rahe hain.","Shh. He's sleeping."]][this.floor.number]}
  speech(who,words,seconds=1.25){
    this.bark={who,words,start:this.clock,end:this.clock+seconds};
  }
  get climb(){
    if(this.phase!=="cleared")return 0;
    const u=clamp((this.clock-this.wonAt-.29)/(RULES.growth.climb-.29),0,1);
    return u*u*(3-2*u);
  }
  get slots(){
    return this.floor.supply==="return"?this.held.reduce((sum,b)=>sum+(b.slots||1),0):this.held.length;
  }
  drink(){
    this.cup=false;this.cough=2;this.stats.coughs++;
    this.sound("cough");this.react(FACE.laugh,2);
    if(this.floor.number===1)this.say(LINES.bored,2);
  }

  random(){
    this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
    return this.seed/4294967296;
  }
  say(line,seconds){
    this.line=line;this.lineStart=this.clock;this.lineEnd=this.clock+seconds;
  }
  excuse(){
    const f=this.floor.number;
    this.losses[f]=(this.losses[f]||0)+1;
    // Joke choice must never change the next enemy layout.
    const n=this.stats.losses, scores=this.mistakes;
    if(this.p.hold&&this.p.loadedAge>=this.hold.full+this.hold.grace)scores.late+=4;
    const why=scores.early>scores.dodge&&scores.early>=scores.late?"early":
      scores.late>scores.dodge?"late":"dodge";
    if(this.losses[f]>=3)this.advice=why;
    this.answerLine=n===1?LINES.buddy[why]:null;
    if(n===1)return LINES.loss;
    if(n===3)return LINES.skill;
    if(n%3)return [];
    const hint=LINES[why];
    const line=hint===this.previousJoke?LINES.excuses[(++this.lastExcuse)%LINES.excuses.length]:hint;
    this.previousJoke=line;
    return line;
  }
  reset(n,play=false,checkpoint=0){
    const row=RULES.floors.find(f=>f.number===n);
    if(!row)return false;
    this.floor=row;this.roof=null;
    if(n===5&&!checkpoint){this.book.bigTime=0;this.book.clean=true;this.book.checkpoint=1}
    if(n!==5)this.book.checkpoint=1;
    this.refreshPowers();this.choice=null;
    this.cup=true;this.cough=0;this.bark=null;this.waiterAt=-Infinity;this.signAt=-Infinity;
    this.firstThrow=this.firstOnFloor.has(n);
    this.answerLine=null;this.snatch=null;
    // Explicit combat fixtures (play=true) skip both the opening choice and
    // the lesson. All ordinary games teach the first release in real time.
    this.lesson=n===1&&!play&&!this.book.learnt?{short:0,fullAt:null,hopped:false,laughed:false}:null;this.lastFoe=null;this.caughtAt=-Infinity;
    this.rack=null;this.openedLid=false;
    this.endPot=null;this.callAt=Infinity;this.wonAt=null;
    this.pulse=null;this.cine=null;this.slow=0;this.dt=tick;
    this.steps=[];this.rhythm=null;this.beat=null;
    this.mistakes={dodge:0,early:0,late:0,catch:0};this.advice=null;
    this.say(this.floorLine(),2.05);
    this.stage=0;this.time=0; this.levelTime=0; this.phase="play";
    this.p={...place(...row.start),fx:0,fz:-1,hearts:RULES.player.hearts,
      walking:0,loadedAge:0,fullAge:0,dropTimer:0,autoHold:false,vx:0,vz:0,grace:0,dashLeft:0,cd:0,dx:0,dz:0,travel:0,
      hold:false,heldFor:0,picked:0,nextPickup:0,orbit:0,recoil:0,kx:0,kz:0};
    this.move(0,0); this.holdQueue=[];this.dodgeQueue=null;
    this.enemies=[];this.loose=[];this.held=[];this.shots=[];this.bolts=[];this.flights=[];this.effects=[];
    this.wave=-1;this.wait=0;this.incoming=null;this.timer=0;this.freeze=0;this.shake=0;
    this.eye=0;this.mood=FACE.chill;this.moodEnd=0;this.eyeEnd=0;
    this.impact=null;this.flash=0;this.lastThrow=null;this.lastDamage=null;this.lastDodge=null;
    this.attackGap=0;this.lastTravel=null;this.ageSinceBlock=99;this.ageSinceSlam=99;this.slamAt=null;this.blockAt=-Infinity;
    this.kills=0;this.roundLength=row.waves.reduce((n,v)=>n+v.spots.length,0);
    this.tip="";this.tipUntil=0;this.misses=0;this.spares=0;
    this.startWave();
    if(n===5)this.roof=new RoofFight(this,checkpoint);
    if(row.supply==="fruit")this.scatterFruit(24);
    this.generation=(this.generation||0)+1;
    if(!play)this.beginChoice();
    return true;
  }
  planWave(w){
    // Keep the arrival and the first live frame on the exact same cobble.
    // Drawing a preview must never advance the fight's random generator.
    return w.spots.map(([x,z],i)=>({
      x:x+(this.random()-.5)*(w.spread||.47), z:z+(this.random()-.5)*.67,
      cool:w.first+i*w.spacing+(this.random()-.45)*.18, phase:i*1.86+this.random()*1.28
    }));
  }
  wavePosition(spot,mirror){
    const x=mirror?-spot.x:spot.x;
    let z=spot.z;
    if(distance({x,z},this.p)<3.4)z=this.p.z+5<halfL-1?this.p.z+5:this.p.z-5;
    return {x,z};
  }
  startWave(){
    const w=this.floor.waves[++this.wave];this.waveRow=w;this.attackGap=0;
    const spots=this.incoming||this.planWave(w);
    this.incoming=null;
    // Pots attack in slot order. At either wall the far pot opens the
    // volley. The next lid comes from a different angle on the same beat.
    // Decide this once on entry, never move a pot after its warning starts.
    const mirror=this.wave>0&&this.floor.flankAt!=null&&this.p.x < -this.floor.flankAt;
    spots.forEach((spot,i)=>{
      const spec=RULES.monsters[w.type],life=this.floor.stages?.reduce((a,b)=>a+b.hp,0)||w.life||spec.life;
      const {x,z}=this.wavePosition(spot,mirror);
      const e={...place(x,z),id:this.seq++,type:w.type,spec,r:spec.radius,life,max:life,reserved:0,
        fx:0,fz:1,ax:0,az:1,wind:0,state:"wait",cool:spot.cool,slot:i,
        phase:spot.phase,closed:!!w.closed?.includes(i),stage:0,leg:0,chain:0,wall:false,hit:0,knock:0,kx:0,kz:0,spawn:this.wave===0?0:.22,avoid:false,
        zGoal:z,xGoal:x};
      this.enemies.push(e);
      if(e.spawn>0)this.fx("dust",x,z,.28,1);
    });
  }
  drop(x,z,kind,from=null,t=0){
    const b={...place(x,z),kind,id:this.seq++,t:0,from,duration:t};
    inside(b,.32);savePose(b);
    this.loose.push(b);return b;
  }
  scatterFruit(count){
    // Concentric, offset groups leave clean landing space around the player.
    for(let i=0;i<count;i++){
      const a=(i+1+this.spares++)*2.399963229+.7, r=1.9+.79*(i%5);
      let x=this.p.x+Math.cos(a)*r,z=this.p.z+Math.sin(a)*r;
      if(Math.abs(x)>6.6)x=Math.sign(x)*13.2-x;
      if(Math.abs(z)>10.6)z=Math.sign(z)*21.2-z;
      const kind=i===6&&count===24?"plate":"pyaz";
      this.drop(x,z,kind,this.time>.05?{x,z,h:.85}:null,.28+.03*(i%3));
    }
  }
  fx(type,x,z,duration,size=1,extra={}){
    if(this.effects.length<64)this.effects.push({type,x,z,t:0,duration,size,seed:++this.seq,...extra});
  }

  react(face,duration){
    this.mood=face;this.moodEnd=this.clock+duration;
  }
  note(text,duration=1){
    this.tip=text;this.tipUntil=this.clock+duration;
  }
  move(x,z){
    x=Number(x)||0;z=Number(z)||0;
    const l=Math.max(1,Math.hypot(x,z));
    this.mx=x/l;this.mz=z/l;
  }
  press(){this.holdQueue.push(true)}
  release(){this.holdQueue.push(false)}
  dodge(x=0,z=0){this.dodgeQueue={x,z}}
  cancel(){
    this.move(0,0);this.holdQueue.length=0;this.dodgeQueue=null;
    if(this.choice)this.choice.downAt=null;
    const p=this.p;p.hold=p.autoHold=false;p.heldFor=p.fullAge=0;
    if(this.roof){this.roof.cancel();return}
    if(this.floor.supply!=="return")for(const b of this.held)this.drop(b.x,b.z,b.kind);
    this.held.length=0;
  }


  shieldReaches(x,z,after=0){
    if(!this.pulse)return false;
    const age=(this.time+after-this.pulse.start)/this.hold.pulseDuration;
    if(age>1||age<0)return false;
    const ring=(.18+.82*(1-(1-age)**2))*this.hold.pulseRange;
    return Math.hypot(x-this.pulse.x,z-this.pulse.z)<ring+.26;
  }
  stoppedBeforeContact(b,dx,dz,speed,delay,eta){
    // A rim already destined to break on the outgoing wave isn't a near miss.
    if(!this.pulse||b.spec?.heavy||eta>this.dash.window+EPS)return false;
    for(let time=delay;time<=eta+EPS;time+=tick){
      const d=speed*(time-delay);
      if(this.shieldReaches(b.x+dx*d,b.z+dz*d,time))return true;
    }
    return false;
  }
  threat(allowTracking=false){
    const p=this.p;let best=null;
    // Use the velocity before the dodge, never the thumb flick itself.
    const check=(source,dx,dz,speed,delay,r)=>{
      const vx=p.vx,vz=p.vz;
      const dt=contactTime(source.x-p.x-vx*delay,source.z-p.z-vz*delay,
        dx*speed-vx,dz*speed-vz,r);
      const eta=dt+delay;
      if(!Number.isFinite(eta)||eta<0||(best&&best.eta<=eta))return;
      if(dt*speed>wallDistance(source.x,source.z,dx,dz,source.r||0)+EPS)return;
      if(this.stoppedBeforeContact(source,dx,dz,speed,delay,eta))return;
      best={eta,source,dx,dz,speed,delay,r};
    };
    for(const b of this.bolts)if(!b.passed)check(b,b.dx,b.dz,b.speed,0,b.r);
    for(const e of this.enemies){
      if(e.type==="jar")continue;
      if(e.state==="rush"&&!e.contacted||e.wind>0&&e.wind<=(allowTracking?this.dash.readWind:RULES.lock)+EPS)
        check(e,e.ax,e.az,e.speed,e.wind,e.spec.contact);
    }
    return best;
  }

  dashPath(u){
    // A close dodge begins with the shoulder. The feet follow as the
    // projectile reaches the player. Distance and invulnerability stay fixed.
    if(!this.lastDodge?.perfect)return u+.52*Math.sin(PI*u)/PI;
    const start=clamp((this.cine.eta-.10)/this.dash.duration,0,.48);
    const t=clamp((u-start)/(1-start),0,1);
    const step=.13*u+.87*t*t*(3-2*t);
    // With a horn already beside you, the feet need to clear the charge
    // sooner than they do for a lid that is still out in front.
    if(this.cine.r<.96)return step;
    return mix(step,u+.52*Math.sin(PI*u)/PI,clamp((.125-this.cine.eta)/.075,0,1));
  }
 

  recordStep(){
    // Only takeoffs are observed. Two passes through the same footprints
    // reveal a loop. Waiting a beat or stepping off that line breaks the read.
    const a=this.steps;
    a.push({x:this.p.x,z:this.p.z,t:this.time});
    if(a.length>10)a.shift();
    this.rhythm=null;
    // Four evenly spaced intervals give away WHEN, even on an unfamiliar
    // route. A change of tempo invalidates that guess on the very next step.
    const recent=a.slice(-5),period=recent.length>4?(recent[4].t-recent[0].t)/4:0;
    const regular=this.floor.number===1&&period>=this.dash.cooldown-.01&&period<this.dash.cooldown+.08
      &&recent.slice(1).every((b,i)=>Math.abs(b.t-recent[i].t-period)<.036);
    this.beat=regular?{start:this.time,period}:null;
    for(let n=2;n<=5;n++){
      if(a.length<2*n)break;
      const start=a.length-2*n,tail=a.length-1,last=a[tail];
      let min=Infinity,max=0,repeat=true;
      for(let i=start;i<=tail;i++){
        if(i<start+n&&distance(a[i],a[i+n])>1.05){repeat=false;break}
        if(i>start){
          const gap=a[i].t-a[i-1].t;
          min=Math.min(min,gap);max=Math.max(max,gap);
          if(distance(a[i],a[i-1])<1.7){repeat=false;break}
        }
      }
      const period=(last.t-a[start].t)/(tail-start);
      if(!repeat||period>1.4||max-min>.085)continue;
      this.rhythm={period,start:last.t,spots:a.slice(-n)};
      break;
    }
  }
  predictStep(e,wind,speed){
    const m=this.rhythm;
    if(!m)return null;
    const age=this.time-m.start;
    if(age>m.period+.085||this.p.dashLeft<=EPS&&distance(this.p,m.spots[0])>1.02)return null;
    const cycle=m.spots.length*m.period;
    let target=null,score=Infinity;
    for(let i=0;i<m.spots.length;i++){
      const point=m.spots[i];
      const arrival=age+wind+Math.max(0,distance(point,e)-e.spec.contact)/speed;
      const at=(arrival+cycle-i*m.period)%cycle;
      const ideal=(m.period+this.dash.duration)/2;
      const error=Math.min(Math.abs(at-ideal),Math.abs(at-cycle-ideal));
      if(error<score){target=point;score=error}
    }
    return {target,score,margin:(m.period-this.dash.duration)/2};
  }
  doDodge(input){
    const p=this.p;
    if(p.cd>EPS||p.dashLeft>EPS)return;
    let {x,z}=input;
    if(Math.hypot(x,z)<.08){x=this.mx;z=this.mz}
    const danger=this.threat();
    if(Math.hypot(x,z)<.08){
      // Space at rest steps away from the closest side wall. The player
      // chooses any other direction with the movement keys or a flick.
      x=p.x>0?-1:1;z=0;
    }
    const d=norm(x,z);
    this.recordStep();
    p.dx=d.x;p.dz=d.z;p.dashLeft=this.dash.duration;p.cd=this.dash.cooldown;
    p.kx=p.kz=0;this.stats.dodges++;
    this.lastDodge={start:this.time,x:p.x,z:p.z,perfect:false};
    const echo=this.retryWind[this.floor.number]||0;
    this.fx("slip",p.x,p.z,.26+.083*echo,1,{dx:d.x,dz:d.z,echo});
    if(danger&&danger.eta<=this.dash.window+EPS&&p.grace<=EPS&&this.slow<=EPS){
      this.stats.perfect++;this.lastDodge.perfect=true;this.lastDodge.eta=+danger.eta.toFixed(4);
      this.cine={...danger,caster:danger.source.caster||danger.source,start:this.clock,originX:p.x,originZ:p.z,
        side:Math.sign(d.x*danger.dz-d.z*danger.dx)||1,dxMove:d.x,dzMove:d.z};
      this.slow=this.dash.slowSeconds;
      const before=this.held.length;
      while(this.held.length<this.hold.limit&&this.pickup(true)){}
      if(this.held.length>before){
        if(!p.hold){p.hold=p.autoHold=true;p.heldFor=p.loadedAge=p.fullAge=0}
        p.picked=this.held.length;p.nextPickup=1/this.hold.perSecond;
      }
      this.lastDodge.gathered=this.held.length-before;
      if(this.skills.legs===5&&this.held.length){p.heldFor=this.hold.full;p.fullAge=0;this.sound("full")}
      if(this.floor.number===2&&this.waiterAt<0){this.waiterAt=this.clock;this.react(FACE.focus,.46)}
      this.sound("near");this.react(FACE.focus,.62);
    }else{
      // A real but early evasion keeps the ring. A blind roll drops cargo.
      // A pot waiting out a repeated roll has not committed to the path
      // yet. Once locked, an early escape is always a legitimate dodge.
      const approaching=danger||(!this.beat&&this.threat(true));
      this.lastDodge.spilt=0;
      if(!approaching||approaching.eta>this.dash.readWindow+EPS){
        const lost=Math.min(this.held.length,this.dash.cost);
        this.stats.emptyDodges++;this.stats.spilt+=lost;this.lastDodge.spilt=lost;
        if(lost){
          this.spill(lost,"dodge");this.sound("drop");
          // Three slots reopen, never those lost to a hit or fatigue.
          // In an uninterrupted roll chain the scattering props must land
          // (.32 s) before the next normal pickup beat. A perfect catch
          // ignores the scatter, even when the items are still airborne.
          p.picked=Math.max(0,p.picked-lost);
          p.nextPickup=Math.max(this.beat ? .32+1/this.hold.perSecond : .047,p.nextPickup);
        }
      }
      this.sound("dodge");
    }
  }
  nearest(point,front=true,ignoreReserved=true){
    const p=this.p;let best=null,d=Infinity;
    for(const e of this.enemies){
      if(e.life<=0||ignoreReserved&&e.reserved>=e.life)continue;
      const dx=e.x-p.x,dz=e.z-p.z;
      if(front&&dx*p.fx+dz*p.fz < -.04)continue;
      const dd=(point.x-e.x)**2+(point.z-e.z)**2;
      if(dd<d){best=e;d=dd}
    }
    return best;
  }
  faceTarget(){
    const p=this.p;
    const e=this.nearest(p,true,false)||this.nearest(p,false,false);
    if(!e)return;
    const d=aimAt(p,e);
    if(d.x||d.z){p.fx=d.x;p.fz=d.z}
  }
  pickup(instant=false){
    const p=this.p;
    let best=-1,r=this.hold.range+EPS;
    for(let i=0;i<this.loose.length;i++){
      const b=this.loose[i];
      if(!instant&&b.from&&b.t<b.duration*.62)continue;
      const u=b.from?1-(1-b.t/b.duration)**2:1;
      const d=b.from?Math.hypot(mix(b.from.x,b.x,u)-p.x,mix(b.from.z,b.z,u)-p.z):distance(p,b);
      if(d<r){best=i;r=d}
    }
    if(best<0)return false;
    const b=this.loose.splice(best,1)[0];
    if(b.from){
      const u=1-(1-b.t/b.duration)**2;
      moveTo(b,mix(b.from.x,b.x,u),mix(b.from.z,b.z,u));
    }
    b.srcX=b.x;b.srcZ=b.z;b.srcH=b.from?this.dropHeight(b):.18;b.pullTime=instant?.100:.19;
    b.t=0;b.angle=Math.atan2(b.z-p.z,b.x-p.x);
    b.radius=distance(p,b);
    if(b.radius<1.53){
      moveTo(b,p.x+Math.cos(b.angle)*1.53,p.z+Math.sin(b.angle)*1.53);
    }
    p.picked++;
    this.held.push(b);
    if(!instant)this.sound("pull",this.held.length);
    return true;
  }
  dropHeight(b){
    const u=clamp(b.t/b.duration,0,1);
    return .18+(b.from.h-.18)*(1-u)+Math.sin(u*PI)*(b.jump?.74:b.kind==="onion"?1.4:.22);
  }
  orbit(){
    const p=this.p;
    p.orbit+=this.dt*(3.7+Math.min(p.heldFor,this.hold.full)*2.25);
    for(let i=0;i<this.held.length;i++){
      const b=this.held[i];b.t+=this.dt;

      const outer=this.hold.limit===24&&i>=12;
      const n=this.hold.limit===24?Math.min(this.held.length,12):this.held.length;
      const target=(outer?-p.orbit:p.orbit)+TAU*(outer?i-12:i)/(outer?this.held.length-12:n);
      const u=1-Math.pow(1-Math.min(1,b.t/b.pullTime),3);
      // Wind items around the player instead of pulling a chord through him.
      const da=Math.atan2(Math.sin(target-b.angle),Math.cos(target-b.angle));
      b.angle+=da*(1-Math.exp(-this.dt*16*u));
      const a=b.angle,edge=outer?2.13:1.55;
      const r=mix(Math.max(b.radius??edge,edge-.02),edge+.038*Math.sin(3*a),u);
      b.x=p.x+Math.cos(a)*r;b.z=p.z+Math.sin(a)*r;
      b.h=mix(b.srcH,1.12+.21*Math.sin(a*2),u)+Math.sin(u*PI)*.48;
    }
  }
  letGo(){
    const p=this.p, n=this.held.length;
    if(!p.hold)return;
    if(this.floor.supply==="return"){
      this.rowRelease();
      if(!p.hold)return;
    }
    p.hold=p.autoHold=false;
    const full=p.heldFor+EPS>=this.hold.full&&n>0;
    if(this.lesson){
      if(full){this.book.learnt=true;this.lesson=null;this.tipUntil=0;this.lineEnd=this.clock}
      else {
        // A tap cannot farm free hits while the pots are waiting.
        if(++this.lesson.short>=2)this.note("Wait for the full ring",1.43);
        if(n){this.spill(n,"practice");this.sound("drop")}
        // Three actual short throws are the opt-out from the free lesson.
        // Releasing empty hands is still safe and teaches the same skill.
        if(!n)this.lesson.short--;
        if(this.lesson.short>=3){this.book.learnt=true;this.lesson=null}
        p.heldFor=p.picked=0;
        return;
      }
    }
    if(n===0){
      if(this.loose.some(b=>distance(p,b)<this.hold.range))this.note("Wait for the full ring",.85);
      else if(this.floor.supply==="fruit")this.note("Move closer to the onions",1.1);
      else if(this.loose.length)this.note("Move closer to the onions",1.1);
      p.heldFor=0;return;
    }
    this.faceTarget();
    const record={heldMs:Math.round(p.heldFor*1000),count:n,full,start:this.time,hits:0,kills:0,launched:0,volleyMs:0};
    this.lastThrow=record;this.stats.throws++;
    this.sound("throw",full?1:0);p.recoil=.26;
    for(let i=0;i<n;i++){
      const b=this.held[i];
      this.flights.push({b,when:this.time+(n===1?0:this.hold.volley*i/(n-1)),last:i===n-1,record});
    }
    this.held=[];p.heldFor=0;
    if(full){
      this.stats.fullThrows++;
      if(!this.firstThrow){
        this.firstOnFloor.add(this.floor.number);
        this.firstThrow=true;this.say(LINES.throw,1.48);
      }
    }else if(this.enemies.some(e=>e.closed)||record.heldMs<1300)this.mistakes.early+=2;
  }
  launch(){
    while(this.flights.length&&this.flights[0].when<=this.time+EPS){
      const {b,record,last}=this.flights.shift(),p=this.p;
      if(b.kind==="pyaz"||b.kind==="onion")this.stats.onions++;
      const power=(record.full?this.hold.strongDamage:this.hold.damage)*(b.power||1);
      const target=this.nearest(p,true)||this.nearest(p,false)||this.nearest(p,true,false)||this.nearest(p,false,false);
      if(target){
        if((target.x-p.x)*p.fx+(target.z-p.z)*p.fz<0){
          const d=aimAt(p,target);p.fx=d.x;p.fz=d.z;
        }
        target.reserved+=power;
      }
      const d=target?aimAt(b,target):{x:p.fx,z:p.fz};
      this.shots.push({...place(b.x,b.z),h:b.h||1,kind:b.kind,target,power,tx:d.x,tz:d.z,record,t:0});
      record.launched++;record.volleyMs=Math.round((this.time-record.start)*1000);
      if(last&&record.full){
        this.freeze=this.hold.hitStop;this.shake=.22;
        this.pulse={x:p.x,z:p.z,start:this.time};
        this.fx("wave",p.x,p.z,this.hold.pulseDuration,this.hold.pulseRange);
        this.sound("snap");
        for(const e of this.enemies){
          const dir=aimAt(p,e);
          e.kx=dir.x;e.kz=dir.z;e.knock=this.hold.push*(e.spec.heavy?.52:1);
        }
      }
    }
  }
  hit(e,b){
    e.reserved=Math.max(0,e.reserved-b.power);
    const last=e.type==="pot"&&this.kills===this.roundLength-1;
    // A firing hold keeps the jaw open for its entire volley.
    if((e.closed||last)&&!b.record.full){
      if(!b.record.bounced){
        this.note("Fill the ring to break the lid",1.14);this.sound("block");b.record.bounced=true;
      }
      this.fx("bounce",e.liftPos?.x??e.x,e.liftPos?.z??e.z,.34,.58,{h:1,dx:-(b.tx||0),dz:-(b.tz??-1),kind:b.kind||"pyaz"});
      return;
    }
    if(e.closed){
      e.closed=false;this.stats.lidsBroken++;
      this.fx("lid",e.x,e.z,.49,1,{h:1.1});this.sound("crack");
    }
    if(e.spec.heavy&&!e.exposed){this.fx("block",e.x,e.z,.20,.42,{h:1.24});return}
    const limit=e.spec.heavy?this.floor.stages.slice(e.stage+1).reduce((total,row)=>total+row.hp,0):0;
    e.life=Math.max(limit,e.life-b.power); e.hit=.11;
    if(e.life===limit)this.breakWind(e);
    if(e.spec.heavy&&limit&&e.life===limit){
      e.state="change"; e.wind=0;e.stage++;this.stage=e.stage;e.leg=0;e.exposed=false;
      // The footprint at the wall is fixed. The live hit width narrows
      // along with the sack's elbows and the warning on the paving.
      const part=this.floor.stages[e.stage];
      if(part.contact)e.spec={...e.spec,contact:part.contact};
      e.cool=e.spec.phaseRest;e.knock=0;e.hit=.15;
      this.loose.length=0;
      this.fx("pop",e.x,e.z,.52,1.3);this.sound("crack");
      e.since=this.time;this.rack=null;
      if(e.type==="jar"){
        e.cool=e.stage===2?6.23:3.55;this.sound("fracture",e.stage);
      }
    }
    this.fx("hit",b.x,b.z,.19,b.power*.44+.25,{h:b.h});
    if(b.record.full&&!b.record.hitAt){
      b.record.hitAt=this.clock;
      this.impact={at:this.clock,x:e.liftPos?.x??e.x,z:e.liftPos?.z??e.z,y:e.liftPos?e.liftPos.h+.5:e.r+.34};
      if(e.type==="pot")this.sound("khat");
    }
    b.record.hits++;
    if(e.life>0){this.sound("hit",e.spec.heavy?1:0);return}
    b.record.kills++;this.kills++;
    if(e.spec.heavy)this.lastFoe={...e};
    if(last)this.endPot={x:e.x,z:e.z,phase:e.phase,angle:Math.atan2(e.fx,e.fz),origin:e.liftPos};
    else if(e.type==="pot"&&b.record.full)this.fx("home",e.x,e.z,.63,1,{phase:e.phase,angle:Math.atan2(e.fx,e.fz)});
    this.sound("break",e.spec.heavy?1:0);
    const d=aimAt(this.p,e);
    this.fx(e.spec.heavy?"pop":"break",e.x,e.z,.56,e.r*1.25,
      {dx:d.x,dz:d.z,throwBack:b.record.full?1.68:.43});
    if(this.floor.supply==="fruit"){
      for(let i=0;i<4;i++){
        const a=i*TAU/4+e.phase;
        this.drop(mix(e.x,this.p.x,.42)+1.65*Math.cos(a),mix(e.z,this.p.z,.42)+1.65*Math.sin(a),
          "pyaz",{x:e.x,z:e.z,h:.75},.36+.065*i);
      }
    }
  }
  shotsStep(){
    for(let i=this.shots.length-1;i>=0;i--){
      const b=this.shots[i];b.t+=this.dt;
      if(!b.target||b.target.life<=0){
        b.target=this.nearest(b,true)||this.nearest(b,false);
        if(b.target)b.target.reserved+=b.power;
      }
      const e=b.target;
      if(e){
        const d=distance(e,b);
        if(d<=e.r+this.hold.speed*this.dt){
          this.hit(e,b);this.shots.splice(i,1);continue;
        }
        b.tx=(e.x-b.x)/d;b.tz=(e.z-b.z)/d;
        b.h=mix(b.h,e.r,Math.min(1,this.hold.speed*this.dt/d));
      }
      b.x+=b.tx*this.dt*this.hold.speed;b.z+=b.tz*this.dt*this.hold.speed;
      if(b.t>1.15||(!e&&(Math.abs(b.x)>halfW||Math.abs(b.z)>halfL)))this.shots.splice(i,1);
    }
    for(let i=this.enemies.length-1;i>=0;i--)if(this.enemies[i].life<=0)this.enemies.splice(i,1);
  }

  spill(n,reason){
    const p=this.p;
    for(let i=0;i<n&&this.held.length;i++){
      const b=this.held.shift();
      const d=aimAt(p,b);
      this.fx("block",b.x,b.z,.20,.45,{h:b.h||1});
      if(this.floor.supply!=="return")this.drop(b.x+d.x*.91,b.z+d.z*.91,b.kind,{x:b.x,z:b.z,h:b.h||1},.32);
      if(reason==="tired")this.stats.fatigueDrops++;
    }
  }
  hurt(dir,heavy){
    const p=this.p;
    if(p.dashLeft>EPS||p.grace>EPS||this.phase!=="play")return;
    const count=this.held.length,canBlock=!heavy&&p.hold&&count>=this.hold.hitLoss;
    if(p.hold){
      this.spill(this.hold.hitLoss,"hit");
      p.heldFor=Math.max(0,Math.min(this.hold.full,p.heldFor)-this.hold.hitTime);
      p.fullAge=0;p.dropTimer=0;
      p.nextPickup=Math.max(.125,p.nextPickup);
      if(heavy&&count)this.stats.heavyBreaks++;
    }
    if(canBlock){
      this.stats.blocks++;this.ageSinceBlock=0;
      this.sound("block");this.shake=.075;return;
    }
    if(this.phase!=="play")return;
    this.lastDamage={heavy,at:this.time};p.hearts--;this.mistakes.dodge+=1;
    p.grace=RULES.player.hurtGrace;
    p.kx=dir.x*(heavy?9:4);p.kz=dir.z*(heavy?9:4);
    this.shake=.18;this.flash=.28;this.sound("ouch");
    this.react(FACE.laugh,.82);
    if(p.hearts>0){
      this.snatch={at:this.clock,left:p.hearts,first:!this.book.hadSnack};
      this.book.hadSnack=true;
    }
    if(!p.hearts){
      this.gain(12*RULES.growth.step);
      // Lost wind sticks to a real action, never to an idle body. The
      // after-trail of a dodge and the lip of a catch grow for three tries.
      const key=this.floor.number;
      this.retryWind[key]=Math.min(RULES.growth.recovery.cap,1+(this.retryWind[key]||0));
      this.stats.losses++;this.phase="lost";this.timer=RULES.retry;
      this.eye=.82;this.moodEnd=this.clock+RULES.retry;
      this.say(this.excuse(),RULES.retry);
      this.slow=0;this.cough=0;this.bark=null;this.sound("lose");if(this.line.length)this.sound("tch");p.hold=false;
    }
  }
  burst(e){
    e.state="open";e.cool=e.spec.recovery;e.exposed=true;e.leg=0;e.since=this.time;e.spin=0;
    const facing=aimAt(e,this.p);e.fx=facing.x;e.fz=facing.z;
    e.trip=e.z>=halfL-e.r-.1;
    if(e.z<=-halfL+e.r+.1&&Math.abs(e.x)<1.44)this.speech("wall",["OUT!",""],1.04);
    this.slamAt??=this.time;this.stats.bursts++;this.ageSinceSlam=0;this.shake=.26;this.sound("wall");
    this.fx("pop",e.x,e.z,.46,1.3);
    this.fx("wave",e.x,e.z,.42,3.2);
    this.react(FACE.focus,.86);
    // Spray back into the lane. A player who dodged close to the wall or
    // at mid-street should both have time to grab the rebound.
    const p=this.p, source={x:e.x,z:e.z,h:1.1};
    if(this.loose.length>15)this.loose.splice(0,this.loose.length-15);
    for(let i=0;i<24;i++){
      const a=2.39996*i+.25*this.stats.bursts;
      const reach=1.02+(i%6)*.59, u=i<15?.84:.22;
      const x=mix(e.x,p.x,u)+Math.cos(a)*reach;
      const z=mix(e.z,p.z,u)+Math.sin(a)*reach;
      this.drop(x,z,"onion",source,.30+.06*(i%6)+Math.min(.32,distance(e,p)*.017));
    }
  }

  track(e,running=false){
    const p=this.p;
    const reach=e.spec.contact;
    // Estimate the intercept by projecting a normal run to the impact time.
    // Do not project an entire charge from the velocity of a brief dash.
    const v=p.hold?RULES.player.carrySpeed:RULES.player.speed;
    const vx=p.dashLeft>EPS?0:this.mx*v, vz=p.dashLeft>EPS?0:this.mz*v;
    const lead=e.spec.heavy?.87:1;
    // An early, visible roll tells the pot roughly where the feet will land.
    let ahead=0;
    if(!e.spec.heavy&&p.dashLeft>0){
      const u=1-p.dashLeft/this.dash.duration;
      ahead=this.dash.metres*(1-this.dashPath(u))*Math.min(1,u*3);
    }
    let x=p.x,z=p.z;
    for(let i=0;i<3;i++){
      const flight=Math.max(0,Math.hypot(x-e.x,z-e.z)-reach*.4)/e.speed;
      const t=lead*(e.wind+flight);
      x=clamp(p.x+ahead*p.dx+vx*t,-halfW+.38,halfW-.38);z=clamp(p.z+ahead*p.dz+vz*t,-halfL+.38,halfL-.38);
    }
    const step=running?null:this.predictStep(e,e.wind,e.speed);
    if(step){x=step.target.x;z=step.target.z}
    const desired=Math.atan2(x-e.x,z-e.z);
    if(!running){e.ax=Math.sin(desired);e.az=Math.cos(desired)}
    else{
      const a=Math.atan2(e.ax,e.az);
      // Sustained sideways running gives the bull a stronger lead than a
      // sudden dash. Turning always stops halfway to the wall.
      const lateral=Math.abs(vx*e.az-vz*e.ax);
      const slip=this.lastDodge&&this.time-this.lastDodge.start<.94?(this.retryWind[2]||0):0;
      const max=this.dt*(Math.max(.08,e.spec.turn-RULES.growth.recovery.missTurn*slip)+e.spec.leadTurn*lateral/RULES.player.speed),d=desired-a;
      const next=a+clamp(Math.atan2(Math.sin(d),Math.cos(d)),-max,max);
      e.ax=Math.sin(next);e.az=Math.cos(next);
    }
    e.fx=e.ax;e.fz=e.az;
  }
  sign(e,ricochet=false){
    const stage=this.floor.stages?.[e.stage];
    e.wind=RULES.warning;e.state="warning";e.ricochet=ricochet;
    e.speed=(this.waveRow.shotSpeed||e.spec.shotSpeed)*(stage?.pace||1);
    if(!ricochet)this.track(e);else{e.fx=e.ax;e.fz=e.az}
    // If two warnings find you standing on the same tile, the next pot can
    // follow sooner. The blue cue itself is always the full 600 milliseconds.
    const planted=this.lastTravel!=null&&this.p.travel-this.lastTravel<.25;
    const regular=this.waveRow.gap||.36;
    const gap=planted&&e.spec.pressure?e.spec.pressure:this.predictStep(e,e.wind,e.speed)?.20:regular;
    this.attackGap=Math.max(.16,gap+(this.random()-.5)*(e.spec.waitSpread||.2));
    if(!e.spec.heavy&&this.beat&&this.time-this.beat.start<=this.beat.period+.04)
      this.attackGap=Math.min(this.attackGap,this.dash.cooldown-.03);
    this.lastTravel=this.p.travel;
    this.sound("tell",e.spec.heavy?1:0);
    if(e.type==="sack"){e.shouted=false;e.since=this.time;e.proud=e.stage===1&&e.leg===1}
    if(!e.spec.heavy&&!this.lastThrow&&this.time<1.6)this.react(FACE.laugh,.62);
  }
  attack(e){
    e.wind=0;
    if(e.spec.attack==="rush"){
      this.stats.charges++;e.since=this.time;e.proud=false;e.state="rush";e.contacted=false;e.avoid=false;
      e.turnLeft=e.ricochet?0:wallDistance(e.x,e.z,e.ax,e.az,e.r)*.5;
      this.sound("rush");
    }else{
      e.state="wait";e.cool=e.spec.recovery+.04*e.slot+this.random()*.44;
      const b={...place(e.x,e.z),caster:e,fromX:e.x,fromZ:e.z,dx:e.ax,dz:e.az,speed:e.speed,t:0,r:e.spec.contact};
      if(this.cine?.source===e)this.cine.source=b;
      e.sentAt=this.time;this.bolts.push(b);
      e.kx=-e.ax;e.kz=-e.az;e.knock=.29;this.sound("lid");
    }
  }
  rush(e){
    const travel=this.dt*e.speed;
    if(e.turnLeft>0&&!e.contacted)this.track(e,true);
    e.turnLeft-=travel;
    const proud=e.stage===1&&!e.leg;
    const left=Math.max(0,wallDistance(e.x,e.z,e.ax,e.az,e.r)-(proud?.75:0));
    if(!proud&&!e.shouted&&left<=e.speed*.30+EPS){
      e.shouted=true;this.speech("sack",["SIDE!",""],.71);this.sound("side",1);
    }
    if(this.skills.shoulder===5&&this.shieldReaches(e.x,e.z)){
      this.stats.counters++;this.fx("block",e.x,e.z,.31,1.2,{h:1.52});this.burst(e);return;
    }
    e.x+=Math.min(left,travel)*e.ax;e.z+=Math.min(left,travel)*e.az;
    inside(e,e.r);
    if(!e.contacted&&distance(e,this.p)<e.spec.contact){
      e.contacted=true;
      if(this.skills.arms===5&&this.p.hold&&this.held.length>12&&this.p.dashLeft<=EPS){
        this.held.splice(12);this.stats.twoFingers++;
        this.blockAt=this.clock;this.sound("block");this.fx("block",e.x,e.z,.26,1.28,{h:1.7});
        this.burst(e);return;
      }
      if(this.p.dashLeft>EPS){e.avoid=true;this.stats.dodgedRushes++}
      else{
        this.hurt({x:e.ax,z:e.az},true);
        e.state="recoil";e.cool=.77;e.kx=-e.ax;e.kz=-e.az;e.knock=2.92;
        e.leg=0;this.fx("dust",e.x,e.z,.39,1.52);
        if(!this.loose.length)this.note("Dodge to spill onions",1.2);
        return;
      }
    }
    if(left>travel+EPS)return;
    const pattern=this.floor.stages[e.stage].pattern;
    if(!e.leg&&pattern!=="single"){
      e.leg=1;
      if(proud){this.sound("skid");this.shake=.054}
      else {this.sound("wall");this.shake=.14}
      this.fx("dust",e.x,e.z,.35,1.24);
      if(pattern==="bounce"){
        if(Math.abs(e.x)>=halfW-e.r-.005)e.ax*=-1;
        if(Math.abs(e.z)>=halfL-e.r-.005)e.az*=-1;
        this.sign(e,true);
      }else this.sign(e);
    }else this.burst(e);
  }

  newRow(e){
    const row=this.floor.stages[e.stage],p=this.p;
    // The last sweet fills the last free place, including either ring upgrade.
    const data=row.count==="capacity"?{...row,count:this.hold.limit}:row;
    const d=aimAt(e,p);
    e.state="warning";e.wind=RULES.warning;e.speed=e.spec.shotSpeed;
    e.fx=e.ax=d.x;e.fz=e.az=d.z;e.exposed=false;
    this.stats.rows++;
    const flight=distance(e,p)/e.speed;
    const first=this.time+RULES.warning+flight;
    this.rack={data,stage:e.stage,start:this.time,first,flight,fromX:e.x,fromZ:e.z,
      x:p.x,z:p.z,count:0,seen:0,loaded:false,passed:false,deflected:0,
      interval:data.span/(data.count-1),guard:false,returned:false,bank:this.stats.rows};
    this.sound("rattle",e.stage);
  }
  missRow(e,why){
    const r=this.rack;
    if(!r||r.missed||r.returned)return;
    r.missed=why;r.recall=this.time;
    e.state="recall";e.exposed=false;e.wind=0;e.cool=1.42;e.since=this.time;
    this.mistakes[why]+=4;
    this.stats.missedRows++;
    this.p.dashLeft=0;
    this.held.length=0;
    this.p.hold=this.p.autoHold=false;this.p.picked=this.p.heldFor=this.p.fullAge=this.p.loadedAge=0;
    // Breaking the line loses the whole row. The remaining sweets just roll
    // back into the jar. They cannot charge a second heart or create ground loot.
    this.hurt({x:e.ax,z:e.az},true);
    this.note(why==="early"?"Wait for the whole row":why==="late"?"Throw when the ring fills":"Stay in the rust ring and hold",1.29);
    this.sound("recall");
  }
  gatherRow(e,r){
    const {data}=r,p=this.p;
    if(this.slots+data.slots>this.hold.limit){r.deflected++;return}
    const a=Math.atan2(e.z-p.z,e.x-p.x);
    const x=p.x+1.55*Math.cos(a),z=p.z+1.55*Math.sin(a);
    const b={...place(x,z),kind:data.kind,id:this.seq++,srcX:x,srcZ:z,srcH:1.88,pullTime:.145,
      t:0,h:1.5,radius:1.55,slots:data.slots,angle:a,power:data.power};
    this.held.push(b);r.count++;p.picked+=data.slots;
    p.kx=p.kz=0;
    const amount=data.knock/Math.min(data.count,Math.floor(this.hold.limit/data.slots));
    p.x+=e.ax*amount;p.z+=e.az*amount;inside(p,RULES.player.radius);
    this.stats.catches++;
    if(data.kind==="coin")this.stats.coinCatches++;
    this.sound(data.kind==="coin"?"coin":"sweet",r.count);
    if(r.count===data.count||this.slots===this.hold.limit){
      r.loaded=true;r.loadedAt=this.time;e.state="caught";e.exposed=true;
      if(data.reply)r.returnWindow=data.reply+.026*this.skills.arms
        +RULES.growth.recovery.returnTime*(this.retryWind[3]||0);
      p.heldFor=this.hold.full;p.fullAge=0;
      this.fx("ready",p.x,p.z,.29,1.53);this.sound("full");this.react(FACE.focus,.72);
    }
  }
  jarStep(){
    const e=this.enemies[0];if(!e)return;
    const p=this.p,r=this.rack;
    e.hit=Math.max(0,e.hit-this.dt);
    if(e.state==="return"){
      // Keep a single return tied to the same layer, even on a replay at
      // maximum power. Overkill cannot spill through the next crack.
      if(!this.flights.length&&!this.shots.length){
        e.exposed=false;e.state="recall";e.cool=1.31;e.since=this.time;this.rack=null;
      }
      return;
    }
    if(e.state==="warning"||e.state==="row"){
      const delta=this.time-r.first, data=r.data;
      if(e.state==="warning"){
        e.wind=Math.max(0,e.wind-this.dt);
        if(e.wind<=EPS){e.state="row";e.wind=0;this.sound("pour",e.stage)}
      }
      if(p.dashLeft>0||Math.hypot(p.x-r.x,p.z-r.z)>.73+data.knock)r.passed=true;
      if(delta<-EPS)return;
      if(!r.guard){
        // Extra spaces allow the first few wrappers to skip into the
        // outer arc instead of falling straight past the hands.
        const grace=data.grip+Math.min(.235,Math.max(0,this.hold.limit-12)*.034+RULES.growth.recovery.grip*(this.retryWind[3]||0));
        if(!p.hold&&!r.passed&&delta<grace)return;
        if(!p.hold||r.passed||this.time-p.catchStart>1.67)return this.missRow(e,r.passed?"catch":p.hold?"late":"catch");
        r.guard=true;
        const margin=r.first-p.catchStart;
        if(margin>=-EPS&&margin<=.2+EPS){
          this.slow=.5;this.caughtAt=this.clock;
          this.cine={kind:"catch",source:e,caster:e,start:this.clock,originX:p.x,originZ:p.z,
            r:.52,dx:e.ax,dz:e.az,eta:margin,speed:e.speed,sourceRow:r,side:1};
          this.stats.lastCatches++;this.sound("near");this.react(FACE.focus,.72);
        }
      }
      if(!p.hold||r.passed)return this.missRow(e,"catch");
      if(this.slow>EPS&&this.cine?.kind==="catch")return;
      if(r.firstPull==null)r.firstPull=this.time;
      while(!r.loaded&&r.seen<data.count&&this.time+EPS>=r.firstPull+r.seen*r.interval){
        r.seen++;this.gatherRow(e,r);
      }
      return;
    }
    if(e.state==="caught"){
      if(!p.hold||!this.held.length)return this.missRow(e,"late");
      // Nothing is left in flight. Throw on the sound of the last sweet.
      if(r.returnWindow&&this.time-r.loadedAt>r.returnWindow)this.missRow(e,"late");
      return;
    }
    const stage=this.floor.stages[e.stage],reach=stage.reach;
    const age=this.time-(e.since||0);
    e.cool-=this.dt;
    if(e.state==="change"&&e.stage===2){
      if(age>.62&&!this.openedLid){this.openedLid=true;this.sound("jingle");this.speech("jar",LINES.noChange,1.24)}
      if(age>3.94&&age<5.654){
        const lifted=Math.min(6,Math.floor((age-3.94)/.246)+1);
        if(lifted>0&&lifted!==(e.lifted||0)){e.lifted=lifted;this.sound("float",lifted)}
      }
      if(age>1.98&&!e.bittu){e.bittu=true;this.speech("bittu",LINES.change,1.86);this.sound("spot")}
    }
    // Step to the advertised range, with space to plant both feet.
    // Reach the correct side of a player who has walked against a wall.
    const across=p.z-reach>=-halfL+e.r?-1:1;
    const offset=(e.stage===1?-1:1)*reach*.362;
    const tx=clamp(p.x+offset,-halfW+e.r,halfW-e.r);
    const tz=clamp(p.z+across*Math.sqrt(reach*reach-(tx-p.x)**2),-halfL+e.r,halfL-e.r);
    const d=norm(tx-e.x,tz-e.z);
    const remaining=Math.hypot(tx-e.x,tz-e.z);
    const step=Math.min(remaining,this.dt*(e.cool<.36?8.1:3.42));
    if(e.state!=="change"||age>.41){e.x+=d.x*step;e.z+=d.z*step}
    const facing=aimAt(e,p);
    e.fx=facing.x;e.fz=facing.z;
    if(e.cool<EPS)this.newRow(e);
  }
  rowRelease(){
    const e=this.enemies[0],r=this.rack;
    if(!e||!r||r.returned||r.missed)return;
    if(!r.loaded){
      if(r.count||r.guard)this.missRow(e,"early");
      return;
    }
    if(this.p.fullAge>=this.hold.grace||this.held.length<r.count)return this.missRow(e,"late");
    r.returned=true;r.sentAt=this.time;r.deflected=r.data.count-r.count;
    e.state="return";this.sound("return",e.stage);
  }

  active(){
    if(this.roof)return this.roof.discs.length;
    if(this.floor.supply==="return")return this.rack&&!this.rack.missed&&!this.rack.loaded?1:0;
    return this.bolts.length+this.enemies.reduce((n,e)=>n+(e.state==="warning"||e.state==="rush"?1:0),0);
  }
  enemyStep(){
    if(this.floor.supply==="return"){this.jarStep();return}
    this.attackGap-=this.dt;
    for(const e of this.enemies){
      e.hit=Math.max(0,e.hit-this.dt);
      if(e.spawn>0){e.spawn-=this.dt;continue}
      if(e.knock>EPS){
        const step=e.knock*(1-Math.exp(-this.dt*11));
        e.x+=step*e.kx;e.z+=step*e.kz;e.knock-=step;inside(e,e.r);
      }
      if(this.lesson)continue;
      if(e.state==="warning"){
        if(e.wind>RULES.lock+EPS&&!e.ricochet)this.track(e);
        const tracking=e.wind>RULES.lock+EPS;
        e.wind-=this.dt;
        if(tracking&&e.wind<=RULES.lock+EPS){
          this.sound("lock");
          if(e.type==="sack"){this.speech("sack",["SIDE!",""],.54);this.sound("side",0)}
        }
        if(e.wind<EPS)this.attack(e);
        continue;
      }
      if(e.state==="rush"){this.rush(e);continue}
      // The last Khi-Khi plays dead inside the pull radius. Never cancel
      // a warning that has already started, even if the other four break.
      if(this.floor.number===1&&this.kills===this.roundLength-1&&distance(this.p,e)<this.hold.range){
        if(e.feign==null)e.feign=this.time;
        continue;
      }
      e.feign=null;
      e.cool-=this.dt;
      if(e.state==="change"){
        if(e.cool>0)continue;
        e.state="wait";e.cool=.37;
      }
      if(e.state==="open"||e.state==="recoil"){
        if(e.cool>0)continue;
        e.exposed=false;e.state="wait";e.cool=.73;
      }
      const d=aimAt(e,this.p),range=distance(e,this.p);
      e.fx=d.x;e.fz=d.z;
      if(e.cool<=EPS&&this.attackGap<=EPS&&this.active()<RULES.maxAttackers){
        const read=this.predictStep(e,RULES.warning,(this.waveRow.shotSpeed||e.spec.shotSpeed)*(this.floor.stages?.[e.stage].pace||1));
        // A readable counter. Start the full 600 ms warning just after
        // the landing. No mid-flight correction and no extra attackers.
        if(!e.spec.heavy&&!read&&this.beat){
          const age=this.time-this.beat.start,landing=this.dash.duration;
          if(age<landing+.011||age>landing+.047&&age<this.beat.period+.036)e.cool=.01;
        }
        if(e.cool<=EPS&&(!read||read.score<read.margin-.015||e.cool<-.34)){this.sign(e);continue}
      }
      let forward=0,side=0;
      if(e.spec.heavy){
        forward=range>8.1?1:range<6.3?-1:0;
      }else{
        forward=range>5?1:range<3?-1:0;
        side=.69*Math.sin(1.85*this.time+e.phase);
      }
      const step=this.dt*e.spec.walk;
      e.x+=step*(d.x*forward+d.z*side);e.z+=step*(d.z*forward-d.x*side);
      for(const other of this.enemies)if(other!==e){
        const delta=distance(other,e);
        if(delta<e.r+other.r+.46&&delta>EPS){
          const f=this.dt*4*(e.r+other.r+.46-delta)/delta;
          e.x+=(e.x-other.x)*f;e.z+=(e.z-other.z)*f;
        }
      }
      inside(e,e.r);
    }
    for(let i=this.bolts.length-1;i>=0;i--){
      const b=this.bolts[i];
      b.t+=this.dt;b.x+=b.dx*b.speed*this.dt;b.z+=b.dz*b.speed*this.dt;
      const d=distance(b,this.p);
      if(this.shieldReaches(b.x,b.z)){
        this.fx("block",b.x,b.z,.24,.9,{h:.9});this.sound("block");
        this.bolts.splice(i,1);continue;
      }
      if(d<b.r&&!b.passed){
        if(this.p.dashLeft<=EPS)this.hurt({x:b.dx,z:b.dz},false);
        else {b.passed=true;continue}
        this.bolts.splice(i,1);
      }else if(Math.abs(b.x)>halfW||Math.abs(b.z)>halfL||b.t>2.35){
        this.fx("dust",b.x,b.z,.19,.4);this.bolts.splice(i,1);
      }
    }
    this.stats.peakAttacks=Math.max(this.stats.peakAttacks,this.active());
  }
  playerStep(){
    const p=this.p;
    p.grace=Math.max(0,p.grace-this.dt);
    p.recoil=Math.max(0,p.recoil-this.dt);
    for(const pressed of this.holdQueue){
      if(pressed){
        p.autoHold=false;
        if(!p.hold){p.hold=true;p.catchStart=this.time;p.heldFor=p.loadedAge=p.fullAge=p.dropTimer=p.picked=0;p.nextPickup=.047}
      }else this.letGo();
    }
    this.holdQueue.length=0;
    const speed=p.hold?RULES.player.carrySpeed:RULES.player.speed;
    if(p.dashLeft>EPS){
      const t=1-p.dashLeft/this.dash.duration;
      const t2=Math.min(1,t+this.dt/this.dash.duration);
      const travel=(this.dashPath(t2)-this.dashPath(t))*this.dash.metres;
      p.x+=travel*p.dx;p.z+=travel*p.dz;
    }else{
      p.x+=(this.mx*speed+p.kx)*this.dt;p.z+=(this.mz*speed+p.kz)*this.dt;
      p.kx*=Math.exp(-10*this.dt);p.kz*=Math.exp(-10*this.dt);
    }
    inside(p,RULES.player.radius);
    const delta=Math.hypot(p.x-p.px,p.z-p.pz);
    p.vx=p.dashLeft>EPS?0:(p.x-p.px)/this.dt;p.vz=p.dashLeft>EPS?0:(p.z-p.pz)/this.dt;
    p.travel+=delta;p.walking+=((delta>.0008?1:0)-p.walking)*(1-Math.exp(-18*this.dt));
    if(p.hold||p.recoil>0||!p.walking||Math.hypot(this.mx,this.mz)<.05)this.faceTarget();
    else{
      const d=norm(this.mx,this.mz);p.fx=d.x;p.fz=d.z;
    }
    if(p.hold){
      const before=p.heldFor;
      if(p.picked)p.loadedAge+=this.dt;
      if(p.picked&&this.floor.supply!=="return"||this.loose.some(b=>!b.from&&distance(b,p)<=this.hold.range))
        p.heldFor=Math.min(this.hold.full,p.heldFor+this.dt);
      if(before>=this.hold.full-EPS){
        p.fullAge+=this.dt;
        if(p.fullAge>=this.hold.grace-EPS&&this.cup&&this.held.length)this.drink();
        else if(p.fullAge>=this.hold.grace-EPS){
          p.dropTimer-=this.dt;
          if(p.dropTimer<=EPS&&this.held.length){
            this.spill(1,"tired");this.sound("drop");
            if(p.fullAge-this.hold.grace<this.dt+EPS)this.mistakes.late+=4;
            p.dropTimer=this.hold.dropEvery;
          }
        }
      }
      // Carry the fraction of a simulation tick between pickups. Rounding
      // each 62.5 ms interval up would lose the final onion at rank five.
      // Empty streets build no credit toward future pickups.
      p.nextPickup-=this.dt;
      if(p.nextPickup<=EPS){
        if(p.picked<this.hold.limit&&p.fullAge<this.hold.grace&&this.pickup())p.nextPickup+=1/this.hold.perSecond;
        else p.nextPickup=0;
      }
      if(this.held.length&&before<this.hold.full-EPS&&p.heldFor>=this.hold.full-EPS){
        this.sound("full");this.react(FACE.focus,.85);
        if(this.lesson){
          this.lesson.fullAt=this.clock;this.tipUntil=this.lineEnd=0;
          // Settle the last onion on its actual notch before the first stop.
          for(let i=0;i<this.held.length;i++){
            const v=this.held[i],a=p.orbit+TAU*i/this.held.length;
            v.t=v.pullTime;v.h=1.12;v.angle=a;
            moveTo(v,p.x+Math.cos(a)*1.55,p.z+Math.sin(a)*1.55);
          }
        }
        this.fx("ready",p.x,p.z,.30,1.62);
      }
      this.orbit();
    }
    this.launch();
  }
  // Let the last breath of a wave reach the hands as the next pots roll in.
  // Use the same world clock for the runner, the loose fruit and the ring.
  // No cutaway, input lock, extra cooldown or advance on the attack timer.
  playRate(){
    if(this.slow>EPS)return this.dash.scale;
    if(this.wait<=0)return 1;
    const u=Math.min(1,this.wait/.28);
    return 1-.62*u*u*(3-2*u);
  }
  completeWave(){
    if(this.wait>0){
      this.wait-=this.dt;
      if(this.wait<=0){
        this.wait=0;this.startWave();
        if(this.floor.supply==="fruit")this.scatterFruit(12);
      }
      return;
    }
    if(this.enemies.length||this.flights.length)return;
    this.bolts=[];
    if(this.wave+1<this.floor.waves.length){
      this.wait=.8;this.incoming=this.planWave(this.floor.waves[this.wave+1]);return;
    }
    const next=RULES.floors.find(f=>f.number===this.floor.number+1);
    this.phase=next?"cleared":"won";this.timer=next?RULES.growth.climb:0;
    this.wonAt=this.clock;this.callAt=this.endPot?this.clock+2.063:Infinity;
    this.freeze=0;this.slow=0;this.cine=null;this.pulse=null;
    this.effects=this.effects.filter(f=>f.type!=="wave"&&f.type!=="ready");
    this.tipUntil=0;
    this.shots.length=0;this.held.length=0;this.p.heldFor=0;
    this.p.vx=this.p.vz=this.p.walking=this.p.dashLeft=0;
    this.bark=null;
    if(this.floor.number===1)this.say(LINES.clear,2.06);
    else this.lineEnd=this.clock;
    this.react(FACE.chill,1.7);this.sound("win",next?0:1);
    this.p.hold=false;this.holdQueue.length=0;
  }
  snapshotPoses(){
    savePose(this.p);
    for(const a of [this.enemies,this.held,this.shots,this.bolts])for(const p of a)savePose(p);
  }
  step(){
    this.clock+=tick;
    this.eye=Math.max(0,this.eye-tick);
    if(this.clock>this.moodEnd)this.mood=FACE.chill;
    this.snapshotPoses();
    if(this.phase==="lie"){
      this.timer+=tick;
      if(this.timer+EPS>=5)this.reset(5);
      return;
    }
    if(this.roof&&this.phase!=="choice"){
      if(this.phase==="lost"){
        this.timer-=tick;
        if(this.timer<EPS)this.reset(5,false,this.book.checkpoint);
      }else this.roof.step();
      return;
    }

    if(this.phase==="lost"||this.phase==="cleared"){
      const clear=this.phase==="cleared";
      if(clear)this.finishBeat();
      this.timer-=tick;
      if(this.timer<=EPS){
        this.reset(this.floor.number+(clear?1:0));
      }
      return;
    }
    if(this.phase==="won"){
      if(this.timer>=2.59){this.phase="lie";this.timer=0;this.sound("pluck");return}
      this.timer+=tick;this.holdQueue.length=0;this.dodgeQueue=null;
      this.finishBeat();return;
    }
    if(this.phase==="choice"){this.choiceStep();return}
    const guide=this.lesson;
    if(guide){
      const age=this.clock-(guide.start??this.clock);
      if(!guide.hopped&&age>3){
        guide.hopped=true;
        if(!this.p.hold)for(let j=0;j<3&&j<this.loose.length;j++){
          const v=this.loose[j];v.from={x:v.x,z:v.z,h:.15};v.t=0;v.duration=.54;v.jump=true;
        }
      }
      if(!guide.laughed&&age>=5&&guide.fullAt===null){guide.laughed=true;this.sound("giggle")}
      if(guide.fullAt!==null){
        if(!this.p.hold)guide.fullAt=null;
        else if(!this.holdQueue.includes(false)){
          if(!guide.bored&&this.clock-guide.fullAt>1){guide.bored=true;this.say(LINES.bored,1.85)}
          this.dodgeQueue=null;this.holdQueue.length=0;return;
        }
      }
    }
    this.total+=tick;this.levelTime+=tick;
    if(this.cough>EPS){
      this.cough=Math.max(0,this.cough-tick);
      if(this.cough<=EPS&&this.p.hold)this.p.fullAge=.28;
      return;
    }
    if(this.freeze>EPS&&this.slow<=EPS){this.freeze=Math.max(0,this.freeze-tick);return}
    if(this.dodgeQueue){this.doDodge(this.dodgeQueue);this.dodgeQueue=null}
    this.dt=tick*this.playRate();
    this.slow=Math.max(0,this.slow-tick);
    this.time+=this.dt;this.ageSinceSlam+=this.dt;this.ageSinceBlock+=this.dt;
    if(this.pulse&&this.time-this.pulse.start>this.hold.pulseDuration)this.pulse=null;
    this.stepEffects();
    for(const b of this.loose)if(b.from){
      b.t+=this.dt;if(b.t>=b.duration)b.from=null;
    }
    this.playerStep();this.shotsStep();this.enemyStep();
    const p=this.p;p.cd=Math.max(0,p.cd-this.dt);
    if(p.dashLeft>EPS){
      p.dashLeft=Math.max(0,p.dashLeft-this.dt);
      if(p.dashLeft<EPS){this.lastDodge.distance=distance(this.lastDodge,p);this.lastDodge.ms=Math.round((this.time-this.lastDodge.start)*1000)}
    }
    if(this.phase!=="play")return;
    if(this.floor.supply==="fruit"&&!this.wait){
      let nearby=0;
      for(const b of this.loose)if(distance(b,p)<=this.hold.range)nearby++;
      if(this.loose.length<12||(nearby===0&&this.held.length===0&&p.hold)){
        if(this.loose.length>32)this.loose.splice(0,12);
        this.scatterFruit(12);
      }
    }
    this.completeWave();
  }
  finishBeat(){
    this.dt=tick;
    this.time+=tick;
    this.p.recoil=Math.max(0,this.p.recoil-tick);
    for(const b of this.loose)if(b.from){
      b.t+=tick;
      if(b.t>=b.duration)b.from=null;
    }
    this.stepEffects();
    const age=this.clock-this.wonAt;
    if(this.floor.number===2&&this.phase==="cleared"){
      if(age>.06&&age<=.06+tick)this.sound("side",2);
      if(age>.51&&age<=.51+tick){this.sound("flick")}
      if(age>1.01&&age<=1.01+tick)this.sound("balloon");
      if(age>1.85&&age<=1.85+tick)this.speech("bittu",LINES.air,1.15);
      if(age>2.449&&age<=2.449+tick)this.sound("squeak");
    }
    if(this.phase==="won"&&this.floor.number===3){
      if(age>.563&&age<=.563+tick)this.sound("coin",5);
      if(age>1.494&&age<=1.494+tick)this.sound("coin",2);
      if(age>2.032&&age<=2.032+tick)this.sound("pocket");
    }
    if(!this.endPot)return;
    for(const [delay,cue] of StreetGame.finaleSounds){
      if(age>=delay&&age-tick<delay)this.sound(cue);
    }
  }
  static finaleSounds=[[.445,"giggle"],[.737,"loft"],[1.05,"catch"],[1.648,"clatter"]];
  stepEffects(){
    this.flash=Math.max(0,this.flash-this.dt);this.shake=Math.max(0,this.shake-this.dt);
    for(let i=this.effects.length-1;i>=0;i--){
      const f=this.effects[i];f.t+=this.dt;
      if(f.t>=f.duration)this.effects.splice(i,1);
    }
  }
  state(){
    const p=this.p;
    const round=n=>Math.round(n*1000)/1000;
    const c=this.choice;
    return {total:round(this.total),sceneTime:round(this.timer),roof:this.roof?.state()||null,round:this.book.history.length+1,bothHands:this.book.both,strength:this.strength,retryWind:this.retryWind[this.floor.number]||0,wind:this.windUnits/12,skills:{...this.skills},part:this.focusPart,capacity:this.hold.limit,slots:this.slots,
      choice:this.phase==="choice"?{kind:c.kind,ready:c.ready,first:c.first,elapsed:round(c.elapsed),available:RULES.growth.parts.filter(x=>this.skills[x]<5)}:null,
      row:this.rack?{kind:this.rack.data.kind,amount:this.rack.data.count,expected:round(this.rack.first-this.time),
        caught:this.rack.count,loaded:this.rack.loaded,
        throwIn:this.rack.returnWindow?round(Math.max(0,this.rack.returnWindow-this.time+this.rack.loadedAt)):null,returned:this.rack.returned,missed:this.rack.missed||"",cleared:this.rack.deflected}:null,
      climb:round(this.climb),spicy:this.cup,cough:round(this.cough),floor:this.floor.number,phase:this.phase,wave:this.wave+1,hearts:p.hearts,
      enemiesLeft:this.roundLength-this.kills,thingsHeld:this.held.length,time:round(this.levelTime),fps:Math.round(this.fps),
      x:round(p.x),z:round(p.z),holding:p.hold,heldSeconds:round(p.heldFor),full:p.heldFor>=this.hold.full-EPS&&this.held.length>0,
      loose:this.loose.length,attacking:this.active(),
      stage:this.stage+1,sackPhase:this.floor.stages?.[this.stage].pattern,charge:round(p.heldFor/this.hold.full),
      fullAge:round(p.fullAge),slow:round(this.slow),gameTime:round(this.time),speed:this.playRate(),
      learning:!!this.lesson,waitingToThrow:this.lesson?.fullAt!=null,stolenAt:this.snatch?round(this.clock-this.snatch.at):null,lucky:this.clock<this.lineEnd?this.line.slice():[],losses:this.losses[this.floor.number]||0,mistake:this.advice,
      bolts:this.bolts.map(b=>({x:round(b.x),z:round(b.z),dx:b.dx,dz:b.dz,speed:b.speed})),safe:p.dashLeft>EPS,dodgeReady:p.cd<=EPS,
      stopMs:Math.round(this.freeze*1000),lastThrow:this.lastThrow&&{...this.lastThrow},
      lastDodge:this.lastDodge&&{...this.lastDodge},stats:{...this.stats},
      enemies:this.enemies.map(e=>({type:e.type,x:round(e.x),z:round(e.z),life:e.life,action:e.state,contact:e.spec.contact,warning:round(e.wind),closed:e.closed,locked:e.wind<=RULES.lock+EPS,leg:e.leg+1,ax:round(e.ax),az:round(e.az),speed:e.speed}))};
  }
}


// The roof is a self-contained continuation of the fixed-step game. The renderer
// reads the same two line segments used for collision. Nothing rolls a hit.
function carromRay(x,z,dx,dz){
  const wall=RULES.roof.wall;
  const edge=(v,d)=>Math.abs(d)<1e-8?Infinity:(Math.sign(d)*wall-v)/d;
  let a=edge(x,dx),b=edge(z,dz),len=Math.min(a,b);
  let tx=x+len*dx,tz=z+len*dz;
  const ax=Math.abs(a-len)<.0001?-dx:dx,az=Math.abs(b-len)<.0001?-dz:dz;
  const back=Math.min(edge(tx,ax),edge(tz,az));
  return {x,z,dx,dz,len,tx,tz,ax,az,back,ex:tx+ax*back,ez:tz+az*back};
}
class RoofFight {
  constructor(g,checkpoint){
    this.g=g;this.spec=RULES.roof;this.e=g.enemies[0];this.part=1;
    this.lids=[];this.discs=[];this.sent=[];this.tracks=[];
    this.points=0;this.turn=0;this.volley=0;this.catches=0;this.flicks=0;this.rebounds=0;
    this.card=0;this.t=0;this.live=0;this.startBig=this.startSmall=0;this.bigTime=checkpoint===2?g.book.bigTime||0:0;this.smallTime=0;
    this.both=g.book.both;this.help=g.retryWind[5]||0;this.lastClean=0;this.lucky={x:0,z:-4.76,h:.15};
    this.real=g.random()<.5?-1:1;this.picked=new Set();this.pick=null;this.hand=null;
    this.tried=0;this.surprise=0;this.faceUntil=0;this.ropeUntil=0;this.hitUntil=0;
    this.resetLids();
    if(checkpoint)this.fight(checkpoint);
    else this.enter('sleep');
  }
  resetLids(){
    this.lids.length=0;
    for(let n of [8,16])for(let i=0;i<n;i++){
      const a=TAU*(i+.5)/n,r=n===8?2.36:4.54;
      this.lids.push({x:Math.cos(a)*r,z:Math.sin(a)*r,black:i%2===0});
    }
  }
  enter(beat){
    const g=this.g,p=g.p;
    this.beat=beat;this.t=0;this.card++;
    this.e.state=beat;this.e.wind=0;this.e.speed=0;
    this.e.stage=g.stage=this.part-1;g.wave=this.part-1;
    if(!this.liveNow()){
      this.discs.length=this.tracks.length=0;
      p.hold=false;p.heldFor=0;g.held.length=0;p.dashLeft=0;p.walking=p.vx=p.vz=0;
      g.lineEnd=g.tipUntil=0;
    }
    g.dodgeQueue=null;g.holdQueue.length=0;
  }
  liveNow(){return this.beat==='sleep'||this.beat==='volley'||this.beat==='open'||this.beat==='blind'||this.beat==='twins'||this.beat==='edge'}
  cancel(){
    const g=this.g;
    if(g.held.some(o=>o.kind==="rider"))this.caught=false;
    if(this.beat==="sleep"&&g.held.length)this.resetLids();
    g.held=[];g.p.hold=false;g.p.heldFor=0;
    if(this.pick)this.pick.eating=this.live;
    this.needsLift=false;
  }
  fight(part){
    const g=this.g,p=g.p;
    this.part=g.book.checkpoint=part;this.points=0;this.caught=false;
    g.stage=part-1;g.cup=true;g.lineEnd=0;
    p.cd=p.dashLeft=p.kx=p.kz=p.grace=0;
    moveTo(p,0,1.18);p.fx=0;p.fz=-1;
    this.lids.length=0;
    this.nextTurn();
  }
  nextTurn(){
    const g=this.g,p=g.p;
    this.enter("volley");
    this.caught=false;this.cupTime=0;this.sent=[];this.discs=[];this.sucked=false;
    this.tracks=[];this.volley++;this.turn=0;this.windUp(.30+g.random()*.14);
    this.e.life=6-3*(this.part-1)-this.points;
    p.heldFor=0;p.loadedAge=0;p.dropTimer=0;g.held.length=0;
    this.late=0;
  }
  windUp(rest){
    const {g,spec,part}=this;
    const sign=(g.random()>.5?1:-1);
    this.turn++;this.left=rest+spec.wind;
    this.fired=false;this.armed=false;this.knock=false;this.seen=false;
    this.at=0;this.struck=false;this.quick=this.turn===2&&g.random()<spec.quickChance;
    let o={x:(sign*(1.09+g.random()*2.87)),z:-5.29};
    if(part===2){
      // Give the rider a real start and an end position on the rail.
      if(g.p.z<-.85)o.z=5.29;
      if(Math.abs(g.p.x)>2.5&&g.p.x*o.x>0)o.x*=-1;
      this.fromRider={...this.lucky};
    }
    this.launch=o;this.rest=rest;
    this.preview();
  }
  preview(){
    const {g,launch:o,spec}=this,p=g.p;
    // A line follows the hero until the short, visible lock. A held dash
    // has a small wake, longer after earning stronger legs on a retry.
    let tx=clamp(p.x+p.kx*.035+p.vx*.045,-5.2,5.2);
    let tz=clamp(p.z+p.kz*.035+p.vz*.045,-5.2,5.2);
    let count=this.both&&this.part===1?2:1;
    for(let i=0;i<count;i++){
      const x=i?-o.x:o.x,z=o.z;
      const d=norm(tx-x+(i?.48:0),tz-z);
      const r=this.tracks[i]=carromRay(x,z,d.x,d.z);
      const aim=Math.hypot(tx-x,tz-z);
      r.distance=aim;
      r.black=(this.turn+this.volley+i)%2===0;
      r.arrival=Math.max(0,aim-spec.grip)/this.speed();
      if(!i){
        this.e.ax=d.x;this.e.az=d.z;this.e.x=x;this.e.z=z;
        this.contactIn=this.left+r.arrival;
      }
    }
  }
  speed(){return this.spec.speed*(this.part===2?1.12:1)*(1-this.help*.035)}
  setLock(){
    this.armed=true;
    this.g.sound('lockRoof');
  }
  flick(){
    const {g,part}=this;
    this.fired=true;this.flicks++;this.flickAt=this.live;
    this.e.state="flick";this.e.wind=0;this.e.speed=this.speed();
    for(const r of this.tracks){
      this.discs.push({...place(r.x,r.z),h:.14,ray:r,dist:0,speed:this.speed(),
        return:false,black:r.black,touched:false,live:true,rider:part===2});
    }
    g.sound("tak",part);
  }
  pushHeld(b){
    const {g}=this,p=g.p;
    const angle=Math.atan2(b.z-p.z,b.x-p.x);
    g.held.push({...place(b.x,b.z),kind:b.rider?"rider":"steel",black:b.black,
      srcH:b.h||.14,id:g.seq++,pullTime:b.rider?.257:.156,t:0,h:b.h||.14,
      angle,radius:distance(p,b)});
    this.catches++;this.lastCatch=this.live;g.stats.catches++;
    p.loadedAge=0;p.dropTimer=0;p.fullAge=0;
    g.sound(b.rider?"got":"clang",g.held.length);
    if(b.rider){
      // Bring him past the open shoulder as he reaches the ring. Arriving
      // behind Aman would hide the moment his feet leave the lid.
      this.caught=true;p.heldFor=g.hold.full;
      p.orbit=(b.x>=p.x?0:PI)-1.359;
    }
  }
  loseHeart(dx,dz,reason){
    const g=this.g,p=g.p;
    if(g.phase!=="play"||p.grace>0||p.dashLeft>0)return false;
    g.book.clean=false;
    // Lids knocked from orbit return to the board, never to the street.
    g.held.length=0;p.heldFor=p.fullAge=p.loadedAge=0;
    g.mistakes[reason]+=2;g.hurt({x:dx,z:dz},true);
    this.hitUntil=this.live+.22;
    if(g.phase==="lost")this.enter("lost");
    return true;
  }
  bounceStep(b){
    const {g,spec}=this,r=b.ray,p=g.p;
    b.dist+=tick*b.speed;
    if(b.dist+EPS>=r.len){
      if(!b.return){
        b.return=true;this.rebounds++;g.sound('ricochet');
        g.fx('arc',r.tx,r.tz,.31,.38);b.speed*=.67;
      }
      const s=Math.min(r.back,b.dist-r.len);
      b.x=r.tx+r.ax*s;b.z=r.tz+r.az*s;
      b.h=.15+.12*Math.sin(Math.min(PI,s*1.6));
      if(!b.rider&&!b.touched&&p.hold&&g.held.length<g.hold.limit&&distance(p,b)<spec.returnRadius+g.skills.arms*.2){
        this.pushHeld(b);b.live=false;
      }
      if(s>=r.back||b.dist-r.len>9.5)b.live=false;
    }else{
      b.x=r.x+r.dx*b.dist;b.z=r.z+r.dz*b.dist;
      b.h=.145+(b.rider?.05:.38)*Math.max(0,1-b.dist/2.1)**2;
      if(!b.touched&&distance(p,b)<spec.grip){
        b.touched=true;
        if(p.dashLeft>0||p.grace>0||this.live<this.wakeUntil){
          b.touched=false;b.passed=true;
        }else if(!b.passed){
          this.loseHeart(r.dx,r.dz,"dodge");
        }
      }
    }
    if(b.rider)Object.assign(this.lucky,{x:b.x,z:b.z,h:b.h});
  }
  fireTime(){
    // Read the thicker chalk stroke, rather than counting the wind-up.
    // The fast middle shot is what catches players who never got past
    // the giant. A retry gives the white chalk more lead time for it.
    const warning=this.quick?this.spec.quick:this.spec.cue[this.turn-1];
    return warning+(this.quick?.057:.024)*this.help+.003*this.g.skills.legs;
  }
  volleyStep(){
    const g=this.g,e=this.e,spec=this.spec;
    this.left-=tick;
    if(!this.fired){
      if(this.part===2){
        const s=clamp((this.rest+spec.wind-this.left)/(this.rest+.17),0,1);
        const u=s*s*(3-2*s);
        this.lucky.x=mix(this.fromRider.x,this.launch.x,u);
        this.lucky.z=mix(this.fromRider.z,this.launch.z,u);
      }
      if(this.left<=spec.wind){
        if(!this.knock){this.knock=true;g.sound('bend',this.part)}
        e.wind=this.left;e.state="warning";
      }
      if(!this.armed){
        this.preview();
        if(this.left<=spec.lock+.015*this.help)this.setLock();
      }else this.contactIn-=tick;
      if(this.left<EPS)this.flick();
    }else this.contactIn-=tick;
    if(!this.seen&&this.contactIn<=this.fireTime()){
      this.seen=true;g.sound("brush");
    }
    for(let i=this.discs.length-1;i>=0;i--){
      const b=this.discs[i];this.bounceStep(b);
      if(g.phase==="lost")return;
      if(!b.live)this.discs.splice(i,1);
    }
    if(this.turn<spec.shots&&this.left<=-(spec.interval-spec.wind)+EPS){
      this.windUp(0);
    }else if(this.turn===spec.shots&&this.left<=-.89){
      if(this.part===1)this.openMouth(false);else this.blind(false);
    }
  }
  openMouth(spicy){
    const g=this.g;
    this.spicy=spicy;this.g.p.fullAge=0;this.enter("open");this.tracks.length=0;this.left=spicy?2:this.spec.yawn;
    this.e.state="yawn";g.sound(spicy?'cough':'yawn');this.ropeUntil=this.live+.69;
    g.say(spicy?["Sss... haa!","Too spicy!"]:["HAISHA!","Pull!"],.85);
    if(!g.held.length&&!this.discs.length)this.note="Catch a lid on its way back";
  }
  blind(spicy){
    this.spicy=spicy;this.enter("blind");this.left=this.spec.blind;
    this.discs.length=this.tracks.length=0;
    const g=this.g,p=g.p;
    const dir=aimAt(p,this.lucky),d=Math.min(4.58,distance(p,this.lucky));
    this.slide={...this.lucky,x2:p.x+dir.x*d,z2:p.z+dir.z*d};
    this.lucky.h=.13;g.sound("gum");
  }
  openStep(){
    const g=this.g,p=g.p;
    this.left-=tick;
    if(this.part===1){
      for(let i=this.discs.length-1;i>=0;i--){const b=this.discs[i];this.bounceStep(b);if(!b.live)this.discs.splice(i,1)}
      const u=this.t,tension=clamp(u*1.9,0,1)*Math.max(0,1-u*.75);
      p.x*=1-tension*tick*.53;p.z=Math.max(-2.5,p.z-tension*tick*4.3);
      // The rope takes the load and checks the forward slide.
      if(this.t>.65&&!this.sucked){this.sucked=true;g.sound("rope");g.shake=.068}
    }else{
      const b=this.slide,u=1-(1-clamp(this.t/.34,0,1))**2;
      this.lucky.x=mix(b.x,b.x2,u);this.lucky.z=mix(b.z,b.z2,u);
      if(!this.caught&&p.hold&&this.t>.12&&distance(this.lucky,p)<6.2){
        this.pushHeld({...this.lucky,rider:true});
      }
    }
    if(this.left<=EPS){
      const why=this.part===1&&!g.held.length?"catch":"late";
      this.loseHeart(0,1,why);
      if(g.phase==="lost")return;
      g.sound("blow");this.caught=false;g.held.length=0;
      this.enter("blow");
    }
  }
  covered(){return this.both&&this.beat==="open"&&!this.spicy&&this.t<.86}
  dropCharge(){const p=this.g.p;p.heldFor=p.fullAge=p.loadedAge=0;p.hold=false}
  riderReady(){return this.caught&&this.g.held[0]?.kind==="rider"&&this.g.held[0].t>=.14}
  throwNow(){
    const g=this.g,p=g.p;
    if(!p.hold)return;
    const n=g.held.length,full=n>0&&p.heldFor>=g.hold.full-EPS;
    this.dropCharge();if(!n)return;
    const small=this.part===2,ready=this.beat==="sleep"||this.beat==="open"&&!this.covered();
    const hit=small?this.riderReady():full&&ready;
    let tx=0,tz=-5.6;
    if(small){
      const d=carromRay(p.x,p.z,p.fx,p.fz);
      tx=d.tx;tz=d.tz;
      if(this.points===2){
        tx=(Math.sign(tx)||1)*4.94;tz=(Math.sign(tz)||-1)*4.94;
      }
    }
    this.sent=g.held.map((b,i)=>({...place(b.x,b.z),h:b.h,tx,tz,black:b.black,small,blocked:!hit&&this.covered(),
      delay:.14*i/n,age:0,duration:small?.68:hit?.36:.56,hit,where:this.beat}));
    this.target={x:tx,z:tz,wind:small?Math.min(1,g.held[0].t/.266):0};
    if(small) this.carryFrom={x:p.x,z:p.z};
    g.stats.throws++;if(full)g.stats.fullThrows++;
    g.lastThrow={heldMs:Math.round(this.heldSecs*1000),count:n,full,start:g.time,hits:hit?1:0,kills:0,launched:n};
    g.held=[];p.recoil=.26;g.sound("throw",full?1:0);
    if(!hit){
      if(small)this.caught=false;
      g.mistakes.early+=2;
      if(this.beat==="sleep")this.resetLids();
      else this.g.note(small?"Pull him all the way in":this.covered()?"Wait for his hand":"Wait for the yawn",1.1);
      return;
    }
    this.source=this.beat;this.enter("sent");this.endFlight=small?.68:.36+this.sent.at(-1).delay;
  }
  landed(){
    const g=this.g;
    this.sent=[];
    if(this.source==="sleep"){
      this.enter("pop");g.sound("pop");return;
    }
    if(this.part===2){
      this.lucky.x=this.target.x;this.lucky.z=this.target.z;this.lucky.h=.14;
      if(this.points<2)g.fx('arc',this.lucky.x,this.lucky.z,.29,.42);
    }
    this.points++;this.e.life--;this.caught=false;g.shake=.13;
    g.sound(this.part===1?"gulp":this.points===3?"hole":"smack");
    const mark="roof-"+this.part+"-"+this.points;
    if(!g.earned.has(mark)){
      g.earned.add(mark);g.gain(20);g.spend();
    }
    if(this.points===3){
      if(this.part===1){
        this.bigTime=g.book.bigTime=this.live-this.startBig;this.enter("chin");g.say(["Ready nahi tha.","I wasn't ready."],1.75);
      }else{
        this.smallTime=this.live-this.startSmall;
        this.enter("hole");this.part=g.book.checkpoint=3;
        g.stage=2;g.kills=1;
      }
    }else{
      this.enter("hit");
      if(this.part===1)g.say(this.spicy?["Teekha nahi hai.","It's not even spicy."]:["Namak kam hai.","Needs salt."],1.16);
    }
  }
  move(dodge){
    const g=this.g,p=g.p,sp=p.hold?RULES.player.carrySpeed:RULES.player.speed;
    p.cd=Math.max(0,p.cd-tick);p.grace=Math.max(0,p.grace-tick);
    if(dodge&&p.cd<EPS&&this.beat!=="sleep"){
      let d=norm(dodge.x||g.mx,dodge.z||g.mz);
      if(d.x===0&&d.z===0){
        const r=this.tracks[0],sgn=p.x>0?-1:1;
        d=r?norm(Math.abs(r.dz)*sgn,-r.dx*sgn*Math.sign(r.dz)):{x:sgn,z:0};
      }
      p.cd=g.dash.cooldown;p.dashLeft=g.dash.duration;
      p.dx=d.x;p.dz=d.z;p.travel=0;g.stats.dodges++;g.sound('step');
      this.wakeUntil=this.live+p.dashLeft+.018*this.help;
      g.lastDodge={x:p.x,z:p.z,start:g.time,perfect:false};
      if(this.beat==="volley"&&this.contactIn>=0&&this.contactIn<=.2){
        g.stats.perfect++;g.lastDodge.perfect=true;this.lastClean=this.live;g.sound("near");
      }
    }
    if(p.dashLeft>0){
      const ds=Math.min(tick,p.dashLeft)/g.dash.duration*g.dash.metres;
      p.x+=ds*p.dx;p.z+=ds*p.dz;p.travel+=ds;p.dashLeft=Math.max(0,p.dashLeft-tick);
      p.vx=p.vz=0;
    }else{
      const f=1-Math.exp(-22*tick);p.vx+=f*(g.mx*sp-p.vx);p.vz+=f*(g.mz*sp-p.vz);
      p.x+=(p.vx+p.kx)*tick;p.z+=(p.vz+p.kz)*tick;
    }
    p.kx*=Math.exp(-10*tick);p.kz*=Math.exp(-10*tick);
    p.walking=Math.min(1,Math.hypot(p.vx,p.vz)/4);p.travel+=p.walking*5.4*tick;
    if(Math.abs(g.mx)+Math.abs(g.mz)>.08){
      const d=norm(g.mx,g.mz);p.fx=d.x;p.fz=d.z;
    }else if(this.part===1){p.fx=0;p.fz=-1}
    p.x=clamp(p.x,-5.26,5.26);p.z=clamp(p.z,-4.13,5.12);
    if(Math.abs(p.x)>3.56&&Math.abs(p.z)>3.56){
      const dx=Math.max(0,4.94-Math.abs(p.x)),dz=Math.max(0,4.94-Math.abs(p.z)),d=Math.hypot(dx,dz);
      if(d<1.37){
        // The tether keeps both shoes clear, even when a boosted dash
        // aims past the centre into the thin rim behind the pocket.
        p.x=Math.sign(p.x)*(4.94-(d?dx*1.37/d:0));
        p.z=Math.sign(p.z)*(4.94-(d?dz*1.37/d:1.37));
      }
    }
  }
  hold(){
    const {g}=this,p=g.p;
    if(!p.hold)return;
    if(this.beat==="sleep"&&this.lids.length&&g.held.length<g.hold.limit){
      if((p.nextPickup-=tick)<=0){
        const d=this.lids.reduce((a,b)=>distance(a,p)<distance(b,p)?a:b);
        if(distance(d,p)<6.2){
          this.lids.splice(this.lids.indexOf(d),1);this.pushHeld(d);
          p.nextPickup=1/g.hold.perSecond;
        }
      }
    }
    this.heldSecs+=tick;const was=p.heldFor;
    p.heldFor=Math.min(g.hold.full,p.heldFor+tick);
    if(g.held.length){
      if(p.heldFor>=g.hold.full-EPS){
        if(was<g.hold.full-EPS)g.sound("full");
        p.fullAge+=tick;
        if(p.fullAge>g.hold.grace&&this.beat!=="sleep"&&this.beat!=="volley"){
          if(g.cup){
            g.cup=false;g.stats.coughs++;
            this.discs.length=this.tracks.length=0;
            if(this.part===1)this.openMouth(true);else this.blind(true);
            p.fullAge=-.97;
          }else if((p.dropTimer-=tick)<=0){
            const d=g.held.shift();p.dropTimer=.2;
            if(d.kind==="rider")this.caught=false;
            g.stats.fatigueDrops++;g.sound("drop");g.mistakes.late++;
          }
        }
      }
      g.orbit();
    }
  }

  twins(retry=false){
    const g=this.g,p=g.p;
    this.enter('twins');this.part=3;this.hand=null;
    this.pick=null;this.tryDown=0;this.tryUp=false;this.waitPick=0;
    this.needsLift=retry;
    this.near=retry?this.real:-1;
    moveTo(p,this.near*.182,1.12);p.fx=0;p.fz=-1;
    g.move(0,0);g.tipUntil=g.lineEnd=0;this.sent=[];g.effects.length=0;
    p.kx=p.kz=p.recoil=0;g.flash=0;
  }
  twoStep(events,dodge){
    const g=this.g,p=g.p;
    if(!this.pick||this.pick.eating&&this.live-this.pick.eating>.32){
      p.x=clamp(p.x+g.mx*tick*2.2,-.62,.62);
      p.z=clamp(p.z+g.mz*tick*1.9,.71,1.27);
      if(Math.abs(p.x)>.005)this.near=Math.sign(p.x);
      if(this.pick&&this.live-this.pick.at>1.49)this.pick=null;
    }
    for(const down of events){
      p.hold=down;
      if(down)this.tryDown=this.live;
      else if(this.pick&&!this.pick.eating)this.pick.eatRequest=true;
    }
    if(p.hold&&!this.pick&&this.live-this.tryDown>=.15&&this.t>.21){
      let dir=this.near;
      // A plate gives at most one. Once a side has been checked, the
      // brother turns to the other remaining plate on the next reach.
      if(this.picked.has(dir))dir=-dir;
      if(!this.picked.has(dir)){
        this.pick={side:dir,at:this.live,kick:dir===this.real,eating:0,from:p.x,fromZ:p.z};this.near=dir;
        this.picked.add(dir);g.sound("pluck");
      }
    }
    if(this.pick){
      const a=this.live-this.pick.at;
      if(a<.42){
        const u=clamp(a/.414,0,1);p.x=mix(this.pick.from,this.pick.side*.251,u*u*(3-2*u));p.z=mix(this.pick.fromZ,1.081,u*u*(3-2*u));
      }
      if(a>.34&&!this.pick.shown){this.pick.shown=true;this.needsLift=false}
      if(a>.64&&!this.pick.spoke){
        this.pick.spoke=true;g.sound(this.pick.kick?"kick":"offer");
      }
      if((this.pick.eatRequest||!p.hold)&&!this.pick.eating&&a>.84){
        this.pick.eating=this.live;g.sound("eat");
      }
      if(dodge&&a>.38&&!this.needsLift)this.waitPick=Math.sign(dodge.x||g.mx||this.near);
    }else if(dodge&&this.picked.size&&!this.needsLift)this.waitPick=Math.sign(dodge.x||g.mx||this.near);
    if(this.waitPick&&this.picked.size&&!this.needsLift&&(!this.pick||this.live-this.pick.at>=1.07)){
      this.hand={side:this.waitPick,right:this.waitPick===this.real};this.tried++;
      this.enter('hand');g.sound("hush");
    }
  }
  answer(){
    const g=this.g;
    if(!this.hand.right){
      if(this.t>=1.63&&!this.hand.pop){
        this.hand.pop=true;
        if(g.p.hearts>1){g.p.hearts--;g.book.clean=false}
        g.sound("pop");
      }
      if(this.t>=3.19){
        // The replica can never give a second snack. If both were
        // inspected the good brother still remembers the first lift.
        this.twins(!this.picked.has(this.real));
      }
    }else if(this.t>=2.66){
      this.enter("reveal");
      this.score={seconds:Math.round(g.total),onions:g.stats.onions,flawless:g.book.clean,attempts:this.tried};
      g.book.history.push(this.score);
      if(g.book.clean)g.book.both=true;
    }
  }
  replay(){
    const g=this.g;
    g.total=0;g.stats.onions=0;g.book.checkpoint=1;g.firstOnFloor.clear();
    // A new trip earns new wind. A retry of an uncleared floor still
    // remembers every target, so the same one cannot be farmed.
    g.earned.clear();g.reset(1);g.sound("pop");
  }
  cueAt(s,cue){if(this.t+EPS>=s&&this.t-tick+EPS<s)this.g.sound(cue)}
  step(){
    const g=this.g,p=g.p;this.t+=tick;g.dt=tick;
    p.recoil=Math.max(0,p.recoil-tick);
    const events=g.holdQueue,dodge=g.dodgeQueue;
    g.dodgeQueue=null;
    for(let i=this.sent.length-1;i>=0;i--){
      const b=this.sent[i];b.age+=tick;
      if(!b.hit&&!b.small&&!b.delay&&b.age>=.325&&b.age-tick<.325)g.sound('clang',1);
      if(b.age>b.delay+b.duration+EPS)this.sent.splice(i,1);
    }
    g.stepEffects();
    const live=this.liveNow();this.live+=tick;
    if(live){
      g.total+=tick;g.levelTime+=tick;g.time+=tick;
    }
    if(this.beat==='twins')this.twoStep(events,dodge);
    else if(this.beat==="edge"){
      for(const down of events)p.hold=down;
      if(p.hold&&this.t>.22){this.enter('reach');g.sound("rope")}
    }else if(live){
      this.move(dodge);
      for(const down of events){
        if(down&&!p.hold){
          p.hold=true;this.heldSecs=0;p.nextPickup=0;p.heldFor=0;p.fullAge=p.dropTimer=0;
          g.sound('grip');
        }else if(!down&&p.hold)this.throwNow();
      }
      if(this.beat==="volley")this.volleyStep();
      else if(this.beat==="open"||this.beat==="blind")this.openStep();
      if(g.phase==="play"&&this.liveNow())this.hold();
      this.e.wind=this.beat==="volley"&&!this.fired?Math.max(0,this.left):0;
      if(this.beat==="sleep"&&this.t<.006)g.say(this.both?["Theek hai. Phir se.","Okay. Again."]:g.floorLine(),2.1);
    }else switch(this.beat){
      case "sent":
        if(this.t+EPS>=this.endFlight)this.landed();
        break;
      case "pop":
        this.cueAt(1.01,"look");
        if(this.t>=3.62){moveTo(p,0,-2.13);this.resetLids();this.enter("top");g.sound("big");this.startBig=this.live}
        break;
      case "top":
        p.x=0;
        p.z=mix(-2.13,1.18,1-(1-clamp((this.t-.449)/.625,0,1))**2);
        if(this.t>.448&&this.t-tick<=.448)g.sound("scrape");
        if(this.t>=1.5)this.fight(1);
        break;
      case "hit":
        if(this.part===2){
          // The first two throws rebound from the rail, then the rider
          // rolls back onto the board for the next volley.
          const u=clamp(this.t/.75,0,1),a=1-(1-u)**2;
          this.lucky.x=this.target.x*(1-.256*a);
          this.lucky.z=this.target.z*(1-.256*a);
        }
        if(this.t>=(this.part===2?2.07:this.spec.rest))this.nextTurn();
        break;
      case "blow":
        p.z=Math.min(4.45,p.z+tick*5.5*(1-this.t/.8));
        if(this.t>.8)this.nextTurn();
        break;
      case "chin":
        this.cueAt(.2,'slam');this.cueAt(.9,'clang');
        if(this.t>=2.16){
          this.lucky={x:0,z:-3.14,h:.14};this.startSmall=this.live;this.fight(2);g.sound("little");
        }
        break;
      case "hole":
        if(this.t>=1){this.enter("edge");g.sound("tap")}
        break;
      case "reach":
        this.cueAt(1.25,"blow");
        if(this.t>=1.81){this.enter("slip");g.sound("brick")}
        break;
      case "slip":
        this.cueAt(.37,"hush");this.cueAt(1.46,"look");
        if(this.t>=5.05)this.twins();
        break;
      case "hand":this.answer();break;
      case "reveal":
        this.cueAt(3.8,"look");this.cueAt(6.67,"brush");
        this.cueAt(8.1,"pluck");this.cueAt(8.58,"kick");this.cueAt(9.18,"flop");
        if(this.t>=11.73){this.enter("home");g.sound("kitchen")}
        break;
      case "home":
        this.cueAt(7.627,'chalk');this.cueAt(8.173,'chalk');this.cueAt(11.682,'gum');
        if(this.t>12.05&&events.includes(true))this.replay();
        break;
    }
    events.length=0;
  }
  state(){
    const r=v=>Math.round(v*1000)/1000;
    const k=this.beat;
    return {part:this.part,beat:k,elapsed:r(this.t),volley:this.volley,turn:this.turn,points:this.points,
      live:r(this.live),part1:r(this.bigTime??0),part2:r(this.smallTime??0),
      attack:k==="volley"?{id:this.flicks+(this.fired?0:1),warning:this.left<=1,
        x:r(this.launch.x),z:r(this.launch.z),cue:this.seen,eta:r(this.contactIn),
        lock:this.armed,fired:this.fired,spare:this.discs.some(b=>b.return&&!b.rider)}:null,
      open:k==="open"&&!this.covered(),covered:this.covered(),blind:k==="blind",caught:this.caught,canThrowRider:!!this.riderReady(),
      side:this.near||0,lifted:this.picked.size,canChoose:!!(this.picked.size&&!this.needsLift),
      reaction:this.pick?.spoke?(this.pick.kick?"kick":"smile"):"",
      fingers:k==="hand"?this.t<.4?1:!this.hand.right||this.t<1.605?2:this.t<1.726?3:this.t<1.836?4:5:0,
      correct:k==="hand"&&this.t>=1.63?this.hand.right:null,score:this.score||null,
      catches:this.catches,rebounds:this.rebounds,lids:this.lids.length,flying:this.discs.length,paths:this.tracks.length,clean:this.g.book.clean,
      replay:k==="home"&&this.t>12.05,secondHand:this.both};
  }
}


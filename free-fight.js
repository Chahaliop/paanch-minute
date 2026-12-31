"use strict";
// The same fixed-step world is used on a phone, a desktop and without a renderer.
const FLOOR_RULES={start:1,min:1,max:50,darkStart:35,darkStep:5.5,darkLimit:300,penalty:2,
  // Columns are floors 1–9, 10–29, and 30–50. Gains count actual floors climbed.
  tiers:[10,30],heavy:[2,1,1],perfectLift:[2,1,1],damage:[1,1,1],rowSize:[1,2,3],
  mouth:[1.25,1.05,.85],pause:[.75,.50,.28],mouthRefresh:.70,followWind:.72,firstPairDelay:.10,
  saveWindow:.50,dashWait:.585,extinguish:.05,centreDeflect:.98,closedSlide:1.5,closedSlideTime:.21,margin:5,centreWeight:.58,
  darkGap:9,catchStep:.12,unlocks:[2,18,6],work:[6,9,9],cameraWall:-14,
  stripIn:.08,stripHold:.32,stripOut:.08,stripRate:.1,angryGap:25,guestFloor:12,guestFight:7,
  luckyClose:.60,missSpan:.50,missRate:.30,missLead:.056,retreat:.98,wallZ:-12.5,wallSpace:9,
  arrival:.50,arrivalHeight:10.8,openingLaugh:.78,lessonSpeed:.25,lessonMax:3,remind:10,lessonHits:3,
  tearDelay:.09,walls:.90,tearTime:1.2,
  upTime:.55,downTime:.35,upOver:.06,downOver:.12,floatTime:.40,lightGravity:.35,throwSpeed:3,
  lostFrame:1,darkFrame:.3,restart:.90,roofLand:1.1,roofReady:.9,roofWait:4,flicker:2,tilt:6,stepTilt:3,sway:.4,swayTime:5,
  budget:650000,boostAfter:3,boostFPS:55,
  yard:15,edgePad:1.1,buffer:.30,follow:.25,maxTurn:160*Math.PI/180,returnDelay:.8,cutGap:4,
  stop:[.05,.05,.11],contact:[.13,.13,.227],duration:[.33,.36,.577],reach:9,earlyReach:14,
  miss:1.5,bounce:1.5,slide:5,skid:.48,hop:.6,excess:.405,near:.6,slow:.2};
// A test player can load this simulation without Three.js or a screen.
const wholeLevel=n=>typeof Ascent!=='undefined'&&Ascent.elevation?Ascent.elevation(n):
  4*(clamp(Math.floor(n),1,50)-1+[1,10,20,40].filter(k=>n>k).length);
const climbLevel=n=>mix(wholeLevel(Math.floor(n)),wholeLevel(Math.ceil(n)),n-Math.floor(n));
// The high-water mark belongs to this run, separate from the saved best.
const RIVALS=[
  {floor:1,name:'Laugher'},
  {floor:6,name:'Cooker',attack:'steam',line:'Maa said: three whistles, then switch it off. Nobody did.'},
  {floor:18,name:'Lattu',attack:'spin',line:'Lucky borrowed it for five minutes. That was eleven years ago.'},
  {floor:32,name:'Chhata',attack:'roll',line:'Somebody forgot him on a bus. He did not forget.'}
];
const rivalAt=f=>+(f>=RIVALS[1].floor)+ +(f>=RIVALS[2].floor)+ +(f>=RIVALS[3].floor);
const MOVES={wind:.35,auto:.9,full:.88,walk:.42,run:.23,sprint:1.7,push:.12,up:14.2,rise:46,float:30,fall:62,
 escape:.50,travel:4.1,low:1.16,again:.80,arm:.13,reach:6.4,smash:.25,strike:.16,drop:36,freeze:.1,wall:3,peg:15.07,rope:2.15,top:8.65,
 meter:{light:.018,heavy:.05,held:.07,smash:.07,high:.13}};
const FIGHT_RULES={
  steam:{special:true,wind:1.51,dash:.20,lock:1.51,hold:0,rest:.30,range:5.4,half:.30,beat:.42},
  spin:{special:true,wind:.9,dash:.62,lock:.2,hold:0,rest:.30,range:40,half:1.5,hit:1.86},
  roll:{special:true,wind:.7,dash:1.1,lock:.7,hold:0,rest:.30,range:4.6,half:1.5,hit:1.7},
  player:{speed:6.58,radius:.39,edge:FLOOR_RULES.yard-FLOOR_RULES.edgePad,gravity:24.4,
    dashTime:.216,dashLength:3.46,dashWait:FLOOR_RULES.dashWait,grace:.25},
  giant:{edge:12.38,speed:3.82,reach:1.78,radius:1.29},
  blow:{wind:.658,dash:.187,lock:.155,hold:.19,rest:.217,range:10.72,half:1.035},
  sweep:{wind:.646,dash:.46,lock:.16,hold:0,rest:.204,range:4.4,half:.75},
  stomp:{wind:.692,dash:0,lock:.19,hold:.163,rest:.236,range:13.8,speed:12.75,half:.43},

  blows:['waist','mouth','top'].map((aim,i)=>({aim,contact:FLOOR_RULES.contact[i],duration:FLOOR_RULES.duration[i],stop:FLOOR_RULES.stop[i],reach:FLOOR_RULES.reach}))
};
const foldAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const edgeOf=(v,m)=>{v.x=clamp(v.x,-m,m);v.z=clamp(v.z,-m,m)};
const towards=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const spaceFrom=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const circleRange=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const turnFace=(a,b,k)=>a+foldAngle(b-a)*Math.min(1,k);
const toLocal=(v,p,yaw)=>({x:(v.x-p.x)*Math.cos(yaw)-(v.z-p.z)*Math.sin(yaw),z:(v.x-p.x)*Math.sin(yaw)+(v.z-p.z)*Math.cos(yaw)});

// One director's sheet. Positions are [bearing, radius, height, lens, roll]
// measured around the named pivot. Each cut carries both simulation rates.
const shotAt=(time,who,target,wide,phone,world,hero,cut=false)=>({time,who,target,wide,phone,world,hero,cut});
const POWER_ROWS={
  flash:{slot:1,get floor(){return FLOOR_RULES.unlocks[0]},get refill(){return FLOOR_RULES.work[0]},gain:1,first:.06,manual:.13,auto:.19,finish:1,
    spots:['knee','back','shoulder','waist','mouth','rib','top'],
    shots:[[74,.5],[168,4.4],[263,10],[362,3.6],[452,1.4],[552,3.5],[641,6.8]].map(([a,h],i)=>
      shotAt(i,'mark','mark',[a,6,h,40,i%2?2:-2],[a,6,h,52,i%2?2:-2],.05,1,true))},
  stop:{slot:2,get floor(){return FLOOR_RULES.unlocks[1]},get refill(){return FLOOR_RULES.work[1]},gain:2,unit:.25,span:3.5,
    shots:[shotAt(0,'giant','middle',[70,8,2.2,58,0],[70,8,2.2,66,0],0,1),
      shotAt(.5,'hero','middle',[0,6,2.2,58,0],[0,8,2.2,66,0],0,1),
      shotAt(3.5,'giant','torso',[25,13,1,38,0],[15,13,1,56,0],0,0,true),
      shotAt(3.88,'giant','torso',[25,13,1,38,0],[15,13,1,56,0],1,1,true)]},
  storm:{slot:3,get floor(){return FLOOR_RULES.unlocks[2]},get refill(){return FLOOR_RULES.work[2]},gain:2,min:.4,max:1.5,deg:220,ring:[4.5,3.6],
    shots:[shotAt(0,'giant','middle',[0,9,1,55,0],[0,12,1,62,0],1,1),
      shotAt(1.2,'giant','middle',[0,9,11,55,0],[0,12,13,62,0],1,1),
      shotAt(1.501,'giant','middle',[0,9,11,55,0],[0,12,13,62,0],0,0,true),
      shotAt(1.651,'giant','middle',[0,9,11,55,0],[0,12,13,62,0],.13,1,true),
      shotAt(2.011,'hero','torso',[0,6,1.7,53,0],[0,8,2,64,0],.13,1,true),
      shotAt(2.051,'hero','torso',[0,6,1.7,53,0],[0,8,2,64,0],0,0,true)]}
};
const POWER_IDS=Object.keys(POWER_ROWS);
function playSheet(action){
  const rows=POWER_ROWS[action.id].shots;
  const time=action.frame;
  let i=0;while(i+1<rows.length&&time>=rows[i+1].time-EPS)i++;
  const a=rows[i],b=rows[i+1]||a;
  action.key=i;action.blend=b===a||b.cut?0:ramp(time,a.time,b.time);
  return a;
}
class FreeFight extends Duel{
  get climb(){return this.yardMetres??0}
  set climb(metres){this.yardMetres=metres}
  reset(floor=FLOOR_RULES.start,quick=true){
    super.reset(1,true,0);
    this.floorNumber=clamp(floor,FLOOR_RULES.min,FLOOR_RULES.max);
    this.peakFloor=this.floorNumber;this.kind=rivalAt(this.peakFloor);this.swap=null;this.flightEnd=null;
    this.checkpoint=RIVALS[this.kind].floor;this.retryFloor=1;this.startOffset=0;this.recordSet=false;
    this.guestGone=-10;this.missStamp=-10;this.firstSwing=false;this.moveTime=0;this.unlockNote=null;
    this.rivalLine=null;this.specialIn=0;this.tauntAt=-20;
    this.finisher=null;this.windowBeat=null;this.introAt=0;this.tearCut=false;
    this.lastLift=0;this.outOfFrame=false;this.returning=null;
    this.halfPending=false;this.halfAt=-10;this.angryNext=false;
    this.action=null;this.afterPower=-1;this.pendingAction=null;this.rejoin=-20;
    this.fistFloors=0;this.nextBlack=0;this.caughtUp=0;this.lesson=null;this.arrival=0;this.liftView=null;this.screenYaw=null;
    this.presses??={};this.holds??={};this.smashed=null;this.clearMove();
    this.stormMeter=this.floorNumber>=FLOOR_RULES.unlocks[2]?1:0;
    this.abilities=Object.fromEntries(POWER_IDS.map(id=>[id,{availableAt:0,used:false,unlocked:this.floorNumber>=POWER_ROWS[id].floor}]));
    this.reelTime=0;this.strip=null;this.stripQueue=[];this.seen=new Set();this.lastAngry=-30;this.stripSteps=0;
    this.arrivals=[];this.voices=[];this.lostRuns=this.lostRuns||0;this.hardCount=0;
    this.visitor=null;this.cookerHold=0;
    this.lastFilm=-20;this.ice=0;this.blinkedAt=-50;this.hitSeries=0;this.lastPair=-30;
    this.bestFloor=this.bestFloor||1;this.torn=false;this.darkClock=0;this.dark=0;this.darkFloor=0;this.farRetry=0;this.darkOrigin=null;this.giftAt=-10;
    this.endedAt=-1;this.endTime=0;this.wallFall=0;this.breakAt=-100;this.dropAt=-100;this.upAt=-100;
    this.darkStartsAt=this.floorNumber>FLOOR_RULES.min?0:Infinity;
    this.pairSignShown=false;
    this.motion=null;this.climb=climbLevel(this.floorNumber);this.lift=0;this.liftSpeed=0;this.liftPress=0;
    this.stepTilt=0;this.yardTilt=0;this.laughAt=-20;this.mouthLight=0;this.darkNear=false;
    this.finishTime=null;this.punchAt=null;this.outroPlaying=false;this.lastFilmStart=-1;
    this.runAge=0;this.endAge=0;this.retryAge=0;this.heroDust=0;this.stepAt=-10;
    this.phase="play";this.timer=this.freeze=this.slow=this.heroTime=this.time=0;
    this.clock=this.clock||0;this.homeAt=-10;this.lastCut=-10;this.lastImpact=null;this.fraction=0;
    const p=this.p,e=this.duel.e;
    Object.assign(p,{x:0,z:3.82,y:0,yaw:0,vy:0,vx:0,vz:0,kx:0,kz:0,walk:0,walking:0,pose:'idle',
      hurt:-20,ward:-20,landAt:-10,dashAt:-10,dashReady:0,dashLeft:0,savedAttack:-1,deflect:0,dx:0,dz:0,
      combo:0,chainBy:-1,hammerUntil:-1,attack:null,heldFor:0,carry:0,hold:false});
    Object.assign(e,{x:0,z:-2.03,y:0,yaw:0,age:0,state:'walk',duration:.576,atk:'blow',count:0,ax:0,az:0,
      open:false,bonus:false,connected:false,laughOpen:-10,attackId:0,rowIndex:1,rowSize:1,followPending:false,openLeft:0,glide:null,walk:0,hurt:-12,flinch:0,kx:0,kz:0,hitDone:false,anger:0,ox:0,oz:0,lastHit:-10,first:true,skid:null});
    this.moveX=this.moveZ=this.look=this.elevation=0;this.autoLook=true;this.aimed=-8;
    this.triggers={attack:-10,dash:-10};this.dashInput=null;this.stick=null;
    this.rings=[];this.lastDamage=-5;this.darkWait=0;this.attackCount=0;this.landed=0;this.pulse=0;
    this.viewMove=null;this.slowAt=-10;this.lastDodge=null;this.phaseAge=0;
    return true;
  }
  // Only the first entry from the poster uses this. Resets and retries
  // start immediately and share the exact same combat rules.
  enterYard(wait=0){
    this.clean();this.arrival=FLOOR_RULES.arrival;
    this.lesson={stage:'fall',last:this.clock,wait:0,hits:0,taps:0,slow:false,saved:false,clickShown:false};
    const e=this.duel.e;e.y=FLOOR_RULES.arrivalHeight;e.walk=0;e.age=0;
    this.nextState('arrive',FLOOR_RULES.arrival);e.age=-wait;if(!wait)this.event('drop');
  }
  cue(){
    const l=this.lesson;
    if(this.phase!=='play'||this.visitor||this.swap||this.action||this.wideShot||this.flightEnd)return '';
    if(!l||this.finisher||this.seeingBittu)return '';
    if(l.stage==='hit'&&!l.clickShown)return 'hit';
    if(l.stage==='away'&&!l.saved&&(l.slow||this.armoured()))return 'away';
    return '';
  }
  get seeingBittu(){
    const w=this.windowBeat;
    return !!(w&&this.phase==='play'&&!this.visitor&&!this.swap&&this.reelTime>=w.at&&this.reelTime<w.at+2.32);
  }
  entrance(){
    const R=FLOOR_RULES,e=this.duel.e,l=this.lesson;
    if(l?.stage!=='fall')return false;
    e.age+=tick;this.time+=tick;this.heroTime+=tick;this.dt=tick;
    if(e.age>=0&&e.age<tick)this.event('drop');
    this.arrival=clamp(R.arrival-e.age,0,R.arrival);
    e.y=R.arrivalHeight*(1-(1-this.arrival/R.arrival)**2);
    if(this.arrival<=EPS){
      e.y=0;this.arrival=0;this.laughAt=this.runAge;
      this.event('slam',{x:e.x,z:e.z,arrival:true});this.event('laugh',{wait:.11});this.voiceCue('call',1.11);
      l.stage='watch';this.nextState('walk',R.openingLaugh);
    }
    return true;
  }
  retry(){
    if(this.phase!=='lost'&&this.phase!=='won')return false;
    if(this.phase==='lost'&&this.reelTime-this.lossAt<.6-EPS)return false;
    this.retryFloor=this.phase==='won'?1:this.checkpoint;
    this.phase='retry';this.retryAge=0;this.event('again');return true;
  }
  get headDamage(){
    if(this.finisher)return .84+.16*this.finisher.age/1.6;
    const first=RIVALS[this.kind].floor,next=RIVALS[this.kind+1]?.floor??FLOOR_RULES.max;
    return .8*clamp((this.peakFloor-first)/(next-first),0,1);
  }
  band(){return +(this.floorNumber>=FLOOR_RULES.tiers[0]) + +(this.floorNumber>=FLOOR_RULES.tiers[1])}
  restTime(){return FLOOR_RULES.pause[this.band()]}
  armoured(){const e=this.duel.e;return !!(this.swap||this.flightEnd)||e.state==='wind'||e.state==='dash'}
  shut(){
    const e=this.duel.e;e.open=false;e.openLeft=0;e.bonus=false;
  }
  expose(){
    const e=this.duel.e;
    if(e.connected)return;
    e.open=true;e.openLeft=FLOOR_RULES.mouth[this.band()];e.escapeAt=null;this.hitSeries=0;
    if(this.lesson?.saved&&!this.torn){
      this.lesson.stage='hit';this.lesson.last=this.clock;
      if(this.p.hammerUntil<this.heroTime){
        this.p.combo=0;this.p.chainBy=-1;this.triggers.attack=-1;
      }
    }
  }
  beginRow(){
    const e=this.duel.e;
    e.rowIndex=1;e.rowSize=FLOOR_RULES.rowSize[this.band()];e.followPending=false;
  }
  finishSwing(hold){
    const e=this.duel.e;
    // A hit still knocks Aman down. Before Lucky arrives the giant
    // celebrates instead of chaining a second blow into the lesson.
    if(e.connected&&this.peakFloor<FLOOR_RULES.guestFloor){
      e.connected=false;e.laughOpen=this.time;e.rowIndex=e.rowSize;
      if(this.lesson){this.lesson.slow=false;this.lesson.saved=true}
    }
    if(!e.connected&&!e.bonus&&e.rowIndex<e.rowSize){
      // Only the first pair gives the player a beat to read sign two.
      if(e.rowSize===2&&!this.pairSignShown){
        this.pairSignShown=true;e.followPending=true;
        this.nextState(hold?'slam':'recover',FLOOR_RULES.firstPairDelay);
      }else this.nextAttack(true);
      return;
    }
    if(hold>0)this.nextState('slam',hold);
    else this.nextState('recover',FIGHT_RULES[e.atk].rest);
    if(e.connected){this.shut();return}
    this.expose();
  }
  // An inward bias on the horizontal impulse keeps the collision in play.
  push(x,z,dx,dz,amount,bound){
    const d=Math.hypot(x,z),w=d>.04?FLOOR_RULES.centreWeight:0;
    const cx=-x/(d||1),cz=-z/(d||1);
    let v=norm(dx*(1-w)+w*cx,dz*(1-w)+w*cz);
    // If the centre is directly behind the other fighter, go past his
    // shoulder. A straight path through him would swap their silhouettes.
    if(w&&cx*dx+cz*dz<-.56){
      const angle=Math.atan2(cx,cz)+Math.sign(cz*dx-cx*dz||1)*FLOOR_RULES.centreDeflect;
      v={x:Math.sin(angle),z:Math.cos(angle)};
    }
    return {x:clamp(x+v.x*amount,-bound,bound),z:clamp(z+v.z*amount,-bound,bound)};
  }
  skid(distance,seconds,earned=false){
    const e=this.duel.e,p=this.p,dir=norm(e.x-p.x,e.z-p.z);
    const to=this.push(e.x,e.z,dir.x,dir.z,distance,FLOOR_RULES.yard-FLOOR_RULES.margin);
    const path={x:e.x,z:e.z,toX:to.x,toZ:to.z,age:0,duration:seconds,earned};
    if(earned){
      e.skid=path;e.glide=null;e.escapeAt=null;this.shut();this.nextState('skid',seconds);
    }else e.glide=path;
    this.event('dash',{toX:to.x,toZ:to.z,duration:seconds,plough:earned});
  }
  faceStrip(name){
    if(name!=='aman-angry')return;
    if(this.strip){
      if(this.strip.name!==name&&!this.stripQueue.includes(name))this.stripQueue.push(name);
      return;
    }
    this.strip={name,age:0,exit:false};this.stripSteps=0;this.event('faceIn',{name});
  }
  voiceCue(name,wait=0){
    if(this.floorNumber>=34&&(name==='grunt'||name==='speak'))return;
    this.voices.push({name,at:this.reelTime+wait});
  }
  milestone(old,dest,spell){
    if(old>=dest)return;
    if(!spell&&!this.seen.has('tukka')){
      this.seen.add('tukka');this.voiceCue('lucky',.5);
    }
    for(const at of [FLOOR_RULES.guestFloor,10,30,40]){
      if(this.seen.has(at)||old>=at||dest<at)continue;
      this.seen.add(at);
      if(at===10)this.voiceCue('sleep');
      if(at===30)this.voiceCue('move');
      if(at===40){
        this.faceStrip('aman-afraid');this.voiceCue('hurry');
      }
    }
  }
  meetLucky(){
    const e=this.duel.e,p=this.p;
    this.freeze=this.slow=this.cookerHold=0;this.pendingAction=null;
    Object.assign(e,{state:'recover',age:0,atk:'blow',open:false,glide:null,ambush:false,standAt:null,walk:0,skid:null});
    this.ice=0;this.shut();this.rings.length=0;this.lastImpact=null;this.viewMove=null;
    const frozen={...e,playerX:p.x,playerZ:p.z,time:this.time,flinch:0,connected:false,escapeAt:null};
    const a=towards(e,p),r=clamp(spaceFrom(e,p)*.55,2.5,4.6);
    const x=clamp(e.x+Math.sin(a)*r+Math.cos(a)*1.26,-12,12),z=clamp(e.z+Math.cos(a)*r-Math.sin(a)*1.26,-12,12);
    this.clearMove();this.visitor={cooker:this.kind===1,seatedAt:this.reelTime,stage:'seat',age:0,time:0,giant:frozen,misses:0,missAt:-8,blinkAt:-8,x,z,side:1,enter:a,stageAt:this.clock,
      profileUntil:-1,profileMiss:0,wall:null,backAt:0};
    Object.assign(e,{state:'guest',age:0,atk:'none',x,z,y:0,yaw:towards(p,{x,z}),glide:null,walk:0,ambush:false,locked:false,escapeAt:null});
    p.attack=null;p.dashLeft=0;p.deflect=0;p.vy=Math.min(p.vy,0);p.combo=0;p.chainBy=-1;
    this.triggers.attack=this.triggers.dash=-1;this.event('guestSeat');
  }
  // Pick a place against the back wall with room for both fighters. Keep the
  // same place until somebody actually runs into its nine-metre clearance.
  reserveWall(v){
    const r=FLOOR_RULES,p=this.p,e=this.duel.e,z=r.wallZ;
    const near=x=>Math.min(Math.hypot(x-p.x,z-p.z),Math.hypot(x-e.x,z-e.z));
    if(v.wall&&near(v.wall.x)>=r.wallSpace)return;
    let x=0,score=-Infinity;
    for(let i=-12;i<=12;i++){
      const room=near(i),walk=Math.abs(i-(v.wall?.x??v.giant.x));
      const weight=Math.min(room,12)-.18*walk-30*Math.max(0,r.wallSpace-room);
      if(weight>score){score=weight;x=i}
    }
    v.wall={x,z,yaw:towards({x,z},p)};
  }
  profileMiss(v,n){
    if((n!==1&&n!==3)||v.profileMiss>=n)return;
    v.profileMiss=n;v.profileUntil=this.reelTime+FLOOR_RULES.missSpan;
    v.sideAngle=towards(this.duel.e,this.p);
  }
  missLucky(){
    const v=this.visitor,e=this.duel.e,p=this.p;if(!v||v.stage!=='duel')return;
    this.missStamp=this.reelTime;v.misses++;v.missAt=v.age;v.side=v.misses%2===0?-1:1;
    if(!this.action)this.profileMiss(v,v.misses);
    this.event('nearMiss',{nth:v.misses});
    if(v.misses%3===0){
      // Let the viewer see the gap first. His third dodge ends behind Aman.
      v.blinkAt=v.age+Math.max(0,v.profileUntil-this.reelTime)*FLOOR_RULES.missRate;v.depart={x:e.x,z:e.z};v.jumped=false;
      const theta=p.yaw;
      v.behind={x:clamp(p.x+Math.sin(theta)*2.26,-13.7,13.7),z:clamp(p.z+Math.cos(theta)*2.26,-13.7,13.7)};
      if(spaceFrom(p,v.behind)<1.1){
        v.behind.x=clamp(p.x+Math.cos(theta)*1.9,-13.9,13.9);
        v.behind.z=clamp(p.z-Math.sin(theta)*1.9,-13.9,13.9);
      }
      this.event('vanish');
    }
  }
  guestStage(stage){
    const v=this.visitor;v.stage=stage;v.age=0;v.stageAt=this.clock;
    if(stage==='jump'){v.backAt=v.time;this.reserveWall(v)}
  }
  flickPath(v){
    const p=this.p,e=this.duel.e;
    const range=12,edge=FLOOR_RULES.yard+.39;
    // Pick a point on the actual square rim, twelve metres from the
    // launch. A small step into the flick makes room when at centre.
    // The tower fills the north side. Only the other three sides expose the drop.
    const axis=Math.abs(p.x)>=p.z?'x':'z',side=axis==='x'?'z':'x';
    const sign=Math.sign(p[axis]||1);
    const from=v.from={x:p.x,z:p.z,y:p.y},here=v.here={x:e.x,z:e.z};
    const origin=v.origin={x:from.x,z:from.z};
    origin[axis]=sign*Math.max(edge-range,Math.abs(origin[axis]));
    const length=edge-Math.abs(origin[axis]);
    const offset=Math.sqrt(Math.max(0,range*range-length*length));
    const rim=v.rim={x:0,z:0};rim[axis]=sign*edge;rim[side]=origin[side]-Math.sign(origin[side]||1)*offset;
    v.normal={x:0,z:0};v.normal[axis]=sign;
    const theta=v.yaw=towards(origin,rim);
    // Leave room for the two faces and let the hand cover the last stretch.
    const gap=1.39;
    v.goal={x:origin.x-Math.sin(theta)*gap,z:origin.z-Math.cos(theta)*gap};
    v.oldYaw=p.yaw;this.guestStage('lift');
    p.attack=null;p.dashLeft=0;p.vy=0;p.vx=p.vz=0;p.kx=p.kz=0;
    p.pose='idle';this.triggers.attack=this.triggers.dash=-1;this.viewMove=null;
  }
  blinkGuest(){
    const v=this.visitor,e=this.duel.e,p=this.p;
    if(v.age-v.blinkAt>.079&&!v.jumped&&v.behind){
      v.jumped=true;e.x=v.behind.x;e.z=v.behind.z;
      e.yaw=towards(p,e);this.look=towards(e,p);this.autoLook=true;
    }
  }
  guestTick(){
    const v=this.visitor,p=this.p,e=this.duel.e;
    const stage=v.stage,R=FLOOR_RULES,b=p.attack;
    if(stage==='duel'&&b?.inReach&&!b.contact&&b.age>=b.cfg.contact-R.missLead-EPS)this.profileMiss(v,v.misses+1);
    const held=stage==='duel'&&this.reelTime<v.profileUntil-EPS;
    const delta=tick*(held?R.missRate:1);
    const age=v.age+=delta;
    this.dt=stage==='stop'?0:delta;v.time+=this.dt;this.heroTime+=this.dt;this.time+=this.dt;
    if(v.wall)this.reserveWall(v);
    const at=(obj,a,b,q)=>{obj.x=mix(a.x,b.x,q);obj.z=mix(a.z,b.z,q)};
    if(stage==='seat'){
      this.fall(tick);p.pose=p.y>.02?'air':'idle';p.age=age;
      if(this.reelTime-v.seatedAt>=1.5-EPS&&!v.bored){v.bored=true;this.faceStrip('lucky-bored')}
      if(v.bored&&!this.strip)this.guestStage('jump');
    }else if(stage==='jump'){
      if(age>=.41){
        this.guestStage('duel');this.event('touch');this.faceEnemy();
        this.look=towards(e,p);this.triggers.attack=this.triggers.dash=-1;
      }
    }else if(stage==='duel'){
      this.blinkGuest();
      const beforeX=e.x,beforeZ=e.z;
      if(!held&&!p.attack&&age-v.missAt>.20){
        const a=towards(p,e),space=spaceFrom(p,e),walk=clamp((2.15-space)*2,-2.61,1.1);
        e.x+=(Math.sin(a)*walk+Math.cos(a)*.84)*tick;
        e.z+=(Math.cos(a)*walk-Math.sin(a)*.84)*tick;edgeOf(e,13.7);
      }
      e.walk+=Math.hypot(e.x-beforeX,e.z-beforeZ);e.yaw=turnFace(e.yaw,towards(p,e),.087);
      this.faceTick();this.heroTick(delta);
      if(!held&&age>=R.guestFight)this.flickPath(v);
    }else if(stage==='lift'){
      const q=ramp(age,0,.31);
      at(e,v.here,v.goal,q);at(p,v.from,v.origin,q);
      p.y=v.from.y*(1-q);p.yaw=turnFace(v.oldYaw,v.yaw,q);
      e.yaw=turnFace(e.yaw,v.yaw+PI,.13);
      if(age>=.415){this.guestStage('tick');this.event('nail')}
    }else if(stage==='tick'){
      if(age>=.04-EPS){
        this.guestStage('stop');this.event('snapBack');
        // Dust is drawn in place during the stop. Only the two heel slabs break on launch.
      }
    }else if(stage==='stop'){
      if(age>=.30-EPS){
        this.guestStage('fly');this.shiftFloor(-2,true);p.vy=0;
        this.event('pull',{x:v.origin.x,z:v.origin.z},p);
        this.event('dropAir',{},p);
      }
    }else if(stage==='fly'){
      // Reach the lip before dropping below the stone plane.
      const q=clamp(age/.595,0,1),walk=1-(1-Math.min(1,q/.86))**1.31;
      at(p,v.origin,v.rim,walk);p.y=7.42*q*(1-q)-1.99*ramp(q,.843,1);p.pose='air';p.age=age;
      if(age>=.595-EPS){
        p.y=-1.99;this.guestStage('hang');this.event('strain',{},p);
      }
    }else if(stage==='hang'){
      p.y=-1.99-.064*Math.sin(PI*clamp(age/.43,0,1));
      if(age>=.43)this.guestStage('climb');
    }else if(stage==='climb'){
      const q=ramp(age,.20,.43),over=ramp(age,0,.28);
      p.x=v.rim.x-v.normal.x*2*q;p.z=v.rim.z-v.normal.z*2*q;
      p.y=-1.99*(1-over)+.275*Math.sin(PI*clamp((age-.18)/.38,0,1));
      if(age>=.56-EPS){
        p.y=0;p.pose='land';p.landAt=this.heroTime;this.event('touch',{},p);
        this.voiceCue('again');this.guestStage('taunt');
      }
    }else if(stage==='taunt'){
      p.age=age;p.pose=age<.15?'land':'idle';
      if(age>=.99&&!v.pop){v.pop=true;this.event('pop')}
      if(age>=1.175){
        Object.assign(e,v.giant,{...v.wall,y:0,yaw:towards(v.wall,p),time:this.time,standAt:this.time,state:'walk',age:0,
          atk:'blow',duration:FLOOR_RULES.openingLaugh,open:false,openLeft:0,ambush:false,flinch:0,walk:0,glide:null});
        this.guestGone=this.reelTime;this.visitor=null;this.laughAt=this.runAge;if(!v.cooker)this.event('laugh');
        this.p.chainBy=-1;this.triggers.attack=this.triggers.dash=-10;this.autoLook=true;this.look=towards(e,p);
        this.afterPower=this.clock+.5;this.rejoin=this.clock;
        if(v.cooker){
          e.kneel=1;e.standAt=null;
          this.beginFinish({facing:towards(e,p)},RIVALS[2].floor-this.floorNumber);
        }
      }
    }
  }
  refill(id){return POWER_ROWS[id].refill*(this.peakFloor>=32?2/3:1)}
  chargePower(){
    for(const id of POWER_IDS){
      const skill=this.abilities[id];
      if(!skill.unlocked&&this.floorNumber>=POWER_ROWS[id].floor){
        skill.unlocked=true;if(id==='storm')this.stormMeter=1;skill.availableAt=this.fistFloors;if(id==='flash')this.unlockNote={id,from:this.reelTime,until:this.reelTime+2};
      }
    }
  }
  shiftFloor(direction,spell=false){
    const rules=FLOOR_RULES,old=this.floorNumber,first=direction>0&&!this.torn;
    if(direction<0&&old===rules.min){this.darkClock+=rules.penalty;return}
    const dest=clamp(old+direction,rules.min,rules.max);
    if(dest===old)return;
    const down=direction<0;
    this.floorNumber=dest;
    if(!down)this.lastLift=this.clock;
    if(dest>this.peakFloor){
      const half=[4,12,25,41][this.kind];
      if(this.peakFloor<half&&dest>=half)this.halfPending=true;
      this.peakFloor=dest;
      const form=rivalAt(dest);
      if(form!==this.kind||dest===rules.max)this.replaceHead(form,dest===rules.max);
    }
    if(direction>0&&!spell){
      this.fistFloors+=dest-old;
      this.liftView={start:this.clock+(first?rules.tearDelay:0),span:first?rules.tearTime:rules.upTime};
    }
    this.chargePower();this.milestone(old,dest,spell);
    const delay=first?rules.tearDelay:0;
    if(!down&&this.darkStartsAt===Infinity)this.darkStartsAt=this.clock+delay;
    if(first){
      this.torn=true;this.breakAt=this.clock+delay;this.viewMove=null;
      if(!spell)this.cut('launch',{angle:towards(this.duel.e,this.p)},rules.tearTime+delay);
    }
    if(down){
      this.dropAt=this.clock;this.event('drop');
      if(!this.p.dashLeft){this.p.vy=Math.max(this.p.vy,2.23);this.p.y=Math.max(this.p.y,.014)}
    }else this.upAt=this.clock+delay;
    this.motion={start:this.clock+delay,from:this.climb,to:climbLevel(dest),down,first,
      duration:first?rules.tearTime:down?rules.downTime:rules.upTime};
    if(!down)this.event('pass',{wait:Math.max(0,this.motion.duration+delay-.35)});
    if(first)this.event('tear',{wait:delay});
  }
  replaceHead(kind,last){
    const e=this.duel.e,from=this.kind;
    const change={from,kind,start:this.clock+Math.max(0,this.freeze),x:e.x,z:e.z};
    this.halfPending=this.angryNext=false;this.halfAt=-10;
    this.clearMove();this.kind=kind;this.checkpoint=RIVALS[kind].floor;this.specialIn=0;this.tauntAt=-20;this.rivalLine=null;
    this.shut();this.ice=0;this.rings.length=0;this.hitSeries=0;
    e.glide=e.skid=e.escapeAt=null;e.followPending=e.connected=e.ambush=false;
    e.kx=e.kz=0;e.hitDone=true;e.atk='blow';
    e.kneel=0;e.standAt=null;
    this.nextState('change',1.2);
    if(last){
      this.flightEnd=change;this.swap=null;this.finishTime=this.runAge;
      this.voices.length=this.stripQueue.length=0;this.strip=null;this.pendingAction=null;
      this.event('summit');
    }
    else this.swap=change;
  }
  welcomeGiant(){
    const e=this.duel.e;
    this.introAt=this.reelTime;
    this.nextState('recover',1);e.connected=false;e.open=true;e.openLeft=1;e.escapeAt=null;
    this.giftAt=this.time;this.event('laugh',{form:this.kind});
  }
  changeTick(){
    const e=this.duel.e,c=this.swap||this.flightEnd,T=this.clock-c.start;
    e.age=Math.max(0,T);
    if(T<0)return;
    if(!c.broken){
      c.broken=true;this.event('headBreak',{from:c.from});
      if(this.swap){
        this.rivalLine={from:this.reelTime,until:this.reelTime+.76,text:RIVALS[this.kind].line};
        this.windowBeat={from:c.from,at:this.reelTime+.76};
        this.voiceCue(['never','speak','call'][c.from],1.21);
        const id=['storm','stop','more'][c.from];
        this.unlockNote={id,from:this.reelTime+4.8,until:this.reelTime+6.8};
        if(id==='more')for(const skill of Object.values(this.abilities))skill.availableAt=this.fistFloors;
      }
    }
    if(this.flightEnd)return;
    if(!c.landed&&T>=.75-EPS){
      c.landed=true;this.swap=null;this.welcomeGiant();
      this.event('headLand',{form:this.kind});
    }

  }
  endRun(won){
    this.lesson=null;this.action=null;this.clean();this.lossAt=this.reelTime;
    this.recordSet=Math.floor(this.peakFloor)>this.bestFloor;this.bestFloor=Math.max(Math.floor(this.peakFloor),this.bestFloor);this.endAge=0;
    this.phase=won?'roof':'blackout';this.endTime=this.startOffset+(this.finishTime??this.runAge);this.viewMove=null;
    if(!won){
      this.lostRuns++;this.voices.length=0;this.stripQueue.length=0;
      this.strip=null;this.torn=true;this.wallFall=1;
      if(this.lostRuns===1||this.lostRuns%3===0)this.voiceCue('lag',1.03);
    }
    if(won){
      this.ice=this.liftPress=this.liftSpeed=this.yardTilt=0;
      this.darkNear=false;this.p.attack=null;this.p.dashLeft=0;
      this.lastImpact=null;this.rivalLine=null;this.voices.length=0;
      this.punchAt=null;this.event('roofLand');
    }else this.event('loss');
  }
  get roofReady(){return this.phase==='roof'&&this.punchAt===null&&this.endAge>=FLOOR_RULES.roofReady-EPS}
  get punchAge(){return this.punchAt===null?-1:this.endAge-this.punchAt}
  finalHit(){
    if(!this.roofReady)return false;
    this.punchAt=this.endAge;this.event('lastWindup');return true;
  }
  tickRoof(){
    if(this.punchAt===null){
      if(this.endAge>=FLOOR_RULES.roofReady+FLOOR_RULES.roofWait-EPS)this.finalHit();
      return;
    }
    const age=this.punchAge,past=t=>age>=t-EPS&&age-t<tick-EPS;
    if(past(.9))this.event('lastQuiet');
    if(past(1.05)){this.event('lastCatch');this.dark=1000;this.darkFloor=FLOOR_RULES.max}
    if(past(1.6))this.event('lastWind');
    if(past(2.6)){this.event('lastSole');this.event('voice',{take:'oh'})}
    if(past(3.3))this.event('lastBlack');
    if(age>=3.55-EPS){this.phase='outro';this.lastFilmStart=this.reelTime}
  }
  filmEnded(){
    if(this.phase!=='outro')return;
    this.outroPlaying=false;this.phase='won';this.event('voice',{take:'again'});
  }
  get wideShot(){
    if(this.phase==='blackout')return 'loss';
    if(this.phase!=='play')return '';
    if(this.farRetry>0)return 'retry';
    const t=this.clock-this.breakAt;
    return !this.tearCut&&this.breakAt>=0&&t>=0&&t<1.1?'tear':'';
  }
  tickYard(){
    const R=FLOOR_RULES,m=this.motion,p=this.p,e=this.duel.e;
    if(this.phase!=='play'){
      if(this.phase==='retry'){
        this.retryAge+=tick;
        if(this.retryAge>=(this.retryFloor>1?.07:R.restart)-EPS){
          const best=this.bestFloor,floor=this.retryFloor;
          this.reset(floor,true);this.torn=true;this.wallFall=1;
          const gap=floor-R.darkGap;
          this.startOffset=this.darkClock=Math.max(0,R.darkStart+gap*R.darkStep);
          this.caughtUp=floor>1?gap:0;this.darkFloor=Math.max(0,gap);
          this.dark=gap>0?climbLevel(gap+1):0;
          this.darkStartsAt=0;this.lightAt=-1;this.fallSpan=R.catchStep;
          this.darkOrigin=floor>1?gap:null;
          if(this.kind)this.farRetry=.9;
          this.bestFloor=best;this.breakAt=-100;this.clock=0;
        }
      }else{
        this.endAge+=tick;
        this.mouthLight=this.phase==='blackout'&&this.endAge<R.darkFrame?1:0;
        if(this.phase==='blackout'&&this.endAge>=R.lostFrame-EPS){this.phase='lost';this.lossAt=this.reelTime}
        if(this.phase==='roof')this.tickRoof();
        else if(this.phase==='outro'&&!this.outroPlaying&&this.reelTime-this.lastFilmStart>.25)this.filmEnded();
      }
      return false;
    }
    if(this.firstSwing&&Math.hypot(this.moveX,this.moveZ)>.1)this.moveTime+=tick;
    this.runAge+=tick;if(!this.visitor&&this.clock+EPS>=this.darkStartsAt&&this.clock>=this.darkWait)this.darkClock+=tick;
    this.chargePower();
    if(this.torn)this.wallFall=clamp((this.clock-this.breakAt)/R.walls,0,1);
    this.lift=0;this.liftSpeed=0;
    if(m&&this.clock>=m.start){
      const q=clamp((this.clock-m.start)/m.duration,0,1),over=m.down?R.downOver:R.upOver;
      const pivot=.78,go=q<pivot,span=go?pivot:1-pivot,t=(go?q:q-pivot)/span;
      const distance=(m.to-m.from)*(go?1+over:-over);
      this.climb=(go?m.from:m.to+(m.to-m.from)*over)+distance*ramp(t);
      this.liftSpeed=distance*6*t*(1-t)/(m.duration*span);
      this.lift=distance*6*(1-2*t)/(m.duration*span)**2;
      if(q>=1-EPS){
        this.motion=null;this.climb=m.to;this.lift=this.liftSpeed=0;
        if(this.floorNumber===R.max&&!this.flightEnd){this.endRun(true);return false}
      }
    }
    this.liftPress=m&&!m.down?clamp((this.lift+this.liftSpeed*5)/170,0,1):0;
    const fall=clamp((this.clock-this.dropAt)/.75,0,1),stepAge=this.time-this.stepAt;
    const foot=Math.sin(PI*clamp(stepAge/.47,0,1))*clamp(e.x/6,-1,1);
    this.yardTilt=this.torn?PI/180*clamp(R.sway*Math.sin(TAU*this.runAge/R.swayTime)+R.stepTilt*foot+
      R.tilt*Math.sin(PI*ramp(fall))*Math.sign(p.x||1),-R.tilt,R.tilt):0;
    // The normal clock and the faster chase share one frontier. Catch-up
    // never gives back an extinguished window or changes the five-minute cap.
    if(this.flightEnd){
      if(!this.motion&&this.clock-this.flightEnd.start>=R.roofLand-EPS){this.endRun(true);return false}
      return true;
    }
    if(this.visitor)return true;
    const elapsed=this.darkClock-R.darkStart;
    const natural=this.darkClock>=R.darkLimit?R.max:this.darkOrigin!=null?
      Math.min(R.max-1,this.darkOrigin+Math.floor((this.darkClock-this.startOffset+EPS)/R.darkStep)):
      elapsed<0?0:Math.min(R.max-1,1+Math.floor((elapsed+EPS)/R.darkStep));
    const goal=Math.ceil(this.floorNumber-R.darkGap-EPS);
    if(natural>this.caughtUp){
      this.caughtUp=natural;this.lightAt=this.clock;this.fallSpan=R.extinguish*3;
      this.nextBlack=this.clock+R.catchStep;
    }else if(this.caughtUp<goal&&this.clock+EPS>=this.nextBlack){
      this.caughtUp++;this.lightAt=this.clock;this.fallSpan=R.catchStep;
      this.nextBlack=this.clock+R.catchStep;
    }
    if(this.caughtUp>0){
      const k=this.caughtUp,u=clamp((this.clock-this.lightAt)/this.fallSpan,0,1);
      this.darkFloor=u>=1-EPS?k:k-1;
      const base=climbLevel(k),end=k===R.max?base+4:climbLevel(k+1);
      this.dark=mix(base,end,u);
      this.darkNear=this.darkFloor>=Math.max(1,this.floorNumber-R.flicker);
      if(this.darkNear&&!this.seen.has('afraid')&&this.darkFloor<this.floorNumber){
        this.seen.add('afraid');this.faceStrip('aman-afraid');
      }
      if(this.darkFloor>=this.floorNumber||this.darkClock>=R.darkLimit){this.endRun(false);return false}
    }
    return true;
  }
  move(x=0,z=0){
    if(!Number.isFinite(x+z))return;
    const n=Math.max(1,Math.hypot(x,z));this.moveX=x/n;this.moveZ=z/n;
    if(n===1&&Math.hypot(x,z)<.06){if(!this.thumbDown)this.stick=null;return}
    if(this.thumbDown||this.viewMove||this.action||this.stick){
      const a=Math.atan2(x,z);
      if(!this.stick||Math.abs(foldAngle(a-this.stick.a))>PI/4)this.stick={a,yaw:this.screenYaw??this.look};
    }
  }
  cameraBy(yaw=0,pitch=0){
    if(!Number.isFinite(yaw+pitch))return;
    this.look=foldAngle(this.look+yaw);this.elevation=clamp(this.elevation+pitch,-.38,.62);
    this.aimed=this.clock;this.autoLook=false;this.returning=null;
  }
  faceEnemy(){this.returning=null;this.aimed=-20;this.autoLook=true;this.elevation=0}
  // All five controls feed the same simulation, including the test door.
  clearMove(){
    this.jumpWait=-1;
    this.handAt=this.boostAt=this.skillAt=null;this.waitHits=0;
    this.pendingBlow=null;this.runFast=false;this.heldPower=0;this.charging=false;
    this.airMove=null;this.landing=null;this.runningPose=null;this.readySmash=false;
    if(this.p)this.p.leapUntil=-1;
  }
  countMove(id,held=false){
    const log=held?this.holds:this.presses;log[id]=(log[id]||0)+1;
  }
  control(id,down=true){
    const now=this.reelTime,R=MOVES;
    if(!down){
      if(id==='boost'){this.boostAt=null;this.runFast=false;return true}
      if(id==='attack'){
        if(this.handAt!=null&&now-this.handAt>=R.wind-EPS)this.looseBlow();
        this.handAt=null;return true;
      }
      if(id==='skill'&&this.skillAt!=null){
        const long=now-this.skillAt>=R.wind-EPS;
        this.skillAt=null;if(long)this.countMove(id,true);
        return this.power(long?'stop':'flash');
      }
      if(id==='storm')return this.releasePower();
      return false;
    }
    if(this.phase==='roof')return id==='attack'&&this.finalHit();
    if(this.phase!=='play'||this.seeingBittu||this.cookerHold>0||this.flightEnd||this.swap)return false;
    if(this.visitor&&this.visitor.stage!=='duel')return false;
    if(this.finisher)return id==='attack'&&this.hit();
    if(this.lesson?.stage==='fall'||this.lesson?.stage==='watch')return false;
    if(this.lesson?.stage==='away'&&!this.lesson.saved&&id!=='jump'&&id!=='boost')return false;
    if(this.lesson?.stage==='hit'&&!this.lesson.clickShown&&id!=='attack')return false;
    this.landing=null;this.countMove(id);
    if(id==='jump')return this.jump();
    if(id==='boost'){
      this.dodge();this.boostAt=now;return true;
    }
    if(id==='skill'){
      if(!this.abilities.stop.unlocked)return this.power('flash');
      this.skillAt=now;return true;
    }
    if(id==='storm')return this.power('storm');
    if(id!=='attack')return false;
    if(!this.airMove&&!this.action&&!this.visitor&&!this.lesson)this.handAt=now;
    return this.hit();
  }
  press(){return this.control('attack')}
  release(){return this.control('attack',false)}
  looseBlow(){
    const u=clamp((this.reelTime-this.handAt)/MOVES.auto,0,1);
    this.handAt=null;this.charging=false;this.heldPower=0;
    if(this.action||this.visitor||this.finisher||this.swap||this.airMove)return;
    this.pendingBlow={held:true,full:u>=MOVES.full-EPS,chargeRatio:u};
    this.triggers.attack=Infinity;this.freeze=0;
    if(this.p.attack?.contact)this.p.attack=null;
  }
  holdTick(){
    const now=this.reelTime;
    if(this.handAt!=null){
      const age=now-this.handAt;
      this.heldPower=clamp(age/MOVES.auto,0,1);
      if(age>=MOVES.wind-EPS&&!this.charging){
        this.charging=true;this.countMove('attack',true);this.event('windFist',{},this.p);
        if(this.p.attack?.contact)this.p.attack=null;
      }
      if(age>=MOVES.auto-EPS)this.looseBlow();
    }
    if(this.boostAt!=null&&!this.runFast&&now-this.boostAt>=MOVES.run-EPS){
      this.runFast=true;this.countMove('boost',true);
    }
    if(this.skillAt!=null&&now-this.skillAt>=MOVES.wind-EPS){
      this.skillAt=null;this.countMove('skill',true);this.power('stop');
    }
  }
  jump(){
    const p=this.p,e=this.duel.e,R=MOVES;
    if(this.phase!=='play'||this.action||this.cookerHold>0||this.seeingBittu||this.visitor||
      this.finisher||this.swap||this.flightEnd||this.lesson?.stage==='fall')return false;
    if(this.airMove){
      const a=this.airMove;
      if(a.kind!=='jump'||a.age<R.push||p.y<=0)return false;
      const corner=Math.hypot(R.peg-Math.abs(p.x),R.peg-Math.abs(p.z))<=R.rope;
      if(!corner&&p.z> -FLOOR_RULES.yard+R.wall)return false;
      const x=corner?Math.sign(p.x)*R.peg:p.x,z=corner?Math.sign(p.z)*R.peg:-FIGHT_RULES.player.edge;
      this.airMove={kind:'high',age:0,corner,x,z,sx:p.x,sz:p.z,sy:p.y,dir:towards({x,z},e),face:p.yaw};
      p.vy=0;return true;
    }
    if(this.heroTime<p.jumpReady-EPS||p.dashLeft>EPS){this.jumpWait=this.heroTime+.3;return true}
    const save=this.white()&&(this.inMark()||this.dodgeCovers(e))||this.lesson?.stage==='away';
    if(!save&&p.y>.04&&!p.attack){this.jumpWait=this.heroTime+.3;return true}
    if(p.attack&&!p.attack.contact)p.combo=p.attack.type;
    this.clearMove();this.triggers.attack=this.triggers.dash=-1;this.freeze=0;
    p.attack=null;p.vy=p.vx=p.vz=p.kx=p.kz=0;
    const a=this.airMove={kind:save?'leap':'jump',age:0,sx:p.x,sz:p.z,sy:p.y};
    if(save){
      const side=e.atk==='blow'||e.atk==='spin';
      const ring=this.rings.find(r=>!r.hit&&Math.abs(spaceFrom(p,r)-r.r)<.75);
      const yaw=side&&!ring?e.yaw+PI/2:towards(ring||e,p);
      let dx=Math.sin(yaw),dz=Math.cos(yaw);
      if(side&&!ring){
        const k=this.stick?.yaw??this.screenYaw??this.look;
        const pref=this.moveX*Math.cos(yaw-k)+this.moveZ*Math.sin(yaw-k);
        const room=s=>Math.max(Math.abs(p.x+dx*s*R.travel),Math.abs(p.z+dz*s*R.travel));
        const sign=room(1)>FIGHT_RULES.player.edge?-1:room(-1)>FIGHT_RULES.player.edge?1:pref<0?-1:1;
        dx*=sign;dz*=sign;
      }
      a.dx=dx;a.dz=dz;p.jumpReady=this.heroTime+R.again;p.leapUntil=this.heroTime+FLOOR_RULES.saveWindow;
      if(this.dodgeCovers(e))p.savedAttack=e.attackId;
      this.stats.dodges++;
      if(this.lesson?.stage==='away'){
        if(this.lesson.slow&&e.state==='wind'){e.age=e.duration;e.locked=true;e.ox=e.x;e.oz=e.z;this.event('windup')}
        this.lesson.saved=true;this.lesson.slow=false;
      }
      this.event('jumpOff',{},p);
    }
    return true;
  }
  landMove(a){
    const p=this.p;this.airMove=null;p.y=p.vy=0;p.landAt=this.heroTime;
    this.landing={kind:a.kind,at:this.heroTime};this.event('jumpLand',{},p);
    if(this.readySmash){this.readySmash=false;this.triggers.attack=Infinity}
  }
  airStep(dt,x,z){
    const a=this.airMove,p=this.p,R=MOVES,prev=a.age,t=a.age+=dt;
    if(a.kind==='leap'){
      const u=Math.min(1,t/R.escape),w=1-(1-u)**2;
      p.x=a.sx+R.travel*w*a.dx;p.z=a.sz+R.travel*w*a.dz;
      p.y=a.sy*(1-u)+4*R.low*u*(1-u);
      if(u>=1-EPS)this.landMove(a);
    }else if(a.kind==='high'){
      const out=ramp(t,.31,.72),go=ramp(t,0,.19);
      p.x=mix(a.sx,a.x,go)+Math.sin(a.dir)*2.4*out;
      p.z=mix(a.sz,a.z,go)+Math.cos(a.dir)*2.4*out;
      p.yaw=turnFace(a.face,a.dir+PI,ramp(t,.18,.47));
      if(t<.31)p.y=mix(a.sy,4.72,ramp(t,0,.31));
      else if(t<.74)p.y=mix(4.72,R.top,1-(1-(t-.31)/.43)**2);
      else p.y=Math.max(0,R.top-25*Math.max(0,t-.98)**2);
      for(const at of [.115,.286])if(t>=at&&prev<at)this.event('wallStep',{},p);
      if(t>.98&&p.y<=0)this.landMove(a);
    }else if(t>=R.push-EPS){
      if(!a.off){a.off=true;p.vy=R.up;this.event('jumpOff',{},p)}
      const gravity=Math.abs(p.vy)<2.5?R.float:p.vy>0?R.rise:R.fall;
      p.y+=p.vy*dt-gravity*dt*dt*.5;p.vy-=gravity*dt;
      p.x+=x*dt*FIGHT_RULES.player.speed;p.z+=z*dt*FIGHT_RULES.player.speed;
      if(p.y<=0)this.landMove(a);
    }
    if(this.lesson?.stage==='hit'&&this.lesson.taps&&this.airMove){
      this.airMove=null;this.p.vy=0;
    }
    if(this.airMove&&this.readySmash&&this.smashReady())this.smash();
  }
  smashReady(){
    const a=this.airMove;
    return a&&a.age>=(a.kind==='high'?.55:a.kind==='leap'?MOVES.arm:MOVES.push+MOVES.arm)-EPS;
  }
  smash(){
    const high=this.airMove.kind==='high',p=this.p;
    this.airMove=null;this.readySmash=false;this.landing=null;
    this.pendingBlow={smash:true,high};this.triggers.attack=-1;
    this.startHit();return true;
  }
  slamYard(b){
    this.freeze=MOVES.freeze;this.pulse=1;
    this.smashed={x:this.p.x,z:this.p.z,at:this.time,high:b.high};
    this.event('slam',{x:this.p.x,z:this.p.z,radius:b.high?2.28:1.55,byAman:true});
    this.event('stoneHit',{high:b.high,stone:b.stone},this.p);
  }


  queue(name){
    if(this.phase!=="play")return this.retry();
    if(name==='dash'){
      // One pending dodge. Its deadline is the cooldown, never the punch buffer.
      this.triggers.dash=Math.max(this.p.dashReady,this.heroTime);return true;
    }
    if(name==='attack'){
      if(this.p.attack?.contact&&!this.lesson)this.p.attack=null;
      if(this.p.attack||this.triggers.attack>=this.heroTime){this.waitHits++;return true}
      this.triggers.attack=Infinity;return true;
    }
    this.triggers[name]=this.heroTime+FLOOR_RULES.buffer+tick;return true;
  }
  hit(){
    if(this.seeingBittu||this.cookerHold>0)return false;
    if(this.finisher){
      const f=this.finisher;
      if(f.age>1.03||f.taps>=Math.floor((1.03-Math.max(f.age,f.last+.15)+EPS)/.15)+1)return false;
      f.taps++;return true;
    }
    if(this.farRetry>0)return false;
    if(this.phase==='roof')return this.finalHit();
    if(this.flightEnd&&this.phase==='play')return false;
    if(this.visitor&&this.visitor.stage!=='duel')return false;
    const l=this.lesson;
    if(l&&this.phase==='play'){
      if(l.stage==='fall'||l.stage==='watch')return false;
      if(l.stage==='away'&&l.saved){l.taps=Math.min(3,l.taps+1);return true}
      if(l.stage==='hit'){
        l.last=this.clock;
        if(this.p.attack||this.triggers.attack>=this.heroTime){
          l.taps=Math.min(FLOOR_RULES.lessonHits-l.hits,l.taps+1);return true;
        }
      }
    }
    const a=this.action;
    if(a){
      if(a.id==='flash'&&a.age<1){if(a.hits<7)a.tap=true;return true}
      if(a.id!=='stop'||a.age<.2||a.age>=3.5){
        if(this.remaining(a)<=.3+EPS)this.pendingAction='hit';
        return true;
      }
      if(this.p.attack?.landed&&this.p.attack.age>=this.p.attack.cfg.contact+.032)this.p.attack=null;
    }
    this.landing=null;
    if(this.airMove&&l?.stage==='hit'){this.airMove=null;this.p.vy=0;this.p.leapUntil=-1}
    if(this.airMove&&(!l||l.stage!=='hit')){
      if(this.smashReady())return this.smash();
      this.readySmash=true;return true;
    }
    return this.queue("attack")
  }
  dodge(x=0,z=0){
    if(this.seeingBittu||this.cookerHold>0)return false;
    if(this.finisher||this.farRetry>0)return false;
    if(this.flightEnd&&this.phase==='play')return false;
    if(this.lesson?.stage==='fall'||this.visitor&&this.visitor.stage!=='duel')return false;
    if(this.phase!=='play')return this.retry();
    this.dashInput={x,z};this.queue('dash');this.runDodge();return true;
  }
  runDodge(){
    const p=this.p,q=this.triggers;
    if(q.dash<0||this.heroTime+EPS<p.dashReady)return;
    const input=this.dashInput;
    q.dash=q.attack=-1;this.dashInput=null;
    // Break an unfinished punch without giving credit for its contact.
    if(p.attack&&!p.attack.contact)p.combo=p.attack.type;
    if(this.action){this.pendingAction=null;this.finishPower(true)}
    p.attack=null;this.freeze=0;
    if(this.lesson)this.lesson.taps=0;
    const sprint=this.boostAt;this.clearMove();this.boostAt=sprint;
    this.startDash(input?.x||0,input?.z||0);
    p.pose='dodge';p.age=0;
  }
  clean(){
    this.clearMove();this.thumbDown=false;this.move(0,0);this.triggers={attack:-10,dash:-10};this.dashInput=null;
  }
  white(){const e=this.duel.e;return e.state==='wind'||e.state==='dash'||this.rings.length>0}
  cut(name,bits,duration){
    if(this.moveX||this.moveZ)this.stick??={a:Math.atan2(this.moveX,this.moveZ),yaw:this.screenYaw??this.look};
    this.viewMove={name,start:this.clock,duration,...bits};
  }
  absent(){const e=this.duel.e;return e.state==='vanish'||e.state==='rise'&&e.age<.126}
  remaining(a=this.action){
    return !a?0:Math.max(0,(a.id==='flash'?1.35:a.id==='stop'?3.88:(a.releaseAt??1.5)+.71)-a.age);
  }
  power(id,down=true){
    if(this.seeingBittu||this.cookerHold>0)return false;
    if(typeof id==='number')id=POWER_IDS[id-1];
    if(typeof id!=='string')return false;
    id=id.toLowerCase();const r=POWER_ROWS[id],skill=this.abilities[id];
    if(!down)return this.releasePower(id);
    if(this.finisher||this.swap||this.flightEnd)return false;
    if(!r||!skill||this.phase!=='play'||this.visitor&&this.visitor.stage!=='duel')return false;
    this.chargePower();
    if(!skill.unlocked||(id==='storm'?this.stormMeter<1-EPS:skill.availableAt>this.fistFloors+EPS))return false;
    if(this.action){
      if(this.action.film&&!this.action.returned&&this.action.id!==id){
        this.finishPower(true);
        if(this.cookerHold||this.swap||this.flightEnd)return false;
      }else{
        if(this.remaining()<=.3+EPS&&this.action.id!==id)this.pendingAction=id;
        return false;
      }
    }
    if(this.farRetry>0){this.farRetry=0;this.welcomeGiant()}
    if(this.breakAt>=0&&this.clock-this.breakAt<1.1)this.tearCut=true;
    this.liftView=null;
    const e=this.duel.e,p=this.p;
    const film=!skill.used||this.floorNumber+r.gain>=50||this.runAge-this.lastFilm>=8;
    if(film)this.lastFilm=this.runAge;
    if(id==='storm'&&(!this.windowBeat||this.reelTime-this.windowBeat.at>2.32)&&(!skill.used||this.reelTime-this.lastAngry>=FLOOR_RULES.angryGap)){
      this.lastAngry=this.reelTime;this.faceStrip('aman-angry');
    }
    this.clearMove();
    if(id==='storm'){this.stormMeter=0;skill.availableAt=this.fistFloors}
    else skill.availableAt=this.fistFloors+this.refill(id);
    skill.used=true;
    if(this.moveX||this.moveZ)this.stick??={a:Math.atan2(this.moveX,this.moveZ),yaw:this.screenYaw??this.look};
    this.freeze=0;this.slow=0;this.viewMove=null;this.pendingAction=null;
    this.triggers.attack=-10;
    p.attack=null;p.dashLeft=0;p.combo=0;p.chainBy=-1;p.deflect=0;p.kx=p.kz=0;p.vx=p.vz=0;
    p.pose=p.y>.01?'air':'idle';p.age=0;p.vy=Math.min(0,p.vy);
    if(this.absent())this.nextState('walk',.22);
    e.escapeAt=null;e.laughNext=false;
    if(id!=='storm'&&e.ambush){e.ambush=false;this.ice=0}
    const a=this.action={id,film,frame:0,key:0,age:0,blend:0,hits:0,marks:[],last:-1,
       saved:{x:p.x,y:p.y,z:p.z,yaw:p.yaw},angle:towards(e,p),inputYaw:this.look,
       releaseAt:null,released:false,paid:false,broken:false,stop:0};
    this.event(id+'On',{film},p);
    this.afterPower=this.clock+.5;this.hitSeries=0;return true;
  }
  usePower(id){return this.power(id)}
  releasePower(id='storm'){
    const a=this.action;if(!a||a.id!==id||id!=='storm'||a.releaseAt!=null)return false;
    a.releaseAt=Math.max(POWER_ROWS.storm.min,a.age);return true;
  }
  payPower(a){
    if(a.paid)return;a.paid=true;if(this.visitor)return;
    const r=POWER_ROWS[a.id],e=this.duel.e;
    const gain=a.id==='stop'?Math.min(r.gain,a.hits*r.unit):a.hits?r.gain:0;
    if(!gain)return;
    if(this.kind===1&&this.floorNumber+gain>=RIVALS[2].floor){a.breakCooker=true;return}
    const committed=FIGHT_RULES[e.atk]?.special&&this.armoured();
    this.shut();e.glide=null;this.rings.length=0;this.shiftFloor(gain,true);
    if(this.swap||this.flightEnd||committed)return;
    e.hurt=e.lastHit=this.time;e.flinch=1;e.part=a.id==='storm'?'top':'waist';e.escapeAt=null;
    if(a.id==='stop'){
      this.skid(4,.43,true);
    }else{
      this.nextState(a.id==='storm'?'hands':'knee',.68);
      this.event('slam',{stomp:false,x:e.x,z:e.z,radius:1.47,byPower:true});
    }
  }
  finishPower(cancel=false){
    const a=this.action;if(!a)return;
    const p=this.p,e=this.duel.e;
    this.payPower(a);
    if(a.id==='flash'){Object.assign(p,a.saved);p.vy=0}
    if(a.paid&&a.hits>0){this.ice=0;e.ambush=false}
    p.attack=null;p.pose=p.y>.01?'air':'idle';p.heldFor=0;p.carry=0;p.hold=false;
    this.afterPower=this.clock+.5;this.action=null;this.rejoin=this.clock;
    this.look=towards(e,p);this.autoLook=true;this.elevation=0;
    this.triggers.attack=-1;this.event('powerEnd',{id:a.id,cancel,hits:a.hits});
    const next=this.pendingAction;this.pendingAction=null;
    if(a.breakCooker){this.cookerHold=this.freeze=.115;return}
    if(!cancel&&next){if(next==='hit')this.hit();else this.power(next)}
  }
  powerTick(){
    const a=this.action,r=POWER_ROWS[a.id],p=this.p,e=this.duel.e;
    const t=a.age+=tick;this.total+=tick;this.levelTime+=tick;this.duel.live+=tick;
    a.frame=t;
    if(a.id==='flash'){
      if(a.hits<7&&t<1&&(a.hits?t-a.last>=(a.tap?r.manual:r.auto)-EPS:t>=r.first-EPS)){
        a.last=t;a.tap=false;a.spot=r.spots[a.hits++];if(this.visitor)this.missLucky();else this.landed++;
        a.stop=t+.12;
        a.marks.push({aim:a.spot,n:a.hits,time:t});e.flinch=.64;e.part=a.spot;e.hurt=this.time;
        if(!this.visitor)this.event('flashHit',{n:a.hits,aim:a.spot,final:a.hits===7||t+r.auto>=1-EPS});
      }
      if(t>=1&&!a.returned){
        a.returned=true;this.rejoin=this.clock;this.look=towards(e,p);this.autoLook=true;this.event('flashLast');
      }
      a.frame=Math.max(0,a.hits-1);
    }else if(a.id==='stop'){
      a.quake=ramp(t,3,3.5)*(1-ramp(t,3.69,3.73));
      if(t>=.5&&t<3.5){a.angle=towards(e,p);this.look=a.angle}
      if(t>=3.5&&!a.armed){a.armed=true;p.attack=null;this.event('gather',{hits:a.hits})}
      if(t>=3.7-EPS&&!a.paid){
        this.event('go',{hits:a.hits});this.payPower(a);
      }
    }else{
      if(a.releaseAt===null&&t>=r.max-EPS)a.releaseAt=r.max;
      const release=a.releaseAt!==null&&t>=a.releaseAt-EPS;
      if(release){
        const elapsed=a.after=Math.max(0,t-a.releaseAt);
        a.frame=1.501+elapsed;
        if(!a.released){a.released=true;this.event('stormRelease');p.hold=false}
        if(elapsed>=.15-EPS){
          const n=clamp(1+Math.floor((elapsed-.15)*195+EPS),0,40);
          if(n>a.hits){if(!this.visitor)this.landed+=n-a.hits;a.hits=n}
        }
        if(elapsed>=.55-EPS&&!a.paid){this.event('stormImpact');this.payPower(a)}
      }else{
        p.hold=true;p.pose='hold';p.age=t;p.heldFor=t;p.carry=ramp(t,0,.4);p.orbit=t*r.deg*PI/180;
        p.yaw=turnFace(p.yaw,a.angle,.18);
      }
    }
    const shot=playSheet(a);
    if(a.released&&a.after<.51){a.key=0;a.blend=ramp(a.releaseAt,0,r.shots[1].time)}
    const still=a.id==='flash'&&(t<a.stop||t>=1);
    this.dt=still?0:tick*shot.world;
    const ht=still?0:tick*shot.hero;
    this.time+=this.dt;this.heroTime+=ht;
    if(a.id==='stop'&&t>=.2&&t<3.5)this.heroTick(ht);
    if(a.id==='storm'&&!a.released&&!this.visitor){
      if(p.y>0)this.fall(ht);
      this.enemyTick(this.dt);
    }
    if(a.id==='flash'&&a.hits&&t-a.last>.03)e.flinch=.68*(1-ramp(t-a.last,.032,.17));
    if(this.remaining(a)<EPS)this.finishPower();
  }
  escape(){
    const p=this.p,e=this.duel.e,edge=FIGHT_RULES.giant.edge;
    e.escapeAt=null;e.canEscape=false;e.vanishX=e.x;e.vanishZ=e.z;e.vanishYaw=e.yaw;
    this.blinkedAt=this.time;this.hitSeries=0;this.nextState('vanish',.31);
    const yaw=p.yaw;let best=-Infinity;
    for(const side of [0,.72,-.72,1.34,-1.34,PI]){
      const x=clamp(p.x+3.54*Math.sin(yaw+side),-edge,edge),z=clamp(p.z+3.54*Math.cos(yaw+side),-edge,edge);
      const rank=Math.min(3.54,Math.hypot(x-p.x,z-p.z))-.72*Math.abs(side);
      if(rank>best){best=rank;e.blindX=x;e.blindZ=z}
    }
    this.event('vanish');
  }
  escapeTick(dt){
    const e=this.duel.e,p=this.p;
    if(e.state==='vanish'){
      if(e.age>=e.duration-EPS){
        e.x=e.blindX;e.z=e.blindZ;e.yaw=towards(e,p);this.nextState('rise',.165);
      }
      return true;
    }
    if(e.state==='rise'){
      if(e.age>=e.duration-EPS){
        this.beginRow();e.atk='blow';e.locked=false;e.hitDone=false;e.ambush=true;
        this.shut();e.attackId++;e.forceMiss=false;e.connected=false;
        this.nextState('wind',.4-FIGHT_RULES.blow.dash);this.aim();this.ice=.4;
        this.event('windup',{wait:.10});this.event('ambush',{duration:.4});
      }
      return true;
    }
    if(['knee','hands'].includes(e.state)){
      if(e.age>=e.duration-EPS)this.nextState('walk',this.restTime());
      return true;
    }
    return false;
  }
  nextState(kind,seconds){
    const e=this.duel.e;e.state=kind;e.age=0;e.duration=seconds;
  }
  nextAttack(follow=false){
    const e=this.duel.e,p=this.p,gap=spaceFrom(e,p);
    if(follow){e.rowIndex++;e.followPending=false}
    else this.beginRow();
    // Avoid an empty swipe across the far side of the court.
    let next=['blow','sweep','stomp','blow','stomp','sweep','blow'][e.count%7];
    if(gap>5.89&&next==='sweep')next=e.atk==='blow'?'stomp':'blow';
    if(gap>10.6)next='blow';
    // A wave must never follow the player into a different attack.
    // Single attacks retain their variety. Longer rows end in a stomp.
    if(e.rowSize>1){
      if(e.rowIndex===e.rowSize)next='stomp';
      else if(next==='stomp')next=e.atk==='blow'&&gap<=5.89?'sweep':'blow';
    }
    // A new rival opens with his own move, then repeats it every third attack.
    // That move always finishes a row, so a clean dodge earns a real opening.
    if(this.lesson?.stage==='away')next='blow';
    else if(this.kind){
      if(this.specialIn===0){
        next=RIVALS[this.kind].attack;e.rowSize=e.rowIndex;this.specialIn=2;
      }else this.specialIn--;
    }
    this.shut();e.connected=false;e.attackId++;e.escapeAt=null;e.glide=null;e.forceMiss=false;
    e.count++;e.canEscape=true;e.atk=next;e.hitDone=false;e.locked=false;
    const cfg=FIGHT_RULES[next];
    const teach=e.first&&this.lesson?.stage==='watch';
    const wind=cfg.special?cfg.wind:cfg.wind*(e.first?1.21:1-.122*e.anger)*(follow?FLOOR_RULES.followWind:1);
    this.nextState('wind',teach?FLOOR_RULES.lessonSpeed*FLOOR_RULES.lessonMax:wind*(this.angryNext?.8:1));
    this.angryNext=false;
    if(teach){
      this.lesson.stage='away';this.lesson.slow=true;this.lesson.last=this.clock;
      this.faceEnemy();e.yaw=towards(e,p);
    }
    e.first=false;
    this.aim();
    this.event('mark',{duration:e.duration,atk:next});
    if(cfg.special){
      e.beat=0;this.event('signature',{atk:next,part:'warn'});
    }else if(!teach)this.event('windup',{wait:Math.max(0,e.duration+(next==='blow'?cfg.dash:0)-.3)});
  }
  aim(){
    const e=this.duel.e,p=this.p,a=towards(e,p);
    e.yaw=turnFace(e.yaw,a,.238);
    const r=FIGHT_RULES[e.atk],reach=FIGHT_RULES.giant.reach;
    const nx=Math.sin(e.yaw),nz=Math.cos(e.yaw);
    const offset=clamp(spaceFrom(e,p)+(e.atk==='spin'?4:-reach),0,r.range);
    e.tx=clamp(e.x+nx*offset,-FIGHT_RULES.giant.edge,FIGHT_RULES.giant.edge);
    e.tz=clamp(e.z+nz*offset,-FIGHT_RULES.giant.edge,FIGHT_RULES.giant.edge);
    e.ax=e.tx+nx*reach;e.az=e.tz+nz*reach;
    if(e.atk==='stomp'){e.ax=e.x+nx*.95+nz*1.17;e.az=e.z+nz*.95-nx*1.17}
    if(e.atk==='spin'){e.ax=e.tx;e.az=e.tz}
    else if(e.atk==='sweep'||e.atk==='steam'||e.atk==='roll'){e.ax=e.x;e.az=e.z}
  }
  inMark(){
    const e=this.duel.e,p=this.p,dist=(x,z)=>Math.hypot(p.x-x,p.z-z);
    if(this.rings.some(q=>!q.hit&&Math.abs(dist(q.x,q.z)-q.r)<.75))return true;
    if(e.state!=='wind'&&e.state!=='dash')return false;
    const d=dist(e.x,e.z);
    if(e.atk==='blow'||e.atk==='spin'){
      const x=e.ax-e.x,z=e.az-e.z,l=Math.hypot(x,z)||.001,px=p.x-e.x,pz=p.z-e.z;
      const along=(px*x+pz*z)/l;
      return along>=0&&along<=l+.88&&Math.abs(px*z-pz*x)/l<=(e.atk==='blow'?1.09:1.6);
    }
    if(e.atk==='steam')return d<=Math.min(5.4,2.4+1.5*Math.floor(e.age/.42))||e.state==='dash'&&d<5.7;
    if(e.atk==='roll')return d>=3.14&&d<=6.06;
    if(e.atk==='sweep')return d<=5.12&&d>=1.15&&toLocal(p,e,e.yaw).z>=0;
    return dist(e.ax,e.az)<1.73;
  }
  hitIn(){
    const p=this.p,e=this.duel.e;
    if(e.atk!=='blow'||e.hitDone||(e.state!=='wind'&&e.state!=='dash'))return Infinity;
    return e.duration-e.age+(e.state==='wind'?FIGHT_RULES.blow.dash:0);
  }

  dodgeCovers(e){
    // A fist lands at the end of its dash. A sweep and a stomp start
    // dealing damage as soon as their wind-up ends. Keep the wave's owner.
    if(e.state==='wind'){
      const left=e.duration-e.age+(e.atk==='blow'?FIGHT_RULES.blow.dash:0);
      return left<=FLOOR_RULES.saveWindow+EPS;
    }
    return e.state==='dash'||this.rings.some(r=>r.owner===e.attackId&&r.r<=FIGHT_RULES.stomp.range);
  }
  startDash(x,z){
    const p=this.p,e=this.duel.e,t=this.heroTime,d=this.duel,cfg=FIGHT_RULES.player;
    const heading=this.stick?.yaw??this.screenYaw??this.look,cs=Math.cos(heading),sn=Math.sin(heading);
    if(Math.hypot(x,z)<.16){x=this.moveX;z=this.moveZ}
    if(Math.hypot(x,z)<.16){x=p.x>0?-1:1;z=0}
    const v=norm(cs*x+sn*z,-sn*x+cs*z);
    p.dx=v.x;p.dz=v.z;p.dashAt=t;p.dashReady=t+cfg.dashWait;p.dashLeft=cfg.dashTime;
    p.fromX=p.x;p.fromZ=p.z;p.fromY=p.y;p.vx=p.vz=p.vy=0;p.kx=p.kz=0;
    this.stats.dodges++;
    // The slow first lesson deliberately releases the waiting fist on input.
    const teach=this.lesson?.stage==='away'&&this.armoured()&&e.atk==='blow';
    if(teach&&this.lesson.slow&&e.state==='wind'){
      e.age=e.duration;e.locked=true;e.ox=e.x;e.oz=e.z;this.event('windup');
    }
    const saved=this.dodgeCovers(e);
    if(saved){
      p.savedAttack=e.attackId;
      if(teach){
        const l=this.lesson;l.saved=true;l.slow=false;l.last=this.clock;
      }
    }
    const impact=this.hitIn(),last=saved&&impact>0&&impact<=cfg.grace+EPS&&p.y<4.2&&Math.hypot(e.ax-p.x,e.az-p.z)<3;
    d.avoid=this.time;p.deflect=last?clamp(impact,.045,.149):0;
    this.lastDodge={at:this.time,last,left:impact,attackId:saved?e.attackId:null};
    if(last){
      p.combo=2;p.hammerUntil=p.chainBy=t+1.6;
      e.open=true;e.bonus=true;e.forceMiss=true;e.openLeft=FLOOR_RULES.mouth[this.band()];e.escapeAt=null;
      d.focusAge=0;d.slowAt=this.slowAt=this.clock;this.stats.perfect++;d.late++;
      this.cut('slip',{x:e.ax,z:e.az,angle:e.yaw,sign:Math.cos(e.yaw)*p.dx-Math.sin(e.yaw)*p.dz<0?-1:1,delay:impact},FLOOR_RULES.near);
      this.event('close',{left:impact},p);this.voiceCue('breath');
    }else this.event('flick',{},p);
    this.event('hop',{},p);
  }
  startHit(){
    const p=this.p,e=this.duel.e,t=this.heroTime;
    const lesson=this.lesson?.stage==='hit';
    const hammer=t<=p.hammerUntil&&!this.visitor&&!this.action;
    const move=this.pendingBlow;this.pendingBlow=null;this.landing=null;
    const step=move?2:this.visitor?this.visitor.misses%2:hammer?2:lesson?Math.min(2,this.lesson.hits):t<=p.chainBy?p.combo%3:0,cfg=move?{...FIGHT_RULES.blows[2],contact:move.held?MOVES.strike:MOVES.smash,duration:move.held?.51:.60}:FIGHT_RULES.blows[step];
    if(hammer)p.hammerUntil=-1;
    const reach=move?.smash?(move.high?Infinity:MOVES.reach):this.peakFloor<FLOOR_RULES.guestFloor?FLOOR_RULES.earlyReach:cfg.reach;
    const inReach=(lesson||spaceFrom(p,e)<=reach+EPS)&&!this.absent(),a=inReach?towards(e,p):p.yaw;
    p.combo=step+1;p.chainBy=t+cfg.duration+FLOOR_RULES.excess;p.vx=p.vz=p.kx=p.kz=0;
    if(move?.smash&&!inReach){move.stone=true;cfg.contact=Math.max(.09,p.y/MOVES.drop);cfg.duration=cfg.contact+.18}
    p.attack={...move,type:step,start:t,age:0,facing:a,from:p.yaw,cfg,inReach,contact:false,landed:false,
      startX:p.x,startZ:p.z,startY:p.y,ex:e.x,ez:e.z,wasAir:p.y>.035,vy:p.vy};
    this.firstSwing=true;this.attackCount++;if(this.action?.id!=='stop')this.event('whip',{n:step,inReach,contact:cfg.contact,stone:!!move?.stone,open:e.open&&!this.armoured()},p);
  }
  connect(b){
    const p=this.p,e=this.duel.e,cfg=b.cfg,heavy=b.type===2;
    b.contact=true;b.x=p.x;b.y=p.y;b.z=p.z;p.vy=b.inReach?(heavy?1.2:2.25):Math.min(b.vy,0);
    if(b.smash)this.slamYard(b);
    if(!b.inReach||this.absent()){b.inReach=false;p.chainBy=-1;if(b.stone){p.y=p.vy=0;p.landAt=this.heroTime}return}
    if(this.visitor){this.missLucky();b.near=true;p.vy=0;if(this.action?.id==='stop')this.action.hits++;return}
    if(heavy&&this.floorNumber>=20&&this.floorNumber<34&&++this.hardCount%2===0)this.voiceCue('grunt');
    b.landed=true;this.landed++;this.duel.lastStrike=this.time;
    if(this.abilities.storm.unlocked){
      const key=b.high?'high':b.smash?'smash':b.held?'held':heavy?'heavy':'light';
      this.stormMeter=Math.min(1,this.stormMeter+MOVES.meter[key]);
    }
    if(this.action?.id==='stop'){
      const a=this.action;
      a.hits++;a.marks.push({type:b.type,aim:cfg.aim,angle:b.facing,n:a.hits,time:a.age});
      this.event('stamp',{n:a.hits});return;
    }
    const locked=this.armoured(),windowOpen=e.open&&!locked&&!e.connected&&(e.state==='slam'||e.state==='recover');
    if(windowOpen)e.openLeft=Math.max(e.openLeft,FLOOR_RULES.mouthRefresh);
    const lift=heavy&&windowOpen,bonus=e.bonus;
    if(this.lesson?.stage==='hit'&&windowOpen){
      this.lesson.hits++;this.lesson.last=this.clock;this.lesson.clickShown=true;
    }
    if(!this.lesson&&!locked&&!windowOpen&&!heavy&&e.state==='walk'){
      this.hitSeries=this.time-this.lastPair<1.36?this.hitSeries+1:1;this.lastPair=this.time;
      if(this.hitSeries>=2&&e.canEscape!==false&&this.time-this.blinkedAt>=(this.floorNumber<5?12:7)){
        e.escapeAt=this.time+.068;this.hitSeries=0;
      }
    }
    e.flinch=heavy?(lift?1:.62):.59+.12*b.type;e.part=cfg.aim;e.hurt=e.lastHit=this.time;
    e.anger=clamp(this.landed/18,0,1);
    // A strike on a committed attack has feedback, but buys no time.
    this.freeze=b.smash?MOVES.freeze:locked||heavy&&!lift?0:cfg.stop;this.pulse=lift?1:.42;
    this.lastImpact={at:this.clock,angle:b.facing,stage:b.type,lift,closed:heavy&&!lift,smash:b.smash,high:b.high,held:b.held};
    this.event(heavy&&!lift?'tok':'hit',{strength:[.47,.69,1][b.type],fromX:p.x,fromZ:p.z,turns:0,stage:b.type,earned:lift,move:!!(b.held||b.smash)});
    if(!heavy)return;
    this.hitSeries=0;
    if(!lift){
      if(!locked&&e.state!=='skid')this.skid(FLOOR_RULES.closedSlide,FLOOR_RULES.closedSlideTime);
      return;
    }
    this.lesson=null;this.viewMove=null;this.hitSeries=0;
    const gain=(bonus?FLOOR_RULES.perfectLift:FLOOR_RULES.heavy)[this.band()]+(b.high||b.full?1:0);
    const next=RIVALS[this.kind+1];
    if(next&&this.floorNumber+gain>=next.floor){
      if(this.kind===1){
        this.cookerHold=this.freeze=Math.max(.115,this.freeze);
        return;
      }
      this.beginFinish(b,gain);return;
    }
    this.shiftFloor(gain);
    this.rings.length=0;
    if(!this.swap&&!this.flightEnd)this.skid(FLOOR_RULES.slide,FLOOR_RULES.skid,true);
    if(!this.viewMove){this.cut('heavy',{angle:b.facing},FLOOR_RULES.upTime);this.lastCut=this.clock}
  }
  // Commit the climb exactly once, on the last contact. In the meantime
  // the old head, health plate and floor stay together, even on idle input.
  beginFinish(b,gain){
    const e=this.duel.e,p=this.p;
    this.clearMove();this.finisher={age:0,gain,angle:b.facing,last:0,count:0,taps:0,final:false,
      from:{x:p.x,y:p.y,z:p.z}};
    this.freeze=this.slow=0;this.rings.length=0;this.liftView=null;
    this.triggers.attack=this.triggers.dash=-1;this.dashInput=this.pendingAction=null;
    e.open=true;e.openLeft=1.6;e.escapeAt=e.skid=e.glide=null;e.laughOpen=-10;
    e.followPending=e.connected=e.bonus=false;e.kx=e.kz=0;e.atk='blow';
    this.nextState('recover',1.6);
    p.combo=0;p.chainBy=p.hammerUntil=-1;p.vy=0;
  }
  tickFinish(){
    const f=this.finisher,t=f.age=Math.min(1.6,f.age+tick),p=this.p,e=this.duel.e;
    const dx=Math.sin(f.angle),dz=Math.cos(f.angle),sink=e.kneel?1.49:0;
    this.dt=tick;this.runAge+=tick;this.heroTime+=tick;this.time+=tick;
    this.pulse*=Math.exp(-21.3*tick);
    e.age=t;e.openLeft=1.6-t;p.yaw=f.angle;
    e.yaw=turnFace(e.yaw,f.angle,.12);
    const place=(r,y)=>{p.x=e.x+r*dx;p.z=e.z+r*dz;p.y=y};
    if(t<.15-EPS){
      const q=ramp(t,.045,.15);
      p.x=mix(f.from.x,e.x+dx*2.42,q);p.z=mix(f.from.z,e.z+dz*2.42,q);
      p.y=mix(f.from.y,(4.06-sink),q)+.24*Math.sin(PI*q);
      if(p.attack)p.attack.age=p.attack.cfg.contact+q*.35;
      return;
    }
    if(!f.count&&!f.final){p.attack=null;place(2.42,(4.06-sink))}
    const final=t>=1.18-EPS;
    if(!f.final&&(final||t<=1.03+EPS&&t-f.last>=.15-EPS&&(f.taps||t-f.last>=.34-EPS))){
      f.last=t;f.final=final;f.taps=Math.max(0,f.taps-1);
      const type=final?2:f.count%2;
      const cfg=final?{aim:'top',duration:.42,contact:.42}:{aim:'mouth',duration:.15,contact:.06};
      p.attack={type,cfg,rapid:!final,age:0,start:this.heroTime,facing:f.angle,from:f.angle,
        inReach:true,contact:false,landed:false,wasAir:true};
      f.count++;this.attackCount++;this.event('whip',{n:type,inReach:true,open:true},p);
    }
    const b=p.attack;
    if(!b){p.pose='air';p.age=t;return}
    const rel=b.age=Math.min(b.cfg.duration,t-f.last),u=Math.min(1,rel/b.cfg.contact);
    p.pose=['leftFist','rightFist','hammer'][b.type];p.age=rel;
    if(final)place(mix(2.42,.87,ramp(u)),mix((4.06-sink),(5.86-sink),ramp(u))+2.21*Math.sin(PI*u));
    else{
      const pull=rel<.06?1-ramp(u):ramp(rel,.06,.15);
      place(2.07+.35*pull,(4.06-sink)+.065*Math.sin(u*PI));
    }
    if(!b.contact&&rel>=b.cfg.contact-EPS){
      b.contact=b.landed=true;b.x=p.x;b.y=p.y;b.z=p.z;
      this.landed++;e.hurt=e.lastHit=this.time;e.flinch=final?1:.43;e.part=b.cfg.aim;
      this.pulse=final?1:.55;
      this.lastImpact={at:this.clock,stage:b.type,angle:f.angle,rapid:true,lift:final};
      this.event('hit',{strength:final?1:.61,fromX:p.x,fromZ:p.z,turns:0,stage:b.type,earned:final});
    }
    if(final&&t>=1.6-EPS){
      b.cfg=FIGHT_RULES.blows[2];b.age=b.cfg.contact;p.vy=1.2;
      this.finisher=null;this.shiftFloor(f.gain);this.changeTick();
      this.cut('heavy',{angle:f.angle},FLOOR_RULES.upTime);this.lastCut=this.clock;
    }else if(!final&&rel>=.15-EPS){p.attack=null;p.pose='air'}
  }
  wound(nx,nz,source,attackId=this.duel.e.attackId){
    const p=this.p,t=this.heroTime,e=this.duel.e;
    if(t<p.leapUntil-EPS||p.savedAttack===attackId||this.strip||this.visitor||this.clock<this.afterPower||this.action||t<=p.ward)return false;
    if(source!=='blow'&&!FIGHT_RULES[source]?.special&&p.y>.54&&!p.attack)return false;
    this.clearMove();this.shiftFloor(-FLOOR_RULES.damage[this.band()]);
    const shove=this.push(p.x,p.z,nx,nz,1,FIGHT_RULES.player.edge);
    p.hurt=t;p.ward=t+.963;p.kx=(shove.x-p.x)*5.91;p.kz=(shove.z-p.z)*5.91;
    p.attack=null;p.chainBy=-1;this.triggers.attack=-1;
    this.lastDamage=this.clock;this.darkWait=this.clock+2;this.duel.hurts++;this.hitSeries=0;
    e.connected=true;e.escapeAt=null;e.canEscape=true;
    this.shut();this.pulse=.699;this.event('hurt',{atk:source},p);
    if(this.kind)this.tauntAt=this.time;
    this.event('laugh',{form:this.kind});return true;
  }
  flight(b,dt){
    const p=this.p,e=this.duel.e,contact=b.cfg.contact;
    const age=b.age=Math.min(b.cfg.duration,b.age+dt),u=clamp(age/contact,0,1),high=b.type===2;
    const nx=Math.sin(b.facing),nz=Math.cos(b.facing);
    if(!b.contact){
      const w=u*(1.4-.4*u);
      p.yaw=turnFace(b.from,b.facing,ramp(u,0,.64));
      if(b.stone){
        p.y=Math.max(0,b.startY-MOVES.drop*age);
        p.x=b.startX-nx*.34*w;p.z=b.startZ-nz*.34*w;
      }else if(b.inReach){
        const range=this.visitor?1.16:[1.83,2.12,.87][b.type];
        p.x=mix(b.startX,e.x+nx*range,w);p.z=mix(b.startZ,e.z+nz*range,w);
        const height=[1.66,4,5.86][b.type];
        if(b.smash){
          const peak=Math.max(b.startY+.54,7.1);
          p.y=age<.08?mix(b.startY,peak,ramp(age,0,.08)):mix(peak,height,Math.pow((age-.08)/.17,2));
        }else if(b.held)p.y=mix(b.startY,height,ramp(u,.24,1))+.51*Math.sin(PI*u);
        else p.y=this.visitor?0:mix(b.startY,height,w)+(high&&!this.visitor?2.21*Math.sin(PI*Math.pow(u,1.46)):.17*Math.sin(PI*u));
      }else{
        p.x=b.startX-nx*w*FLOOR_RULES.miss;p.z=b.startZ-nz*w*FLOOR_RULES.miss;
        p.y=Math.max(0,b.startY+b.vy*age-12.2*age*age)+(high?1.72:.25)*Math.sin(PI*u);
      }
      edgeOf(p,FIGHT_RULES.player.edge);
      if(age>=contact-EPS)this.connect(b);
    }else{
      const f=ramp(age,contact,b.cfg.duration);
      const dist=b.landed?FLOOR_RULES.bounce*f:0;
      p.x=b.x+nx*dist;p.z=b.z+nz*dist;
      if(high&&b.landed){
        const f=clamp((age-contact)/.35,0,1);
        p.y=Math.max(0,b.y*(1-f*f));p.vy=-2*b.y*f/.35;
        if(f>=1-EPS){
          p.y=p.vy=0;p.landAt=this.heroTime;p.kickLand=p.landAt;
          this.event('touch',{},p);this.event('step',{radius:.53},p);
        }
      }else this.fall(dt);
      if(age>=b.cfg.duration-EPS)p.attack=null;
    }
  }
  fall(dt){
    const p=this.p;if(!p.y&&p.vy<=0)return;
    const gravity=FIGHT_RULES.player.gravity*(this.clock-this.dropAt<FLOOR_RULES.floatTime?FLOOR_RULES.lightGravity:1);
    p.y+=p.vy*dt-.5*gravity*dt*dt;p.vy-=gravity*dt;
    if(p.y<=0){p.y=p.vy=0;p.landAt=this.heroTime;this.event('touch',{},p)}
  }
  heroTick(dt){
    if(this.jumpWait>this.heroTime&&this.heroTime>=this.p.jumpReady-EPS&&this.p.dashLeft<=EPS&&(this.p.y<=.04||this.white())&&!this.airMove){this.jumpWait=-1;this.jump()}
    const t=this.heroTime,p=this.p,e=this.duel.e,cfg=FIGHT_RULES.player,q=this.triggers;
    const hurt=t-p.hurt,may=hurt>.158,x=p.x,z=p.z;
    // Preserve a held direction through the shot. Once the view has settled,
    // take the shortest turn back to camera-forward, at most 5 rad/s.
    if(this.stick&&!this.viewMove&&!this.action&&!this.visitor&&!this.wideShot&&
       this.clock-Math.max(this.homeAt,this.rejoin,this.lastCut)>=.5-EPS){
      const diff=foldAngle((this.screenYaw??this.look)-this.stick.yaw);
      this.stick.yaw=foldAngle(this.stick.yaw+clamp(diff,-5*tick,5*tick));
    }
    const angle=this.stick?.yaw??this.screenYaw??this.look,cy=Math.cos(angle),sy=Math.sin(angle);
    const inputX=this.moveX*cy+this.moveZ*sy,inputZ=-this.moveX*sy+this.moveZ*cy;
    if(!this.action)this.runDodge();
    if(p.attack?.chainNow||p.attack?.contact&&this.waitHits&&p.attack.age>=p.attack.cfg.contact+.038&&!this.lesson)p.attack=null;
    if(!p.attack&&p.dashLeft<=EPS&&may&&!this.airMove&&!this.charging){
      if(this.waitHits&&q.attack<t){this.waitHits--;q.attack=Infinity}
      if(this.lesson?.stage==='hit'&&this.lesson.taps>0&&q.attack<t){this.lesson.taps--;q.attack=t}
      if(q.attack>=t){q.attack=-1;this.startHit()}
    }
    if(p.dashLeft>EPS){
      const a=t-p.dashAt+dt,f=clamp(a/cfg.dashTime,0,1);
      const w=p.deflect>0?(a<p.deflect?.38*ramp(a,0,p.deflect):.38+.62*ramp(a,p.deflect,cfg.dashTime)):ramp(f);
      p.x=p.fromX+cfg.dashLength*p.dx*w;p.z=p.fromZ+cfg.dashLength*p.dz*w;
      p.y=p.fromY+FLOOR_RULES.hop*4*f*(1-f);p.dashLeft=Math.max(0,cfg.dashTime-a);
      if(p.dashLeft<=EPS){p.deflect=0;p.landAt=t;if(!p.fromY)this.event('touch',{},p)}
    }else if(p.attack)this.flight(p.attack,dt);
    else if(this.airMove)this.airStep(dt,inputX,inputZ);
    else{
      this.fall(dt);
      const a=1-Math.exp(-(p.y>0?6.77:17)*dt);
      const pace=this.charging?MOVES.walk:this.runFast?MOVES.sprint:1;
      p.vx=mix(p.vx,cfg.speed*pace*inputX*(may?1:.25),a);p.vz=mix(p.vz,cfg.speed*pace*inputZ*(may?1:.25),a);
      p.x+=(p.vx+p.kx)*dt;p.z+=(p.vz+p.kz)*dt;p.kx*=Math.exp(-dt*6.8);p.kz*=Math.exp(-dt*6.8);
      const face=Math.hypot(inputX,inputZ)>.14?Math.atan2(-inputX,-inputZ):towards(e,p);
      p.yaw=turnFace(p.yaw,face,1-Math.exp(-dt*12.5));
    }
    const sep=spaceFrom(p,e);
    if(sep<1.62&&p.y<1.25&&!p.attack?.inReach){
      const a=sep<.001?this.look:towards(e,p);
      p.x=e.x+Math.sin(a)*1.62;p.z=e.z+Math.cos(a)*1.62;
    }
    edgeOf(p,cfg.edge);const step=Math.hypot(p.x-x,p.z-z);
    if(!p.attack&&p.y<.05&&p.dashLeft<=EPS){
      const stride=this.runFast?1.75:.846,k=Math.floor(p.walk/stride);p.walk+=step;
      if(Math.floor(p.walk/stride)>k&&step>.006)this.event(this.runFast?'runStep':'sole',{},p);
    }
    p.walking=p.walk;
    p.pose=p.attack?['leftFist','rightFist','hammer'][p.attack.type]:p.dashLeft>EPS?'dodge':hurt<.19?'hurt':p.y>.018?'air':t-p.landAt<.167?'land':step>dt*.29?'run':'idle';
    p.age=p.attack?p.attack.age:p.pose==='dodge'?t-p.dashAt:p.pose==='hurt'?hurt:p.pose==='air'?t-p.landAt:p.pose==='land'?t-p.landAt:t;
  }
  signatureTick(e,p,r,t,ended){
    const k=clamp(t/r.dash,0,1);
    let x=e.x,z=e.z,reach=r.hit;
    if(e.atk==='steam'){
      reach=r.range*k+r.half;
    }else if(e.atk==='spin'){
      x=e.x=mix(e.ox,e.tx,k);z=e.z=mix(e.oz,e.tz,k);
    }else{
      const a=e.yaw-PI/2+k*TAU;
      x+=r.range*Math.sin(a);z+=r.range*Math.cos(a);
      if(t+EPS>=(e.beat+1)*.09){e.beat++;this.event('rimTap')}
    }
    const dist=Math.hypot(p.x-x,p.z-z);
    if(!e.hitDone&&dist<=reach&&p.y<3){
      e.hitDone=true;const a=Math.atan2(p.x-x,p.z-z);
      this.wound(Math.sin(a),Math.cos(a),e.atk);
    }
    if(ended){
      this.pulse=.9;this.finishSwing(0);
      if(e.open)this.event('signature',{atk:e.atk,part:'open'});
    }
  }
  enemyTick(dt){
    if(this.swap||this.flightEnd){this.changeTick();return}
    const e=this.duel.e,p=this.p,cfg=FIGHT_RULES.giant;
    const oldX=e.x,oldZ=e.z,t=e.age+=dt;
    const ended=t>=e.duration-EPS,dist=spaceFrom(e,p);
    this.ice=Math.max(0,this.ice-dt);
    if(e.escapeAt!=null&&this.time>=e.escapeAt&&!this.action&&!this.viewMove&&e.state==='walk'){
      this.escape();return;
    }
    if(e.open&&!this.armoured()&&this.lesson?.stage!=='hit'){
      e.openLeft=Math.max(0,e.openLeft-dt);
      if(e.openLeft<=EPS)this.shut();
    }
    if(e.glide){
      const j=e.glide,q=1-Math.pow(1-clamp((j.age+=dt)/j.duration,0,1),2);
      e.x=mix(j.x,j.toX,q);e.z=mix(j.z,j.toZ,q);
      if(q>=1-EPS)e.glide=null;
    }
    if(e.followPending&&(e.state==='slam'||e.state==='recover')){
      if(ended)this.nextAttack(true);
      return;
    }
    if(this.escapeTick(dt))return;
    if(e.state!=='dash'&&!(e.state==='wind'&&e.locked)){
      e.x+=e.kx*dt;e.z+=e.kz*dt;edgeOf(e,cfg.edge);
    }
    e.kx*=Math.exp(-5.17*dt);e.kz*=Math.exp(-5.17*dt);
    const r=FIGHT_RULES[e.atk];
    const walk=(rate,stop)=>{
      e.yaw=turnFace(e.yaw,towards(e,p),1-Math.exp(-dt*9.5));
      const k=Math.max(0,Math.min(dist-stop,rate*dt));
      e.x+=Math.sin(e.yaw)*k;e.z+=Math.cos(e.yaw)*k;edgeOf(e,cfg.edge);
    };
    if(e.state==='skid'){
      const q=1-Math.pow(1-clamp(t/e.duration,0,1),2.2),j=e.skid;
      e.x=mix(j.x,j.toX,q);e.z=mix(j.z,j.toZ,q);
      if(ended){
        e.skid=null;
        if(this.halfPending){
          this.halfPending=false;this.angryNext=true;this.halfAt=this.time;
          this.nextState('gloat',.6);this.event('laugh',{form:this.kind});
        }else this.nextAttack();
      }
    }else if(e.state==='gloat'){
      if(ended)this.nextAttack();
    }else if(e.state==='walk'){
      if(!e.glide&&this.lesson?.stage!=='watch'&&!(this.time-e.standAt<.41))walk(cfg.speed*(1+.22*e.anger),2.97);
      if(ended)this.nextAttack();
    }else if(e.state==='wind'){
      if(e.atk==='steam'&&e.beat<2&&t+EPS>=(e.beat+1)*r.beat){
        e.beat++;this.event('whistle',{n:e.beat});
      }
      if(this.lesson?.slow&&ended){this.lesson.slow=false;this.event('windup')}
      if(e.duration-t>r.lock){
        if(dist>4.21)walk(cfg.speed*.67,3.25);
        this.aim();
      }else if(!e.locked){
        e.locked=true;this.aim();e.ox=e.x;e.oz=e.z;
      }
      if(ended){
        if(e.atk==='stomp'){
          this.finishSwing(r.hold);
          this.rings.push({owner:e.attackId,age:0,x:e.ax,z:e.az,r:0,prev:0,hit:false});
          this.duel.lastSlam=this.time;this.event('slam',{x:e.ax,z:e.az,radius:1.652,stomp:true});
          this.pulse=.75;
        }else{
          this.nextState('dash',r.dash);
          if(r.special){e.beat=0;this.event('signature',{atk:e.atk,part:'strike'})}
          else if(e.atk==='blow')this.event('dash',{toX:e.tx,toZ:e.tz,duration:e.duration});
          else this.event('swipe');
        }
      }
    }else if(e.state==='dash'&&r.special){
      this.signatureTick(e,p,r,t,ended);
    }else if(e.state==='dash'&&e.atk==='blow'){
      const a=1-Math.pow(1-clamp(t/r.dash,0,1),1.49);
      e.x=mix(e.ox,e.tx,a);e.z=mix(e.oz,e.tz,a);
      if(ended){
        e.hitDone=true;e.ambush=false;this.ice=0;this.duel.lastSlam=this.time;this.pulse=.942;
        this.event('slam',{x:e.ax,z:e.az,hurts:false});
        const d=Math.hypot(p.x-e.ax,p.z-e.az);
        const side=toLocal(p,e,e.yaw);
        const throughFist=p.attack?.inReach&&Math.abs(side.x)<r.half+.28&&side.z>-.1&&side.z<cfg.reach+.73;
        if(!e.forceMiss&&(d<cfg.radius+.364||throughFist))this.wound(Math.sin(e.yaw),Math.cos(e.yaw),'blow');
        this.finishSwing(r.hold);
      }
    }else if(e.state==='dash'){
      const a=(clamp(t/.46,0,1)-.5)*PI,u=toLocal(p,e,e.yaw),b=Math.atan2(u.x,u.z);
      if(!e.hitDone&&Math.abs(foldAngle(b-a))<.295&&dist<=r.range+r.half&&dist>=1.22){
        e.hitDone=true;
        this.wound(Math.cos(e.yaw+a),-Math.sin(e.yaw+a),'sweep');
      }
      if(ended)this.finishSwing(0);
    }else if(e.state==='slam'&&ended)this.nextState('recover',Math.max(r.rest,e.openLeft));
    else if(e.state==='recover'&&ended&&!e.open){
      if(e.connected&&!this.kind)this.laughAt=this.runAge;
      this.nextState('walk',this.restTime());
    }
    const prev=Math.floor(e.walk/1.58);e.walk+=Math.hypot(e.x-oldX,e.z-oldZ);
    if(Math.floor(e.walk/1.58)>prev&&e.state!=='dash'&&e.state!=='skid'){this.stepAt=this.time;this.event('foot')}
    for(const q of this.rings){
      q.age+=dt;q.prev=q.r;q.r=q.age*FIGHT_RULES.stomp.speed;
      const gap=Math.hypot(p.x-q.x,p.z-q.z);
      if(!q.hit&&q.owner===e.attackId&&q.prev<=gap+.51&&q.r>=gap-.51){
         q.hit=true;const a=Math.atan2(p.x-q.x,p.z-q.z);
         this.wound(Math.sin(a),Math.cos(a),'stomp',q.owner);
      }
    }
    if(this.rings[0]?.r>FIGHT_RULES.stomp.range)this.rings.shift();
  }
  faceTick(){
    const a=towards(this.duel.e,this.p),delta=foldAngle(a-this.look),age=this.clock-this.aimed;
    if(!this.autoLook&&age>=FLOOR_RULES.returnDelay&&(this.outOfFrame||Math.abs(delta)>(this.manualLimit??.61))){
      this.returning={at:this.clock,yaw:this.look,pitch:this.elevation};this.autoLook=true;
    }
    if(this.returning){
      const r=this.returning,q=ramp((this.clock-r.at)/.5);
      this.look=foldAngle(r.yaw+q*foldAngle(a-r.yaw));this.elevation=r.pitch*(1-q);
      if(q>=1-EPS)this.returning=null;
    }else if(this.autoLook){
      const rate=FLOOR_RULES.maxTurn*tick;
      this.look=foldAngle(this.look+clamp(delta*(1-Math.exp(-tick/FLOOR_RULES.follow)),-rate,rate));
      this.elevation*=Math.exp(-tick*5.5);
    }
    const cut=this.viewMove;
    if(cut&&(this.clock-cut.start>=cut.duration-EPS||cut.name==='heavy'&&this.white())){
      this.look=a;this.elevation=0;this.autoLook=true;this.viewMove=null;this.homeAt=this.clock;
    }
  }
  step(){
    this.reelTime+=tick;
    if(this.phase==='play'&&!this.seeingBittu)this.holdTick();
    for(let k=0;k<this.voices.length;){
      const q=this.voices[k];
      if(q.at>this.reelTime+EPS){k++;continue}
      this.voices.splice(k,1);this.event('voice',{take:q.name});
    }
    if(this.seeingBittu){
      this.dt=0;this.triggers.attack=this.triggers.dash=-1;this.dashInput=null;return;
    }
    if(this.strip){
      const f=this.strip,r=FLOOR_RULES;f.age+=tick;
      if(!f.exit&&f.age>=r.stripIn+r.stripHold){f.exit=true;this.event('faceOut')}
      if(f.age>=r.stripIn+r.stripHold+r.stripOut){
        this.strip=null;
        if(this.stripQueue.length)this.faceStrip(this.stripQueue.shift());
      }
      this.stripSteps+=r.stripRate;
      if(this.stripSteps<1-EPS)return;
      this.stripSteps-=1;
    }
    const d=this.duel;
    this.clock+=tick;d.elapsed+=tick;this.phaseAge+=tick;
    if(this.wideShot||this.visitor||this.viewMove||this.action)this.homeAt=this.clock;
    if(this.farRetry>0){
      this.farRetry=Math.max(0,this.farRetry-tick);
      if(this.farRetry<EPS){this.farRetry=0;this.welcomeGiant()}
      return;
    }
    if(this.cookerHold>0){
      this.dt=0;this.cookerHold-=tick;this.freeze=Math.max(0,this.cookerHold);
      if(this.cookerHold<EPS)this.meetLucky();
      return;
    }
    if(this.finisher){this.tickFinish();return}
    if(this.entrance()||!this.tickYard())return;
    if(this.action)this.runDodge();
    if(this.visitor){
      if(this.action){this.visitor.age+=tick;this.visitor.time+=tick;this.blinkGuest();this.powerTick()}
      else this.guestTick();
      return;
    }
    if(this.action){this.powerTick();if(this.swap||this.flightEnd)this.changeTick();return}
    if(this.freeze>EPS){this.freeze=Math.max(0,this.freeze-tick);this.dt=0;return}
    this.faceTick();
    const cut=this.viewMove,rate=cut?.name==='slip'?FLOOR_RULES.slow:1;
    const v=cut&&typeof ShotClock!=='undefined'?ShotClock.speed(cut,this.clock):null;
    const teaching=!!this.lesson?.slow;
    const hang=this.airMove?.kind==='high'&&this.airMove.age>=.62&&this.airMove.age<=1.06;
    const dt=this.dt=tick*(hang?.35:teaching?FLOOR_RULES.lessonSpeed:(v?.world??rate)),ht=tick*(teaching?FLOOR_RULES.lessonSpeed:(v?.hero??(cut?.name==='slip'?.45:rate)));
    this.slow=cut?.name==='slip'?Math.max(0,cut.duration-this.clock+cut.start):0;
    if(teaching){this.lesson.wait+=tick;this.slow=Math.max(0,FLOOR_RULES.lessonMax-this.lesson.wait)}
    this.time+=dt;this.heroTime+=ht;d.live+=tick;d.focusAge+=tick;
    this.total+=tick;this.levelTime+=tick;this.pulse*=Math.exp(-21.3*dt);
    this.heroTick(ht);
    if(this.freeze<=EPS)this.enemyTick(dt);
  }
  advance(seconds=0){
    if(!Number.isFinite(seconds)||seconds<0)return this.state();
    this.manual=true;this.fraction+=seconds;
    const count=Math.floor((this.fraction+1e-10)/tick);
    this.fraction-=count*tick;
    for(let i=0;i<count;i++)this.step();
    this.paint?.();return this.state();
  }
  state(){
    const e=this.duel.e,p=this.p;
    return {phase:this.phase,finisher:this.finisher?.age??null,roofReady:this.roofReady,punchAge:this.punchAge,endTime:this.endTime,rival:RIVALS[this.kind].name,peakFloor:this.peakFloor,changing:!!this.swap,strip:this.strip?.name??null,visitor:this.visitor?.stage??null,cue:this.cue(),lesson:this.lesson?.stage||null,floor:this.floorNumber,climb:this.climb,lift:this.lift,dark:this.dark,darkTime:this.darkClock,darkFloor:this.darkFloor,wallFall:this.wallFall,torn:this.torn,best:this.bestFloor,action:this.action?.id||null,actionTime:this.action?.age??0,powerHits:this.action?.hits??0,
      stormMeter:this.stormMeter,move:this.airMove?.kind||this.p.attack?.smash&&'smash'||this.charging&&'wind'||this.runFast&&'run'||null,
      powers:Object.fromEntries(POWER_IDS.map(id=>[id,{...this.abilities[id],left:id==='storm'?1-this.stormMeter:Math.max(0,this.abilities[id].availableAt-this.fistFloors)}])),
      immune:!!this.strip||!!this.visitor||!!this.action||this.afterPower>this.clock,ice:this.ice,time:this.runAge,fps:this.fps,x:p.x,y:p.y,z:p.z,pose:p.pose,
      fistFloors:this.fistFloors,enemy:{attackId:e.attackId,rowIndex:e.rowIndex,rowSize:e.rowSize,open:e.open,openFor:e.openLeft,bonus:e.bonus,protected:this.armoured(),x:e.x,z:e.z,attack:e.atk,state:e.state,age:e.age,duration:e.duration,target:[e.ax,e.az]},
      combo:p.combo,shots:this.attackCount,hits:this.landed,hurt:this.duel.hurts,freeze:this.freeze,
      savedAttack:p.savedAttack,dodgeQueued:this.triggers.dash>=0,
      dodge:Math.max(0,p.dashReady-this.heroTime),perfect:this.stats.perfect,slow:this.slow,yaw:this.look,
      move:this.viewMove?.name??null,contact:p.attack?.landed?p.attack.cfg.aim:null};
  }
}

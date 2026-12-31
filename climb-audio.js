"use strict";
const CLIMB_TIMES={"tap":[0.25,0.1],"rope_swing_1":[0.6,0.4031],"rope_swing_2":[1.2531,0.3515],"rope_swing_3":[1.8545,0.4743],"rope_crack_1":[2.5789,0.45],"rope_crack_2":[3.2789,0.48],"rope_strain":[4.0089,0.82],"hit_light_1":[5.0789,0.36],"hit_light_2":[5.6889,0.36],"hit_light_3":[6.2989,0.36],"hit_light_4":[6.9089,0.36],"hit_heavy_1":[7.5189,1.2],"hit_heavy_2":[8.9689,1.2],"hit_heavy_3":[10.4189,1.2],"pot_break_big":[11.8689,2],"step_stone_1":[14.1189,0.27],"step_stone_2":[14.6389,0.27],"step_stone_3":[15.1589,0.27],"step_stone_4":[15.6789,0.27],"slide_stone":[16.1989,0.62],"dash_1":[17.0689,0.3191],"dash_2":[17.638,0.3095],"land":[18.1975,0.55],"giant_step_1":[18.9975,1.02],"giant_step_2":[20.2675,1.02],"giant_swing":[21.5375,0.6715],"giant_slam_1":[22.459,1.82],"giant_slam_2":[24.529,1.82],"stomp_ring":[26.599,1.52],"stone_break_1":[28.369,0.95],"stone_break_2":[29.569,0.95],"rubble_fall":[30.769,2.02],"time_stop":[33.039,0.8],"heartbeat_loop":[34.149,2.23],"time_go":[36.689,0.82],"storm_loop":[37.819,4],"storm_hit_all":[42.129,1.62],"onion_1":[43.999,0.26],"onion_2":[44.509,0.26],"onion_3":[45.019,0.26],"steel_1":[45.529,0.82],"steel_2":[46.599,0.82],"steel_3":[47.669,0.82],"yard_tears_loose":[48.739,2.9999],"lift_loop":[52.0489,6],"floor_pass_1":[58.3589,0.909],"floor_pass_2":[59.5178,0.9141],"drop":[60.6819,1.02],"night_loop":[62.0119,8],"wind_high_loop":[70.3819,6],"gum_pop_1":[76.6919,0.2],"gum_pop_2":[77.1419,0.22],"breath_heavy":[77.6119,2.288],"gasp":[80.1499,0.5]};
const CLIMB_KIT={
  whip:[['rope_swing',-12,0,.06]],light:[['hit_light',-2,0,.05],['rope_crack',-13,0,.05]],
  heavy:[['hit_heavy',0,0,.03],['rope_crack',-9,0,.03],['steel',-9,180,.03]],
  windup:[['giant_swing',-8,0,.03]],foot:[['giant_step',-10,0,.04]],
  slam:[['giant_slam',0,0,.03],['stomp_ring',-7,60,.03],['stone_break',-5,0,.05],['rubble_fall',-13,200,.05]],
  crack:[['stone_break',-5,0,.05],['rubble_fall',-13,200,.05]],
  jumpOff:[['slide_stone',-14]],jumpLand:[['land',-9]],wallStep:[['step_stone',-12]],runStep:[['step_stone',-20]],
  sole:[['step_stone',-15,0,.05]],touch:[['land',-9,0,.05]],flick:[['slide_stone',-14,0,.05]],
  close:[['dash',-10,0,.04]],hurt:[['hit_heavy',-7,0,.03],['gasp',-4,60,.05]],
  plough:[['slide_stone',-7,0,.05]],mark:[['rope_strain',-13,0,.04]],pass:[['floor_pass',-12,0,.06]],
  drop:[['drop',-4]],again:[['tap',-16,0,.03]],strain:[['rope_strain',-10,0,.04]],
  flash:[['dash',-14],['hit_light',-14]],stop:[['time_stop',-3]],storm:[['storm_hit_all',0]],
  go:[['time_go',-3],...Array.from({length:4},(_,i)=>['hit_light',-6,i*40,.04]),['hit_heavy',0,160,.03]],
  burst:[['pot_break_big',0]],pop:[['gum_pop',-8]]
};
const dbGain=db=>10**(db/20);
async function climbFiles(){
  const local=location.protocol==='file:';
  if(local)await new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='art/sound/climb/local.js';script.onload=resolve;script.onerror=reject;document.head.append(script);
  });
  const files=['kit','s1_pulse','s2_fight','s3_last','riser','brother','win','lose'];
  const get=async key=>{
    if(local){const bytes=atob(window.climbRecordings[key]);return Uint8Array.from(bytes,c=>c.charCodeAt(0)).buffer}
    const response=await fetch('art/sound/climb/'+key);
    if(!response.ok)throw Error(key);return response.arrayBuffer();
  };
  const kit=files.map(name=>[name,get(name+'.mp3')]);
  if(local)delete window.climbRecordings;
  return Object.fromEntries(kit);
}
class ClimbSound{
  constructor(){
    this.ac=null;this.unlocked=false;this.assets={};this.last={};this.loops={};this.oneShots=new Set();
    this.files=climbFiles();this.sync=0;this.bank={};
    for(const name of Object.keys(CLIMB_TIMES))(this.bank[name.replace(/_\d+$/,'')]??=[]).push(name);
  }
  // Load after the poster. The same local recording works over file: and HTTP.
  async loadRivals(){
    const script=document.createElement('script');
    script.src='art/sound/climb/giants.js';
    await new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=reject;document.head.append(script)});
    const {mp3,cues}=window.climbGiantRecordings;
    delete window.climbGiantRecordings;script.remove();
    this.assets.rivals=await this.ac.decodeAudioData(Uint8Array.from(atob(mp3),c=>c.charCodeAt(0)).buffer);
    this.rivalTimes=cues;
  }
  unlock(silent=false,existing=null){
    if(this.ac){this.ac.resume().catch(()=>{});return}
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    const a=this.ac=existing||new C({latencyHint:'interactive'});this.unlocked=true;a.resume().catch(()=>{});
    const limiter=a.createDynamicsCompressor();
    limiter.threshold.value=-2;limiter.ratio.value=12;limiter.attack.value=.0018;limiter.release.value=.092;limiter.knee.value=1;
    const master=this.master=a.createGain();master.gain.value=silent?0:.84;
    // One final output switch. Scheduled fades, voice ducking and the
    // film-to-game handoff can never bypass the player's mute.
    const output=this.output=a.createGain();output.gain.value=window.yardEntry.muted?0:1;
    limiter.connect(master);master.connect(output);output.connect(a.destination);this.limiter=limiter;
    window.addEventListener('yard-sound',()=>this.fade(output,window.yardEntry.muted?0:1,.015));
    const bus=(volume=1,to=limiter)=>{const n=a.createGain();n.gain.value=volume;n.connect(to);return n};
    this.bus=bus;this.air=bus();this.guestGain=bus();
    this.wordGain=bus(1,this.guestGain);this.cutGain=bus(1,this.wordGain);
    this.duck=bus(1,this.cutGain);this.wind=bus(1,this.duck);this.score=bus(.8,this.duck);
    this.foley=bus(1,this.guestGain);this.focus=bus(1,this.guestGain);this.beds=bus(1,this.guestGain);this.cues=bus(.8,this.cutGain);this.laugh=bus(1,this.foley);
    this.voices=new FightVoices(this);
    this.fire={};
    for(const [key,encoded] of Object.entries(MOVE_FIRE)){
      a.decodeAudioData(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)).buffer).then(x=>this.fire[key]=x).catch(e=>console.warn(key,e));
    }
    this.loadRivals().catch(err=>console.warn('Local giant effects unavailable',err));
    this.files.then(async files=>{
      const decode=async name=>{
        let data;
        try{data=await a.decodeAudioData(await files[name])}
        catch(err){
          if(name!=='kit'||location.protocol==='file:')throw err;
          data=await a.decodeAudioData(await (await fetch('art/sound/climb/kit.m4a')).arrayBuffer());
        }
        this.assets[name]=data;
      };
      const kit=decode('kit').then(()=>{
        if(!this.ending)this.startBeds();
        if(this.pending&&a.currentTime-this.pending.at<.37)this.sample(this.pending.ev,this.pending.g);
        this.pending=null;
      });
      const drums=Promise.all(['s1_pulse','s2_fight','s3_last'].map(decode)).then(()=>this.startDrums());
      await Promise.all([kit,drums,...['win','lose','brother','riser'].map(decode)]);
    }).catch(err=>console.warn('Local recording unavailable',err));
  }
  joinYard(){
    if(!this.ac)return;
    if(this.ac.state!=='running')this.ac.resume().catch(()=>{});
    this.fade(this.master,.84,.055);
  }
  fade(node,value,duration=.03,at=this.ac.currentTime){
    if(!node)return;
    const v=node.gain,now=this.ac.currentTime;
    at=Math.max(now,at);
    // A ramp needs an explicit start, even after a long hold. Keep the
    // scheduled segments that still matter when another cue interrupts one.
    const plan=node.fadePlan??=[];
    while(plan.length&&plan[0].start+plan[0].length<now)plan.shift();
    while(plan.length&&plan[plan.length-1].start>=at)plan.pop();
    const prev=plan[plan.length-1];
    let from=v.value;
    const crossing=prev&&at<=prev.start+prev.length;
    if(prev){
      const fraction=prev.length?Math.min(1,(at-prev.start)/prev.length):1;
      from=prev.from+(prev.to-prev.from)*fraction;
    }
    if(v.cancelAndHoldAtTime)v.cancelAndHoldAtTime(at);
    else{
      v.cancelScheduledValues(at);
      if(crossing&&at>now)v.linearRampToValueAtTime(from,at);
    }
    if(crossing){prev.to=from;prev.length=at-prev.start}
    v.setValueAtTime(from,at);
    v.linearRampToValueAtTime(value,at+duration);
    plan.push({from,to:value,start:at,length:duration});
  }
  startDrums(){
    const a=this.ac;this.origin=a.currentTime+.025;
    this.stems=[];
    this.layers=['s1_pulse','s2_fight','s3_last'].map(name=>{
      const stem=this.bus(1,this.score);this.stems.push(stem);
      const s=a.createBufferSource(),amp=this.bus(0,stem);
      s.buffer=this.assets[name];s.loop=true;s.loopEnd=Math.min(s.buffer.duration,14.5454545);
      s.connect(amp);s.start(this.origin);return amp;
    });
    if(!this.ending)this.music('yard');
  }
  music(which){
    if(!this.layers||which===this.mode)return;
    const a=this.ac,t=a.currentTime,bar=1.81818181818;
    let next=this.origin+Math.max(0,Math.ceil((t-this.origin)/bar))*bar;
    if(this.riser&&which!=='last'){this.riser.stop(t);this.riser=null}
    if(which==='last'){
      if(next-t<2)next+=bar*Math.ceil((2-(next-t))/bar);
      this.riser=this.cue('riser',next-2,1.8);
    }
    if(which==='end'||which==='won'||which==='retry')next=t;
    const changes={yard:[[1,1.5],[0,.1],[0,.1]],fight:[[0,1.2],[1,.15],[0,.15]],
      last:[[1,.15],[1,.15],[1,.05]],retry:[[0,.25],[1,.15],[0,.15]]}[which];
    this.layers.forEach((bus,i)=>{
      const [v,d]=changes?changes[i]:[0,which==='won'?.06:.03];
      this.fade(bus,v,d,next);
    });
    this.mode=which;
  }
  cue(name,when=this.ac.currentTime,life=0){
    if(!this.assets[name])return;
    const src=this.ac.createBufferSource();src.buffer=this.assets[name];src.connect(this.cues);
    src.start(when);if(life)src.stop(when+life);this.track(src);return src;
  }
  track(src){
    this.oneShots.add(src);src.onended=()=>{this.oneShots.delete(src);src.disconnect()};
  }
  play(name,gain,rate,delay=0,loop=false,bus=this.foley,skip=0){
    const a=this.ac,bin=this.bank[name]||[name];if(!a||!this.assets.kit)return;
    let n=Math.floor(Math.random()*bin.length);
    if(n===this.last[name]&&bin.length>1)n=(n+1+Math.floor(Math.random()*(bin.length-1)))%bin.length;
    const rival=this.rivalTimes?.[name];
    this.last[name]=n;const region=rival||CLIMB_TIMES[bin[n]];if(!region)return;
    const [start,len]=region,s=a.createBufferSource(),vol=this.bus(gain,bus);
    s.buffer=rival?this.assets.rivals:this.assets.kit;s.playbackRate.value=rate;s.connect(vol);
    const t=a.currentTime+Math.max(0,delay);
    if(loop){
      s.loop=true;s.loopStart=start;s.loopEnd=start+len;s.start(t,start);this.loops[name]=vol;
    }else{
      const off=Math.min(skip,len-.003),span=(len-off)/rate;
      vol.gain.setValueAtTime(gain,t+Math.max(0,span-.009));vol.gain.linearRampToValueAtTime(0,t+span);
      s.start(t,start+off,len-off);this.track(s);
    }
    return s;
  }
  startBeds(){
    if(this.loops.night_loop)return;
    this.play('night_loop',dbGain(-28),1,0,true,this.beds);
    this.play('wind_high_loop',dbGain(-26),1,0,true,this.wind);
    this.play('lift_loop',0,1,0,true,this.beds);
  }
  flame(key,db,wait=0){
    const clip=this.fire[key];if(!clip)return;
    const s=this.ac.createBufferSource();s.buffer=clip;s.connect(this.bus(dbGain(db),this.foley));
    s.start(this.ac.currentTime+wait);this.track(s);
  }
  heavyIn(seconds){
    const a=this.ac,now=a.currentTime,impact=now+seconds,depth=dbGain(-18);
    for(const bus of [this.duck,this.foley])this.fade(bus,depth,.03,Math.max(now,impact-.09));
    this.fade(this.duck,1,.4,impact);
    this.fade(this.foley,1,.002,impact+.004);
    this.hushAt=impact;
  }
  quiet(level,seconds=.015,at=this.ac.currentTime){
    for(const node of [this.foley,this.beds,this.wind,this.score,this.cues])
      this.fade(node,level*((node===this.score||node===this.cues) ? .8 : 1),seconds,at);
  }
  hushLoop(){
    if(this.focusSource){
      const s=this.focusSource;
      this.fade(this.loops[this.loopName],0,.012);
      s.stop(this.ac.currentTime+.02);s.onended=()=>s.disconnect();this.focusSource=null;
    }
  }
  powerCue(ev,g){
    const t=this.ac.currentTime,id=ev.kind;
    const focus=(k,db,pitch=1,delay=0)=>this.play(k,dbGain(db),pitch,delay,false,this.focus);
    if(id==='powerEnd'||id==='again'||id==='win'||id==='loss'){
      this.hushLoop();this.quiet(1,ev.cancel?.03:.12);
      this.fade(this.focus,id==='loss'||id==='win'?0:1,.012);
      for(const stem of this.stems||[])this.fade(stem,1,.12);
      this.spell=null;return id==='powerEnd';
    }
    if(id==='vanish'){this.play('dash',dbGain(-11),.77);return true}
    if(id==='ambush'){this.play('rope_strain',dbGain(-16),1.23);return true}
    if(id==='flashOn'){
      this.spell='flash';this.fade(this.score,.4,.03);this.fade(this.duck,1,.03);
      focus('rope_swing',-13,1.1);return true;
    }
    if(id==='flashHit'){
      const gain=-14+Math.min(8,(ev.n-1)*2),rate=1+.03*(ev.n-1);
      this.play('dash',dbGain(gain),rate);this.play('hit_light',dbGain(gain),rate);
      if(ev.final)this.quiet(0,.012,t+Math.max(.012,1-(g.action?.age||.85)-.132));
      return true;
    }
    if(id==='flashLast'){
      focus('hit_heavy',0);this.quiet(0,.009);return true;
    }
    if(id==='stopOn'){
      this.spell='stop';this.quiet(0,.04);this.fade(this.duck,1,.04);
      focus('time_stop',-3);
      this.loopName='heartbeat_loop';this.focusSource=this.play(this.loopName,dbGain(-9),1,.62,true,this.focus);
      focus('breath_heavy',-20,1,.72);return true;
    }
    if(this.spell==='stop'){
      if(id==='go'){this.hushLoop();this.quiet(1,.01);this.spell=null;return false}
      if(id==='sole')focus('step_stone',-20);
      return true;
    }
    if(id==='stormOn'){
      this.spell='storm';this.loopName='storm_loop';
      this.focusSource=this.play(this.loopName,dbGain(-24),1,0,true,this.focus);
      this.fade(this.loops.storm_loop,dbGain(-8),1.3);
      if(this.stems){this.fade(this.stems[1],.6,.20);this.fade(this.stems[2],0,.20)}
      return true;
    }
    if(id==='stormRelease'){
      this.hushLoop();this.quiet(0,.009);
      for(let i=0;i<8;i++)focus(i%3?'onion':'steel',-23+i,1+i*.027,.15+i*.026);
      return true;
    }
    if(id==='stormImpact'){
      focus('storm_hit_all',0);this.quiet(1,.35);return true;
    }
    if(this.spell&&ev.byPower)return true;
    return false;
  }
  rivalCue(ev){
    const sound=(name,db,rate=1,wait=0)=>this.play(name,dbGain(db),rate,wait);
    switch(ev.kind){
      case 'whistle':sound('cooker_whistle',-6,[1,1.04,1.1][ev.n]);break;
      case 'rimTap':sound('tap',-14);break;
      case 'signature':
        if(ev.part==='warn'){
          if(ev.atk==='steam')sound('cooker_whistle',-6);
          if(ev.atk==='spin')sound('rope_strain',-10);
          if(ev.atk==='roll')sound('umbrella_shut',-6);
        }else if(ev.part==='strike'){
          if(ev.atk==='steam'){sound('cooker_steam',-9);sound('giant_slam',-8)}
          if(ev.atk==='spin'){sound('top_spin',-6);sound('giant_swing',-8)}
          if(ev.atk==='roll')sound('tap',-14);
        }else if(ev.part==='open'){
          if(ev.atk==='spin')sound('top_wobble',-9);
          if(ev.atk==='roll')sound('umbrella_open',0);
        }
        break;
      case 'headBreak':
        if(ev.from===0)sound('pot_break_big',-5);
        if(ev.from===1){sound('steel',-9);sound('lid_coin',-8,1,.70)}
        if(ev.from===2){sound('top_spin',-6,1.1);sound('top_wobble',-9,1,.52)}
        if(ev.from===3)sound('umbrella_open',0);
        break;
      case 'headLand':
        if(ev.form===1)sound('steel',-12);
        if(ev.form===2)sound('tap',-11,.78);
        if(ev.form===3)sound('umbrella_shut',-10);
        break;
      case 'laugh':
        if(!ev.form)return false;
        if(ev.form===1)for(let i=1;i<=4;i++)sound('steel',-12,1,.2*i);
        if(ev.form===2)sound('rope_swing',-10);
        if(ev.form===3)sound('umbrella_flaps',-6);
        break;
      default:return false;
    }
    return true;
  }
  summitCue(ev,g){
    const id=ev.kind,t=this.ac.currentTime;
    if(id==='again'){
      this.summit=false;this.fade(this.focus,1,.04);
      this.fade(this.air,1,.035);this.fade(this.voices.source,1,.04);
      return false;
    }
    if(id==='summit'){
      this.summit=this.ending=true;this.voices.reset();this.hushLoop();this.spell=null;
      this.music('end');this.fade(this.beds,0,.06);this.fade(this.wind,0,.06);
      this.fade(this.score,0,.06);this.fade(this.cues,0,.05);
      this.fade(this.voices.source,0,.035);this.fade(this.focus,0,.12);
      return true;
    }
    if(!this.summit&&id!=='roofLand')return false;
    this.summit=this.ending=true;
    switch(id){
      case 'headBreak':this.rivalCue(ev);break;
      case 'roofLand':
        this.fade(this.guestGain,0,.028);
        this.play('land',dbGain(-6),.89,0,false,this.air);break;
      case 'lastWindup':
        this.fade(this.air,.1,.01);this.fade(this.air,1,.85,t+.01);
        this.play('storm_loop',dbGain(6),1.1,0,false,this.air,.25)?.stop(t+.95);break;
      case 'lastCatch':
        this.fade(this.air,1,.001);
        this.play('hit_heavy',dbGain(-1),.8,0,false,this.air)?.stop(t+.2);
        this.fade(this.air,0,.04,t+.15);break;
      case 'lastQuiet':this.fade(this.air,0,.003);break;
      case 'lastWind':
        this.fade(this.air,1,.05);
        this.play('wind_high_loop',dbGain(-4),1.04,0,false,this.air,.5)?.stop(t+1);
        this.fade(this.air,0,.06,t+.94);break;
      case 'lastSole':
        this.fade(this.voices.source,1,.008);
        this.play('slide_stone',dbGain(-9),1,0,false,this.voices.source);break;
      case 'lastBlack':
        this.fade(this.air,0,.01);this.fade(this.voices.source,0,.023);break;
      case 'voice':
        if(ev.take==='again'||ev.take==='oh'){
          this.fade(this.voices.source,1,.006);this.voices.event(ev,g)
        }
        break;
    }
    return true;
  }
  sample(ev,g){
    if(this.summitCue(ev,g))return;
    if(this.voices.event(ev,g)||this.powerCue(ev,g))return;
    const a=this.ac,when=a.currentTime;
    if(ev.kind==='again'){
      this.ending=false;this.mode='';this.music('retry');
      for(const s of this.oneShots)s.stop();this.startBeds();
      for(const n of [this.beds,this.wind,this.foley,this.duck])this.fade(n,1,.08);
      this.fade(this.loops.lift_loop,dbGain(-20),.3);
    }
    if(this.ending||this.rivalCue(ev))return;
    if(ev.kind==='loss'||ev.kind==='win'){
      this.ending=true;
      const end=ev.kind==='win',d=end?.06:.03;
      this.music(end?'won':'end');this.fade(this.foley,0,d);this.fade(this.beds,0,d);this.fade(this.wind,0,d);
      this.cue(end?'win':'lose',when+d);return;
    }
    if(ev.kind==='windFist'){
      const track=this.bus(dbGain(-28),this.foley);
      this.play('rope_strain',1,1,0,false,track);this.fade(track,dbGain(-12),.49);
      this.drawSound=track;return;
    }
    if(ev.kind==='slam'&&ev.byAman)return;
    if(ev.kind==='whip'&&ev.n===2){
      if(this.drawSound){this.fade(this.drawSound,0,.038);this.drawSound=null}
      const wait=Math.max(.094,(ev.contact??FLOOR_RULES.contact[2])-(g.clock-ev.clock));
      this.heavyIn(wait);
      if(!g.torn&&ev.inReach&&ev.open){
        this.fade(this.laugh,0,.012,when+wait-.09);
        this.play('yard_tears_loose',1,1,0,false,this.foley,1.79-wait-.09);
      }
    }
    if(ev.kind==='tear'){
      this.fade(this.loops.lift_loop,dbGain(-20),.18);
    }
    if(ev.kind==='drop'){
      this.fade(this.wind,0,.017);this.fade(this.wind,1,.34,when+.42);
    }
    const stone=ev.kind==='stoneHit'&&ev.stone;
    if(ev.kind==='stoneHit'&&!stone)return;
    if(stone||ev.kind==='hit'&&ev.stage===2||ev.kind==='tok'){
      this.flame('fire_stroke',-8);
      if(g.kind===1&&!stone){
        this.flame('fire_burst',-7);this.flame('fire_catch',-7,.046);this.flame('ember_crackle',-20,.16);
        this.play('cooker_steam',dbGain(-9),1,.025);
      }
      if(stone||ev.move){
        this.fade(this.foley,1,.001);this.hushAt=0;
        this.play('hit_heavy',1,1);this.play('stone_break',dbGain(-5),1);this.play('rubble_fall',dbGain(-13),1,.2);
        return;
      }
    }
    if(ev.kind==='tok'){
      // A short, damped pot tap has no victory crack or music duck.
      const tap=this.play('hit_light',dbGain(-12),.68);
      const clay=this.play('steel',dbGain(-20),.61);
      if(tap)tap.stop(when+.143);
      if(clay)clay.stop(when+.095);return;
    }
    if(ev.kind==='laugh'){
      const wait=Math.max(.45,ev.wait||0);
      this.fade(this.laugh,1,.008);
      this.play('steel',.29,.65,wait,false,this.laugh);
      this.play('steel',.21,.74,wait+.145,false,this.laugh);
      this.play('steel',.21,.67,wait+.293,false,this.laugh);return;
    }
    const name=ev.kind==='hit'?(ev.stage===2?'heavy':'light'):ev.kind==='dash'&&ev.plough?'plough':ev.kind;
    if(name==='mark'&&['steam','spin','roll'].includes(ev.atk))return;
    if(name==='hurt'||name==='heavy'){
      if(name==='hurt'&&this.hushAt>when)this.fade(this.duck,1,.12);
      this.fade(this.foley,1,.001);this.hushAt=0;
    }
    if(!this.assets.kit){
      if(name==='whip'||name==='light'||name==='heavy')this.pending={ev,g,at:when};
      return;
    }
    const row=CLIMB_KIT[name];if(!row)return;
    for(const [id,db,ms=0,spread=0] of row){
      const pitch=spread?1+(Math.random()<.5?-1:1)*(.03+Math.random()*Math.max(0,spread-.03)):1;
      playKit(id,dbGain(db),pitch,Math.max(0,(ev.wait||0)+ms/1000));
    }
  }
  courtyard(g){
    if(!this.ac)return;
    const d=g.duel;
    if(this.fight!==d){this.sync=0;this.fight=d}
    for(const e of d.events)if(e.seq>this.sync){
      this.sync=e.seq;if(g.clock-e.clock<.24)this.sample(e,g);
    }
    this.voices.live(g);
    if(g.phase==='play'&&!this.ending&&this.layers){
      if(g.darkNear)this.music('last');
      else if(this.mode==='last'&&g.floorNumber-g.darkFloor>4)this.music('fight');
      else if(g.attackCount&&this.mode==='yard')this.music('fight');
    }
  }
}
const climbSound=new ClimbSound();
function playKit(name,gain=1,rate=1,delay=0){return climbSound.play(name,gain,rate,delay)}

/* Extra sounds for the five moves, cut by Claude from real recordings, 31 December 2026.
fire_burst.wav     Mixkit "Short fire whoosh" (1345)
fire_stroke.wav    Mixkit "Catapult fire whoosh" (1344)
fire_catch.wav     Mixkit "Fast ignition fire" (1349)
ember_crackle.wav  Mixkit "Big fire burning" (1335)
Licence: Mixkit Sound Effects Free License, https://mixkit.co/license/#sfxFree , allowed in video games. Never offer the files as a sound download.
*/
const MOVE_FIRE={"ember_crackle":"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","fire_burst":"SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYxLjcuMTAwAAAAAAAAAAAAAAD/+3DAAAAAAAAAAAAAAAAAAAAAAABJbmZvAAAADwAAABwAACOCABERERoaGhojIyMsLCwsNDQ0PT09PUZGRk9PT09YWFhYYWFhaWlpaXJycnt7e3uEhISNjY2NlpaWlp6enqenp6ewsLC5ubm5wsLCy8vLy9PT09Pc3Nzl5eXl7u7u9/f39////wAAAABMYXZjNjEuMTkAAAAAAAAAAAAAAAAkAyoAAAAAAAAjggKg1v4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//twxAAADsDxMDT0AAJ7HuxzMPAAAINQEcCQD8UocYC2DfS5KyFnWo2ePuGrwAALFDsG58ClIiIKCgoYWDQGhlO73DvCIn//7u6IQlFi4vbv/u7p7vfCO/8vaC4u7/+7u+iVIoKGOB8cD58oGBIGBOD9YPg+/Lg/15Q4XD/8H4P8ocid4n/yH4neHwAQLBIWjYNFdJZMEqFQGpZUKJ2dKTssUwfWGmsPbThCGnuZiasBAEoXa4fqBOIcvnxCiJ9AHXVnOFZF3vBh5gMDJrMeaAwODpwcp7v/jVN9/qBM62wXpLWXV7x9XpAg4+76zqtNWvulM4187ibllk8T2cdZ/mCIKA+5bww0H2tF4UGsaGA9gncUCDmheODzixIyk2MJNf//hBnT/aPUXQErAABCABGBx1tJ0IPvTP/7csQHgM807WEdgwACfDIrQPSZsUGjXnahl7NNde2ntGCwIwaAVkBmy2qOLJpGRekyCdEUdlImnqT211Z+OVU0pse3dO2x7tqXLVmeua2a/RcrHa/j5tb+l2ooqKpGEBCIbmmnPZasiDB3RNtmxdy6ll06gzWae7epEWU2/T9IS4IUBVAdGQWw7x3FiJ+pjnJeSBxOg8FRWNIzIoMgiWhEqLHlVEYhIsnAoXgo9GAlEwnHC20jmRJwSdR9PEmxu9FxRGekpZ0Hwbh+Ks1RSbH5mvbkc3rfTiJSeqsIcnha7KouYyb/8ZmIoFXq5s517u67/J7ZtnereWx2iZNW3hkvnt29WlJfeDHmH2wv5mIelBgO/5jP3x3s2duOb7CqC4AAx46ONaEQV5rWhlrD9NKgCFBOpEcxiOIV//twxA2A0KURXqwwa8o8NKuBlI34RkYI3Tlyzb9UBWh0O+ehs90eqTmCCu5Ki3voYkyGQwQCz1ja6GFbtt1NhBGd8qRutvUIbpOk1IOctS9686LzBCGT5n0p+sao4FT6Mg3/pFjfUqx+mbi+4YEfMd80t3Nf3O3vme+3iXf89Jl1hZ4GHO6DjVBFAobh2o/7wRmG4lx5ZasT5iIgYKLhcVYEWhhRhx4T3KTc0NKxiylj5pK7M+Tyy4LxaW2lNau4l1O5W1LYE0DmozmypFMBdAqOQ7VXoYdjpKkQAhVcghp/lNuGikhp7wgkk3nZr5z+ZIb6rcyJQXFuh0/QzeNAUBZ4tpUfzwOgJhOSogMCVSGAAdKhlDEsyEYK3RbsFLGnIvAz2uFBb6SGTkZQRMMLibUAovxcjs06cv/7csQVAdJFg1ysJG/CFKDr4ZSNOb6RIxl50Ljmjcky0keZDZFnxuLjGT8kMKatuNurGdjC5xSHmbC2yUzf0WXMis8UjEIcpmTJtDI0IHQslJzMVZuDJUoXHOgucqA13al2HFNpgjd20ETxeHIfIKigOiJB4QJGLSFyLXs0ADGSyeZiQKgy9nff9i0EsMVAtEFw+KgVECqINEiB7VtlRwVmVEMZQ1Vptyst2OGajSRqBBwfKHMT0MoZ3iM1fog53Rn/DFHpEsN8L8M4WPWEEnl50qOY5rz5fQJESaQeE3oZtZv4ptFUGl2sBVR+cJ1fPYwLsyY+7si2JoRl3X79n9W/olUBBgAAH+Dgk30BrCFSqPu4zSUu+8z3P3KKCOTsZqTkg4saLCzESySesZQVB0o1Elu6j4KwxHmr//twxBuA0IExXwwYcUH3KOvRgw2pwYmbtNC2ooqhkkVDjO1avV2ejXJshHWbJPZL+uv6PnMjFLyE/zde2nnQ4ZkgM5AWPOHjVybVTC0kjrnVlSdd5xj2GTSyCCpylb2ayw4AAiAAHdi6wn6BiQEfTGcdlM1k5LzRlrIEkP4wcgmDGweSNSTHJTmSpV9eFskIOxwNPrhVRgfQWGBbWm7aHmOwIzmRT07FKXWNCOUWz6LrpPnV8ss6R41s5GtTNR68LLwsVHrX3g2e3netMN+r7YVY3//c+e1cuvX/eP/vqnEAGgAABk408mPASRM9ADM3SXX7iMEdanvwvCFApSwpqMhFG0NbSOoJQyGIIg3dxq1tBBxkgSWQUjhSqEufWGPMc8T57b7cqIxmxMX/Pmt75P+bncXXr3Qi7v/7csQsgE9lL18MmG8BwBRsIYYYcA5ICBsNhcDNe9owPjmkwEPe9UiPaqhdC9aossxgSiaR3veC1SECxZGpHVFhgIwhIS8DAlAqJASFAUIJqR6L6jAtRPulIQQfoBlNdJtCR2Ohf23RnY2Cqaf+5eO8Z4365tn3oQscmIVsSlxgaAlGAIlBdBUzcYeo6SFAWIHSQ2igSTtBxRnPSKUNyt1Ccd19ie/1qkuDGNE6B1j0bAn8gFlsKobjX5NUvyNQ0FQJnBGnSVYIuoUknlKVq6q0G15PwsJdCqSvZ58o1cr3OQq1Iz2gbBEJOAwZ38l2SYW1tHgL9gRVybM6JsfMz3NOLoVj8akYyrNDAHpBaFTxk6mMeqCgcOOCjFnIu4rlGL7P+5igWBCgRMOi3yumJFCZ5+ljjphRIhWr//twxEkAz5E5WgwYb8G1D+uVh5igymUByZATX0YCAFYNBV1LBDZz0nvEUziKboNTRdrQZLIcUVLjFvUkLhxlcMGIxsaCqVEQrNiskNDzwzjiBdAoGyR9OTUSUCV5xuwxTQ5zl5Ng9ennatuRqgQQAYrkzV4hwXpdxqkYa3fXpZFCVcW31MB3mKI3zF2G7m1fbja/IFzC58qyB6bOFrcom10XAhQf1C0zzehvHsI5DshdVEMiOMxpbUO2hOG0yC4aouMOrESg2SiYoIjpoquQC7kF5TWWtR10OFFblvQcv7EUyyodpAQJMZBBCceQJdFVF5U4YAZXUUh+JAZJA6OhWPyUGp/ebRKq3/dlc6ohXQQNCMhDinstBqAJER+ZQcGYfYGcz/w45f8tRyyyujX8LDhmZcL7TQzcuf/7csRmAE74/VqsMGuBwKHrbZYM+OkoKFQs5CD6mGBvDMOKdjq67STLpG6Zp/+n6tMEBgQAcEtGnUOjThWcv2jnoIanQZOvT00ilxgJsnEQIoOCpAZBOoulMZdhqk2P37bIk1yiXzEtjDA2pGxAj9fMBtLbvc+JyQvqpmfnCtGc7lTvsk8YcgqLmRc4pkfdcuVYkN0vJWWbfFu938Vv2V+9YBqhICFLAFUDiW6vwq2Amg2GdMufWWQM+9eIyk8kOIBOpJkam6PO51JkE0nlqOQWljZjw6NktGPBmLU60nnZXHsf8iNivyXplljMBFkxRyRggCC8eChGlJpxJRB3MR66jg5bUChJYcQNdBe9P0f//WoGEgAANbUKEEAcNxXtYdVZ7GoFf2gda6UDMmRcwgRqpiDaYQJL47Lt//twxISADg0PWQwYb0HAGyshkw3gt81VFUkIZkoNg53pAl4ZHgANuuGB0oe6anST4qsGP8v4ZwjUVgUrOioTSaBOJUrOQIx4sECjzo6kRrcijYbrWZ9926fRus+gAAEQAGB4hsIgpbUqg7OWHxJj4NhohBUSlgLVjS4ZhpA2RFLST01CNrPxNNWTUmogBIgpkkMoBGCC96exIc3FRuz6eka5rqsyLueaZ7y5FCBToaJzATYwwhcLHWlZ9LK3IeunZeSFuXzq/9Xbv9MAAwEENuGmNIHZD02j2MtOGQfyOgDmfpZXPpojYqChSBFI+nDAhPTCqS80MmIgp+0HyYaN2rYh33HjF4zu/KbDgiGzYZKXGhxgVKCo8DpHuGIBuJCosQQP1tQIlgJQFqXNPtXesJnkfwLtZbX+4P/7csSmAM343VcMJG1BuJ4qkYSNOASAAiEgagAtCNjHFyFiT5lIWoS3IhGkKScl4L141qKWltfTRCRlaUR7yYm0oghGztiCKjpyae0lQn8vTlV8GTcBMOChTPlyUCg6poOHjQKhRZoOmWgYOnBcoEi4jSFVkGEGDDfrGED8XGA23PQGRAz1bjn+6LIABgBJLhgiszQ1cl2HKVa6S7mIuq4LOoBXheZbDM5E6kESS3qjNJFUICx5ulRqJA5y4JQR8FHIapAlZoEFxhlukxHKJxiOutBmOUNCoiS9zJxmUKBzJAZyMeYNo5IRHEU7G90bTXu15b86RdBJxi5/l4gnCnQ2FjwOBRzwC8CHzK70VdVhxXXru6BBifJoL8L6mQG1EhLRUU3b+KMwa7Uym6R54xajjUoYjEdc0HkY//twxMmAjbCfUow8w4HYlSog8w5gLIxKPEBUwvhOTkRznckIRIpZK5CUwYnfJ3tIXtITE0OTFbLDMFKddSTMZ0Uwx7NaHQ1DAS0AbcUjQSpKE6pMpQ8irkZqRsZcUi2yWLYeoNX3mBI+WuLB5R4CzzhYPvYmeaHVopHT82PQ5e5rU1oRDAAAVnMJQ+iSiw0QiQR20BiYKtsMuWzhg8vdmvFYAqxiPlGg0F+TBgXBcTiYg84gyiJEy48jajKLR1UyiNSIkdnIkI4k5JmKFi44vp24rSuBmvtVK7SvtfInrAQGRsSIJepLKNAwzvsRYptWmpDmXtnw440pzN9RAsk8lYstgmeKQ+eRPIoKjWC2jfkXXUwnxYyBnhBxTA8lMEcUtbs1ldKsNx+1hYg/LUYKqQkSyur9YjVsIf/7csTpghE5X00MmHNCUKfowZSOaBUSACmmFqNe4aHi9c2iYNS2ct7T2mykuOlEbXma1Cnssdp3LLkyyL4Zfeo8VGAWR3k8UxnXBLYTyxVVuaydEqpG/mY5+OpKYu4uDxofECwUDaHmzgbIRUOCwhFx5cCrTYKFxLauqhC7PpnVIM76lQgACYewOHjNlAgAWmRvBwZdzLUmmkzzbO847d4coa2cBSSXbcOUC3XA8TkQlMAeTGiVk6PswkbTm60JC02uYIcJBdxdZV0J40xrFrnFPPUpMiRnIIVfTtBkUgNAzk6njZYjQmIliGxnSzg6HCJmD0/q4xfwg3oxujQ9ycsMwGRMVeJTBY+Dzhxow0aAQ+33nXv+3cMAgAEmgggPXKyhQ0LCRYWCflUag8mWLANMCzhOfLA/kkkL//twxO0A0ilBRKykccJIJChVpg34xLjOzgdivZoPkEq666gvK8sdtXHiMrnkZzi6gcJNEr4kVhI2KtFRxyJS8vN6KDmkpyMrMWhMs+dE581lo1qWbE4tsvDYPZtfYx3+dVOhvc2u0vqIsBQiDUy1p4USo8Jz9xBg5FiFTyNihuktb82vvQAEzAQgs1oOl/jTiZYSAxRUbSmGLbWEchmMLXQ0lfKjpAoMAIWTEA8VFSKKKAIq4hRNGo5kVEKKaqRMZVtHAddBe12Gd2eCaokHj9SGwGJqYyGCKhQBkWABykIwtkyRaa3Qq40IXuKpV4YL3drC8owVY6UOTx21VavzUKRA1lcnKe/yHHCQKe8fyOgt/8AAFAAAgRHAFgoGDgoJCJiixN4WwrafaWsraK/h0SDX1FyMdHQNDP/7csTtAJKJWUCtJHNCRiYn1ZYZsAJHdH1MPJqsXtnhXEkxXMqj0qFSqNJEW4khuXrGlVz4ESMtULBJsvImjTlmEEiLzS1PDRLb/Rkzsf1DMb4pevTPMy8Fsij1uX42cwtme5vN++ChW4KBwgomZBkL4QArAg6gVWjj3bOpL9CrKjHzAyCYZEVShhzZiFS6k5VYBUEGBC+L/sgR1EFIJ4xHA8IfkQPh/PCYJi0RwbkxFwkD4fw2W2OkeqRmSB4sISpeZDFqESoQ6KiG55TKjwOEh+aSF+0hI8siCpqoxU4H67hEcxKkHZCUpOhzVEuVJpbuhKRztG3MfDVZs4n5ZN2+W1M1znbw0s/97r/JNUuHgMWQKmlnWuYF1II5F88Z3LjqWToxYqAQGCBSIeMsAHxLAxtBDL3Pbsz5//twxOyAEbGHQ4ykb4pKJmdRphmwrMUZShUBVZo0DRY0UbDQXFCqhjQpEC0VbCiJFFB5nDiF2oEUWostIKwmlJjVIwYQh8KqPUzMG7wnh008yUuk6nelEIlOZTNlOOVrA2B1AcikfNOFMmLESqqxzwJbSaH0dl4xMDOAOQcnA4NgwwgBVjHhALgpMBiMOQ+Xmw1GiH3Fi8sj0O4T78LslLK4da67j34Rl6mTx19WQqD41LJ2SR0WEupKM5OC0JI8lxzioFkLlYS5rR4kVPnp1EwkQm3i+zadaLjT9rOcryHfhegWvPXbxbMMWLYG2IujaCxwoRq5koSBWdgcDjB1guDmTFDZSQU9ZDMhfHQHVxNuqPOTNcro5MQpYiHtYLqfKuIra5Z6p6RVVP1jSQKRdOlT0cIqiY0uRv/7csTugZStWzQNMM3B1iFnYYSNuNBTqfBlUMLegufiuEO0HkyguUCJUhBsQB5FZUMBTKMCowKiYhKpNDD+Kl4t63O123pRJ/s2EtSgcq06Trb10IUouW/VXue/+YXIjtpQlpgiIp8qZ0yRZNLyigaIYLIIyH4w0194OQ4Wo//tRibl9lIi1QsAAAw4IOspAwkScl6UJBdpuqhidTGnWiTPXLbFD7/Sp1ofl7yzsLnSolYCxOBlAmg8g/iFIVAoTFT6E25NRe0CA40qpSrZKTbAiNz6G5LPYm69TWgKqtj9l81Kiz0nCttRYSuGdkBBhw5Iu5lHb6QF86SIV4YubxyjQkBcIKZ60qd1B2dGUQ2NkKIBCkyOetY4KE/qvZpAQEKmDjhEQwoEC4RgZakEgF0MTSBfhRZg0O1X//twxPOBlqmLLg2wd0H4qGaZhI359kNM4T+QNLXfdt277I29iEvii6p+A38lhEqLBmAHjQWwRHyYdigLGCMWKDRklIG0KyNtBHoD85U090EFVOKma0x3WmnaUpbtdm2C9Yvu+TWM1Xnedpq5CSOms5IpvKEAfOxYgB4tnnNsOBXE+Ky29bi3JavN3/9dv//HqgCNTZRwBCMINBgtCNJgmaOYtBXMQbRSlMJdHQhqlYTgSavcFQgGFRVPUtEOOeKonE+VIXlkSszU2M0COm7sVm/DLK8mmwjZZpmF/foMw9ATFlIovDJT5ZPrzU3QflmoJUZ0SLlcsojsvamZJ0cxjpz0fPOfaa/h+P0igNzoFKqEBxAZEwTejY9ZFKLLrXTSLUf6PWArIAFGpuZpJggkQbop5OuqWHmxPP/7cMTrgJLpdy7NJHOCXKSlVaSO6R+CJaQDMEiqXj8rCYevkwqkUw7GI8bLjY4QlNjIWUsBMUqBKZjsyISovxGPe0abp9X2ufe3/W9qidfP+7/VOGDngIvCR1d5ueUckWNEwXAwqAXCQYoLhsxcnHj9TmzCqtyKAI85/Er7gEgEEgwcBiYCGGHJmFBo+qhnGartTjVXYHDTZ05KVJN507ZVtprRE22sgZF48rwBhHHEdiKVgbKysEkRZZE5InWlowLkCvxFMlByOpkfUOeNtOMIB9bUMaXbn0W9ta9RfUXIrUFw+8PIVHy8yZLRRd1LjWAlDoZBXhbw16d/OKnJ1nbJ+bjq+5LzH57z9wrQiXASlpCcXFTK3KVa5CK7OxSQiF6cJAYUoUFjGBU0QgCwxgMaWgocw6vDsAP/+3LE5gCSbSMoLTzNwdiZZaWWGTjrI2R32DO43KkWfIgFQLTs8JhiUoB2Nj8uD0IaEbuPHr7xUaUr3Y3zqzR2tRJEb91yO59pkeVUHbOvOe2YGHEKlWEQURKdBMtu9awdWypNX42jhRiPciRtiPy+ManSMvgkoyWTiUaVaMIsKpYuptubp//oACJagABRSUZiceMtqGXelAa+SJKhLIUkYPRmdzrcnhZXR4JBQIa0sTIWCyA3MJEFkSJoGDJKK0oo9RAYSNdoBcFihbEDbJ6O3MLLhOP9qSI40mJNn19o3l89VPmyk/LbdmCmqP1w3epZ3ymSrbKm9+NmYcV5RP/oo98OcXCLqUW3O2i3+uFLkr+x3+MABAAgIrEbQGOL1jVDPwAGCBRgVNpwEJ6IqII4p4Q3lUohIFYiC//7cMTzg5TxYR4NMNUCNidkBaYOaJiSpyRxMY5lWzm8QVnfqdTKJsU5OVajl3XaiULAh0mZ8QVHFvRQ0HbEjx0DyYjJYGXGliCNTDyk8RNcpzbQCe/FHDqvznYqcq92VfOg+3+uXvw7LqWU1JFpbjUGeEA/1wTkFBR9vHMxVCsLrWvlQxgAAbDSg8dwIAqSElNNKlXbnL1Dg8CB4SBvEWeYQ9ToQVa6VUJXpTaydZktaUPg41ttaldFalSV0jtjHLR+iZHV4TXiWTDNhMhKPMTnmmDnnViOiU4RqIXe5fCetPu1gzmLO1s4lq5fcfxxzVofCNoXFQID0JiYkHUiQGwmsuTHBpkRNDcsPIACRJh9tBh0xyNqW769/3/QAQKCzJFjtIH9DC3dQDqiJCEEbT1cqqzaVK6hGJz/+3LE6wARjT8nrDzMilIkY6WXmXkOEIB6QpkdMTSwBZAIgHB+IlXHX2z+HKN+nWHT8K0ko2r48d1lctSFZtite451XwxApOd2CSgi9fvElx2jqLOmJXUsRtpj55p5X+m11cFMd63ZvZrr5rFQafPV3jpXv53lrcp+cbrZ9Er//SozBQBdz+DQ5wYcCViyQNI0EUMXHRwVE4ztpH2Xjo3LVtf9bUCOSroQjYhDSAMXgUAqO4WH6gigxBoSg7Hk0PUKBY0JLKcvJC/hwRFgWr1JMJCxrLxFkq3WIVnytlkFVQ7i2Urt4mXXYovdyx1aDVs/v9z2Z7oWSAigPGAGwDHxwUQJWuFwGifGEohiC1yyzluXFyY599lX7Dse/WCBICtmhCgssWxBRMSDoqhAB3U4WsMdj8ZQDpWQWv/7cMTtAJL82xatPYuCISOjZZYZuWq+kpceB27OZi/1IRmEAFnCIfCxDM0mXSC6B4VMkC4QJgyGsm0ITqJsLxL9S6YQ2hxVOZ1a9nkiFEqVRf3n1RlSeRRxYobvlswYKhaF7ZOTEbLczSQn6WcIibdzM9TmZTKnC0NsL975cy/FrpCf3L0K1QACAASFjaBD0soUhQZsCOBhIUoUuljLqMpcBKlsC+GKP/DDM1wtXVOFsug2eLI5iUIJYSH4Ilg1V4uElK2eHzqEIxSfqvwmHa84GFi5HZZQ6OnHmHX3m3ZxuYoEBhavKSlZLuv3PFETCuVOpz2z3C7yCuC0KnVdXsV+S2otHzkjLX/Hf7xSHNP6YGQ3m+Ed8ThQAUbNfMCjoI5AwEPE27kgdmLBBGAgFwXJTkgRkL/P8Mz/+3LE7oCTbOkQDWGDwjsr4qWkjnEdHYukKM6UpzG4UrGgiNTwiH52THDSXHIzlLNrrVrqHMcmLxyocx31fIW1PX2kLW+Ry4cKCNkUCC0MCNTSuCGh5fxChvShHtvq+XYZyKED57HShkaQlyMEZn93FSzWyFUB8V1VyKoi1SnCUNIGVQRM2/pXv2enSgARgFZXw6QNMIonnc+ikkbbAxFtF8F9ScpFS4ESadE9181Q8R8oXWOUtkj5UXo3lTdnkUqQCSiRMoVkdcNdFHkft4RTHlPZF2045NMwSm/YpHL4d/15gpWzibt67///fuL+h9jCE2ljzLb7piqHzt6ujMfvu6xoOQMmRmIcIhYAhFyMomrAM4fZg0CwCyKmd9lq5o8/qkLDwwC65wYCghQCgDU0RmxwnIEKBMyLFf/7cMTrghIk5xEtMFHKXjLh2aYN+EZMoImfIKjIpJhcEVSVYQYenJUgrDzEUSraM+0RMpqSMtpomPBv5qrqgo0MhIwV5DCpCVji8PDXFZtMlVbWy/9ZbfSkZOd5Dc23ecz/leg9rXV8k8oRHIdKd+uJehFbO0K594LoKZTtzLEzGCAMnxN4pLcQ6lxpHpGpClxog6txs77FbfdJxgaBMP4/eNBiTT5VEfMvnKFonphNZfNnmYWK6Xkx8fO3qk/XqS2w7rqrMIAq+SDingU3UizvFPyHkPKI4pFJSWPCJiyL7yS98rwkU9zNjksQiLPZTpspXqnCoKSFq/TjHHRW9s66ith10b/deBQ6icqYOj9rICREiE1jwkpFYEiF3n0V9KIgxzlHKrvLE4mjkhvjFB0i6enT8SZU0tX/+3LE6QAOvKMTLLDLipC2IIG0jnGkm6s9rFdT9D7fYtReh/Hdtbnubx0zLrTMVQEHdbbqINTzoc70oh1MOGcd7pbnQ1Nca5HC1TaZMKbpKTWVhLh6OFhDLqrDNks+NN49I4aLKjXU61FleAj50KEYsEYGCph1QOFDZJoxG4BhAeYAYCMoRFJQcChSW6I7hTogLokwHmSxgjF2+jkeerqHs8cqQQ0OWZbMrMK65cLvQ3G1Jqc4f9TfUyNlUbWHS6cMnIpFKkTrSYocKHM3R45Gq6mVss6rq22zGQMyvS0p/hdeVuGc/JaoxJLHh57gyNGhA6rAeS4e1n6eOYIFKcn4mx2ngTpRGUSp8tnM3vXZw6fOTFO3K3EtnqhjQayzV1aFb438wIczaataMbCoLRgICOKvSVHDGbVYKf/7cMTug1JpaQQtMG3KfUGgAZYNuHwolgIHAq0VainSSStyH1pGdA2A5UZrqFJBUY2tnSUTVU2m5AVDMKsMTUSw1aDlHE9spF7RYaBYoXAU3YUyghwIGvs+P5ZnnnV7zu2O6LSc8xai4Bpk7TVaC4DJAFSQoBAoMjtMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVACoy2pIISWliQkaDL4pMAmEtciaidTmwSBn1QwpS1jGspAUaOAghSqykx1Y0bUgxqtXY1z7D9Yy/SZ3/+3LE5wANzXUMp5hjIn5B3sTxmzhKLGq7GpqUPXacpN7Q+kzqVUEKVYxhjCkGOqCJm6TXnfJqWpMwVYBQU4CgEYUTRIYUqkGd5UEgkTO6s6eOkg60sIqh/yQdEoiJqkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7cMSwA9CFjOjkmGPAAAA0gAAABKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=","fire_catch":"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","fire_stroke":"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WYeMHEQYSJFAYg8gnP/7cMTxAxOpqxAOpMdCI7jfhcMNcF7lIkhIoDAhQGBHmHxcNebNGlFllWJRX//6FVDkpWqr/9EDVVU2//0lK0xFgmm3+qSKwxLv/6aatN0/+RKqmGJV+39pJVBi3//FTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+3LEtgPSMN6MLDDIiAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ=="};

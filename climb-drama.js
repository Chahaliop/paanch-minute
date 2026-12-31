"use strict";
// The skip and the end are both relative to the original take.
const YARD_LINES={
 rule:[0,-1,'dry'],
 lucky:[.24,5,'above','Tukka.','Lucky shot.','lucky'],
 never:[.21,1,'above','Kabhi nahi. Sab bhaiya ka hai.',"Never. It's all my brother's.",'bittu'],
 call:[.25,-1,'above','Bhaiyaaa!','Big brother!','bittu'],
 breath:[.19,-4,'close'],grunt:[.22,-4,'close'],
 sleep:[.25,2,'above','Sote waqt bhi haath jeb mein?','Hand in your pocket, even asleep?','bittu'],
 speak:[.23,-2,'close','Bittu… kuch bol.','Bittu… say something.','aman'],
 move:[.21,3,'above','Hato, dikh nahi raha!','Move, I can’t see!','bittu'],
 hurry:[.19,2,'above','Bhaiya! JALDI!','Hurry up!','bittu',1.60],
 lag:[.23,1,'dry','Lag tha na?','Lag, right?','lucky'],
 oh:[.17,-1,'dry'],
 again:[.24,0,'dry','Ek aur, Aman?','One more, Aman?','lucky']
};
class FightVoices{
  constructor(sound){
    this.s=sound;const a=sound.ac;
    this.queue=[];this.playing=new Set();this.readyAt=-1;this.last=null;this.talkUntil=0;
    this.source=a.createGain();this.source.connect(sound.limiter);
    this.band=a.createBiquadFilter();this.band.type='lowpass';this.band.frequency.value=3400;
    this.pan=a.createStereoPanner?.()||a.createGain();this.band.connect(this.pan);this.pan.connect(this.source);
    const echo=a.createDelay(.3);echo.delayTime.value=.2;
    const tail=a.createGain();tail.gain.value=dbGain(-8);
    this.pan.connect(echo);echo.connect(tail);tail.connect(this.source);
    if(typeof LUCKY_RULE==='string'){
      const bytes=Uint8Array.from(atob(LUCKY_RULE),c=>c.charCodeAt(0));
      a.decodeAudioData(bytes.buffer).then(b=>{this.rule=b}).catch(()=>{this.rule=null});
    }
    if(typeof VOICE_BYTES==='string'){
      const raw=atob(VOICE_BYTES),b=new Uint8Array(raw.length);
      for(let k=0;k<b.length;k++)b[k]=raw.charCodeAt(k);
      a.decodeAudioData(b.buffer).then(decoded=>{this.buffer=decoded}).catch(()=>{this.s.noLines=true});
    }
  }
  event(e,g){
    const s=this.s,t=s.ac.currentTime;
    if(e.kind==='voice'){
      if(g.windowBeat&&g.reelTime-g.windowBeat.at<2.32){
        if(!['never','speak','call'].includes(e.take))return true;
        this.reset();
      }
      if(g.visitor?.stage!=='seat')this.queue.push({id:e.take,d:g.duel});
      return true;
    }
    if(e.kind==='faceIn'||e.kind==='faceOut'){
      const enter=e.kind==='faceIn';
      s.fade(s.cutGain,enter?dbGain(-12):1,enter?.022:.084);
      s.play('dash',dbGain(enter?-14:-19),enter?1.63:1.86,0,false,s.air);return true;
    }
    if(e.kind==='guestSeat'){
      // A voice above the yard also has a 200 ms return. Close that
      // path until the last syllable has cleared it, before the gum pop.
      this.reset();s.fade(this.source,0,.006);s.fade(this.source,1,.024,t+.38);
      s.fade(s.guestGain,.017,.018);s.fade(s.guestGain,1,.185,t+.4);
      s.play('gum_pop',dbGain(-8),1,.37,false,s.air);return true;
    }
    if(e.kind==='nail'){
      s.fade(s.guestGain,0,.005);s.play('tap',dbGain(-8),1.4,0,false,s.air);return true;
    }
    if(e.kind==='snapBack'){
      s.fade(s.guestGain,1,.09);
      s.play('hit_heavy',1.25,.88,0,false,s.air);
      s.play('pot_break_big',.61,.83,.015,false,s.air);
      s.play('stomp_ring',.65,.75,.04,false,s.air);return true;
    }
    if(e.kind==='nearMiss'){s.play('rope_swing',.32,1.26);return true}
    if(e.kind==='again'){
      this.reset();s.fade(s.cutGain,1,.025);s.fade(s.guestGain,1,.04);
    }
    if(e.kind==='loss'){this.queue.length=0;this.readyAt=t}
    return false;
  }
  reset(){
    const t=this.s.ac.currentTime;
    for(const src of this.playing)src.stop(t+.006);
    this.playing.clear();this.queue.length=0;this.last=null;this.readyAt=0;this.talkUntil=0;
    this.s.fade(this.s.wordGain,1,.025);
  }
  live(g){
    const s=this.s,a=s.ac,t=a.currentTime;
    while(this.queue.length){
      const msg=this.queue[0],id=msg.id,line=YARD_LINES[id];
      if(msg.d!==g.duel||!line||(id==='speak'||id==='grunt')&&g.floorNumber>=34){this.queue.shift();continue}
      const rule=id==='rule',clip=rule?this.rule:this.buffer;
      if(rule&&(clip===null||g.reelTime>1)){this.queue.shift();continue}
      if(!clip)return;
      const [skip,db,place,hi,en,who,end]=line;
      if(hi&&t<this.readyAt)return;
      this.queue.shift();
      const [start,len]=rule?[0,Math.min(1.6,clip.duration)]:HANDTAKES[id],duration=Math.min(len,end??len)-skip;
      const v=a.createGain(),src=a.createBufferSource();
      src.buffer=clip;
      src.connect(v);v.connect(place==='above'?this.band:this.source);
      if(place==='above'&&this.pan.pan)this.pan.pan.setValueAtTime(g.p.x<0?.18:-.18,t);
      v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(dbGain(db),t+.004);
      v.gain.setValueAtTime(dbGain(db),t+duration-.03);v.gain.linearRampToValueAtTime(0,t+duration);
      this.playing.add(src);
      src.onended=()=>{this.playing.delete(src);src.disconnect();v.disconnect()};src.start(t,start+skip,duration);
      this.talkUntil=Math.max(this.talkUntil,t+duration+(place==='above'?.2:0));
      s.fade(s.wordGain,dbGain(-8),.02);
      s.fade(s.wordGain,1,.15,this.talkUntil);
      if(hi){
        this.last={id,hi,en,who,place,until:t+1.6,gameUntil:g.reelTime+1.6};
        this.readyAt=t+Math.max(1.6,duration+.03);
      }
    }
  }
}
class FaceStrips{
  constructor(){
    this.sheets={};this.canvas=document.getElementById('cutin');this.ctx=this.canvas.getContext('2d');
    this.caption=document.getElementById('words');
    this.frame=document.getElementById('bittuWindow');this.windows={};
  }
  preload(){
    for(const k of [1,2,3])for(const shape of ['wide','tall']){
      const id=k+'-'+shape,img=this.windows[id]=new Image();
      img.alt=['','Bittu clutches his plate in front of Lucky.','Bittu sits alone with the last bite.','Bittu calls to Aman.'][k];
      img.decoding='async';img.fetchPriority='low';img.src='art/window-'+id+'.webp';img.decode?.().catch(()=>{});
    }
    for(const name of ['aman-angry','lucky-bored','lucky-smile','aman-afraid','bittu-happy']){
      const img=this.sheets[name]=new Image();img.decoding='async';img.fetchPriority='low';
      img.src='art/faces/'+name+'.jpg';img.decode?.().catch(()=>{});
    }
  }
  draw(g,s,lives){
    const f=g.strip,el=this.canvas,screenW=innerWidth,H=innerHeight,phone=screenW<H;
    const beat=g.windowBeat,wTime=beat?g.reelTime-beat.at:Infinity,win=this.frame;
    const still=g.seeingBittu&&wTime>=.12;
    win.hidden=!still;
    if(document.body.classList.contains('storyWindow')!==still)document.body.classList.toggle('storyWindow',still);
    if(still){
      const shot=this.windows[(beat.from+1)+'-'+(phone?'wide':'tall')];
      if(shot&&win.firstChild!==shot)win.replaceChildren(shot);
      const drift=ramp(wTime,.3,2.07),top=lives.edge+6;
      const height=H*(phone?.27:.50);
      const y=top+drift*H*.016-(height+top+6)*(1-ramp(wTime,.12,.30))+(H-top)*ramp(wTime,2.07,2.32);
      win.style.transform='translate3d(0,'+y+'px,0)';
    }
    const rule=this.rule?.duel===g.duel&&g.reelTime<this.rule.until;
    let line=rule?this.rule:climbSound.voices?.last;
    if(line?.gameUntil!=null&&g.reelTime>=line.gameUntil)line=null;
    const caption=this.caption;
    // Window subtitles follow the same clock even if sound is switched off.
    if(wTime<2.25){
      if(!beat.line){
        const id=['never','speak','call'][beat.from],[,,,hi,en,who]=YARD_LINES[id];
        beat.line={id,hi,en,who,until:Infinity};
      }
      line=wTime>=.45&&wTime<(beat.from===2?1.99:2.24)?beat.line:null;
    }else if(line&&wTime<4.7&&line.id===beat.line?.id)line=null;
    caption.hidden=!!(g.lesson||g.phase!=='play'||!line||g.swap||f||(!rule&&(climbSound.ac?.currentTime??0)>=line.until)||
       (line.id==='again'&&(!s.guest?.active||!s.guest.actor.mesh.visible)));
    if(!caption.hidden&&line!==this.text){
      this.text=line;caption.textContent=line.en||line.hi;
      caption.classList.toggle('lucky',line.who==='lucky');
    }
    const image=f&&this.sheets[f.name];
    if(!image?.naturalWidth){el.hidden=true;this.prev=null;return}
    const R=FLOOR_RULES,t=f.age,w=screenW*(phone?1.06:.62),h=phone?H/6:w*375/1200,scale=Math.min(1.65,devicePixelRatio||1,1600/w);
    const frame=clamp(Math.floor((t-R.stripIn)*8/R.stripHold),0,7);
    if(this.prev!==f||this.n!==frame||this.w!==w||this.h!==h){
      this.prev=f;this.n=frame;this.w=w;this.h=h;
      const x=this.ctx,W=Math.ceil(w*scale),Y=Math.ceil(h*scale);
      if(el.width!==W||el.height!==Y){el.width=W;el.height=Y}
      el.style.width=w+'px';el.style.height=h+'px';
      el.style.left=(phone?-screenW*.03:-h*.055)+'px';
      x.clearRect(0,0,W,Y);x.save();x.beginPath();
      // Fixed bristle positions across all eight drawings. Irregular spacing
      // keeps the dry edge from vibrating as the expression changes.
      let seed=78191;
      const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      const bristle=()=>scale*(3+11*rand()**2);
      x.moveTo(0,bristle());
      for(let i=0;i<W-14*scale;i+=scale*(.75+8*rand()))x.lineTo(i,bristle());
      if(!phone){
        for(let j=0;j<Y;j+=scale*(.52+rand()*4.4))x.lineTo(W-bristle(),j);
      }else{x.lineTo(W,0);x.lineTo(W,Y)}
      for(let i=W-14*scale;i>0;i-=scale*(.75+8*rand()))x.lineTo(i,Y-bristle());
      x.lineTo(0,Y-bristle());
      x.closePath();x.clip();
      const fit=Math.max(W/1200,Y/375),sw=W/fit,sh=Y/fit;
      if(phone)x.drawImage(image,(1200-sw)/2,375*frame+(375-sh)*.48,sw,sh,0,0,W,Y);
      else x.drawImage(image,0,375*frame,1200,375,0,0,W,Y);
      x.restore();
    }
    const rise=R.stripIn+R.stripHold;
    const slide=t<R.stripIn?-w*1.06*(1-ramp(t,0,R.stripIn)):screenW*1.06*ramp(t,rise,rise+R.stripOut);
    const angle=-6,dy=Math.sin(Math.PI/30)*w*.5;
    const hero=s.hm?s.hm.head.clone().applyMatrix4(s.platform.matrixWorld).project(s.camera):V3();
    const safeY=Math.min((1-hero.y)*.5*H-22,H*.46);
    const top=phone?Math.max(-dy-.22*h,Math.min(H*.076+dy*.47,safeY-h-dy*.63)):
      Math.max(dy,Math.min(H*.051+dy,safeY-h-dy));
    el.hidden=false;el.style.transform='translate3d('+slide+'px,'+top+'px,0) rotate('+angle+'deg)';
  }
}

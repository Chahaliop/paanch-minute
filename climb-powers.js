"use strict";
// Only climb.html owns these paints. The film and the original fight share
// the character geometry, but keep their own line width and lighting.
function moonEdge(stage,ice){
  const rig=stage.man.rig,mat=rig.mesh.material;
  rig.pen(1.62);mat.uniforms.ambushBlue=ice;
  // Back faces only. A close call never tints skin or cloth.
  mat.fragmentShader='uniform float ambushBlue;\n'+mat.fragmentShader.replace(
    'vec3(.071,.082,.118)','mix(vec3(.071,.082,.118),vec3(.682353,.886275,.988235),ambushBlue)');
  const shell=new THREE.Mesh(rig.mesh.geometry,new THREE.ShaderMaterial({
    uniforms:mat.uniforms,defines:{NUM:rig.bones.length},
    vertexShader:'attribute float joint,stroke;uniform mat4 bones[NUM];uniform vec2 windowSize;uniform float pen,ambushBlue;'+
      'void main(){if(stroke>=0.||!(joint==1.||joint==4.||joint==5.||joint==13.||joint==19.||joint==42.)){gl_Position=vec4(2.,2.,2.,1.);return;}'+
      'mat4 b=bones[int(joint)];vec4 v=projectionMatrix*viewMatrix*b*vec4(position,1.);'+
      'vec2 n=normalize(mat3(viewMatrix)*mat3(b)*normal).xy;'+
      'float nib=clamp(15./v.w,.9,2.6)*windowSize.y/720.*(.72+.5*abs(sin(dot(position,vec3(2.1,3.7,1.9)))));'+
      'v.xy+=(-stroke*pen*nib+2.*windowSize.y/720.*(1.+ambushBlue))*n/max(.42,length(n))*2.*v.w/windowSize;v.z+=.000062*v.w;gl_Position=v;}',
    fragmentShader:'void main(){gl_FragColor=vec4(.682353,.886275,.988235,1.);}'}));
  shell.frustumCulled=false;shell.renderOrder=1;shell.name='Moon / shoulders and back';
  stage.platform.add(shell);return shell;
}
// Reuse each street material and its existing depth. No second fullscreen pass.
function timeInk(stage,amount){
  const done=new Set();
  stage.scene.traverse(o=>{
    const m=o.material;
    if(!m?.isShaderMaterial||o===stage.man.mesh||o===stage.ink.mesh||done.has(m))return;
    const src=m.fragmentShader;if(!/void\s+main\s*\(\s*(?:void)?\s*\)/.test(src)||!src.includes('gl_FragColor'))return;
    done.add(m);m.uniforms.frozenTint=amount;
    const spare=o===stage.giant.mesh?'if(c.b>.92&&c.g>.825)return;':'';
    m.fragmentShader=src.replace(/void\s+main\s*\(\s*(?:void)?\s*\)/,'void scenePaint()')+
      '\nuniform float frozenTint;\nvoid main(){scenePaint();vec3 c=gl_FragColor.rgb;'+spare+
      'float l=dot(c,vec3(.213,.715,.072));gl_FragColor.rgb=mix(c,vec3(l),frozenTint);}\n';
  });
}
function vendorCart(stage){
  const d=new Drawing();d.on(0);
  const box=(x,y,z,w,h,b,face,top,side)=>{
    const a=x-w,r=x+w,u=y+h,v=y-h,f=z+b,k=z-b;
    for(const q of [f,k])d.patch([[a,v,q],[r,v,q],[r,u,q],[a,u,q]],face);
    for(const q of [a,r])d.patch([[q,v,f],[q,v,k],[q,u,k],[q,u,f]],side);
    for(const q of [v,u])d.patch([[a,q,k],[r,q,k],[r,q,f],[a,q,f]],q===u?top:0x121924);
  };
  box(0,0,0,1.09,.13,.575,0x4c2a21,0xd49554,0x281e27);
  for(let i=0;i<7;i++)box(i*.307-.921,.143,0,.15,.025,.572,0x975734,0xc17d41,0x342027);
  for(const z of [-.585,.585]){
    box(0,.17,z,1.14,.108,.029,0xb8542e,0xf0b463,0x693529);
    box(0,.013,z,1.11,.039,.036,0x20434a,0x62988c,0x222737);
    for(const x of [-.94,0,.94])box(x,.105,z,.048,.214,.051,0x181f26,0xbba589,0x3d3935);
  }
  for(const x of [-.95,.95])box(x,0,.74,.041,.055,.528,0x5d3522,0xeeac65,0x3a2d28);
  const wheel=(x,t,r)=>[x,-.37+r*Math.cos(t),r*Math.sin(t)];
  for(const s of [-1,1]){
    const x=.894*s,path=[];
    for(let j=0;j<=22;j++)path.push([...wheel(x,j*TAU/22,.456),.051]);
    d.tube(path,0x25232a,0x0b101a,.72,7);
    for(let i=0;i<10;i++)d.tube([[...wheel(x,0,0),.016],[...wheel(x,i*TAU/10,.441),.012]],0xbca385,0x825143,0,4);
    d.egg(x,-.37,0,.15,.087,.087,0xc28758,0x492820,.6,8,5);
  }
  d.tube([[-1.04,-.37,0,.052],[1.04,-.37,0,.052]],0x555563,0x24242e,.55,8);
  for(let j=0;j<3;j++){
    d.on(1+j);
    d.egg(0,0,0,.192+.02*j,.128,.172,0x737780,0x252735,.77,6,4);
  }
  const item=new Puppet(stage.platform,d.bake(),.93);
  Laugher.atNight(item);Laugher.useLights(item,stage.court.u);item.mesh.name='Market / handcart and loose stones';
  return item;
}
// A single articulated batch for all forty objects. Each trail samples
// the very same orbit as its solid object, rather than drawing hoop sprites.
function bazaarStorm(stage){
  const d=new Drawing(),items=[];
  const plank=(x,y,z,X,Y,Z,wood,side)=>{
    for(const k of [-1,1]){
      const at=z+k*Z,edge=x+k*X;
      d.patch([[x-X,y-Y,at],[x+X,y-Y,at],[x+X,y+Y,at],[x-X,y+Y,at]],wood);
      d.patch([[edge,y-Y,z-Z],[edge,y-Y,z+Z],[edge,y+Y,z+Z],[edge,y+Y,z-Z]],side);
      d.patch([[x-X,y+k*Y,z-Z],[x+X,y+k*Y,z-Z],[x+X,y+k*Y,z+Z],[x-X,y+k*Y,z+Z]],k>0?0xe2aa67:side);
    }
  };
  for(let j=0;j<40;j++){
    const layer=j%3;
    const kind=j===32?'awning':j===21||j===28?'crate':j%4===0?'can':j%4===1?'pot':'onion';
    d.on(j);
    if(kind==='can'){
      d.loft([[-.54,.263],[-.49,.334],[.236,.335],[.359,.223],[.435,.223],[.45,.267],[.51,.26]],0xc0d4d9,0x4d6878,.92,16);
      for(const y of [-.455,.178,.48])d.loft([[y,.34],[y+.041,.34]],0x7694a4,0x2e454e,.73,14);
      d.tube([[-.31,.21,0,.034],[-.39,.43,0,.033],[-.23,.566,0,.026],[.23,.566,0,.026],[.39,.43,0,.032],[.31,.21,0,.034]],0xdce5e2,0x364652,.56,6);
    }else if(kind==='pot'){
      d.loft([[-.414,.2],[-.352,.336],[-.187,.43],[.07,.45],[.27,.331],[.346,.255],[.39,.312],[.43,.31]],0xc05e38,0x71341f,.94,16);
      d.loft([[.431,.24],[.436,.24]],0x271e21,0x161822,0,16);
      d.loft([[.16,.418],[.211,.39]],0xf6d18a,0xad6745,.2,16);
    }else if(kind==='crate'){
      for(const x of [-.64,.64])for(const z of [-.41,.41])plank(x,0,z,.059,.51,.05,0x593527,0x3b2422);
      for(const y of [-.31,0,.31])plank(0,y,0,.678,.133,.415,0xb6723c,0x774329);
      for(const z of [-.46,.46])d.tube([[-.63,-.41,z,.084],[.63,.41,z,.084]],0xd7a462,0x8b4c23,.64,4);
    }else if(kind==='awning'){
      for(let k=0;k<9;k++){
        const a=(k-4.5)*.38,b=a+.389,c=k%2?0xf5dbab:0xc33d24;
        const v=(x,t)=>[x,t+.154*Math.sin(x*2.8+t),.38*Math.cos(x*2.7)-.46*t];
        d.patch([v(a,-.58),v(b,-.58),v(b,.63),v(a,.63)],c);
        d.patch([v(a,-.58),v(b,-.58),v(b,-.76),v((a+b)/2,-.89),v(a,-.76)],k%2?0xd79a72:0x842f27);
      }
      d.tube([[-1.82,.65,0,.046],[1.82,.65,0,.046]],0xc89b5d,0x673a29,.62,7);
    }else{
      d.loft([[-.222,.012],[-.186,.137],[-.057,.224],[.084,.207],[.147,.129],[.215,.036],[.25,.016]],0xac4154,0x591f37,.77,12);
      d.tube([[0,.184,0,.035],[.025,.273,-.022,.012],[-.009,.313,-.018,.002]],0xe7ab77,0x8f5330,.41,4);
    }
    const col={onion:[.62,.23,.32],pot:[.8,.32,.16],can:[.63,.78,.84],crate:[.78,.46,.25],awning:[.95,.62,.37]}[kind];
    items.push({kind,layer,col,w:({can:.58,crate:.61,awning:.83,pot:.47,onion:.228})[kind],v:V3()});
  }
  const rig=new Puppet(stage.platform,d.bake(),1.18);
  Laugher.atNight(rig);Laugher.useLights(rig,stage.court.u);rig.mesh.name='Storm / the whole market';
  return {rig,items};
}
class PowerPaint{
  constructor(stage){
    this.s=stage;this.ice={value:0};this.grey={value:0};
    this.backdrop=stage.scene.background;this.blue=new THREE.Color(0x071829);
    this.scenery=[...stage.platform.children].filter(o=>![stage.man.mesh,stage.giant.mesh,stage.ink.mesh].includes(o));
    this.scenery.push(stage.yard.tower.root);
    this.hidden=new Map();this.flash=false;
    timeInk(stage,this.grey);this.moon=moonEdge(stage,this.ice);
    this.hemp=new Hemp(stage.platform);this.hemp.clear();this.hemp.commit();
    Laugher.useLights(this.hemp.veg,stage.court.u);this.cart=vendorCart(stage);this.wind=bazaarStorm(stage);
    this.blueInk=[.683,.887,.988];this.black=[.022,.036,.068];
  }
  environment(g){
    const a=g.action,s=this.s;
    this.grey.value=a?.id==='stop'?.70*(1-ramp(a.age,3.695,3.88)):0;
    this.ice.value=ramp(g.ice,0,.043);s.man.rig.pen(1.62*(1+this.ice.value));
    const flash=a?.id==='flash'&&!a.returned;
    const dark=flash&&a.hits>0&&a.age-a.last<.25;
    if(dark&&!this.dark){
      for(const item of this.scenery){this.hidden.set(item,item.visible);item.visible=false}
      s.scene.background=this.blue;
    }else if(this.dark&&!dark){
      for(const [item,on] of this.hidden)item.visible=on;
      this.hidden.clear();s.scene.background=this.backdrop;
    }
    this.dark=dark;this.flash=flash;
  }
  enemy(g,enemy){
    const a=g.action;
    enemy.lockLid=g.phase==='play';enemy.vulnerable=!!g.duel.e.open;
    if(enemy.pose==='laugh'){enemy.free=false;enemy.open=!!g.duel.e.open}
    if(enemy.pose==='vanish'||enemy.pose==='rise'){
      enemy.free=false;enemy.ambush=true;delete enemy.vanishX;delete enemy.vanishZ;
    }
    enemy.ice=g.ice;
    if(a?.id==='stop'&&!a.paid){
      a.frozen??={...enemy};
      return a.frozen;
    }
    return enemy;
  }
  // Each flash lands on a posed surface. Back and sides use the same triangle
  // intersection as normal punches, instead of aiming at the pot's centre.
  locus(a,m,i){
    const spot=POWER_ROWS.flash.spots[i],theta=a.angle+POWER_ROWS.flash.shots[i].wide[0]*PI/180;
    const outward=V3(Math.sin(theta),0,Math.cos(theta));
    const b={inReach:true,flash:true,type:spot==='top'?2:spot==='mouth'?1:0,cfg:{aim:spot==='mouth'?'mouth':spot==='top'?'top':'waist'},facing:theta};
    if(spot==='knee'){
      const foot=outward.dot(m.footL.clone().sub(m.footR))>0?m.footL:m.footR;
      const centre=foot.clone().lerp(m.waist,.32);
      return centre.addScaledVector(outward,.53);
    }
    if(spot==='shoulder'){
      const centre=m.waist.clone().lerp(m.mouth,.53);
      return this.s.skin.at({...b,anchor:centre,parts:[1,5,14,10]},m).clone();
    }
    if(spot==='rib'||spot==='back'){
      const anchor=m.waist.clone().lerp(m.mouth,spot==='rib'?.35:.16);
      return this.s.skin.at({...b,anchor},m).clone();
    }
    return this.s.skin.at(b,m).clone();
  }
  actor(g,hero,m,target){
    const a=g.action,s=this.s;
    m.mark=null;let h;
    if(this.flash&&a.hits){
      const i=a.hits-1,q=a.marks[i];
      const theta=a.angle+POWER_ROWS.flash.shots[i].wide[0]*PI/180;
      // The camera looks past the leading shoulder, not down Aman's spine.
      const type=a.spot==='top'?2:i%2,dir=theta+(type===1?.72:-.72);
      const mark=m.mark=q.point??=this.locus(a,m,i),cfg=FIGHT_RULES.blows[type];
      const late=Math.max(0,a.age-a.stop);
      const b={type,cfg,age:cfg.contact+Math.min(.091,late),inReach:true,wasAir:true};
      Object.assign(hero,{x:mark.x+Math.sin(dir)*1.31,z:mark.z+Math.cos(dir)*1.31,
        y:Math.max(0,mark.y-(type===2?-.24:.951)),yaw:dir,shadow:0});
      h=s.man.fly({p:{...g.p,attack:b},duel:g.duel},hero,mark);
    }else{
      if(this.flash)m.mark=this.locus(a,m,0);
      const pose=motionPose(g);
      h=pose?drawMove(s.man,pose,g,hero,target):(g.p.attack||g.p.pose==='air')?s.man.fly(g,hero,target):s.man.draw(g,hero);
    }
    this.moon.visible=s.man.mesh.visible=!this.flash||!!a.hits;
    return h;
  }
  flashLine(g,h,m,a){
    const hemp=this.hemp,i=a.hits-1,source=i>0?a.marks[i-1].point:null;
    const start=source||V3(a.saved.x,a.saved.y+1.34,a.saved.z);
    const end=i<0?m.mark:i%2?h.handL:h.handR;
    const middle=g.visitor?this.s.guest.marks.waist:m.waist;
    const th0=towards(middle,start),th1=towards(middle,end);
    const r0=spaceFrom(start,middle),r1=spaceFrom(end,middle);
    const run=i<0?ramp(a.age,0,.06):1;
    const trail=i<0?0:.81*ramp(a.age-a.last,.024,.194);
    hemp.path(32,(p,u)=>{
      const v=mix(trail,run,u),angle=th0+foldAngle(th1-th0)*v,bow=Math.sin(v*PI);
      const rad=mix(r0,r1,v)+bow*1.24;
      p.set(middle.x+Math.sin(angle)*rad,mix(start.y,end.y,v)+bow*.55,middle.z+Math.cos(angle)*rad);
    },.061,'flash');
  }
  storm(g,h,m,a,cam){
    const rope=this.hemp,s=this.s,r=POWER_ROWS.storm,p=g.p;
    const age=a.after??-1,wind=Math.min(a.age,a.releaseAt??r.max);
    const t=wind+Math.max(0,age-.15),radius=r.ring[cam.aspect<.82?1:0],angle=t*r.deg*PI/180;
    const x=p.x,z=p.z,high=h.head.y+.52;
    const keepFree=(v,margin)=>{
      const d=Math.hypot(v.x-m.waist.x,v.z-m.waist.z),rad=1.66+margin;
      if(d<rad&&v.y<5.72){
        const f=towards(m.waist,v);v.x=m.waist.x+Math.sin(f)*rad;v.z=m.waist.z+Math.cos(f)*rad;
      }
      const body=Math.hypot(v.x-x,v.z-z);
      if(body<.54+margin&&v.y<h.head.y+.37){
        const f=towards(p,v);v.x=x+Math.sin(f)*(.54+margin);v.z=z+Math.cos(f)*(.54+margin);
      }
      v.y=Math.max(.04+margin,v.y);
    };
    if(age<.34){
      const extent=(.31+.92*ramp(wind,0,.29))*(1-ramp(age,.18,.34));
      const ring=(v,u)=>{
        const th=angle+TAU*u;
        v.set(x+Math.sin(th)*extent,high+.11*Math.cos(th),z+Math.cos(th)*extent);
        keepFree(v,.073);
      };
      const top=V3();ring(top,0);const handle=h.handR;
      rope.path(20,(q,u)=>{
        q.copy(handle).lerp(top,u);
        const d=q.distanceTo(h.head);
        if(d<.38&&u>.01)q.sub(h.head).normalize().multiplyScalar(.38).add(h.head);
      },.045,'storm');
      rope.path(72,ring,.049,'storm');
    }
    const q=V3(),dest=V3(),base=V3(),launch=V3();
    const {rig,items}=this.wind;
    rig.mesh.visible=age<.377;
    const pull=ramp(wind,0,.8);
    for(let j=0;j<items.length;j++){
      const it=items[j],level=it.layer,k=Math.floor(j/3),rank=(j*17)%40;
      const ring=radius+.35*level,turn=angle+a.angle+k*TAU/(level?13:14)+level*1.43;
      const half=it.w,land=.15+.20*rank/39;
      const part=ramp(wind,.005+rank*.002,.34+rank*.007),fly=ramp(age,land-.112,land);
      it.alpha=0;
      if(age>=land+.018){rig.off(j);continue}
      const origin=turn-angle,reach=ring*(.66+.68*(.5+.5*Math.sin(j*8.3)));
      base.set(clamp(x+Math.sin(origin)*reach,-14,14),half+.19,clamp(z+Math.cos(origin)*reach,-14,14));
      launch.set(x+ring*Math.sin(turn),3+2*level+.28*Math.sin(3*turn+j),z+ring*Math.cos(turn));
      q.copy(base).lerp(launch,part);keepFree(q,half);
      if(fly>0){
        dest.copy(m.waist).lerp(m.mouth,.11+.77*(rank%9)/8);
        const outward=towards(dest,q);
        dest.x+=Math.sin(outward)*(1.23+half);dest.z+=Math.cos(outward)*(1.23+half);
        q.lerp(dest,fly);q.y+=Math.sin(fly*PI)*.45;
      }
      const size=(1-ramp(age,land,land+.018))*(.58+.42*ramp(a.age,0,.12));
      const cloth=it.kind==='awning';
      rig.pose(j,-1,q.x,q.y,q.z,cloth?turn:turn+j*2.3,cloth?.22:.66*Math.cos(turn+j)+fly*3,cloth?.24*Math.sin(turn):.68*Math.sin(turn)+fly*4,size);
      it.v.copy(q);it.ring=ring;it.turn=turn;it.alpha=part*(1-fly)*(.44+.50*pull);
    }
    this.cart.mesh.visible=true;
    if(age>=.277){
      // A wheel crosses the lens before the cut. Resolve the same trolley
      // against the collar on the far side of that cut.
      const neck=m.mouth.clone().lerp(m.waist,.324);
      if(age<.51){
        const u=clamp((age-.277)/.210,0,1);
        const eye=V3(0,0,-.74).applyMatrix4(cam.matrixWorld);
        q.copy(eye).add(V3(-2.8*(1-u),7.2*(1-u*u),-1.5*(1-u)));
        this.cart.pose(0,-1,q.x,q.y,q.z,a.angle,1.55*u-.79,.22+.59*u,1.39);
      }else{
        const u=clamp((age-.51)/.04,0,1);
        q.copy(neck);q.y+=.35+2.12*(1-u*u);q.x+=.18*Math.sin(a.angle);q.z+=.18*Math.cos(a.angle);
        this.cart.pose(0,-1,q.x,q.y,q.z,a.angle+.38,.76-.54*u,-.29,1.18);
      }
    }
  }
  after(g,h,m,cam){
    const a=g.action,rope=this.hemp;
    if(!a&&!this.wasActive)return;
    this.wasActive=!!a;rope.clear();rope.g=g;rope.h=h;rope.m=m;
    this.wind.rig.mesh.visible=this.cart.mesh.visible=false;
    for(let i=0;i<4;i++)this.cart.off(i);
    if(this.flash)this.flashLine(g,h,m,a);
    if(a?.id==='storm')this.storm(g,h,m,a,cam);
    rope.commit(this.flash?1:0);rope.veg.mesh.visible=false;
    if(rope.line.visible||this.wind.rig.mesh.visible||this.cart.mesh.visible){
      const inv=(this.inverseWorld??=new THREE.Matrix4()).copy(this.s.platform.matrixWorld).invert();
      const eye=(this.eyeLocal??=V3()).copy(cam.position).applyMatrix4(inv);
      const ray=(this.rayLocal??=V3()).subVectors(h.waist,h.head).multiplyScalar(.36).add(h.head).sub(eye);
      const far=Math.min(6,ray.length()-.15);ray.normalize();
      const q=this.testPoint??=V3();
      for(let i=0;rope.line.visible&&i<rope.num;i++){
        q.subVectors(rope.v[i],eye);const along=q.dot(ray);
        if(along>0&&along<far&&q.lengthSq()-along*along<.23)rope.line.visible=false;
      }
      if(this.wind.rig.mesh.visible)this.wind.items.forEach((it,i)=>{
        if(it.v.distanceToSquared(eye)<12.25){this.wind.rig.off(i);it.alpha=0}
      });
      if(this.cart.mesh.visible&&q.setFromMatrixPosition(this.cart.bones[0]).distanceToSquared(eye)<12.25)this.cart.mesh.visible=false;
    }
  }
  accents(ink,g,h,cam){
    const a=g.action,e=g.duel.e,p=g.p,m=this.s.gm;
    const ray=(c,angle,min,max,w,color,alpha,tip=.04)=>{
      if(ink.i+6>ink.xy.count||alpha<.008)return;
      const ax=V3(Math.cos(angle),Math.sin(angle),0).applyQuaternion(cam.quaternion);
      const side=V3(-Math.sin(angle),Math.cos(angle),0).applyQuaternion(cam.quaternion);
      const l=c.clone().addScaledVector(ax,min),r=c.clone().addScaledVector(ax,max);
      ink.strip(l.clone().addScaledVector(side,w),l.addScaledVector(side,-w),r.clone().addScaledVector(side,w*tip),r.addScaledVector(side,-w*tip),color,alpha,alpha);
    };
    const impact=g.lastImpact;
    if(impact?.closed&&g.clock-impact.at<.23){
      const f=(g.clock-impact.at)/.23,origin=impact.pin??=m.top.clone();
      for(let i=0;i<11;i++){
        const theta=i*2.4,y=.035+.23*f,s=.09+f*(i%3*.09+.52);
        const v=origin.clone().add(V3(s*Math.sin(theta),y+Math.cos(i*19)*f*.19,s*Math.cos(theta)));
        ray(v,theta+.6,0,.09+.13*f,.051+.046*f,i%3?[.78,.54,.37]:ink.ivory,.7*(1-f),.57);
      }
    }
    if(!a&&g.ice>0){
      const scale=g.ice>0?ramp(g.ice,0,.04):.85;
      ink.arc(p.x,p.z,.04,.82,0,TAU,.34*scale);
      ink.arc(p.x,p.z,.86,1,0,TAU,.94*scale);
    }
    if(e.state==='vanish'||e.state==='rise'){
      const u=e.age/e.duration,v=e.state==='vanish'?u:1-u;
      for(let i=0;i<15;i++){
        const dx=.22*(i-7);
        const q=V3(e.x+dx*Math.cos(e.yaw),.22+v*.21,e.z-dx*Math.sin(e.yaw));
        ray(q,1.48+.05*Math.sin(i),0,(5.72-.514*Math.abs(i-7))*(1-v*v),.22+.045*Math.cos(i),this.black,.91*Math.sin(v*PI));
      }
    }
    if(this.flash&&a.hits&&a.age-a.last<.12){
      const c=m.mark.clone().lerp(cam.position,-.055);
      for(let i=0;i<17;i++){
        const th=i*2.4+a.hits*.83;
        ray(c,th,.13+.09*Math.cos(i*6.7),.73+.74*(1+Math.sin(i*6.91)),i%4?.033:.062,i%5?ink.ivory:ink.orange,.97);
      }
    }
    if(a?.id==='stop'){
      const mark=a.marks.at(-1),b=p.attack;
      if(mark&&b&&b.contact&&a.age-mark.time<.115){
        const c=b.type===0?h.handL:h.handR;
        for(let i=0;i<4;i++)ray(c,i*1.57+.25,.028,.18,.025,ink.ivory,.86);
      }
    }
    if(a?.id==='storm'&&this.wind.rig.mesh.visible){
      for(const it of this.wind.items){
        if(it.alpha<.01)continue;
        const q=it.v,v=it.turn,w=it.w,rad=it.ring;
        let low,high;
        for(let j=0;j<=7;j++){
          const f=j/7,b=v-f*25*PI/180;
          const x=q.x+rad*(Math.sin(b)-Math.sin(v)),z=q.z+rad*(Math.cos(b)-Math.cos(v));
          const size=w*(1-.69*f),dy=.22*Math.sin(f*PI);
          const lo=V3(x,q.y-size+dy,z),hi=V3(x,q.y+size+dy,z);
          if(j)ink.strip(low,high,lo,hi,it.col,it.alpha*(1-(j-1)/8),it.alpha*(1-j/8));
          low=lo;high=hi;
        }
      }
    }
    if(a?.id==='storm'&&a.after>=.15&&a.after<.39){
      for(let i=Math.max(0,a.hits-5);i<a.hits;i++){
        const c=m.waist.clone().lerp(m.mouth,.42+.24*Math.sin(i*5)).lerp(cam.position,.138);
        for(let j=0;j<3;j++)ray(c,2.4*i+.54*j,.22,.67+.24*j,.036,j===0?ink.orange:ink.ivory,.96);
      }
    }
  }
}

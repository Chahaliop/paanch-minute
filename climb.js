"use strict";
// Aim into a posed waist, mouth or lid. Solve the stopping point against
// its front triangles, so a tilted lid cannot leave a fist in empty air.
class ContactSkin{
  constructor(giant){
    this.rig=giant;
    const geo=giant.mesh.geometry,index=geo.index.array,j=geo.attributes.joint;
    this.pos=geo.attributes.position;this.life=geo.attributes.life;
    this.faces=new Map();
    for(const n of [1,2,3,4,5,6,10,14,15,16,22,23,24,26,27,28,30,31,32,34])this.faces.set(n,[]);
    for(let i=0;i<index.length;i+=3){
      const n=j.getX(index[i]),ids=this.faces.get(n);
      if(ids&&j.getX(index[i+1])===n&&j.getX(index[i+2])===n)ids.push(index[i],index[i+1],index[i+2]);
    }
    this.inverse=new THREE.Matrix4();
    for(const k of ['o','dir','a','ab','ac','pv','q','t','dest','origin','toward'])this[k]=V3();
  }
  at(b,m){
    if(!b?.inReach)return null;
    if(b.landPoint)return b.landPoint;
    const high=b.type===2,H=this.rig.head,anchor=this.dest.copy(m[b.cfg.aim]);
    const level=this.rig.mesh.material.uniforms.floorNow.value;
    const bare=this.rig.bare&&b.type;
    if(b.anchor)anchor.copy(b.anchor);
    else if(bare)anchor.copy(m.waist).lerp(m.mouth,.48);
    else if(high)anchor.set(0,[.64,.28,.26,.60][this.rig.kind],.08).applyMatrix4(this.rig.bones[H[0]]);
    else if(!b.type&&!b.rapid)anchor.set(-m.coilOffset,0,0).applyMatrix4(m.waistMatrix);
    const d=this.toward.set(-Math.sin(b.facing),0,-Math.cos(b.facing));
    if(high){
      if(!b.flash)anchor.addScaledVector(d,-.51);
      d.set(0,-1,0);
    }
    const from=this.origin.copy(anchor).addScaledVector(d,-5);
    const {o,dir,a,ab,ac,pv,q,t,pos}=this;
    let best=6;
    const faces=this.rig.kind===1?[H[1],H[0],H[2],34]:[H[1],H[0],H[2]];
    const groups=b.parts||(bare?[1,5,14]:(b.type||b.rapid)?faces:[1,10,16]);
    for(const n of new Set([...groups,5,6,14,15])){
      if(this.rig.bones[n].elements[13]<-40)continue;
      const ids=this.faces.get(n),inv=this.inverse.copy(this.rig.bones[n]).invert();
      o.copy(from).applyMatrix4(inv);
      dir.copy(from).add(d).applyMatrix4(inv).sub(o);
      for(let i=0;i<ids.length;i+=3){
        if(this.life&&(level<this.life.getX(ids[i])||level>this.life.getY(ids[i])))continue;
        a.fromBufferAttribute(pos,ids[i]);ab.fromBufferAttribute(pos,ids[i+1]).sub(a);ac.fromBufferAttribute(pos,ids[i+2]).sub(a);
        pv.crossVectors(dir,ac);const det=ab.dot(pv);
        if(Math.abs(det)<1e-8)continue;
        t.copy(o).sub(a);const u=t.dot(pv)/det;
        if(u<0||u>1)continue;
        q.crossVectors(t,ab);const v=dir.dot(q)/det;if(v<0||u+v>1)continue;
        const depth=ac.dot(q)/det;if(depth>0&&depth<best)best=depth;
      }
    }
    if(best<6)anchor.copy(from).addScaledVector(d,best-.028);
    else if(!high)anchor.addScaledVector(d,b.type?-.78:-.88);
    if(b.landed)b.landPoint=anchor.clone();
    return anchor;
  }
}

// A single batched ink layer. Painted warnings follow the live attack
// and the two ribbons remember the real path of the knuckles.
class YardInk{
  constructor(scene){
    const geo=new THREE.BufferGeometry();
    this.xy=new THREE.Float32BufferAttribute(new Float32Array(5500*3),3);
    this.col=new THREE.Float32BufferAttribute(new Float32Array(5500*4),4);
    geo.setAttribute('position',this.xy);geo.setAttribute('shade',this.col);
    const mat=new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,depthWrite:false,
      vertexShader:'attribute vec4 shade;varying vec4 tone;void main(){tone=shade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec4 tone;void main(){gl_FragColor=tone;}'});
    this.mesh=new THREE.Mesh(geo,mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=7;
    this.fist=[];this.rivalPaint=[[.60,.31,.17],[.63,.69,.74],[.48,.225,.28],[.31,.38,.47]];this.strokes=[[-1,-.42,.30],[-.30,.34,0],[.46,1,.18]];
    this.bands=[[],[]];this.orange=[224/255,105/255,58/255];this.ivory=[1,.987,.947];scene.add(this.mesh);
  }
  pt(p,c,a){this.xy.setXYZ(this.i,p.x,p.y,p.z);this.col.setXYZW(this.i++,c[0],c[1],c[2],a)}
  strip(a,b,c,d,col,alpha,beta=alpha){
    this.pt(a,col,alpha);this.pt(b,col,alpha);this.pt(c,col,beta);
    this.pt(b,col,alpha);this.pt(d,col,beta);this.pt(c,col,beta);
  }
  arc(x,z,inner,r,angle,span,alpha){
    if(r<=inner||span<=.001)return;
    const segments=Math.ceil(span*9);
    let a,b;
    for(let i=0;i<=segments;i++){
      const t=angle+span*i/segments,s=Math.sin(t),c=Math.cos(t);
      const l=V3(x+inner*s,.073,z+inner*c),h=V3(x+r*s,.073,z+r*c);
      if(i)this.strip(a,b,l,h,this.ivory,alpha);
      a=l;b=h;
    }
  }
  warning(g){
    const e=g.duel.e;
    if(e.state==='wind'||e.state==='dash'){
      const f=clamp(e.age/e.duration,0,1),v=e.state==='wind'?f:1;
      if(e.atk==='blow'){
        const n=norm(e.ax-e.x,e.az-e.z),d=Math.hypot(e.ax-e.x,e.az-e.z)+.88;
        const at=(u,w)=>V3(e.x+n.x*u+n.z*w,.087,e.z+n.z*u-n.x*w);
        const band=(a,b,w,h,alpha)=>this.strip(at(a,w),at(a,h),at(b,w),at(b,h),this.ivory,alpha);
        band(0,d,-1,1,.135);
        for(const j of [-1,1])band(0,d,j,j*1.087,.96);
        band(0,d*v,-1,1,.29);band(Math.max(0,d*v-.091),d*v,-1,1,.91);
      }else if(e.atk==='sweep'){
        const start=e.yaw-PI/2;
        this.arc(e.x,e.z,1.15,5.1,start,PI,.118);
        this.arc(e.x,e.z,5,5.12,start,PI,.95);this.arc(e.x,e.z,4.67,4.97,start,v*PI,.72);
        if(e.state==='dash')this.arc(e.x,e.z,1.16,5.1,start+PI*f-.029,.058,.94);
      }else if(e.atk==='steam'){
        const t=e.state==='wind'?e.age:9,R=[2.4,3.9,5.4],n=Math.min(2,Math.floor(t/FIGHT_RULES.steam.beat)),q=ramp(t-n*FIGHT_RULES.steam.beat,0,.10),r=mix(n?R[n-1]:0,R[n],q);
        this.arc(e.x,e.z,.9,r,0,TAU,.15);this.arc(e.x,e.z,r-.14,r,0,TAU,.95);
      }else if(e.atk==='spin'){
        const n=norm(e.ax-e.x,e.az-e.z),d=Math.hypot(e.ax-e.x,e.az-e.z);
        const at=(u,w)=>V3(e.x+n.x*u+n.z*w,.087,e.z+n.z*u-n.x*w);
        const band=(a,b,w,h,alpha)=>this.strip(at(a,w),at(a,h),at(b,w),at(b,h),this.ivory,alpha);
        if(e.state==='wind'){band(0,d,-1.5,1.5,.15);for(const j of [-1.5,1.5])band(0,d,j,j*1.08,.95);band(0,d*v,-1.5,1.5,.2);band(Math.max(0,d*v-.14),d*v,-1.5,1.5,.95)}
      }else if(e.atk==='roll'){
        this.arc(e.x,e.z,3.2,6,0,TAU,.15);this.arc(e.x,e.z,3.14,3.26,0,TAU,.95);this.arc(e.x,e.z,5.94,6.06,0,TAU,.95);
        if(e.state==='wind')this.arc(e.x,e.z,3.2,6,e.yaw-PI/2,TAU*v,.18);
      }else{
        this.arc(e.ax,e.az,.64,1.4,0,TAU,.17);
        this.arc(e.ax,e.az,1.39,1.52,0,TAU,.95);
        this.arc(e.ax,e.az,1.58,1.73,0,TAU*v,.88);
      }
    }
    for(const r of g.rings){
      this.arc(r.x,r.z,Math.max(.03,r.r-.48),r.r,0,TAU,.32);
      this.arc(r.x,r.z,r.r,r.r+.127,0,TAU,.91);
    }
  }
  puff(x,y,z,r,cam){
    const o=V3(x,y,z),eye=cam.position,along=V3().setFromMatrixColumn(cam.matrixWorld,1),right=V3().setFromMatrixColumn(cam.matrixWorld,0);
    // Limit jets in screen space too. A near nozzle can fill the frame.
    const span=2*o.distanceTo(eye)*Math.tan(cam.fov*PI/360);
    r=Math.min(r*.50,span*Math.min(1,cam.aspect)*.094);
    if(r<.02)return;
    const flip=Math.sin(x*17+z*11)>0?1:-1;right.multiplyScalar(flip);
    const a=V3(),b=V3(),pt=(q,u,v)=>q.copy(o).addScaledVector(right,(u+.38*v)*r).addScaledVector(along,v*r);
    const jet=[[-.18,-.86],[-.73,.25],[-.31,.14],[-.58,.93],[.02,.62],[.43,1.16],[.33,.49],[.75,.74],[.24,-.19]];
    for(let i=0;i<jet.length;i++){
      pt(a,...jet[i]);pt(b,...jet[(i+1)%jet.length]);
      const c=i<4?[.64,.70,.76]:this.ivory;
      this.pt(o,c,.63);this.pt(a,c,.81);this.pt(b,c,.81);
    }
  }
  steam(g,camera){
    const e=g.duel.e;if(e.atk!=='steam')return;
    if(e.state==='wind'){
      const n=Math.min(2,Math.floor(e.age/.42)),q=(e.age-n*.42)/.34,top=this.topMark;
      if(q<1&&top)for(let i=0;i<3+n;i++){const a=i*2.4+n,s=.16+.22*n*.6;this.puff(top.x+Math.sin(a)*.5*q*(1+n*.4),top.y+.2+1.5*q+.25*i*q,top.z+Math.cos(a)*.4*q,(s+.35*q)*(q<.6?1:1-(q-.6)/.4),camera)}
    }
    const t=e.state==='dash'?e.age:e.state==='recover'?.2+e.age:9;
    if(t<.75)for(let i=0;i<26;i++){const a=i*2.399,far=.35+.65*((i*7)%26)/26,k=Math.min(1,t/.2),R=5.4*far*(1-(1-k)*(1-k)),s=(.6+.7*((i*5)%7)/6)*k*(t<.3?1:Math.max(0,1-(t-.3)/.45));
      this.puff(e.x+Math.sin(a)*R,.55+.9*((i*3)%5)/5+.6*Math.max(0,t-.2),e.z+Math.cos(a)*R,s,camera)}
  }
  fragments(g){
    const c=g.swap;
    if(!c||c.from!==0)return;
    const T=g.clock-c.start;
    if(T<0||T>.8)return;
    for(let i=0;i<14;i++){
      const a=i*2.399,v=2.2+((i*5)%7)*.55,r=(.24+.05*((i*3)%6))*(1-ramp(T,.65,.8));
      const centre=V3(c.x+Math.sin(a)*v*T,Math.max(r*1.15,4.8+(1.5+((i*4)%5)*.9)*T-16*T*T),c.z+Math.cos(a)*v*T);
      const o=this.turn||(this.turn=new THREE.Object3D());o.rotation.set(T*9+i,T*7*(i%2?1:-1),i);
      const col=i%3?[178/255,99/255,59/255]:[98/255,54/255,39/255];
      for(const [x,y] of [[-1,-.5],[.9,-.7],[.3,1]])this.pt(V3(x*r,y*r,0).applyQuaternion(o.quaternion).add(centre),col,1);
    }
  }
  clayTrail(g,m,camera){
    const e=g.duel.e,list=this.fist,now=g.time;
    if(g.visitor||g.action||this.two||!m||e.atk==='stomp'||FIGHT_RULES[e.atk]?.special||g.swap||g.flightEnd){list.length=0;return}
    if(list.length&&(this.trailId!==e.attackId||now<list.at(-1).t))list.length=0;
    this.trailId=e.attackId;
    if((e.state==='dash'||e.state==='slam'&&e.age<.05)&&list.at(-1)?.t!==now){
      list.push({t:now,p:m.fist.clone()});
    }
    while(list.length&&now-list[0].t>.13)list.shift();
    if(list.length<2)return;
    // Fit a single quadratic through the motion history by distance. A short
    // frame or a slow impact must not leave a corner or a second wrist.
    const first=list[0].p,last=list.at(-1).p;
    const span=last.distanceTo(first);if(span<.07)return;
    let len=0,d=0;const handle=V3(),offset=V3();
    for(let j=1;j<list.length;j++){
      len+=list[j].p.distanceTo(list[j-1].p);list[j].s=len;
    }
    for(let j=1;j<list.length-1;j++){
      const a=list[j].s/len,b=1-a,w=2*a*b;
      offset.copy(list[j].p).addScaledVector(first,-b).addScaledVector(last,-a);
      handle.addScaledVector(offset,w);d+=w*w;
    }
    if(d>1e-7)handle.multiplyScalar(1/d);
    if(handle.length()>.44*span)handle.setLength(.44*span);
    handle.addScaledVector(first,.5).addScaledVector(last,.5);
    const point=V3(),vel=V3(),normal=V3(),prior=V3(),view=V3();
    const wet=.92*(1-ramp(now-list.at(-1).t,0,.13));
    for(const [lo,hi,skip] of this.strokes){
      const mid=(lo+hi)*.5,half=(hi-lo)*.5;
      let a,b;
      for(let j=0;j<=15;j++){
        const part=j/15,u=skip+(1-skip)*part,q=1-u;
        point.copy(first).multiplyScalar(q*q).addScaledVector(handle,2*q*u).addScaledVector(last,u*u);
        vel.copy(handle).sub(first).multiplyScalar(q).addScaledVector(last,u).addScaledVector(handle,-u);
        normal.crossVectors(vel,view.copy(camera.position).sub(point));
        if(normal.lengthSq()<1e-8)normal.copy(prior);else normal.normalize();
        if(j&&prior.dot(normal)<0)normal.negate();
        prior.copy(normal);
        const width=half*Math.pow(part,.73),c=point.clone().addScaledVector(normal,.70*(mid+width));
        const h=point.clone().addScaledVector(normal,.70*(mid-width));
        if(j)this.strip(a,b,c,h,this.rivalPaint[g.kind],wet);
        a=c;b=h;
      }
    }
  }
  draw(g,h,camera,m){
    this.i=0;
    if(this.two){
      this.fist.length=this.bands[0].length=this.bands[1].length=0;
      this.mesh.visible=false;return;
    }
    if(!g.action&&!g.visitor){this.warning(g);this.topMark=m.top;this.steam(g,camera)}
    if(!g.visitor)this.fragments(g);
    const swing=g.p.attack,t=g.heroTime;
    for(let j=0;j<2;j++){
      const list=this.bands[j];
      const point=j?h.handR:h.handL;
      const active=swing&&(swing.type===j||swing.type===2)&&swing.age<swing.cfg.contact+.006;
      if(!active||g.visitor&&g.visitor.stage!=='duel'||list.length&&list.at(-1).p.distanceToSquared(point)<.000012){
        list.length=0;continue;
      }
      if(active){
        if(list.at(-1)?.s!==swing)list.length=0;
        if(list.at(-1)?.t!==t)list.push({p:(j?h.handR:h.handL).clone(),t,s:swing});
      }
      while(list.length&&t-list[0].t>.12)list.shift();
      if(list.length<2)continue;
      const last=list.at(-1),end=last.p,start=list[0].p.clone();if(start.distanceTo(end)>1.5)start.sub(end).setLength(1.5).add(end);
      const life=1-clamp((t-last.t)/.12,0,1);
      const chord=end.clone().sub(start),len=chord.length();
      if(len<.04)continue;
      const control=list[Math.floor((list.length-1)*.5)].p.clone();
      const midpoint=start.clone().lerp(end,.5),offset=control.clone().sub(midpoint);
      if(offset.length()>.32*len)offset.setLength(.32*len);
      control.copy(midpoint).addScaledVector(offset,1.27);
      const pt=V3(),axis=V3(),norm=V3();let pa,pb;
      for(let i=0;i<=14;i++){
        const u=i/14,v=1-u;
        pt.copy(start).multiplyScalar(v*v).addScaledVector(control,2*u*v).addScaledVector(end,u*u);
        axis.copy(control).sub(start).multiplyScalar(v).addScaledVector(end,u).addScaledVector(control,-u);
        norm.crossVectors(axis,camera.position.clone().sub(pt)).normalize();
        const w=(g.visitor?.045:last.s.type===2?.152:.124)*life*u**.78;
        const left=pt.clone().addScaledVector(norm,w),right=pt.clone().addScaledVector(norm,-w);
        if(i)this.strip(pa,pb,left,right,this.orange,life*(.24+.73*(i-1)/14),life*(.24+.73*u));
        pa=left;pb=right;
      }
    }
    this.clayTrail(g,m,camera);
    this.powers?.accents(this,g,h,camera);
    this.guest?.ink(g,this,h,camera);
    this.mesh.geometry.setDrawRange(0,this.i);this.mesh.visible=!!this.i;
    this.xy.needsUpdate=this.col.needsUpdate=true;
  }
}

// Drawing-space contact pass. No changes to simulation positions or clocks.
// Cache the 12 level sections of each mesh once in bone space. The inverse
// transforms carry their elliptical sections with a turning, stretching rig.
class PaintedBodies {
 constructor(stage){
  this.stage=stage;this.offset=V3();this.live=[];this.shapes=[];
  this.units=[.15,.20,.19,.18,.10,.09,.075,.075,.07,.10,.09,.075,.075,.07].map(r=>({p:V3(),r}));
  this.candidates=[0,.75,-.75,1.45,-1.45];this.station=[null,null];
  const rig=stage.giant,{joint,position:p,stroke,life}=rig.mesh.geometry.attributes;
  for(const id of [1,10,16,5,6,14,15,17,18,19,20,8,9,2,3,4,7,22,23,24,25,26,27,28,29,30,31,32,33,34]){
   const rows=[],points=[];
   let lo=Infinity,hi=-Infinity;
   for(let i=0;i<p.count;i++){
    if(joint.getX(i)!==id||stroke&&stroke.getX(i)<0)continue;
    points.push(i);const y=p.getY(i);lo=Math.min(lo,y);hi=Math.max(hi,y);
   }
   if(!points.length)continue;
   const size=Math.max(.002,(hi-lo)/12);
   for(let i=0;i<12;i++){
    const y=lo+(i+.5)*size;
    let x=Infinity,z=x,X=-x,Z=-x,near=Infinity;
    for(const j of points)near=Math.min(near,Math.abs(p.getY(j)-y));
    for(const j of points){
     if(Math.abs(p.getY(j)-y)>Math.max(.64*size,near+.002))continue;
     x=Math.min(x,p.getX(j));X=Math.max(X,p.getX(j));
     z=Math.min(z,p.getZ(j));Z=Math.max(Z,p.getZ(j));
    }
    rows.push({x:(x+X)*.5,z:(z+Z)*.5,a:Math.max(.012,(X-x)*.485),c:Math.max(.012,(Z-z)*.485)});
   }
   this.shapes.push({id,lo,hi,size,rows,inv:new THREE.Matrix4(),center:V3()});
  }
 }
 measure(){
  const giant=this.stage.giant;this.live.length=0;
  for(const c of this.shapes){
   const b=giant.bones[c.id],e=b.elements;
   if(e[13]<-35||Math.abs(b.determinant())<.00001)continue;
   c.inv.copy(b).invert();
   const a=c.inv.elements;
   c.rx=Math.hypot(a[0],a[4],a[8]);c.ry=Math.hypot(a[1],a[5],a[9]);c.rz=Math.hypot(a[2],a[6],a[10]);
   c.center.set(0,(c.lo+c.hi)*.5,0).applyMatrix4(b);
   const r=Math.max(...c.rows.map(s=>Math.max(Math.abs(s.x)+s.a,Math.abs(s.z)+s.c)));
   c.bound=1.04*Math.hypot((c.hi-c.lo)*.5*Math.hypot(e[4],e[5],e[6]),r*Math.max(Math.hypot(e[0],e[1],e[2]),Math.hypot(e[8],e[9],e[10])));
   this.live.push(c);
  }
 }
 // Intersect the ray with every occupied slab, taking the nearer exit
 // of its flat cap and its elliptical side. A tilted arm isn't a sphere.
 exit(p,r,d,at=0){
  const X=p.x+at*d.x,Y=p.y+at*d.y,Z=p.z+at*d.z;let best=0;
  for(const c of this.live){
   const v=c.center;
   if((v.x-X)**2+(v.y-Y)**2+(v.z-Z)**2>(c.bound+r+.06)**2)continue;
   const e=c.inv.elements,dy=e[1]*d.x+e[5]*d.y+e[9]*d.z;
   const y=e[1]*X+e[5]*Y+e[9]*Z+e[13]-c.lo,sy=r*c.ry;
   if(y < -sy || y>c.hi-c.lo+sy)continue;
   const x=e[0]*X+e[4]*Y+e[8]*Z+e[12],z=e[2]*X+e[6]*Y+e[10]*Z+e[14];
   const u=e[0]*d.x+e[4]*d.y+e[8]*d.z,w=e[2]*d.x+e[6]*d.y+e[10]*d.z;
   const j0=Math.max(0,Math.floor((y-sy)/c.size)),j1=Math.min(11,Math.floor((y+sy)/c.size));
   for(let j=j0;j<=j1;j++){
    const s=c.rows[j],a=s.a+r*c.rx,b=s.c+r*c.rz,U=(x-s.x)/a,V=(z-s.z)/b,C=U*U+V*V-1;
    if(C>=0)continue;
    const du=u/a,dv=w/b,A=du*du+dv*dv,B=U*du+V*dv;
    const side=A<1e-10?1e4:(Math.sqrt(B*B-A*C)-B)/A;
    const cap=dy>1e-7?((j+1)*c.size+sy-y)/dy:dy< -1e-7?(j*c.size-sy-y)/dy:1e4;
    best=Math.max(best,Math.min(side,cap));
   }
  }
  return best;
 }
 free(p,r,d,cap=2){
  let t=0;
  for(let k=0;k<10&&t<cap;k++){const a=this.exit(p,r,d,t);if(a<.0001)break;t+=a+.003}
  return Math.min(cap,t);
 }
 root(d,n,cap=2){
  let t=0;
  for(let k=0;k<9&&t<cap;k++){
   let dist=0;
   for(let i=0;i<n;i++){const {p,r}=this.units[i];dist=Math.max(dist,this.exit(p,r,d,t))}
   if(dist<.0001)break;t+=dist+.004;
  }
  return Math.min(t,cap);
 }
 sample(h,b){
  const a=this.units;
  a[0].p.copy(h.head);a[1].p.set(0,.37,0).applyMatrix4(b[1]);
  a[2].p.set(0,.118,0).applyMatrix4(b[1]);a[3].p.set(0,0,0).applyMatrix4(b[42]);
  for(let i=0;i<2;i++){
   const k=i?9:4,j=i?16:10;
   a[k].p.set(0,.51,0).applyMatrix4(b[j]);a[k+1].p.copy(i?h.kneeR:h.kneeL);
   a[k+2].p.set(0,.53,0).applyMatrix4(b[j+1]);
   a[k+3].p.set(0,.073,-.155).applyMatrix4(b[j+2]);a[k+4].p.set(0,.078,.071).applyMatrix4(b[j+2]);
  }
 }
 boots(actor,h,d,ground,t){
  const b=actor.rig.bones,inv=(this.base??=new THREE.Matrix4()).copy(b[0]).invert();
  for(let i=0;i<2;i++){
   const j=i?16:10,k=i?9:4,shoe=b[j+2],pt=i?h.footR:h.footL,knee=i?h.kneeR:h.kneeL;
   const shift=V3();let anchor=this.station[i];
   if(ground){
    if(!anchor||anchor.p.distanceToSquared(pt)>1.21)anchor=this.station[i]={p:pt.clone(),at:-3};
    if(anchor.p.distanceTo(pt)>.24&&!anchor.to){anchor.from=anchor.p.clone();anchor.to=pt.clone();anchor.at=t}
    if(anchor.to){
     const u=ramp(t-anchor.at,0,.133);anchor.p.copy(anchor.from).lerp(anchor.to,u);
     shift.y=.062*Math.sin(PI*u);if(u>=1)anchor.to=null;
    }
    shift.x=anchor.p.x-pt.x;shift.z=anchor.p.z-pt.z;
   }else this.station[i]=null;
   const fold=V3(d.x,ground?0:.54,d.z).normalize();
   let boot=0;
   for(const w of [k+3,k+4]){
    const u=this.units[w];boot=Math.max(boot,this.free(u.p.clone().add(shift),u.r,fold,.61));
   }
   shift.addScaledVector(fold,boot);
   const rear=Math.max(this.free(knee,.09,d,.38),this.free(this.units[k+2].p,.075,d,.38),this.free(this.units[k].p,.10,d,.38));
   if(shift.lengthSq()<1e-9&&rear<.001)continue;
   pt.add(shift);shoe.elements[12]+=shift.x;shoe.elements[13]+=shift.y;shoe.elements[14]+=shift.z;
   const root=V3().setFromMatrixPosition(b[j]).applyMatrix4(inv);
   const ankle=V3(0,.13,.009).applyMatrix4(shoe).applyMatrix4(inv);
   if(ground&&rear===0&&boot===0){
    knee.copy(actor.bend(root,ankle,V3(i?.31:-.31,-.022,-1),.455,.468)).applyMatrix4(b[0]);
   }else knee.addScaledVector(shift,.48).addScaledVector(d,rear);
   const q=knee.clone().applyMatrix4(inv);
   actor.segment(j,0,root,q,.724);actor.segment(j+1,0,q,ankle,.69);
  }
 }
 // Clip the knuckles at the first obstruction, then solve both links
 // around a pole outside the shirt. The wrist stays on the hand.
 glove(actor,h,side,attack,out){
  const key=side<0?'L':'R',el=h['elbow'+key],p=h['hand'+key],s=h['shoulder'+key];
  const along=p.clone().sub(s),len=along.length();if(len<.001)return;
  along.multiplyScalar(1/len);
  const back=along.clone().negate();
  let cut=this.free(p,.037,back,Math.max(0,len-.255));
  if(attack){
   for(let i=1;i<8;i++){
    const t=len*i/8,q=s.clone().addScaledVector(along,t);
    if(this.exit(q,.037,back)>0){cut=Math.max(cut,len-t+this.free(q,.037,back,t));break}
   }
  }
  const point=p.clone().addScaledVector(back,Math.min(len-.255,cut));
  if(this.exit(point,.041,out)>.003)point.addScaledVector(out,this.free(point,.041,out,.36));
  const axis=side<0?h.shoulderL.clone().sub(h.shoulderR):h.shoulderR.clone().sub(h.shoulderL);
  axis.normalize().addScaledVector(out,.85);axis.y-=.14;axis.normalize();
  const clearance=(e,end)=>Math.max(this.exit(e,.073,axis),this.exit(e.clone().lerp(end,.37),.066,axis),this.exit(e.clone().lerp(end,.72),.055,axis));
  let cost=clearance(el,point);
  if(!cut&&!cost&&point.distanceToSquared(p)<.000001)return;
  const inv=(this.chest??=new THREE.Matrix4()).copy(actor.rig.bones[1]).invert();
  const grip=point.applyMatrix4(inv),hint=el.clone().sub(s).transformDirection(inv);
  const dir=axis.transformDirection(inv),def=hint.clone(),opt=hint.clone(),twist=side*.14;
  let best=Infinity;
  for(const a of [0,.43,1,2.2,5.6]){
   const n=def.copy(hint).addScaledVector(dir,a);
   actor.arm(side,grip.x,grip.y,grip.z,n.x,n.y,n.z,twist);
   cost=clearance(el,p)+this.exit(p,.036,out);
   if(cost<best){best=cost;opt.copy(n)}
   if(cost<.002)return;
  }
  actor.arm(side,grip.x,grip.y,grip.z,opt.x,opt.y,opt.z,twist);
 }
 flashStep(h,cam,shots){
  const stage=this.stage,space=stage.platform.matrixWorld;
  const inv=(this.invSpace??=new THREE.Matrix4()).copy(space).invert();
  const dir=cam.position.clone().applyMatrix4(inv).sub(h.waist);
  dir.y=0;dir.normalize();
  this.sample(h,stage.man.rig.bones);
  const t=this.root(dir,14,2.2);
  if(t>0){
   moveActor(stage.man,h,dir.clone().multiplyScalar(t));
   cam.position.addScaledVector(dir.clone().transformDirection(space),t*.8);
   shots.safeCamera(h.waist.clone().applyMatrix4(space));cam.updateMatrixWorld(true);
  }
  this.boots(stage.man,h,dir,false,0);
  for(const side of [-1,1])this.glove(stage.man,h,side,true,dir);
 }
 place(g,h,m){
  const s=this.stage,b=s.man.rig.bones;
  const now=g.reelTime,dt=this.duel===g.duel?clamp(now-this.t,0,.067):1/30;
  if(this.duel!==g.duel){this.offset.set(0,0,0);this.station.fill(null)}
  this.duel=g.duel;this.t=now;
  this.measure();
  if(!s.giant.mesh.visible||!s.man.mesh.visible||g.absent()||g.visitor&&['hang','fly','climb'].includes(g.visitor.stage)){
   this.offset.set(0,0,0);this.station.fill(null);return;
  }
  const strike=!!(g.p.attack||s.powers.flash)&&!g.visitor;
  const axis=g.p.attack?.facing??g.p.yaw;
  const d=V3(h.waist.x-m.waist.x,0,h.waist.z-m.waist.z);
  if(d.lengthSq()<.08)d.set(Math.sin(axis),0,Math.cos(axis));else d.normalize();
  const n=strike?4:14;
  if(s.powers.flash&&!g.visitor){
   this.offset.set(0,0,0);this.station.fill(null);return;
  }
  this.sample(h,b);
  let best=this.root(d,n),dx=best*d.x,dz=best*d.z;
  if(best>.085){
   const q=V3();
   for(let i=1;i<this.candidates.length;i++){
    const a=this.candidates[i],c=Math.cos(a),f=Math.sin(a);
    q.set(c*d.x+f*d.z,0,c*d.z-f*d.x);
    const v=this.root(q,n);
    if(v+.038<best){best=v;dx=q.x*v;dz=q.z*v}
   }
  }
  const delta=V3(dx,0,dz).sub(this.offset),speed=best>.001?45:5;
  if(delta.length()>dt*speed)delta.setLength(dt*speed);
  this.offset.add(delta);
  // A cut or an abrupt turn may skip the start of a push. Clear any
  // residual overlap on that same picture, without an extra game step.
  if(best>0){
   for(const a of this.units)a.p.add(this.offset);
   const more=this.root(d,n);
   if(more>.003)this.offset.addScaledVector(d,more);
   if(this.offset.length()>2)this.offset.setLength(2);
  }
  moveActor(s.man,h,this.offset);
  this.sample(h,b);
  const still=!strike&&!g.airMove&&!g.landing&&!g.charging&&!g.visitor&&!g.action&&g.p.y<.01&&['idle','hold'].includes(g.p.pose);
  this.boots(s.man,h,d,still,now);
  if(!g.visitor){
   this.glove(s.man,h,-1,strike,d);this.glove(s.man,h,1,strike,d);
  }
 }
}



// The physical recoil is sampled continuously. Flying ink is deliberately
// held on twos, so a paused hit never sends the debris on ahead of it.
class StrikePaint {
 constructor(s){
  this.s=s;this.parts=[];this.blow=[];this.lights=[];this.lightPoint=V3();this.prev=null;this.lastLight=-5;this.sequence=0;
  this.pos=V3();this.right=V3();this.up=V3();this.out=V3();
  this.x=V3();this.y=V3();this.dir=V3();this.from=V3();this.to=V3();
  this.center={value:V3()};this.strength={value:0};
  for(const u of [s.court.u,s.man.mesh.material.uniforms,s.giant.mesh.material.uniforms]){
   u.strikeAt=this.center;u.strikeLight=this.strength;
  }
  const geo=new THREE.BufferGeometry(),count=230*90+8*42;
  this.xyz=new THREE.Float32BufferAttribute(new Float32Array(3*count),3);
  this.rgba=new THREE.Float32BufferAttribute(new Float32Array(4*count),4);
  geo.setAttribute('position',this.xyz);geo.setAttribute('paint',this.rgba);
  const mat=new THREE.ShaderMaterial({transparent:true,premultipliedAlpha:true,side:THREE.DoubleSide,depthWrite:false,
   vertexShader:'attribute vec4 paint;varying vec4 ink;void main(){ink=paint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec4 ink;void main(){gl_FragColor=ink;}'});
  const mesh=this.mesh=new THREE.Mesh(geo,mat);
  mesh.frustumCulled=false;mesh.name="Impact / ink and fragments";mesh.renderOrder=9;mesh.visible=false;
  s.platform.add(mesh);
  this.curves={chip:[[-1,-.2],[-.56,-.82],[.84,-.67],[.66,.35],[-.52,1]],jet:[[-.1,0],[-1,.53],[-.51,.46],[-.88,.84],[-.38,.69],[-.38,1],[.29,.81],[.81,.97],[.52,.54],[1,.65],[.11,0]],
   sliver:[[-.76,-.55],[-.3,-1],[.83,-.7],[.52,.75],[-.59,1]],flame:[[-.75,0],[-1,.5],[-.42,.32],[-.46,1],[.3,.64],[.62,.83],[.86,.17],[.38,0]],brush:[[-.32,0],[-.98,.24],[-.46,.23],[-.8,.79],[-.19,.55],[-.08,1],[.29,.68],[.71,.89],[.55,.38],[1,.51],[.35,.02]],
   spark:Array.from({length:14},(_,i)=>{const r=i%2?.33:(i===4?1.24:.93);return [r*Math.cos(i*PI/7),r*Math.sin(i*PI/7)]})};
 }
 react(g,e){
  const hit=g.lastImpact;
  if(g.duel!==this.duel||this.at>g.clock){
   this.duel=g.duel;this.prev=null;this.sequence=0;this.parts.length=this.blow.length=this.lights.length=0;this.lastLight=-5;this.fresh=null;
  }
  this.at=g.clock;
  if(hit&&hit!==this.prev&&!g.visitor){
   this.prev=hit;this.sequence++;
   const heavy=hit.stage===2;
   const r={hit,time:g.time,at:g.clock,id:this.sequence,side:this.sequence%2?-1:1,kind:e.kind,
    amplitude:(1+.12*Math.sin(4.27*this.sequence))*(hit.rapid?.53:1),heavy,open:heavy&&hit.lift,gut:hit.stage===0};
   this.fresh=r;this.blow.push(r);if(this.blow.length>5)this.blow.shift();
  }
  this.strength.value=0;
  if(g.visitor||g.swap||g.flightEnd||g.absent()||e.pose==='arrive'){this.blow.length=0;return}
  const drive=e.pose==='dash'||e.pose==='wind'||e.pose==='slam'&&!e.open||e.pose==='hands'||e.pose==='knee';
  this.blow=this.blow.filter(r=>g.time-r.time<1.13);
  if(!this.blow.length)return;
  const out={lean:0,turn:0,bank:0,down:0,head:0,chin:0,side:0,fore:0,shock:0,tail:0,step:0,raise:0,leg:0,lock:drive};
  for(const r of this.blow){
   const t=g.time-r.time;
   // A fast impulse, a held drawing, a return past centre and a soft settle.
   const pulse=(wait,attack,hold,recover)=>{
    let v=t-wait;if(v<=0)return 0;
    if(v<attack)return 1-(1-v/attack)**3;
    v-=attack+hold;if(v<=0)return 1;
    v/=recover;if(v>=1)return 0;
    return v<.72?1-1.14*ramp(v,0,.72):-.14*(1-ramp(v,.72,1));
   };
   const k=r.amplitude*(this.s.less?.55:1)*(drive?.33:1),heavy=r.open;
   const neck=k*(heavy?pulse(0,.03,.09,.32):pulse(0,.04,.08,.40));
   const shoulders=k*(heavy?pulse(.15,.12,.26,.50):pulse(.045,.07,.10,.44));
   const hips=k*(heavy?pulse(.02,.05,.13,.36):pulse(.09,.08,.08,.44));
   const side=r.side;
   out.head+=(heavy?-.40:r.gut?-.19:.29)*neck;
   out.chin+=(heavy?.31:r.gut?.28:-.25)*neck;
   out.lean+=(heavy?-.88:r.gut?.44:-.36)*shoulders;
   out.bank+=(heavy?.24:.105)*side*shoulders;
   out.turn+=side*(heavy?.55:.23)*shoulders;
   out.down+=(heavy?1.45:r.gut?.37:.2)*hips;
   out.fore-=(heavy?.59:r.gut?.42:.21)*hips;
   out.side+=.14*side*hips;out.tail+=.38*shoulders;
   if(g.freeze>0&&!this.s.less)out.shock+=.043*Math.sin(212*(g.clock-r.at)+side);
   if(!drive&&t<.86){
    const down=heavy?.20:.225,up=heavy?.045:.085,end=heavy?.86:.84;
    const back=ramp(t,up,down),home=ramp(t,.62,end);
    const z=(heavy?1.7:1)*(back-home);
    if(z>out.step){out.step=z;out.leg=side;out.raise=.31*Math.sin(PI*back)+.18*Math.sin(PI*home)}
   }
  }
  out.down=clamp(out.down,-.19,1.61);out.lean=clamp(out.lean,-.97,.59);
  e.response=out;e.hurt=0;
 }
 put(kind,origin,v,size,duration,color,options={}){
  if(this.parts.length>=230)this.parts.shift();
  const p={kind,origin:origin.clone(),v:v.clone(),size,duration,color,start:this.now,spin:this.rnd()*6.28,...options};
  if(p.ground){
   const f=Math.sqrt(v.y*v.y+34*Math.max(0,p.origin.y-.035));
   p.land=(v.y+f)/17;p.rebound=.236*f;p.end=p.land+2*p.rebound/17;
   p.duration=p.end+3+this.rnd();
  }
  this.parts.push(p);
 }
 rnd(){return (this.seed=this.seed*16807%2147483647)/2147483647}
 burst(g,h,m,r){
  const rig=this.s.giant,H=rig.head[0],at=r.hit.smash||r.hit.held?h.handR.clone():r.hit.stage===2?h.handL.clone().lerp(h.handR,.5):(r.hit.stage?h.handR:h.handL).clone();
  this.lights.push({pos:at,start:this.now,radius:r.heavy?1.25:.85});
  this.seed=r.id*7621+479;const rand=()=>this.rnd(),v=V3(),theta=r.hit.angle||0,hot=r.open;
  const scatter=(kind,n,size,color,speed,ground=true)=>{
   for(let i=0;i<n;i++){
    const a=theta+(i%2?1:-1)*(.34+rand()*2.23),size0=size*(.55+.76*rand());
    const q=speed*(.45+.7*rand());
    v.set(Math.sin(a)*q,.71+rand()*speed*.79,Math.cos(a)*q);
    this.put(kind,at,v,size0,ground?4:.26+rand()*.22,color[i%color.length],{ground});
   }
  };
  const stick=(kind,p,dir,width,time,color,id=H)=>{
   const inv=new THREE.Matrix4().copy(rig.bones[id]).invert();
   this.put(kind,p.clone().applyMatrix4(inv),dir.transformDirection(inv),width,time,color,{id,owner:r.kind});
  };
  if(r.kind===0){
   scatter('chip',hot?17:r.heavy?9:5,.12,[0xbd6e44,0x964d32,0x743f2d,0xdf9965],5.1);
   scatter('dust',hot?9:4,.19,[0xb08567,0x9c664b],3.6,false);
   scatter('gust',hot?7:3,.075,[0xaee2fc,0x72b8de],6.8,false);
  }else if(r.kind===1){
   const hub=V3().setFromMatrixPosition(rig.bones[H]),yaw=theta+1.57;
   for(let j=0;j<4;j++){
    const a=yaw+(j%2?PI:0)+(j<2?.31:-.32),mag=2.4+1.3*rand();
    const dir=V3(Math.sin(a),j<2?.31:.83,Math.cos(a)).normalize();
    this.put('jet',hub.clone().addScaledVector(dir,.71).add(V3(0,.18,0)),dir.multiplyScalar(mag),.14+rand()*.11,.5,j%2?0xeae9db:0xbdcdd8);
   }
   for(let i=0;i<9;i++){
    const a=i*2.39,dir=V3(Math.sin(a),.13,Math.cos(a));
    stick('flame',hub.clone().addScaledVector(dir,.94),V3(Math.sin(a)*.46,1,Math.cos(a)*.46),.112+.093*rand(),.8,0xe55c28);
   }
   const anchor=r.gut?1:(r.heavy?rig.head[1]:H);
   // The burn follows a painted point, even when the pot tips towards us.
   stick('spark',at,V3(0,1,0),r.heavy?.21:.135,1.50,0xff9c39,rig.bones[anchor].elements[13]<-30?H:anchor);
   scatter('ember',r.heavy?26:16,.017,[0xf7b94f,0xf37936,0xffe094],6.2,false);
  }else if(r.kind===2){
   scatter('wood',18,.118,[0xdaae74,0xa25831,0x94532b,0xe6be87],5.1);
   this.put('whip',at,V3(Math.sin(theta),1,Math.cos(theta)),.032,.64,0xe7cda6,{id:H,owner:r.kind});
  }else{
   scatter('drop',30,.059,[0x83c2df,0xd9eef3,0x7992b9],5.7,false);
   scatter('rag',9,.13,[0x253553,0x527591,0x86a1b6],4.5);
   scatter('rib',4,.345,[0x9ab0bb,0x748397],4.86);
  }
  if(r.heavy){
    const from=h.waist.clone().lerp(h.head,.32);
    this.put('brush',from,V3(Math.sin(theta)*.61,1.93,Math.cos(theta)*.61),.21,.3,0xe76327);
  }
  if(this.now-this.lastLight>=1.0&&!this.s.less){this.lastLight=this.now;this.center.value.copy(at)}
 }
 vertex(c,a,u,v,z=0){
  const p=this.pos,x=this.x,y=this.y,f=this.out,i=this.i++;
  this.xyz.setXYZ(i,p.x+u*x.x+v*y.x+z*f.x,p.y+u*x.y+v*y.y+z*f.y,p.z+u*x.z+v*y.z+z*f.z);
  this.rgba.setXYZW(i,(c>>16)*a/255,((c>>8)&255)*a/255,(c&255)*a/255,a);
 }
 // In premultiplied mode a zero-alpha vertex adds light without covering ink.
 glow(point,color,radius,energy,behind){
  if(energy<=0||this.i+42>this.xyz.count)return;
  const p=this.pos,axis=this.dir.copy(point).sub(this.eye).normalize();
  p.copy(point).addScaledVector(axis,behind);
  this.x.copy(this.right);this.y.copy(this.up);
  const k=energy/255,red=(color>>16)*k,green=((color>>8)&255)*k,blue=(color&255)*k;
  let x=radius,y=0;
  for(let j=1;j<=14;j++){
   const angle=j*2*Math.PI/14;
   this.xyz.setXYZ(this.i,p.x,p.y,p.z);this.rgba.setXYZW(this.i++,red,green,blue,0);
   this.vertex(0,0,x,y);
   x=radius*Math.cos(angle);y=radius*Math.sin(angle);
   this.vertex(0,0,x,y);
  }
 }
 lighting(g,h,m,rig){
  let keep=0;
  const visible=!g.visitor&&!g.wideShot&&!this.s.ink.two;
  for(const v of this.lights){
   const t=(g.time-v.start)/.32;
   if(t<0||t>=1)continue;
   this.lights[keep++]=v;
   if(visible)this.glow(v.pos,0xffa04a,v.radius*(.75+.5*t),.72*(1-t),.16);
  }
  this.lights.length=keep;
  if(!visible)return;
  let head=0,back=0;
  for(const a of this.parts){
   if(a.kind!=='flame'&&a.kind!=='brush')continue;
   const u=(g.time-a.start)/a.duration;
   if(u<0||u>=1)continue;
   if(a.kind==='flame'&&a.owner===rig.kind&&!rig.bare)head=Math.max(head,1-ramp(u,.64,1));
   if(a.kind==='brush')back=Math.max(back,1-ramp(u,.42,1));
  }
  if(head)this.glow(this.lightPoint.setFromMatrixPosition(rig.bones[rig.head[0]]),0xff7a2a,2.3,.68*head,.9);
  if(back)this.glow(this.lightPoint.copy(h.waist).lerp(h.head,.42),0xff8a35,1.15,.6*back,.5);
  if(g.action?.id==='storm')this.glow(this.lightPoint.copy(m.waist).lerp(m.mouth,.5),0x62bdff,8,.74,9);
 }
 stamp(shape,c,opacity,w,l,edge=1){
  const list=this.curves[shape];
  if(this.i+list.length*9>=this.xyz.count)return;
  // Draw the radial ink silhouette first, then its coloured interior.
  const fan=(tone,width,height,z)=>{
   const mid=shape==='flame'||shape==='brush'||shape==='jet'?.36:0;
   for(let j=0;j<list.length;j++){
    const a=list[j],b=list[(j+1)%list.length];
    this.vertex(tone,opacity,0,mid*height,z);
    this.vertex(tone,opacity,a[0]*width,a[1]*height,z);
    this.vertex(tone,opacity,b[0]*width,b[1]*height,z);
   }
  }
  if(edge)fan(0x1b1c2a,w+Math.min(.012,w*.24),l+.009,0);
  fan(c,w,l,.002);
  if(shape==='flame'||shape==='spark'||shape==='brush')fan(0xffce68,.44*w,.68*l,.004);
 }
 draw(g,h,m,camera){
  this.i=0;this.now=g.time;const stage=this.s,rig=stage.giant;
  if(this.fresh){
   const r=this.fresh;this.fresh=null;
   if(!g.visitor&&g.clock-r.at<.25)this.burst(g,h,m,r);
  }
  if(g.smashed&&g.smashed!==this.slam){
   const s=this.slam=g.smashed;this.seed=4273;
   for(let j=0;j<12;j++){
    const a=j*2.39996,d=1.8+this.rnd()*3.7,dx=Math.sin(a),dz=Math.cos(a);
    const p=V3(s.x+.35*dx,.08,s.z+.35*dz);
    this.put('chip',p,V3(d*dx,1.7+this.rnd()*3,d*dz),.068+.095*this.rnd(),4,j%2?0x465971:0x253144,{ground:true});
    this.put('dust',p,V3(d*dx,.82+this.rnd()*.61,d*dz),.072+this.rnd()*.07,.29,0x8d96a2);
   }
  }
  const lightT=g.time-this.lastLight;
  this.strength.value=g.visitor||g.wideShot||lightT<0||lightT>=.5?0:lightT<.25?1:.5;
  const el=camera.matrixWorld,inv=(this.inv??=new THREE.Matrix4()).copy(stage.platform.matrixWorld).invert();
  this.right.setFromMatrixColumn(el,0).transformDirection(inv);
  this.up.setFromMatrixColumn(el,1).transformDirection(inv);
  this.out.setFromMatrixColumn(el,2).transformDirection(inv);
  const eye=this.eye??=V3();eye.copy(camera.position).applyMatrix4(inv);
  this.lighting(g,h,m,rig);
  const protect=g.duel.e.open&&!rig.bare,ray=this.ray??=V3(),len=ray.copy(m.mouth).sub(eye).length();
  ray.normalize();
  const A=this.pos,X=this.x,Y=this.y,D=this.dir;
  const face=(ang=0)=>{
   const c=Math.cos(ang),s=Math.sin(ang);
   X.copy(this.right).multiplyScalar(c).addScaledVector(this.up,-s);
   Y.copy(this.up).multiplyScalar(c).addScaledVector(this.right,s);
  };
  const align=v=>{Y.copy(v).normalize();X.crossVectors(Y,this.out);if(X.lengthSq()<.00001)X.copy(this.right);X.normalize()};
  const clear=(r)=>{
   if(!protect||len<.01)return true;
   const delta=(this.screenDelta??=V3()).copy(A).sub(eye);
   const depth=delta.dot(ray);if(depth>len+.35)return true;
   return delta.addScaledVector(ray,-depth).length()>.59*depth/len+r;
  };
  let j=0;
  for(const a of this.parts){
   const raw=g.time-a.start;
   if(raw<0||raw>=a.duration)continue;
   this.parts[j++]=a;
   if(g.wideShot||stage.ink.two||g.visitor||a.owner!==undefined&&(a.owner!==rig.kind||rig.bare))continue;
   const t=Math.floor(raw/.08)*.08,u=t/a.duration,c=a.color,k=a.kind,r=a.size;
   const flick=1+.16*Math.sin(a.spin+t*77);
   A.copy(a.origin);
   if(k==='whip'){
    const root=this.from.set(0,-.35,0).applyMatrix4(rig.bones[a.id]),prior=this.to.copy(root);
    for(let n=1;n<=14;n++){
     const f=n/14,s=1-u;
     A.copy(root).addScaledVector(this.right,s*2.74*f*(a.spin>PI?1:-1)).addScaledVector(this.out,.64*f);
     A.y+=(.89*Math.sin(f*6.21-t*18)*s-.87)*f;
     const axis=D.copy(A).sub(prior);const length=axis.length();
     const next=(this.endPoint??=V3()).copy(A);align(axis);A.lerp(prior,.5);if(clear(r))this.stamp('sliver',c,1,s*r,length*.71);
     prior.copy(next);
    }
   }else if(k==='flame'||k==='spark'){
    const b=rig.bones[a.id];
    A.applyMatrix4(b);if(A.y<.035||!clear(r))continue;
    if(k==='spark'){
     if(A.distanceToSquared(h.footL)<.28||A.distanceToSquared(h.footR)<.28)continue;
     face(a.spin);this.stamp('spark',u>.55?0x9d3d26:c,1-ramp(u,.66,1),r*flick*(1-.35*u),r*flick);
    }else{
     align(D.copy(a.v).transformDirection(b));
     this.stamp('flame',c,1-ramp(u,.64,1),r*flick,r*(3+flick)*(1-u));
    }
   }else if(k==='jet'||k==='brush'){
    const grow=ramp(t,0,.115),v=D.copy(a.v);
    if(k==='brush'){A.copy(h.waist).lerp(h.head,.42).addScaledVector(this.out,-.23);v.multiplyScalar(1-u)}
    else A.addScaledVector(v,.65*u*u);
    align(v);
    if(!clear(.17))continue;
    this.stamp(k,c,(k==='jet'?.89:1)*(1-ramp(u,.42,1)),r*(1-u*.5)*flick,a.v.length()*(k==='jet'?grow:1-u),k!=='jet');
   }else{
    const t0=a.ground?Math.min(t,a.land):t,v=D.copy(a.v);
    A.addScaledVector(v,t0);A.y-=8.5*t0*t0;v.y-=17*t0;
    if(a.ground&&t>a.land){
     const t1=Math.min(t,a.end)-a.land;
     A.x+=a.v.x*t1*.38;A.z+=a.v.z*t1*.38;A.y=.038+t1*(a.rebound-8.5*t1);
     v.y=a.rebound-17*t1;
    }
    if(!clear(r)||Math.max(Math.abs(A.x),Math.abs(A.z))>15)continue;
    const alpha=a.ground?1-ramp(raw,a.duration-.23,a.duration):1-ramp(u,.36,1);
    if(k==='ember'){
     // Half-length .01–.025 m. Preserve a 3:1 stroke in flight.
     const d=.01+.015*(.5+.5*Math.sin(a.spin));align(v);
     if(A.y>.075)this.stamp('sliver',c,alpha,d/3,d,0);continue;
    }
    if(k==='drop'||k==='gust'){align(v);if(A.y>.05)this.stamp('sliver',c,alpha,r*.46,r*(k==='gust'?5:1.49),0);continue}
    if(k==='dust'){face(a.spin);this.stamp('chip',c,alpha*.47,r*(.41+u),r*.7,0);continue}
    if(t>=a.end){
     X.set(Math.cos(a.spin),0,Math.sin(a.spin));Y.set(-X.z,0,X.x);A.y=.052+.011*Math.sin(a.spin);
    }else{
     face(a.spin+Math.min(t,a.end)*9);A.y=Math.max(A.y,r+.014);
    }
    const width=k==='rib'?.048:k==='wood'?.18:k==='rag'?.67:.76;
    this.stamp(k==='chip'||k==='rag'?'chip':'sliver',c,alpha,r*width,r);
   }
  }
  this.parts.length=j;
  this.mesh.geometry.setDrawRange(0,this.i);this.mesh.visible=this.i>0;
  if(this.i)this.xyz.needsUpdate=this.rgba.needsUpdate=true;
 }
}


class ClimbStage{
  constructor(renderer){
    const world=this.scene=new THREE.Scene(),scene=this.platform=new THREE.Group();world.add(scene);
    this.touch=matchMedia('(pointer:coarse)').matches||innerWidth<innerHeight*.82;
    this.budget=this.touch?FLOOR_RULES.budget:2100000;
    this.yard=new SuspendedYard(world,scene,this.touch);
    this.renderer=renderer;this.shots=new ShotClock();this.camera=this.shots.cam;
    this.court=new Courtyard(scene,null,true);
    const tower=this.yard.tower.u;
    this.court.u.climb=tower.climb;this.court.u.dark=tower.dark;this.rise={value:0};
    this.giant=new Laugher(scene);this.man=new Aman(scene);
    Laugher.useLights?.(this.giant,this.court.u);Laugher.useLights?.(this.man.rig,this.court.u);
    this.skin=new ContactSkin(this.giant);this.bodies=new PaintedBodies(this);this.debris=new StrikePaint(this);this.ink=new YardInk(scene);
    this.powers=this.ink.powers=new PowerPaint(this);
    this.guest=this.ink.guest=new LuckyGuest(this);
    for(const rig of [this.giant,this.man.rig,this.guest.actor.rig,this.guest.extra]){
      rig.mesh.material.uniforms.climb=tower.climb;
      rig.mesh.material.uniforms.rise=this.rise;
    }
    // Mark only visible hero pixels. A hidden sleeve must never colour his own chest.
    const actor=this.man.mesh,skin=actor.material;
    // The compact Three build omits the names. 6 is Three's depth enum.
    // The stencil values are the WebGL NOTEQUAL and REPLACE constants.
    const greaterDepth=6,notEqual=517,replace=7681;
    actor.renderOrder=18;
    Object.assign(skin,{stencilWrite:true,stencilRef:1,stencilZPass:replace});
    // Mask the unexpanded silhouette first. This suppresses inner edges
    // of hidden limbs as well as the old solid orange cutout.
    this.mask=new THREE.Mesh(actor.geometry,new THREE.ShaderMaterial({
      uniforms:skin.uniforms,defines:skin.defines,
      vertexShader:'varying float insideInk;\n'+skin.vertexShader.replace('void main(){','void main(){insideInk=stroke<0.?0.:1.;'),
      fragmentShader:'varying float insideInk;void main(){if(insideInk<.5)discard;gl_FragColor=vec4(0.);}',
      transparent:true,colorWrite:false,depthTest:false,depthWrite:false,stencilWrite:true,stencilRef:1,stencilZPass:replace}));
    this.mask.visible=false;this.mask.frustumCulled=false;this.mask.renderOrder=24;scene.add(this.mask);
    skin.uniforms.creamInk={value:0};
    this.outline=new THREE.Mesh(actor.geometry,new THREE.ShaderMaterial({
      uniforms:skin.uniforms,defines:skin.defines,
      vertexShader:'varying float rim;\n'+skin.vertexShader.replace('void main(){','void main(){rim=stroke<0.?1.:0.;'),
      fragmentShader:'varying float rim;uniform float creamInk;void main(){if(rim<.5)discard;gl_FragColor=vec4(.961,.941,.89,creamInk);}',
      transparent:true,depthTest:true,depthFunc:greaterDepth,depthWrite:false,
      stencilWrite:true,stencilRef:1,stencilFunc:notEqual,stencilZPass:replace}));
    this.outline.frustumCulled=false;this.outline.visible=false;this.outline.renderOrder=25;
    this.outline.name='Aman behind cover';scene.add(this.outline);
    this.panelBlack=new THREE.Color(0x1a1a1a);this.twoClock=-Infinity;this.offstage=[];
    this.less=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.ready=this.court.ready;this.finale=new LastCatch(this);
    this.sky=this.court.root.children.find(x=>x.name==="Courtyard / deep blue sky");
    this.room=this.court.root.children.find(x=>x.name==="Courtyard / old court");
    this.tree=this.court.root.children.find(x=>x.name==="Courtyard / treetops");
  }
  size(w,h){
    this.camera.aspect=w/h;inkViewport.set(w,h);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75,Math.sqrt(this.budget/(w*h))));
    this.renderer.setSize(w,h,false);
  }
  preview(){
    // Paint each later shader into the same back buffer before the first visible frame.
    this.yard.line(2);
    this.ink.i=0;this.ink.arc(0,0,.2,.29,0,TAU,0);
    this.ink.mesh.visible=true;this.ink.mesh.geometry.setDrawRange(0,this.ink.i);
    this.renderer.render(this.scene,this.camera);
    this.yard.line(1);
  }
  draw(g){
    const p=g.p,e=g.visitor?.giant||g.duel.e,t=g.time,age=t-e.hurt;
    this.rise.value=clamp(Math.abs(g.liftSpeed)/18,0,1);
    this.powers.environment(g);
    const hit=g.lastImpact;
    if(hit!==this.seenImpact){
      this.seenImpact=hit;
      if(hit?.stage===2&&hit.lift&&!g.action&&!g.visitor&&hit.at-this.twoClock>=4-EPS){
        this.twoClock=hit.at;this.inkHit=hit;
      }
    }
    const far=g.wideShot;
    this.ink.two=!far&&!!hit&&hit===this.inkHit&&g.clock-hit.at<.1-EPS&&!g.action&&!g.visitor;
    this.mask.visible=this.outline.visible=false;
    if(g.phase==="roof"){this.finale.draw(g);return}
    if(g.phase==="outro")return;
    if(this.finale.active)this.finale.clear();
    if(g.phase==="lost"||g.phase==="won"||g.phase==="retry"){
      this.platform.visible=false;
      const c=this.camera;c.position.set(1.4,-2.8,8.4);c.fov=c.aspect<.82?67:48;c.far=450;
      c.lookAt(.3,13.8,-20);c.updateProjectionMatrix();c.updateMatrixWorld(true);
      this.yard.follow(g);this.renderer.render(this.scene,c);this.shots.at=-100;return;
    }
    this.platform.visible=true;
    if(this.sky)this.sky.visible=false;
    if(this.tree)this.tree.visible=g.wallFall<1;
    this.yard.follow(g);
    const slam=g.smashed,drop=slam?g.time-slam.at:2;
    this.platform.position.y=drop<.39?-(slam.high?.45:.30)*ramp(drop,0,.07)*(1-ramp(drop,.07,.39)):0;
    const pressure=g.liftPress,updraft=clamp(g.climb/185,0,1)+Math.min(.47,Math.abs(g.liftSpeed)/70);
    g.lightPower=g.phase==='blackout'?0:g.darkNear?.62+.38*Math.sin(g.runAge*27)*Math.cos(g.runAge*8.49):1;
    const recoil=e.flinch*(1-ramp(age,.018,e.part==='top'?.49:.238));
    let enemy={...e,pose:e.state,free:true,playerX:g.visitor?e.playerX:p.x,playerZ:g.visitor?e.playerZ:p.z,time:g.visitor?e.time:t,less:this.less,
      rage:e.anger,hurt:recoil,bind:e.part==='waist'?.161*recoil:0,shadow:1};
    if(!g.kind&&g.runAge-g.laughAt<FLOOR_RULES.openingLaugh&&e.state==="walk"){
      enemy.pose="laugh";enemy.age=g.runAge-g.laughAt;enemy.free=false;enemy.open=false;enemy.duration=FLOOR_RULES.openingLaugh;
    }
    if(g.kind&&e.open&&e.state==='recover'&&t-g.giftAt<1){
      enemy.pose='laugh';enemy.age=t-g.giftAt;enemy.free=false;enemy.open=true;enemy.duration=1;
    }
    if(e.open&&t-e.laughOpen<FLOOR_RULES.mouth[g.band()]&&!g.finisher){
      enemy.pose='laugh';enemy.age=t-e.laughOpen;enemy.duration=FLOOR_RULES.mouth[g.band()];
      enemy.free=false;enemy.open=true;
    }
    if(e.state==='gloat'){enemy.pose='laugh';enemy.age=t-g.halfAt;enemy.free=false;enemy.duration=.60}
    if(g.finisher){enemy.pose='recover';enemy.open=enemy.vulnerable=true;enemy.free=true}
    if(g.phase==='blackout'){enemy.pose='laugh';enemy.age=.315;enemy.open=true;enemy.free=false}
    if(e.state==='arrive')enemy.shadow=1-ramp(e.y,.03,4);
    enemy=this.powers.enemy(g,this.guest.giantPose(g,enemy));
    // Take the new geometry from the same run as the collision system.
    // Preserve the exact contact pose through the ink freeze.
    const change=g.swap||g.flightEnd,T=change?g.clock-change.start:-1;
    const incoming=change&&T<0?change.from:g.kind;
    enemy.kind=incoming;enemy.floor=Math.floor(g.peakFloor);enemy.taunt=t-g.tauntAt;
    if(change&&T<0){
      enemy.pose='recover';enemy.vulnerable=true;enemy.open=true;enemy.age=0;
    }else if(g.swap){
      enemy.swap={t:T,from:change.from};enemy.pose='walk';enemy.steps=0;enemy.hurt=0;
    }else if(g.flightEnd){
      enemy.pose='vanish';enemy.free=false;enemy.age=.55*T;enemy.duration=.9;
      enemy.endAge=T;enemy.flight=change;enemy.hurt=0;
    }
    this.giant.bare=!!(g.flightEnd||g.swap&&T>=0&&T<.75||enemy.atk==='roll'&&enemy.pose==='dash');
    this.giant.mesh.material.uniforms.fracture.value=change&&T<0?1:g.headDamage;
    this.debris.react(g,enemy);
    const m=this.gm=this.giant.draw(enemy);
    const hero={...p,time:g.heroTime,less:this.less,wind:1+updraft,liftPress:pressure,updraft,pose:p.pose};
    this.guest.pose(g,m);
    const target=g.visitor||p.attack?.stone||g.absent()?null:this.skin.at(p.attack,m);
    const h=this.hm=g.visitor?this.guest.hero(g,hero,m):this.powers.actor(g,hero,m,target);
    if(e.state==='arrive'&&e.age<0)this.giant.mesh.visible=false;
    this.bodies.place(g,h,m);
    this.shots.skipGuard=this.ink.two;
    this.shots.prepare(this,g,h);
    const cam=this.shots.fit(g,h,m);
    if(this.shots.flashNow&&this.man.mesh.visible)this.bodies.flashStep(h,cam,this.shots);
    if(g.visitor){
      this.guest.view(g,h,m,cam);
      if(this.powers.flash)this.giant.mesh.visible=false;
    }
    if(far){
      const phone=cam.aspect<.82,loss=far==='loss';
      const t=loss?g.endAge:far==='retry'?.9-g.farRetry:g.clock-g.breakAt;
      const aim=phone?V3(-1,4,-10):V3(0,5,-13);
      cam.position.set(phone?24:30,phone?-14:-13,phone?66:48);
      cam.position.addScaledVector(aim.clone().sub(cam.position).normalize(),3*t);
      cam.fov=phone?62:54;cam.far=460;cam.lookAt(aim);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
      if(loss){
        const start=g.floorNumber-6,n=Math.floor(t/.12),a=start+n;
        const level=i=>i<1?climbLevel(1)+(i-1)*4:i>50?climbLevel(50)+(i-50)*4:climbLevel(i);
        this.yard.tower.u.dark.value=mix(level(a),level(a+1),ramp(t-n*.12,0,.06));
      }else if(far==='tear')this.yard.tower.u.dark.value=Math.min(g.climb,climbLevel(2)*ramp(t,.35,.96));
      this.shots.at=-100;this.shots.towerMix=0;this.shots.towerYaw=null;
    }else if(this.giant.mesh.visible&&!this.ink.two&&g.visitor?.stage!=='seat')this.shots.keepOutside();
    this.powers.after(g,h,m,cam);
    const alpha=.9*ramp(this.shots.blockAge||0,.1,.2);
    this.outline.material.uniforms.creamInk.value=alpha;
    this.mask.visible=this.outline.visible=alpha>0&&!far&&!g.visitor&&!this.ink.two&&this.man.mesh.visible&&g.phase==='play'&&!this.powers.flash;
    this.platform.updateMatrixWorld(true);
    this.debris.draw(g,h,m,cam);
    this.ink.draw(g,h,cam,m);
    this.court.draw({time:t,hero:{...hero,footL:h.footL,footR:h.footR,shadow:this.powers.flash||p.y<-.18?0:1-ramp(p.y,0,3.6)*.82},
      enemy:g.visitor?.stage==='duel'?{...g.duel.e,footL:this.guest.marks.footL,footR:this.guest.marks.footR,fist:m.fist,shadow:1}
        :{...enemy,footL:m.footL,footR:m.footR,fist:m.fist},
      events:g.duel.events,camera:cam,wind:1+updraft,elevator:g,reduced:this.less});
    if(!this.ink.two){this.renderer.render(this.scene,cam);return}
    // Only the two live figures on the page. Restore all prior visibility
    // immediately, including objects hidden by the power camera.
    const bg=this.scene.background,hidden=this.offstage;
    const clay=this.giant.mesh,aman=this.man.mesh;
    const plate=clay.material.uniforms.flat2,rust=aman.material.uniforms.flat2;
    plate.value=1;rust.value=2;this.scene.background=this.panelBlack;
    for(const root of [this.scene,this.platform])for(const o of root.children){
      if(o.visible&&o!==this.platform&&o!==clay&&o!==aman){hidden.push(o);o.visible=false}
    }
    try{this.renderer.render(this.scene,cam)}
    finally{
      for(const o of hidden)o.visible=true;hidden.length=0;
      this.scene.background=bg;plate.value=rust.value=0;
    }
  }
}

// Display only. Segments run from the centre towards each portrait.
class ClimbLives {
  constructor(){
    this.svg=document.getElementById('lives');
    this.count=document.getElementById('count');
    this.left=this.svg.querySelector('#amanLife');
    this.right=this.svg.querySelector('#rivalLife');
    this.names=['LAUGHER','PRESSURE COOKER','SPINNING TOP','UMBRELLA','LUCKY'];
    this.notes=['HE HOLDS: STORM','HE HOLDS: STOP TIME','HE HOLDS: MORE POWER','BEHIND HIM: BITTU','HITS ON LUCKY: 0'];
    this.reduce=matchMedia('(prefers-reduced-motion:reduce)');
    this.run=null;
  }
  put(el,k,v){if(el.getAttribute(k)!==String(v))el.setAttribute(k,v)}
  node(parent,tag,attrs={}){
    const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const k in attrs)n.setAttribute(k,attrs[k]);
    parent.appendChild(n);return n;
  }
  say(el,text){if(el.textContent!==text)el.textContent=text}
  type(el,x,y,size,align,colour){
    for(const [k,v] of Object.entries({x,y,'font-size':size,'text-anchor':align,fill:colour,'stroke-width':size*.09}))this.put(el,k,v);
    el.style.transformOrigin=x+'px '+(y-size*.35)+'px';
    return el;
  }
  motion(el,frames,ms,easing='ease-out'){
    el.getAnimations().forEach(a=>a.cancel());
    if(!this.reduce.matches)el.animate(frames,{duration:ms,easing});
  }
  shake(el,d,ms){
    this.motion(el,[0,-d,d,-d*.53,d*.34,0].map(x=>({transform:'translateX('+x+'px)'})),ms,'linear');
  }
  resize(){
    const w=innerWidth,h=innerHeight,phone=this.phone=w<h,W=this.W=phone?390:1280,H=phone?65:102;
    const k=phone?w/390:Math.max(.62,Math.min(w/1280,h/720));
    this.k=k;
    const svg=this.svg;
    this.put(svg,'viewBox','0 0 '+W+' '+H);
    svg.style.width=Math.min(w,k*W)+'px';svg.style.height=H*k+'px';
    svg.classList.toggle('upright',phone);
    document.documentElement.style.setProperty('--lifeHeight',k*H+'px');
    this.type(this.count,W/2,phone?32:64,phone?46:66,'middle','#F5F0E3');
    this.type(document.getElementById('riseBy'),W/2+(phone?21:32),phone?31:61,phone?15:21,'start','#aee2fc');
    this.count.style.transformOrigin=W/2+'px '+(phone?32:64)+'px';
    this.type(document.getElementById('ceiling'),W/2,phone?50:88,phone?16:22,'middle','#c4c6ca');
    document.getElementById('topFloor').style.transformOrigin=W/2+'px '+(phone?24:48)+'px';
    this.edge=(parseFloat(getComputedStyle(svg).top)||0)+H*k;
    this.A=this.side(this.left,false);
    this.B=this.side(this.right,true);
    this.layout=true;
  }
  side(group,right){
    group.replaceChildren();
    const p=this.phone,sign=right?1:-1,X=x=>right?this.W-x:x;
    const plate=this.node(group,'g'),px=p?12:30,py=p?0:20,pw=p?48:104,ph=p?28:46,slant=p?7:12;
    const corners=[X(px+slant),py,X(px+slant+pw),py,X(px+pw),py+ph,X(px),py+ph].join(' ');
    const key=right?'rivalMask':'amanMask';
    const clip=this.node(plate,'clipPath',{id:key});
    this.node(clip,'polygon',{points:corners});
    const border={points:corners,'stroke-width':p?4:5,stroke:'#1a1a1a',fill:'#1a1a1a'};
    this.node(plate,'polygon',border);
    const portrait=this.node(plate,'image',{x:X(right?px+pw+slant:px),y:py,width:pw+slant,height:ph*7,
      href:'art/portraits.webp',preserveAspectRatio:'none','clip-path':'url(#'+key+')'});
    this.node(plate,'polygon',{points:corners,'stroke-width':p?1.7:2,stroke:'#F5F0E3',fill:'none'});
    const inner=X(p?157:554),outer=X(p?74:156),y=p?3:24,h=p?13:20,lean=-sign*(p?6:9);
    const bar=this.node(group,'g');
    bar.style.transformOrigin=((inner+outer+lean)/2)+'px '+(y+h/2)+'px';
    const frame=[inner+lean-sign*4,y-4,outer+lean+sign*4,y-4,outer+sign*4,y+h+4,inner-sign*4,y+h+4].join(' ');
    this.node(bar,'polygon',{points:frame,stroke:'#1a1a1a','stroke-width':p?4:5,fill:'#1a1a1a'});
    this.node(bar,'polygon',{points:frame,stroke:'#F5F0E3','stroke-width':p?1.7:2,fill:'#1a1a1a'});
    const tracks=this.node(bar,'g'),bits=this.node(bar,'g');
    tracks.style.transformOrigin=inner+'px '+(y+h/2)+'px';
    const align=right?'end':'start',name=this.type(this.node(group,'text'),X(p?72:154),p?36:72,p?17:24,align,'#F5F0E3');
    const note=this.type(this.node(group,'text'),X(p?12:552),p?(innerWidth<380?56:55):70,p?15:Math.max(18,14*1280/Math.min(innerWidth,this.k*1280)),p?align:right?'start':'end',right?'#aee2fc':'#c4c6ca');
    if(!right)this.say(name,'AMAN');
    return {group,plate,portrait,py,ph,inner,outer,y,h,lean,sign,bar,tracks,bits,name,note,parts:[],total:0,life:-1,tile:-1};
  }
  face(side,index){
    if(side.tile===index)return;
    this.put(side.portrait,'y',side.py-index*side.ph);side.tile=index;
  }
  shape(s,a,b){
    const x=s.inner+(s.outer-s.inner)*a,z=s.inner+(s.outer-s.inner)*b;
    return [x+s.lean,s.y,z+s.lean,s.y,z,s.y+s.h,x,s.y+s.h].join(' ');
  }
  split(s,n){
    if(s.total===n)return;
    s.tracks.replaceChildren();s.bits.replaceChildren();s.total=n;s.life=-1;s.parts=[];
    const inset=(this.phone?.72:1)/Math.abs(s.outer-s.inner);
    for(let i=0;i<n;i++){
      const points=this.shape(s,i/n+(i?inset:0),(i+1)/n-(i+1===n?0:inset));
      s.parts.push(this.node(s.tracks,'polygon',{points}));
    }
  }
  enter(s){
    const sign=s.sign;
    this.motion(s.group,[{transform:'translateX('+sign*this.W*.47+'px)'},{transform:'none'}],250);
    this.motion(s.tracks,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],400);
    this.motion(s.name,[{transform:this.phone?'scale(1.07)':'scale(1.13)'},{transform:'scale(1)'}],250);
  }
  chip(s,points,color,aman=false){
    if(this.reduce.matches)return;
    const shard=this.node(s.bits,'polygon',{points,fill:color});
    shard.style.transformOrigin=s.inner+'px '+s.y+'px';
    const anim=aman?shard.animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],
      {delay:350,duration:200,easing:'ease-in',fill:'backwards'}):
      shard.animate([{transform:'translateX(0)',opacity:1},{transform:'translateX(8px)',opacity:0}],{duration:220,easing:'ease-out'});
    anim.oncancel=anim.onfinish=()=>shard.remove();
  }
  pool(s,left,blue,aman,quiet){
    const old=s.life,low=aman&&left<=3;
    if(old===left&&s.blue===blue&&!quiet)return;
    if(quiet||left>old)s.bits.replaceChildren();
    if(!quiet&&old>left){
      for(let i=left;i<old;i++){
        const segment=s.parts[i];
        this.chip(s,segment.getAttribute('points'),aman?'#f5f0e3':segment.getAttribute('fill'),aman);
      }
      if(aman)this.shake(s.group,6,200);else this.shake(s.plate,5,150);
    }
    for(let i=0;i<s.total;i++){
      this.put(s.parts[i],'fill',i>=left?'none':aman?(low?'#F5F0E3':'#E0693A'):i>=left-blue?'#AEE2FC':'#F5F0E3');
    }
    if(aman)s.bar.classList.toggle('critical',low);
    s.life=left;s.blue=blue;
  }
  summit(){
    // Room for the existing 1.4x number on upright phones.
    if(this.phone)for(const s of [this.A,this.B]){
      const t='translateX('+s.sign*6+'px)';
      this.motion(s.group,[{transform:t},{transform:t,offset:.74},{transform:'none'}],500);
    }
  }
  update(g,gap){
    const floor=Math.floor(g.floorNumber),roof=g.phase==='roof',time=g.reelTime;
    const fresh=this.run!==g.duel;
    if(fresh){
      this.run=g.duel;this.kind=-1;this.hurtUntil=-1;this.damage=g.duel.hurts;
      this.lastGap=gap;this.wasRoof=false;this.shown=false;this.caught=false;
      for(const a of this.svg.getAnimations({subtree:true}))if(!a.animationName)a.cancel();
    }
    const insert=g.strip||(g.action?.film&&!g.action.returned&&!g.flightEnd);
    const active=!insert&&(g.phase==='play'||roof&&g.punchAge>=0&&g.punchAge<3.3-EPS)
      &&!g.wideShot&&window.yardEntry.phase==='play';
    if(active!==this.shown||fresh){
      this.svg.classList.toggle('shown',active);this.shown=active;
    }
    if(!active)return;
    const a=this.A,b=this.B;
    const lucky=roof||!!g.visitor,kind=lucky?4:(g.swap?.from??g.kind);
    const first=this.kind<0,changed=kind!==this.kind,final=roof&&!this.wasRoof;
    const reset=this.layout||first,quiet=reset||final;
    const lives=clamp(roof?this.lastGap:gap,0,FLOOR_RULES.darkGap);
    if(!roof)this.lastGap=lives;
    if(!quiet&&(a.life>lives||this.damage!==g.duel.hurts))this.hurtUntil=time+.5;
    if(!quiet&&a.life===lives&&this.damage!==g.duel.hurts)this.shake(a.group,6,200);
    this.damage=g.duel.hurts;
    this.split(a,FLOOR_RULES.darkGap);
    this.face(a,lives<=3||time<this.hurtUntil?1:0);
    if(quiet||a.life!==lives)this.say(a.note,lives<=3?'DARK '+lives+' BELOW':'');
    this.pool(a,lives,0,true,quiet);
    if(final)this.enter(a);
    if(changed||this.layout||final){
      b.bits.replaceChildren();
      this.face(b,kind+2);
      this.say(b.name,(this.phone||this.k<.8)&&kind===1?'COOKER':(this.phone||this.k<.8)&&kind===2?'TOP':this.names[kind]);
      this.say(b.note,'');
      if((!first&&changed&&this.kind!==4)||final)this.enter(b);
      this.caught=false;
    }
    if(lucky){
      const caught=roof&&g.punchAge>=1.05-EPS;
      if(changed||this.layout||final||caught!==this.caught){
        this.split(b,1);
        this.put(b.parts[0],'points',this.shape(b,0,caught?.98:1));
        this.put(b.parts[0],'fill','#AEE2FC');
        this.say(b.note,'HITS ON LUCKY: '+(caught?1:0));
        if(caught&&!this.layout&&!this.caught){
          this.chip(b,this.shape(b,.98,1),'#aee2fc');this.shake(b.plate,5,150);
        }
        this.caught=caught;
      }
    }else{
      this.say(b.note,kind<3&&g.reelTime-g.introAt<3&&!g.swap?this.notes[kind]:'');
      const edge=RIVALS[kind+1]?.floor??FLOOR_RULES.max,n=edge-RIVALS[kind].floor;
      const left=g.finisher?0:clamp(edge-floor,0,n),hit=g.lastImpact;
      const offer=hit&&hit.at>g.lastDamage&&g.clock-hit.at<1.2&&!g.swap&&!g.flightEnd&&hit.stage<2;
      const blue=offer?Math.min(left,hit.stage===0?1:(g.duel.e.bonus?FLOOR_RULES.perfectLift:FLOOR_RULES.heavy)[g.band()]):0;
      this.split(b,n);
      this.pool(b,left,blue,false,reset||changed);
    }
    this.kind=kind;this.layout=false;this.wasRoof=roof;
  }
}


(()=>{
  const id=q=>document.getElementById(q),canvas=id('yard'),number=id('count'),lift=id('lift'),ink=id('dark'),best=id('best'),mouth=id('mouth');
  const low=id("lowlight"),result=id('result').querySelector('strong'),bar=id('tower');
  const renderer=new THREE.WebGLRenderer({canvas,stencil:true,antialias:true,alpha:false,powerPreference:'high-performance'});
  window.yardEntry.audio(ctx=>climbSound.unlock(true,ctx));
  const stage=new ClimbStage(renderer),g=new FreeFight(),strips=new FaceStrips();
  const key='pm-climb-best-1';
  try{g.bestFloor=clamp(parseInt(localStorage.getItem(key),10)||1,1,FLOOR_RULES.max)}catch{}
  const lives=new ClimbLives();
  let old=-1,record=-1,last=0,acc=0,since=0,frames=0,active=false,fast=0,phase='';
  const resize=()=>{
    lives.resize();stage.size(innerWidth,innerHeight);g.phone=matchMedia('(pointer:coarse)').matches;
    if(g.phone)g.faceEnemy();
  };
  resize();
  const pct=f=>100*(f-FLOOR_RULES.min)/(FLOOR_RULES.max-FLOOR_RULES.min)+'%';
  const moves=Array.from(document.querySelectorAll('#buttons [data-act]'),el=>({el,id:el.dataset.act,label:el.querySelector('.name')}));
  const names={attack:'ATTACK',boost:'BOOST',jump:'JUMP',skill:'SKILL',storm:'STORM'};
  function teach(){
    const cue=g.cue();if(document.body.dataset.hint!==cue)document.body.dataset.hint=cue;
    for(const item of moves){
      const {el,id,label}=item,skill=id==='skill',big=id==='storm',hit=id==='attack';
      const hide=skill?!g.abilities.flash.unlocked:big?!g.abilities.storm.unlocked:false;
      if(el.hidden!==hide)el.hidden=hide;
      if(hide)continue;
      const strong=g.abilities.stop.unlocked,hold=hit||id==='boost'||skill&&strong;
      const title=(g.presses[id]||0)<2?names[id]:hold&&(g.holds[id]||0)<2?'HOLD':'';
      if(label.textContent!==title)label.textContent=title;
      const fill=k=>clamp(1-(g.abilities[k].availableAt-g.fistFloors)/g.refill(k),0,1);
      const meter=big?g.stormMeter:hit?g.heldPower:skill?strong&&g.skillAt!=null?fill('stop'):fill('flash'):0;
      const ready=big?meter>=1-EPS:hit?meter>=MOVES.full:skill&&(meter>=1-EPS||strong&&fill('stop')>=1-EPS);
      const ring=big||hit&&meter>0||skill&&meter<1-EPS;
      el.classList.toggle('ready',ready);el.classList.toggle('meterOn',ring);
      const tick=Math.round(meter*100);
      if(tick!==item.tick){item.tick=tick;el.style.setProperty('--level',tick)}
    }
  }
  const story=id('rivalLine');
  let prevRun,lastGap=-1;
  const rise=id('darkRise');
  const delta=id('riseBy');
  let until=-1;
  function clearGains(){until=-1;delta.textContent=''}
  function feedback(change){
    const far=g.wideShot;
    if(document.body.dataset.far!==far)document.body.dataset.far=far;
    if(far==='loss')id('veil').style.setProperty('--black',ramp(g.endAge,.76,.98));
    const playing=phase==='play',gap=g.darkFloor>0?Math.max(0,Math.floor(g.floorNumber)-g.darkFloor):
      g.darkOrigin!=null&&g.darkOrigin<0?Math.min(FLOOR_RULES.darkGap,Math.max(1,Math.floor(g.floorNumber)-g.caughtUp)):
      g.darkClock>0?Math.min(FLOOR_RULES.darkGap,Math.floor(g.floorNumber)+Math.ceil(Math.max(0,FLOOR_RULES.darkStart-g.darkClock)/FLOOR_RULES.darkStep)):FLOOR_RULES.darkGap;
    if(lastGap!==gap){
      lastGap=gap;
      rise.style.transform='translateY('+(100-([30,30,20,12,6][gap]||0))+'%)';
    }
    lives.update(g,gap);
    const v=g.visitor;
    if(change){
      number.textContent=String(Math.floor(g.floorNumber));
      if(playing&&!far&&!g.swap&&!v){
        until=g.reelTime+.5;delta.textContent=(change>0?'+':'')+change;
        number.animate([{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:170,easing:'ease-out'});
      }
    }
    if(until>=0&&(g.reelTime>=until||!playing||far||v||g.swap))clearGains();

  }
  const miniature=bar.querySelector('canvas').getContext('2d');
  let towerAt=-1,blackAt=-1,towerRival=-1;
  function tower(){
    const floor=Math.floor(g.floorNumber),off=g.darkFloor;
    if(towerAt===floor&&blackAt===off&&towerRival===g.kind)return;
    towerRival=g.kind;
    towerAt=floor;blackAt=off;
    const ctx=miniature;
    ctx.fillStyle='#131924';ctx.fillRect(0,0,78,900);
    for(let f=1;f<=50;f++){
      const y=(50-f)*18;
      if(f<=off){ctx.fillStyle='#020203';ctx.fillRect(0,y,78,18);continue}
      const dark=Math.floor((.5+.5*Math.sin(f*53.334+2.1))*2.999);
      for(let k=0;k<3;k++){ctx.fillStyle=k===dark?'#242c35':'#B9793F';ctx.fillRect(8+23*k,y+3,16,11)}
    }
    for(const [i,boss] of RIVALS.entries()){
      const y=clamp((50-boss.floor)*18+9,26,874);
      ctx.fillStyle='#131924';ctx.fillRect(10,y-26,58,52);
      ctx.lineWidth=7;
      if(i<g.kind){
        ctx.strokeStyle='#E0693A';ctx.beginPath();ctx.moveTo(22,y-17);ctx.lineTo(56,y+17);
        ctx.moveTo(56,y-17);ctx.lineTo(22,y+17);ctx.stroke();
      }else{
        ctx.strokeStyle='#adbfcf';ctx.strokeRect(20,y-17,38,34);
      }
    }
    ctx.fillStyle='#DD9620';ctx.fillRect(3,0,72,14);
    const y=(50-floor)*18+9;
    ctx.fillStyle='#f5f0e3';ctx.fillRect(0,y-4,78,9);ctx.fillRect(3,Math.max(0,y-41),4,41);ctx.fillRect(71,Math.max(0,y-41),4,41);
  }
  function paint(){
    tower();
    const change=old>0&&g.duel===prevRun?Math.floor(g.floorNumber)-Math.floor(old):0;
    if(prevRun!==g.duel){
      clearGains();number.textContent=String(Math.floor(g.floorNumber));
    }
    prevRun=g.duel;
    if(old!==g.floorNumber){
      if(g.peakFloor>=40&&g.floorNumber>=40&&old<40)window.yardEntry.primeEnd();
      old=g.floorNumber;
      if(old===FLOOR_RULES.max){
        clearGains();
        number.getAnimations().forEach(anim=>anim.cancel());
        number.textContent=String(FLOOR_RULES.max);lives.summit();
        id('topFloor').animate([{transform:'scale(1.4)'},{transform:'scale(1.4)',offset:.74},{transform:'scale(1)'}],
          {duration:500,easing:'ease-out'});
      }else if(!change||!stage.hm||g.wideShot||g.phase!=='play')number.textContent=String(Math.floor(old));
      lift.style.bottom=pct(old);
    }
    if(record!==g.bestFloor){
      record=g.bestFloor;best.style.display=record>1?'block':'none';best.style.bottom=pct(record);
      try{localStorage.setItem(key,String(record))}catch{}
    }
    if(phase!==g.phase){
      phase=g.phase;document.body.dataset.mode=phase;
      if(phase!=='play')clearGains();
      if(phase==='roof'&&document.pointerLockElement===canvas)document.exitPointerLock();
      if(phase==='outro'){
        g.outroPlaying=true;
        window.yardEntry.playEnd(()=>g.filmEnded());
      }
      if(phase==='lost'||phase==='won'){
        if(document.pointerLockElement===canvas)document.exitPointerLock();
        const t=Math.floor(g.endTime);
        const format=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
        result.textContent=phase==='lost'?'FLOOR '+Math.floor(g.peakFloor):format(t);
        id('high').textContent=g.recordSet?'NEW BEST':'BEST '+g.bestFloor;
        id('againHint').textContent=g.phone?'Tap':'Click';
        id('result').querySelector('button').textContent=phase==='won'?'Ek aur':'Ek aur?';
        if(phase==='won'){
          id('luckyTime').textContent='Lucky   '+format(Math.max(0,t-3));
          chalkTime(id('chalk'),format(t));
        }
      }
    }
    const finish=phase==='roof'?(g.roofReady?'ready':g.punchAge>=3.3-EPS?'black':''):'';
    if(document.body.dataset.finish!==finish)document.body.dataset.finish=finish;
    const darkValue=(100*g.darkFloor/FLOOR_RULES.max).toFixed(1)+'%';
    if(ink.style.height!==darkValue)ink.style.height=darkValue;
    low.style.opacity=g.darkNear?'0.15':'0';
    stage.draw(g);teach();feedback(change);
    const caption=g.rivalLine;
    story.hidden=!caption||phase!=='play'||g.reelTime<caption.from||g.reelTime>=caption.until||!!g.finisher||!!g.strip||!!g.visitor||!!g.flightEnd||!!stage.ink.two;
    if(!story.hidden&&story.textContent!==caption.text)story.textContent=caption.text;
    if(!g.phone){
      // Keep the cue on the open side of the mouth, below any current line.
      const cue=id('lesson');
      if(!cue.hidden){
        const box=cue.getBoundingClientRect();
        let dy=0;
        for(const key of ['rivalLine','bittuWindow']){
          const item=id(key);
          if(item.hidden)continue;
          const a=item.getBoundingClientRect();
          if(a.left<box.right&&a.right>box.left&&a.top<box.bottom+dy+5&&a.bottom>box.top+dy-5)
            dy=Math.min(innerHeight-18-box.bottom,a.bottom+9-box.top);
        }
        if(dy>0)cue.style.transform+=' translateY('+dy+'px)';
      }
    }
    if(phase==='blackout'&&stage.gm){
      const cam=stage.camera,pos=stage.gm.mouth.clone().applyMatrix4(stage.platform.matrixWorld);
      const width=innerHeight*.69/(Math.max(.15,pos.distanceTo(cam))*Math.tan(cam.fov*PI/360));
      pos.project(cam);
      mouth.style.setProperty('--diameter',Math.max(14,Math.min(width,innerWidth*.56))+'px');
      mouth.style.left=(pos.x+1)*50+'%';mouth.style.top=(1-pos.y)*50+'%';mouth.style.opacity=g.endAge<FLOOR_RULES.darkFrame?'1':'0';
    }
    climbSound.courtyard(g);strips.draw(g,stage,lives);
    if(!g.phone&&!id('lesson').hidden&&!id('words').hidden){
      const note=id('lesson'),a=note.getBoundingClientRect(),b=id('words').getBoundingClientRect();
      if(a.left<b.right&&a.right>b.left&&a.top<b.bottom+6&&a.bottom>b.top-6)
        note.style.transform+=' translateY('+(b.top-a.bottom-10)+'px)';
    }
  }
  g.paint=paint;if(TEST_DOOR)window.__climb=g;
  g.resume=()=>{g.manual=false;last=0;acc=0};
  const listen=()=>climbInput(canvas,g,()=>{if(!climbSound.unlocked||climbSound.ac?.state!=='running')climbSound.unlock()});
  addEventListener('resize',()=>{resize();if(active)paint()});
  document.addEventListener('visibilitychange',()=>{
    last=0;acc=0;since=performance.now();frames=fast=0;
    if(document.hidden)climbSound.ac?.suspend().catch(()=>{});
    else if(climbSound.unlocked)climbSound.ac?.resume().catch(()=>{});
  });
  function frame(ms){
    requestAnimationFrame(frame);
    if(!active||document.hidden||g.manual){last=0;return}
    const dt=last?Math.min(.09,(ms-last)*.001):0;last=ms;acc+=dt;
    while(acc>=tick){g.step();acc-=tick}
    paint();frames++;
    if(ms-since>=600){
      const span=(ms-since)/1000;
      g.fps=Math.round(frames/span);
      if(stage.touch){
        fast=g.fps>=FLOOR_RULES.boostFPS?fast+span:0;
        if(fast>=FLOOR_RULES.boostAfter&&stage.budget<1450000){
          stage.budget=Math.min(1450000,stage.budget*1.26);fast=0;stage.size(innerWidth,innerHeight)
        }else if(g.fps<46&&stage.budget>FLOOR_RULES.budget){
          stage.budget=FLOOR_RULES.budget;stage.size(innerWidth,innerHeight);
        }
      }
      frames=0;since=ms;
    }
  }
  window.ready=stage.ready.then(()=>{
    climbSound.unlock(true);
    stage.preview();paint();
    requestAnimationFrame(()=>requestAnimationFrame(()=>strips.preload()));
    window.yardEntry.ready(skipped=>{
      g.enterYard(skipped?1.4:0);climbSound.joinYard();active=true;
      if(skipped){
        g.voiceCue('rule');
      }
      since=performance.now();last=0;acc=0;paint();
      // A skipped film must never count as the opening blow.
      queueMicrotask(listen);requestAnimationFrame(frame);
    });
    return true;
  });
})();

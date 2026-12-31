"use strict";
// An actual world-space hemp line. Each length has 18 control intervals.
// The lit, twisted fibre pattern follows cumulative length, not the screen.
const Hemp=(()=>{
 const vert='attribute vec2 weave;varying vec3 axis;varying vec2 thread;void main(){axis=normalize(normalMatrix*normal);thread=weave;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}';
 const frag='varying vec3 axis;varying vec2 thread;uniform float printInk;void main(){if(printInk>0.){gl_FragColor=vec4(.878,.412,.227,1.);return;}vec3 n=normalize(axis);float edge=abs(n.z);float f=thread.x*59.-thread.y*18.84956;float a=cos(f);float soft=1.-smoothstep(.8,3.2,fwidth(f));float sep=smoothstep(-.98,-.51,a);float light=dot(n,vec3(-.51,.78,.348));vec3 c=mix(vec3(.395,.286,.176),vec3(.655,.498,.306),smoothstep(-.09,.04,light));c+=smoothstep(.74,.92,light)*vec3(.173,.148,.106);if(printInk<0.&&thread.x>=0.)c=mix(c,vec3(.94118,.85098,.65882),-.4*printInk);c*=mix(1.,(.61+.39*sep+.11*sin(f)),soft);c=mix(vec3(.083,.064,.061),c,smoothstep(.086,.47,edge));gl_FragColor=vec4(c,1.);}';
 const sides=8, count=420;
 function cord(scene){
   const Native=Object.getPrototypeOf(THREE.Float32BufferAttribute);
   const geometry=new THREE.BufferGeometry(),positions=new Float32Array(count*(sides+1)*3),normals=new Float32Array(positions.length),weave=new Float32Array(positions.length/3*2);
   for(const [name,a,size] of [['position',positions,3],['normal',normals,3],['weave',weave,2]])geometry.setAttribute(name,new Native(a,size).setUsage(THREE.DynamicDrawUsage));
   const faces=new Uint16Array(count*sides*6);geometry.setIndex(new Native(faces,1).setUsage(THREE.DynamicDrawUsage));
   const line=new THREE.Mesh(geometry,new THREE.ShaderMaterial({uniforms:{printInk:{value:0}},vertexShader:vert,fragmentShader:frag,side:THREE.DoubleSide}));
   line.frustumCulled=false;line.renderOrder=3;scene.add(line);
   return {line,geometry,positions,normals,weave,faces};
 }
 // A spun-steel vessel is a single shell, with the last vertex inside
 // the bottom, so a cap never fills the opening.
 function bowl(a){
    const xy=[[-.126,.001],[-.126,.071],[-.114,.085],[-.101,.10],[-.074,.134],[-.040,.162],[.005,.182],[.048,.193],[.061,.195],[.069,.196],[.074,.193],[.076,.181],[.067,.178],[.047,.174],[.011,.164],[-.025,.145],[-.061,.107],[-.081,.071],[-.086,.001]];
    const sides=22;
    for(const [lo,hi,bright,dark] of [[0,8,0xc4c6ca,0x606972],[8,12,0xeee2cc,0xbab6b5],[12,18,0x4a4f55,0x272b32]]){
      const points=[],idx=[];
      for(let i=lo;i<=hi;i++)for(let j=0;j<sides;j++){
        const theta=j*TAU/sides,w=xy[i][1];
        points.push([Math.sin(theta)*w,xy[i][0],Math.cos(theta)*w]);
        const k=(i-lo)*sides+j,l=(i-lo)*sides+(j+1)%sides;
        if(i!==lo)idx.push(k-sides,l-sides,k,k,l-sides,l);
      }
      a.part(points,idx,bright,dark,0);
    }
 }
 function vegetables(){
   const a=new Drawing();
   for(let j=0;j<24;j++){
     a.on(j);
     if(j%12===3||j%12===6||j%12===9){bowl(a);continue}
     a.egg(0,0,0,.146,.144,.145,0x7a2338,0x421628,.267,20,12);
     for(let k=0;k<3;k++){
       const t=k*2.0944+.178*j;
       a.tube([[.009*Math.sin(t),-.136,.019*Math.cos(t),.008],[.013*Math.sin(t),-.155,.018*Math.cos(t),.006],[.027*Math.sin(t+.25),-.173-.002*k,.026*Math.cos(t+.25),.002]],0xb48661,0x724c37,0,4);
     }
   }
   return a.bake();
 }
 function lacquer(rig){
   const material=rig.mesh.material;
   material.vertexShader='attribute float joint,stroke; attribute vec3 lit,shade; uniform mat4 bones[NUM]; uniform vec2 windowSize; varying vec3 N,eye,dye,dim; varying float kind; void main(){ mat4 model=bones[int(joint)]; vec4 q=viewMatrix*model*vec4(position,1.); vec3 n=normalize(mat3(viewMatrix*model)*normal); gl_Position=projectionMatrix*q; kind=lit.r>.885?3.:lit.r>.697?2.:lit.g>.245?1.:0.; if(stroke<0.){gl_Position.xy+=n.xy*.84*gl_Position.w/windowSize;kind=-1.;} eye=-q.xyz;N=n;dye=lit;dim=shade;}';
   material.fragmentShader='varying vec3 N,eye,dye,dim;varying float kind;void main(){vec3 n=normalize(N),v=normalize(eye);float hemi=dot(n,vec3(-.58,.64,.501));float edge=1.-max(0.,dot(v,n));vec3 h=normalize(vec3(-.44,.63,.69)+v);float glint=pow(max(.0,dot(h,n)),62.);vec3 c=mix(dim,dye,smoothstep(-.52,.69,hemi)); if(kind<-.1)c=vec3(.102,.068,.101);else if(kind<.4){c+=glint*vec3(.47,.41,.363);c+=.23*edge*edge*vec3(.815,.58,.508);c+=smoothstep(.5,.99,hemi)*vec3(.053,.003,.006);}else if(kind<1.6){c+=vec3(.122,.125,.132)*smoothstep(.46,.84,-n.y);}else if(kind<2.4){vec3 r=reflect(-v,n);c=mix(vec3(.272,.297,.328),vec3(.773,.781,.793),smoothstep(-.85,.96,r.y));c+=.395*vec3(1.,.946,.838)*(1.-smoothstep(.04,.21,abs(r.y+.14)));c+=.235*pow(max(0.,r.x),14.);}else c=mix(dye,vec3(1.,.98,.95),.48+hemi*.37);gl_FragColor=vec4(c,1.);}';
 }
 function tiltFor(p,t,d){return ramp(p.carry,.285,.89)*ramp(t-d.avoid,.43,.65)}
 function keepOut(v,c,r,w=1){
   const x=v.x-c.x,y=(v.y-c.y)*w,z=v.z-c.z,m=x*x+y*y+z*z;
   if(m>=r*r)return;
   const f=r/Math.max(.0001,Math.sqrt(m));
   v.set(c.x+x*f,c.y+y*f/w,c.z+z*f);
 }
 const arcMid=V3(),arcDir=V3(),foot=V3(),belly=V3(),spine=V3(),joint=V3(),wrist=V3(),pass=V3(),circle=V3();
 function clearBar(v,a,b,r){
   const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
   const s=clamp(((v.x-a.x)*dx+(v.y-a.y)*dy+(v.z-a.z)*dz)/(dx*dx+dy*dy+dz*dz+.000001),0,1);
   keepOut(v,joint.set(a.x+s*dx,a.y+s*dy,a.z+s*dz),r);
 }
 function clearFront(v,a,b,r){
   const dx=b.x-a.x,dy=b.y-a.y;
   const u=clamp(((v.x-a.x)*dx+(v.y-a.y)*dy)/(dx*dx+dy*dy+.00001),0,1);
   const dist=(v.x-a.x-u*dx)**2+(v.y-a.y-u*dy)**2;
   if(dist<r*r)v.z=Math.max(v.z,mix(a.z,b.z,u)+Math.sqrt(r*r-dist));
 }
 function safeActor(v,h,p,margin){
   if(v.y>h.head.y+.67+margin||Math.abs(v.x-p.x)>1.39+margin||Math.abs(v.z-p.z)>1.38+margin)return;
   spine.copy(h.shoulderL).lerp(h.shoulderR,.5);
   if(v.y<h.waist.y+.28+margin) {
     for(const k of [-1,1]){
       const knee=k<0?h.kneeL:h.kneeR;
       foot.copy(k<0?h.footL:h.footR);foot.y+=.099;
       clearBar(v,foot,knee,.155+margin);
       clearBar(v,knee,h.waist,.216+margin);
       keepOut(v,foot,.252+margin,1.49);
     }
   }
   keepOut(v,h.waist,.318+margin,1.19);
   clearBar(v,h.waist,spine,.305+margin);
   clearBar(v,spine,h.head,.201+margin);
   keepOut(v,h.head,.247+margin,.89);
   for(const side of [-1,1]){
     const a=side<0?h.shoulderL:h.shoulderR,b=side<0?h.elbowL:h.elbowR,c=side<0?h.handL:h.handR;
     wrist.copy(c).lerp(b,.24);
     clearBar(v,a,b,.126+margin);
     clearBar(v,b,wrist,.103+margin);
     keepOut(v,c,.117+margin);
   }
 }
 function leaving(from,to,side,h,v,u,dir,radius=.22){
   const elbow=side<0?h.elbowL:h.elbowR;
   const dx=from.x-elbow.x,dz=from.z-elbow.z,dy=from.y-elbow.y;
   const delta=Math.hypot(dx,dy,dz)||1;
   const theta=(to.x-from.x)*dx+(to.z-from.z)*dz+(to.y-from.y)*dy;
   const a=(1-u)*(1-u),z=u*u,k=2*u*(1-u);
   const rate=radius+Math.min(.3,Math.max(0,-theta)*.9);
   const c=from.x+rate*dx/delta+side*dir*.118;
   const t=from.z+rate*dz/delta+.089;
   v.set(a*from.x+k*c+z*to.x,a*from.y+k*(from.y+rate*dy/delta)+z*to.y,a*from.z+k*t+z*to.z);
 }
 const cross=V3(),v1=V3(),nv=V3(),rv=V3(),temp=V3(),inv=new THREE.Matrix4(),scratch=V3();
 const cx=Array.from({length:sides+1},(_,i)=>Math.cos(TAU*i/sides)),cy=cx.map((_,i)=>Math.sin(TAU*i/sides));
 return class Hemp{
   constructor(scene){
     Object.assign(this,cord(scene));
     this.v=Array.from({length:count},()=>V3());
     this.paths=[];
     this.veg=new Puppet(scene,vegetables(),.683);
     Laugher.atNight(this.veg);lacquer(this.veg);
     this.veg.mesh.visible=true;this.line.name='Twined jute';
     this.saved=Array.from({length:12},()=>V3());
     this.anchors=[V3(),V3()];this.wasAt=0;this.owner=null;
   }
   clear(){
     this.num=0;this.used=0;this.paths.length=0;
     for(let i=0;i<24;i++)this.veg.off(i);
   }
   path(n,fn,width=.045,kind="rope"){
     const start=this.num;
     let len=0;const l=this.v;
     for(let i=0;i<=n;i++){
       const v=l[this.num++];fn(v,i/n,i);
       if(!this.airborne)v.y=Math.max(.047,v.y);
       if(!this.airborne&&v.y<.59&&this.ground?.surface)v.y=Math.max(v.y,this.ground.surface(v.x,v.z)+width+.001);
     }
     if(kind==="lead"){
       for(let k=0;k<7;k++)for(let j=start+1;j<start+n;j++){
         const prev=l[j-1],next=l[j+1];
         l[j].lerp(arcMid.copy(prev).lerp(next,.5),.478);
         if(!this.airborne&&l[j].y<.39&&this.ground?.surface)l[j].y=Math.max(l[j].y,this.ground.surface(l[j].x,l[j].z)+width+.002);
       }
     }
     if(kind==="grip"||kind==="ring"||kind==="bight"){
       // Constrain the span between points, too. Two points on opposite
       // sides of a wrist can each be clear even if the span isn't.
       for(let k=0;k<4;k++)for(let i=start+2;i<start+n;i++){
          const j=k%2===0?i:2*start+n+1-i;
          const v=l[j],prev=l[j-1],next=l[j+1];
          v.lerp(arcMid.copy(prev).lerp(next,.5),kind==="grip"?.461:.197);
          this.protect(v,.1);
          if(kind==="grip"&&this.g.p.pose==="dodge"){
            const hand=this.h.handL,shoulder=this.h.shoulderL,elbow=this.h.elbowL;
            const active=ramp(this.g.time-this.g.duel.avoid,-.01,.024);
            if(j-start>=5&&active>.001){
              const prevZ=v.z;clearFront(v,shoulder,elbow,.218);clearFront(v,elbow,hand,.193);v.z=mix(prevZ,v.z,active);
            }
          }
          v.y=Math.max(v.y,.05);
       }
     }
     this.paths.push({start,count:n+1,kind});
     const {positions,normals,weave,faces}=this;
     for(let i=0;i<=n;i++){
        const j=start+i,v=l[j],prev=i>0?l[j-1]:v,next=i===n?v:l[j+1];
        len+=prev.distanceTo(v);
        v1.copy(next).sub(prev).normalize();
        if(i===0)rv.set(Math.abs(v1.x)<.94?1:0,Math.abs(v1.x)<.94?0:1,0);
        if(Math.abs(v1.dot(rv))>.994)rv.set(0,Math.abs(v1.y)<.8?1:0,Math.abs(v1.y)<.8?0:1);
        cross.crossVectors(v1,rv).normalize();rv.crossVectors(cross,v1).normalize();
        const scale=width*(i===n||!i?.9:1)*(kind==="ring"||kind==="bight"?.645:kind==="grip"?.716:.80);
        for(let k=0;k<=sides;k++){
           const m=j*(sides+1)+k;
           nv.copy(rv).multiplyScalar(cx[k]).addScaledVector(cross,cy[k]);
           positions[m*3]=v.x+nv.x*scale;positions[m*3+1]=v.y+nv.y*scale;positions[m*3+2]=v.z+nv.z*scale;
           nv.toArray(normals,m*3);
           weave[m*2]=kind==="coil"?-1-len:len;weave[m*2+1]=k/sides;
           if(i&&k){
             const a=m-sides-2,b=a+1;
             faces[this.used++]=a;faces[this.used++]=b;faces[this.used++]=m;
             faces[this.used++]=m;faces[this.used++]=m-1;faces[this.used++]=a;
           }
        }
     }
   }
   commit(flash=0){
     const geo=this.geometry;
     geo.setDrawRange(0,this.used);
     this.line.material.uniforms.printInk.value=flash;
     this.line.visible=this.used>0;
     this.veg.mesh.visible=(!!this.used||this.g?.duel?.used===0)&&flash<=0;
     if(!this.used)return;
     for(const key in geo.attributes){
       const a=geo.attributes[key];a.clearUpdateRanges?.();a.addUpdateRange?.(0,this.num*(sides+1)*a.itemSize);a.needsUpdate=true;
     }
     geo.index.clearUpdateRanges?.();geo.index.addUpdateRange?.(0,this.used);geo.index.needsUpdate=true;
   }
   loose(side,hand,p,g,amount=1){
     if(amount<.225)return;
     const turn=p.yaw,dx=Math.cos(turn),dz=-Math.sin(turn);
     const lead=p.hold?ramp(p.heldFor,.026,.283):0;
     const rest=g.phase==="tower"?0:.008*Math.sin(g.time*5.431+side);
     const edge=amount*.78+.22;
     this.path(32,(v,u)=>{
       const q=u*edge,s=1-q;
       // Heavy line. The hanging part turns into the resting length
       // with a horizontal tangent. Only the tail keeps a little twist.
       const x=side*(.184*q+.471*q*q+.289*q*q*q+.49*lead*q);
       const z=.023*q+.389*ramp(q,.21,1)+.041*Math.sin(7*q)*q+.497*q*lead;
       const fall=Math.max(0,1-q/.664);
       const hang=fall*fall*(1+.987*q);
       const y=.047+(hand.y-.047)*hang+lead*q*(.353+hand.y*.76)+rest*q*hang;
       v.set(hand.x+x*dx-z*dz,y,hand.z+x*dz+z*dx);
       if(lead>.002){
         const end=pass.copy(v);
         leaving(hand,end,side,this.h,temp,ramp(q,0,.49),1,.31);
         v.lerp(temp,ramp(lead,.002,.27));
       }
       if(v.distanceToSquared(hand)>.011)safeActor(v,this.h,p,.061);
     },.039,"lead");
     const end=this.v[this.num-1];
     if(lead<.4&&amount>.838){
       const split=(1-ramp(lead,.08,.39))*ramp(amount,.838,.98);
       for(let i=0;i<6;i++){
         const length=(.068+.066*Math.sin(i*3.9+1)**2)*split;
         this.path(5,(v,s)=>{
           const along=length*s,wind=(i-2.5)*.020*s*s*split;
           v.copy(end);
           v.x+=side*(dx*along-dz*wind);
           v.z+=side*(dz*along+dx*wind)+.013*Math.sin(s*3.1+i)*s;
           v.y+=.008*Math.cos(i*3.1)+.018*Math.sin(s*PI*i*.45)*s;
         },.0061*split,"fibre");
       }
     }
   }
   protect(v,margin=.064,grip=false){
     const m=this.m,g=this.g,d=g.duel,e=d.e;
     if(!grip)safeActor(v,this.h,g.p,margin);
     keepOut(v,m.fist,.92+margin);
     if(e.state!=="vanish"&&e.state!=="rise"){
       clearBar(v,m.fist,m.elbow,.723+margin);
       if(e.state==="slam"||e.state==="dash"){
         belly.copy(m.waist);belly.y+=1.54;
         clearBar(v,m.elbow,belly,.762+margin);
       }
     }
     if(e.state!=="vanish"&&e.state!=="rise"){
       if(v.y>2.56){
         temp.copy(v).applyMatrix4(inv);
         const k=Math.hypot(temp.x/(m.waistR+margin+.10),temp.z/(m.waistDepth+margin+.11));
         if(k<1&&temp.y<2.18&&temp.y>-1.37){
           temp.x/=k||1;temp.z/=k||1;v.copy(temp).applyMatrix4(m.waistMatrix);
         }
       }else{
         keepOut(v,m.footL,.90+margin,.75);keepOut(v,m.footR,.90+margin,.75);
       }
     }
     if(!grip)safeActor(v,this.h,g.p,margin);v.y=Math.max(v.y,margin);
   }
   orbit(v,a,d,p,f=0){
     const t=this.g.time,k=clamp(p.carry+f,0,1),tilt=ramp(k,.26,.96);
     const tight=ramp(k,.79,1),e=d.e;
     const load=ramp(t-d.holdAt,.12,.41);
     const c=Math.sin(a),b=Math.cos(a),wobble=(1-tight)*Math.sin(t*8.96+a*3);
     const save=ramp(t-d.avoid,-.018,.072)*(1-ramp(t-d.avoid,.332,.536));
     const flatten=ramp(d.read);
     const rx=(.931+1.686*ramp(k,.06,.83)+.221*tight)*(1+.072*wobble)*(1-.19*flatten);
     const bank=tilt*(1-flatten);
     const u=c*(rx+.619*bank)+1.193*bank-.264*bank*ramp(b,.22,.86);
     const front=ramp(b,-.04,.97)*bank;
     const depth=mix(.577+.331*b,-.145+.594*b,tilt)+.178*flatten-.661*front;
     const y=1.241+1.064*ramp(k,0,.45)+.933*tilt+(.311+1.06*tilt)*(-b-.041*c)+(.675-.153*b)*bank+.084*wobble;
     const q=.276*bank,cs=this.cs*Math.cos(q)-this.sn*Math.sin(q),sn=this.sn*Math.cos(q)+this.cs*Math.sin(q);
     v.set(p.x+u*cs+depth*sn,y,p.z+depth*cs-u*sn);
     if(flatten>0){
       v.y=mix(v.y,2.694+.382*c-.366*b+.084*Math.sin(t*3.5+a*2),flatten);
     }
     if(load<1){
       const dx=.927*c,dz=.91-.486*b;
       v.lerp(temp.set(p.x+dx*this.cs+dz*this.sn,.338+.62*(1-b)+.095*c,p.z+dz*this.cs-dx*this.sn),1-load);
     }
     if(save>0){
       const dir=p.dx>=0?1:-1;
       const swap=ramp(t-d.avoid,.163,.336);
       const tx=p.x+mix(dir*(.632+(b+1)*1.33)+c*.154,c*1.872,swap), tz=p.z+1.027+.268*c+.233*(b+1);
       v.lerp(temp.set(tx,.393+.078*c-.156*b+swap*1.092,tz),save);
     }
     // Cant the far half of the loop away from the clapping lid
     // as one plane. Deflecting only the nearest point produced a kink.
     v.z+=bank*(1-save)*(.228*(1-b)+.021*c);
     this.protect(v);if(save>0)v.z+=Math.max(0,p.z+.931-v.z)*ramp(save,.01,.58)*(1-ramp(v.y,1.89,2.48));
   }
   // The first haul starts on the stones. A fixed arrangement also
   // lets a moving player see what each end of the cord is gathering.
   floorItem(i,v,h=this.h){
     const x=[-.81,1.23,-1.55,.69,-.58,1.73,-1.09,.971,1.46,-1.89,-.66,.436][i];
     const z=[1.99,1.212,1.83,2.199,.835,1.67,1.44,.87,1.971,1.207,1.409,1.174][i];
     const y=(this.ground?.surface?.(x,z)||0)+((i===3||i===6||i===9)?.13:.149);
     v.set(x,y,z);
     if(h)for(const foot of [h.footL,h.footR]){
       const dx=v.x-foot.x,dz=v.z-foot.z,dist=Math.hypot(dx,dz);
       if(dist<.39){
         v.x+=dist>.0001?dx*(.39/dist-1):.39;
         if(dist>.0001)v.z+=dz*(.39/dist-1);
       }
     }
     return v;
   }
   alley(g,h){
     for(let i=0;i<12;i++){
       const pick=g.held[i];
       if(pick&&g.time-g.duel.holdAt>=.1)continue;
       const q=this.floorItem(i,scratch);
       const bowl=i===3||i===6||i===9;
       this.veg.pose(i,-1,q.x,q.y,q.z,i*.917,bowl?.051:.11,bowl?-.09:i*.337,.986);
     }
   }
   orbitDraw(g,h,m,items=g.held){
     const d=g.duel,p=items===g.held?g.p:{...g.p,carry:d.volley?.full?1:Math.min(.99,items.length/12)},a=p.orbit,t=g.time;
     const show=ramp(t-d.holdAt,.099,.37);
     if(show<.002){this.loose(-1,h.handL,p,g);this.loose(1,h.handR,p,g);return}
     const wide=1-ramp(p.carry,.28,.84);
     const start=this.num;
     
     const q0=wide*.186+.13,q1=TAU-wide*.13-.429;
     this.q0=q0;this.q1=q1;
     const run=ramp(t-d.holdAt,.109,.341);
     // The tails sweep up from the stones, meet at the far apex, and
     // close in a single twist. There is never a crossbar through his chest.
     for(const side of [-1,1]){
       const from=side===1?h.handR:h.handL;
       const first=side===1?q0:q1;
       const to=this.anchors[side<0?0:1];
       this.orbit(to,first,d,p);
       const save=ramp(t-d.avoid,-.015,.068)*(1-ramp(t-d.avoid,.323,.524));
       const f=scratch.copy(from);
       f.x+=.987*side*this.cs+.48*this.sn;f.z+=.48*this.cs-.987*side*this.sn;
       f.y=.517+.061*side;
       to.lerp(f,1-show);
       if(save>.001){
         // The first few inches trail each fist before the two ends meet.
         const elbow=side===1?h.elbowR:h.elbowL;
         f.copy(from).sub(elbow).normalize().multiplyScalar(.384).add(from);
         f.z+=.977;f.y-=.238;f.x+=.159*side;
         if(t-d.avoid>.152){
           const wake=ramp(t-d.avoid,.142,.22);
           f.lerp(pass.set(from.x+.79*side*this.cs,from.y+.21,from.z+.927-.52*side*this.sn),wake);
         }
         to.lerp(f,save);
       }
       this.protect(to,.075);if(save>.001)to.z+=Math.max(0,from.z+.693-to.z)*ramp(save,.01,.56)*(1-ramp(to.y,1.89,2.48));
       this.path(21,(v,u)=>{
         leaving(from,to,side,h,v,u,1,.417);
         const upper=side>0?h.shoulderR:h.shoulderL;
         const around=1-ramp(g.time-d.holdAt,.35,.61);
         if(around>0){v.z-=.431*around*Math.sin(u*PI)*this.cs;v.x+=.441*side*around*Math.sin(u*PI)*this.cs}
         if(u>.055)this.protect(v,.111);
       },.042,"grip");
       this.path(24,(v,u)=>{
         const q=mix(first,PI,u*run);
         this.orbit(v,q,d,p);
         const travel=ramp(u,0,Math.min(.643,.34/Math.max(.19,run)));
         v.lerp(to,1-travel);v.z+=save*.691*Math.sin(u*PI);v.y-=save*ramp(t-d.avoid,.107,.26)*(.952* Math.sin(u*PI))*(1-u);
         this.protect(v,.09);if(save>.001)v.z+=Math.max(0,p.z+.927-v.z)*ramp(save,.01,.54)*(1-ramp(v.y,1.89,2.48));
       },.043,"ring");
     }
     if(show>.998&&p.carry>.286&&g.time-d.avoid>.538){
       this.path(18,(v,s)=>{
         v.copy(this.anchors[0]).lerp(this.anchors[1],s);v.y+=.146*Math.sin(s*PI)*(1-1.5*ramp(p.carry,.767,.97));
         if(s>.02&&s<.981){this.protect(v,.123);const active=ramp(p.carry,.47,.62)*(1-ramp(p.carry,.806,.98));v.y+=Math.max(0,h.handR.y+.249-v.y)*Math.sin(s*PI)*active;}
       },.041,"bight");
     }
     for(const held of items){
       const i=held.j,angle=(a+i*2.617994)%TAU;
       const lift=ramp(t-Math.max(held.at,d.holdAt+.10),0,.283);
       const q=angle;
       this.orbit(scratch,q,d,p);
       if(q<q0||q>q1){
         const r=(q<q0?q+TAU-q1:q-q1)/(q0+TAU-q1);
         scratch.copy(this.anchors[0]).lerp(this.anchors[1],r);
         scratch.y-=.073*Math.sin(r*PI);
       }
       if(lift<1){
         const place=i*2.3999632-.58;
         temp.set(p.x+1.54*Math.sin(place),.176,p.z+.97*Math.cos(place));
         if(!d.used)this.floorItem(i,temp);
         scratch.lerp(temp,1-lift);scratch.y+=.44*Math.sin(PI*lift);
       }
       this.protect(scratch,.212);
       const scale=.924+.111*lift+(.106*Math.cos(q)+.056)*tiltFor(p,t,d);
       if(i===3||i===6||i===9)this.veg.pose(i,-1,scratch.x,scratch.y,scratch.z,.712*Math.sin(q)+.146,(.743+.23*Math.cos(q))*lift,-.713*Math.sin(q)*lift,scale);
       else this.veg.pose(i,-1,scratch.x,scratch.y,scratch.z,q+.19*i,.42+.14*Math.sin(a+q),-.419*Math.sin(q),scale);
       this.saved[i].copy(scratch);
     }
   }
   volley(g,h,m,f,age){
     const p=g.p,d=g.duel;
     if(age<.061){
       this.orbitDraw(g,h,m,f.items||g.held);return;
     }
     if(this.lastVolley!==f){
        this.lastVolley=f;this.lastTarget=m.mouth.clone();this.lastTarget.x+=Math.sin(d.e.yaw)*.36;this.lastTarget.z+=Math.cos(d.e.yaw)*.36;
        if(f.result==="shirt")this.lastTarget.set(d.e.x,.23,d.e.z);
        if(f.result==="miss")this.lastTarget.y-=.42;
     }
     const normal=f.result==="hit";
     const end=this.lastTarget,tip=ramp(age,.061,.223),withdraw=normal?ramp(age,.302,.423):ramp(age,.251,.415);
     if(normal&&age<=.295){
       end.copy(m.mouth);
       end.x+=Math.sin(d.e.yaw)*.585;end.z+=Math.cos(d.e.yaw)*.585;
     }
     const open=ramp(age,.061,.169);
     for(const side of [-1,1]){
       const palm=side===-1?h.handL:h.handR,elbow=side===-1?h.elbowL:h.elbowR;
       const anchor=V3().copy(palm).lerp(end,(.381+.619*tip)*(1-.942*withdraw));
       const kick=1-ramp(age,.068,.221);
       const retract=.21*withdraw;
       anchor.x+=side*retract;anchor.z+=withdraw*.734;
       const away=V3().copy(palm).sub(elbow).normalize();
       this.path(24,(v,t)=>{
         const fan=Math.sin(PI*t);
         const k=ramp(t,.089,.338);
         v.copy(palm).lerp(anchor,t*k);
         v.addScaledVector(away,(1-k)*Math.sin(Math.min(.19,t)*7.873)*.395);
         v.x+=side*(2.23*kick+.053+.27*withdraw)*fan;
         if(open<.999){
           const a=side>0?.13:TAU-.429;
           const q=mix(a,PI,ramp(t,.176,1));
           const launch=V3();
           this.orbit(launch,q,d,{...p,carry:f.full?1:f.count/12,hold:true});
           if(t<.176)launch.lerp(palm,1-ramp(t,0,.176));
           v.lerp(launch,1-open);
         }
         v.z+=(.123+.572*kick+.33*withdraw)*fan*open;
         v.y+=(.36*kick-.027-.11*withdraw)*fan*open;
         if(t>.114)this.protect(v,.122);
         if(withdraw>0)v.x+=side*.348*ramp(withdraw,.096,.42)*Math.sin(t*PI);
       },.043,"cast");
     }
     const cos=Math.cos(d.e.yaw),sin=Math.sin(d.e.yaw);
     for(let i=0;i<f.count;i++){
       const fwd=i/Math.max(1,f.count-1);
       const fly=ramp(age,.061+.063*fwd,.228+.065*fwd);
       const gulp=ramp(age,.304+.023*fwd,.338+.036*fwd);
       if(gulp>.992&&normal)continue;
       const a=i*2.3999632;
       const v=scratch.copy(this.saved[i]).lerp(end,fly);
       const arc=Math.sin(fly*PI);
       v.x+=.462*Math.sin(a)*arc;v.y+=.236*Math.cos(a)*arc;
       if(normal){
         const x=(i%4-1.5)*.28,y=(Math.floor(i/4)-1)*.212+.025*Math.cos(a);
         const depth=.073*Math.sin(a*1.78)+.102-.22*gulp;
         v.x+=fly*(x*cos+sin*depth);v.y+=y*fly;v.z+=fly*(-x*sin+cos*depth);
       }else{v.y-=fly*fly*.47;v.z-=fly*fly*.55}
       if(fly<.73)this.protect(v,.169);
       this.veg.pose(i,-1,v.x,v.y,v.z,a+fly*3,fly*6,i,(1.01-.07*fly)*(normal?1-gulp:1));
     }
   }
   beltAnchor(hand,m,offset=0,camera=null,graphic=false){
     // Intersect the near wall of the moving elliptical belt. This also
     // follows the three turns while the waist shrinks under tension.
     const invB=new THREE.Matrix4().copy(m.waistMatrix).invert();
     const b=V3().copy(hand).applyMatrix4(invB);
     if(graphic){
       const front=V3(-6,2.55,1.61).applyMatrix4(invB);
       b.lerp(front,.396);
     }
     const w=m.waistR+.086,d=m.waistDepth+.084;
     const a=Math.atan2(b.x/w,b.z/d);
     return V3(w*Math.sin(a),offset,d*Math.cos(a)).applyMatrix4(m.waistMatrix);
   }
   // A new turn starts as a cast from his actual fist. Only after the
   // tip has travelled round the far shoulder can the shirt compress.
   bind(g,h,m){
     const d=g.duel,t=g.time-d.turnTime;
     if(t<.008||t>.365||d.turns<1||g.phase==="pull")return;
     const end=this.beltAnchor(h.handR,m,(d.turns-2)*.152),fall=ramp(t,.253,.352);
     if(fall>.998)return;
     const travel=ramp(t,.008,.064)*(1-fall);
     const tip=V3().copy(h.handR).lerp(end,travel);
     this.path(22,(v,q)=>{
       v.copy(h.handR).lerp(tip,q);
       v.y+=.109*Math.sin(q*PI)*Math.sin(PI*travel);
       if(q*travel>.074&&q*travel<.974)this.protect(v,.075);
     },.047,'cast');
   }
   coils(d,m,phase){
     const e=d.e,n=d.turns,age=this.g.time-d.turnTime;
     const gone=e.state==="vanish"?ramp(e.age,-.015,.073):e.state==="rise"?1-ramp(e.age,.146,.206):0;
     if(e.state==="vanish"&&e.age>.044||gone>=.536||e.state==="rise"&&e.age<.183||!n||(e.state==="spin"&&e.y< -3))return;
     for(let j=0;j<n;j++){
       const amt=j===n-1?ramp(age,.058,.248):1;if(amt<.002)continue;
       const w=m.waistR+.078,depth=m.waistDepth+.075;
       // Keep the new wrap joined to the live cast as the body turns.
       let seam=.12*j;
       if(j===n-1&&age<.365&&this.h?.handR){
         const wrist=temp.copy(this.h.handR).applyMatrix4(inv);
         const heading=Math.atan2(wrist.x/w,wrist.z/depth);
         seam=heading;
       }
       const point=(v,u,extra=0)=>{
         const a=u*TAU+seam;
         v.set((w+extra)*Math.sin(a),(j-1)*.152+.027*Math.sin(2*a+1.31*j)+.034*u,(depth+extra)*Math.cos(a));
         v.applyMatrix4(m.waistMatrix);
         keepOut(v,m.fist,.995);
         v.y=Math.max(.09,v.y);
       };
       this.path(36,(v,u)=>point(v,u*amt),.054*(1-gone*.73),"coil");
       for(let i=0;i<4;i++){
         const angle=.056+.246*i+.07*Math.sin(4.51*j+.23);
         if(angle>amt)continue;
         point(scratch,angle,.102);
         const k=12+j*4+i,v=scratch;
         this.veg.pose(k,-1,v.x,v.y,v.z,angle,-.42,.17+angle*7,(1-gone*.8)*1.14);
       }
     }
   }
   connect(a,b,droop=.14,width=.05,protect=true){
     this.path(18,(v,t)=>{
       v.copy(a).lerp(b,t);
       v.y-=Math.sin(t*PI)*droop;
       if(protect&&t>.001)this.protect(v,.088);
     },width,"pull");
   }
   draw(g,h,m,flash=0){
     this.clear();this.g=g;this.h=h;this.m=m;
     const d=g.duel,p=g.p,age=g.time-d.release;
     this.cs=Math.cos(p.yaw);this.sn=Math.sin(p.yaw);
     inv.copy(m.waistMatrix).invert();
     if(g.phase==="pull"){
       const duration=g.timer;
       if(duration<1.903){
         const spinning=duration>=1.1;
         const leading=h.handR.clone(),right=h.handR;
         const behind=V3().copy(h.shoulderR).sub(h.shoulderL).normalize();
         const down=ramp(duration,1.664,1.787);
         // Both fists load the near side of his shoulder. The free span
         // is straight, then it follows the belt down into the broken floor.
         const brace=V3().copy(h.shoulderR).addScaledVector(behind,.152);
         brace.y+=.144;
         const shoulder=ramp(duration,.17,.34)*(1-ramp(duration,1.673,1.82));
         const anchor=V3().copy(leading).lerp(brace,shoulder);
         const contact=this.beltAnchor(anchor,m,(d.turns-2)*.152);
         // Follow the knot to the last frame above ground, then the
         // rope runs into the centre of the hole as the knot goes under.
         const sink=Math.max(down,ramp(1.05-contact.y,0,.97));
         contact.lerp(V3(d.e.x,.095,d.e.z),sink);
         contact.y=Math.max(.091,contact.y);
         if(shoulder>.006)this.connect(right,anchor,0,.05,true);
         const pay=d.turns===3?ramp(g.time-d.turnTime,.001,.064):1;
         if(pay<1)contact.lerp(anchor,1-pay);
         this.path(40,(v,q)=>{
           v.copy(anchor).lerp(contact,q);
           if(q>.022&&q<.999){
             if(q<.42)safeActor(v,h,p,.081);
             if(!spinning)clearBar(v,m.fist,m.elbow,.844);
           }
         },.055,"pull");
       }
     }else if(age<.412&&d.volley)this.volley(g,h,m,d.volley,age);
     else if(p.hold)this.orbitDraw(g,h,m);
     else{
       const recover=ramp(age,.297,.51);
       this.loose(-1,h.handL,p,g,recover);this.loose(1,h.handR,p,g,recover);
     }
     if(!d.used)this.alley(g,h);
     this.bind(g,h,m);
     this.coils(d,m,g.phase);
     const gleam=p.hold&&p.carry>=.999?ramp(p.heldFor,1.493,1.527)*ramp(d.focusAge,.75,.88):0;
     this.commit(flash||-gleam);
   }
 };
})();


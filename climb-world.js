"use strict";
// Keep the physics frame at y=0. The facades and the street share the
// same moving parent and the yard turns around the point between its posts.
class SuspendedYard{
  constructor(scene,deck,touch){
    this.deck=deck;
    this.tower=new Ascent(scene,{lift:true,touch});
    this.outside=this.tower.outside;
    this.outside.position.z=-20;
    this.outside.name="The fifty floors";
    this.scene=scene;
    this.tower.street.position.z=-6;
    this.rim(deck);
    this.cables(deck);this.fragments(deck);
    this.chalk(this.outside);
  }
  rim(deck){
    const a=[],col=[],tex=[],idx=[];
    let seed=1709;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function face(points,c,f=1){
      const n=a.length/3;
      for(let i=0;i<points.length;i++){
        const p=points[i];a.push(...p);col.push(((c>>16)&255)/255*f,((c>>8)&255)/255*f,(c&255)/255*f);
        tex.push(p[0]+.67*p[2],p[1]+.31*p[2]);
        if(i>1)idx.push(n,n+i-1,n+i);
      }
    }
    for(let side=0;side<4;side++){
      const ang=side*PI/2,co=Math.cos(ang),sn=Math.sin(ang);
      const p=(x,y,z=15.06)=>[x*co-z*sn,y,x*sn+z*co];
      for(let i=0;i<6;i++){
        const x=-15.08+i*5.026,l=x+.028,r=x+4.995,t=-.076;
        const base=-1.45-rand()*1.18,z=14.84+rand()*.17;
        const c=[0x363d44,0x414349,0x394249,0x49484a][Math.floor(rand()*4)];
        const A=p(l,t),B=p(r,t),C=p(r-.18,base+.14,z),D=p(l+.12,base-.27,z-.27);
        const E=p(x+2+rand(),base-.56,z-.26);
        face([A,B,C,E,D],c);face([A,D,p(l,-.85,12.7),p(l,t,12.7)],c,.58);
        face([D,E,C,p(x+3.7,-1.7,12.37),p(x+.2,-1.4,12.37)],0x18232d,.76);
        face([p(l,-.104,15.104),p(r,-.104,15.104),p(r,-.255,15.105),p(l,-.19,15.105)],0x838178);
        for(let j=0;j<4;j++){
          const u=x+.25+rand()*4.39,v=-.34-rand()*.76,w=.43+rand()*.55;
          face([p(u,v,15.082),p(u+w,v+.05,15.082),p(u+w*.73,v-.15,15.08),p(u+.16,v-.19,15.085)],0x565854);
        }
        if(rand()<.77){
          let u=x+rand()*3+1,y=base+.39;
          for(let n=0;n<5;n++){
            const nx=u+.43*(rand()-.42),ny=y-.17-rand()*.39,w=.054*(1-n/5);
            face([p(u-w,y,15),p(u+w,y,15),p(nx+w*.8,ny,15),p(nx-w*.8,ny,15)],0x3c312d);
            u=nx;y=ny;
          }
        }
      }
    }
    face([[-15,-1.01,-15],[15,-1.01,-15],[15,-1.01,15],[-15,-1.01,15]],0x141c26);
    // Two wrought posts support the sconces left on the lift.
    for(const s of [-1,1]){
      const x=s*14.72;
      for(let i=0;i<7;i++){
        const p=(n,y)=>[x+.084*Math.cos(n*TAU/7),y,.084*Math.sin(n*TAU/7)];
        face([p(i,0),p(i+1,0),p(i+1,3.85),p(i,3.85)],i%3?0x372f29:0x746552);
      }
      face([[x,3.71,0],[s*14.37,3.71,0],[s*14.37,3.80,0],[x,3.8,0]],0x967852);
    }
    const geo=new THREE.BufferGeometry();
    for(const [key,v,n] of [['position',a,3],['pig',col,3],['paper',tex,2]])geo.setAttribute(key,new THREE.Float32BufferAttribute(v,n));
    geo.setIndex(idx);
    const mat=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:
      'attribute vec3 pig;attribute vec2 paper;varying vec3 base;varying vec2 q;void main(){base=pig;q=paper;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec3 base;varying vec2 q;void main(){float r=fract(sin(dot(floor(q*38.),vec2(12.72,74.283)))*26718.2);gl_FragColor=vec4(base*(.86+.21*r),1.);}'});
    const stones=new THREE.Mesh(geo,mat);stones.name="Broken roots and twenty-four blocks";deck.add(stones);
  }
  cables(root){
    const geo=new THREE.BufferGeometry(),rows=6,segments=9;
    const a=new THREE.Float32BufferAttribute(new Float32Array(rows*2*(segments+1)*3),3);
    const uv=new THREE.Float32BufferAttribute(new Float32Array(rows*2*(segments+1)*2),2),index=[];
    for(let i=0;i<rows;i++)for(let j=0;j<segments;j++){
      const k=2*i*(segments+1)+j,m=k+segments+1;index.push(k,k+1,m,m,k+1,m+1);
    }
    geo.setAttribute('position',a);geo.setAttribute('cord',uv);geo.setIndex(index);
    const mat=new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,vertexShader:
      'attribute vec2 cord;varying vec2 v;varying float away;void main(){v=cord;away=-(modelViewMatrix*vec4(position,1.)).z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 v;varying float away;void main(){float seen=smoothstep(3.6,6.6,away);if(seen<.03)discard;float n=v.x*6.2831853;float f=10.5*v.y+3.*n;float on=1.-smoothstep(.8,3.,fwidth(f));float b=.49+.43*smoothstep(-.24,.49,cos(n+.7));b*=1.-.39*on*(1.-smoothstep(-1.,-.44,cos(f)));gl_FragColor=vec4(vec3(.78,.511,.273)*b,seen);}'});
    this.cable=new THREE.Mesh(geo,mat);this.cable.frustumCulled=false;this.cable.name="Four stays and the hoist";
    this.a=a;this.uv=uv;root.add(this.cable);
    const v=V3(),d=V3(),n=V3(),side=V3(),p=V3();
    this.span=(row,from,to,r)=>{
      d.subVectors(to,from);const len=d.length();d.normalize();
      n.set(1,0,0);if(Math.abs(d.x)>.96)n.set(0,1,0);
      side.crossVectors(d,n).normalize();n.crossVectors(side,d).normalize();
      for(let j=0;j<=segments;j++){
        const angle=j*TAU/segments;v.copy(n).multiplyScalar(r*Math.sin(angle)).addScaledVector(side,r*Math.cos(angle));
        for(let t=0;t<2;t++){
          const k=(row*2+t)*(segments+1)+j;p.copy(t?to:from).add(v);
          a.setXYZ(k,p.x,p.y,p.z);uv.setXY(k,j/segments,t*len);
        }
      }
    };
    this.peak=V3(0,16,0);
    let i=0;
    for(const x of [-1,1])for(const z of [-1,1])this.span(i++,V3(x*15.07,-.32,z*15.07),this.peak,.069);
  }
  fragments(root){
    const geo=new THREE.BufferGeometry(),ids=[],colors=[];
    this.chips=Array.from({length:27},(_,i)=>{
      const angle=2.39996*i,r=6.92+6.98*(.5+.5*Math.sin(i*1.98));
      const x=r*Math.sin(angle),z=r*Math.cos(angle);
      for(let j=0;j<5;j++)colors.push(...(j===4?[.58,.54,.48]:[.204,.226,.24]));
      for(let j=0;j<4;j++)ids.push(i*5+j,i*5+((j+1)%4),i*5+4);
      return {x,z,y:0,homeX:x,homeZ:z,vx:0,vy:0,scalar:.055+.093*(i%7)/6};
    });
    this.bits=new THREE.Float32BufferAttribute(new Float32Array(this.chips.length*15),3);
    geo.setAttribute('position',this.bits);geo.setAttribute('shade',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(ids);
    const mat=new THREE.ShaderMaterial({side:THREE.DoubleSide,
      vertexShader:'attribute vec3 shade;varying vec3 pigment;void main(){pigment=shade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec3 pigment;void main(){gl_FragColor=vec4(pigment,1.);}'});
    const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;mesh.name='Loose bits of paving';root.add(mesh);
  }
  settle(g){
    const dt=clamp(g.time-(this.time??g.time),0,.075);this.time=g.time;
    const drop=g.dropAt!==this.dropAt&&g.dropAt>=0;this.dropAt=g.dropAt;
    const reset=this.fight!==g.duel;this.fight=g.duel;
    const gravity=FIGHT_RULES.player.gravity*(g.clock-g.dropAt<FLOOR_RULES.floatTime?FLOOR_RULES.lightGravity:1);
    for(let i=0;i<this.chips.length;i++){
      const p=this.chips[i],s=p.scalar;
      if(reset){p.x=p.homeX;p.y=p.vx=p.vy=0}
      if(drop)p.vy=FLOOR_RULES.throwSpeed;
      p.y=Math.max(0,p.y+p.vy*dt-.5*gravity*dt*dt);
      p.vy=p.y<=0?0:p.vy-gravity*dt;
      if(g.liftPress>.02)p.y=p.vy=0;
      p.vx=(p.vx+Math.sin(g.yardTilt)*gravity*dt)*Math.exp(-3.16*dt);
      p.x=clamp(p.x+p.vx*dt,-14.85,14.85);
      const y=.042+p.y;
      for(let j=0;j<4;j++){
        const a=i+j*PI/2;this.bits.setXYZ(i*5+j,p.x+s*Math.cos(a),y,p.z+s*Math.sin(a));
      }
      this.bits.setXYZ(i*5+4,p.x+s*.21,y+.67*s,p.z+s*.22);
    }
    this.bits.needsUpdate=true;
  }
  chalk(group){
    const paper=document.createElement('canvas');paper.width=768;paper.height=116;
    const paint=new THREE.CanvasTexture(paper);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute([-6,0,0,6,0,0,6,1.8,0,-6,1.8,0],3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));geo.setIndex([0,1,2,2,3,0]);
    const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{paper:{value:paint}},side:THREE.DoubleSide,
      vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 st;uniform sampler2D paper;void main(){gl_FragColor=texture2D(paper,st);}'});
    this.mark=new THREE.Mesh(geo,mat);this.mark.visible=false;
    group.add(this.mark);this.paint=paint;this.paper=paper;
  }
  line(n){
    if(this.best===n)return;
    this.best=n;this.mark.visible=n>1;if(n<=1)return;
    this.mark.position.set(0,climbLevel(n)+.32,3.27);
    const ctx=this.paper.getContext('2d');ctx.clearRect(0,0,768,116);
    ctx.fillStyle='#f5f0e3';ctx.font='600 85px Khand,sans-serif';ctx.textAlign='center';ctx.fillText(String(n),384,85);
    for(let i=0;i<740;i++)if(i<309||i>431)ctx.fillRect(i+11,57+Math.sin(i*.04)+Math.sin(i*.91)*1.6,1,3+3*Math.sin(i*1.96)**2);
    this.paint.needsUpdate=true;
  }
  follow(g){
    const u=this.tower.u;
    const y=g.climb;u.storey.value=g.floorNumber;
    this.outside.position.y=-y;u.climb.value=y;u.clock.value=g.time;u.dark.value=g.dark;
    this.deck.rotation.z=-g.yardTilt;
    this.settle(g);this.line(g.bestFloor);
    if(this.lastY!==y){
      const peg=V3(0,Math.max(16.4,213.14-y),0);
      this.span(4,this.peak,peg,.146);this.span(5,peg,V3(0,213.14-y,-19.75),.129);
      this.a.needsUpdate=this.uv.needsUpdate=true;this.lastY=y;
    }
  }
}


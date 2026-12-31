"use strict";
// Paanch Minute. The whole climb shares one world clock. Geometry, paint,
// masonry, furniture, silhouettes and lighting are generated here. No downloads.
const Ascent=(()=>{
  const T=THREE, TAU=Math.PI*2, RAD=Math.PI/180, W=28, TOP=212;
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const clamp=x=>Math.min(1,Math.max(0,x)),mix=(a,b,k)=>a+(b-a)*k;
  function ease(a,b,t){const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
  function dice(seed){return()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)}
  const sample=(a,rand)=>a[Math.floor(rand()*a.length)];
  const tint=c=>typeof c==="number"?[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255]:c;
  const dark=(c,d)=>tint(c).map(k=>k*d);
  const unit=[[0,0],[1,0],[1,1],[0,1]];
  const group=(parent,name)=>{const obj=new T.Group();obj.name=name;parent.add(obj);return obj};
  // Floor numbers identify the level at your feet. Four courtyards are
  // double height, with 45 inhabited four-metre storeys between them.
  const levels=[0,0];
  for(let n=1;n<50;n++)levels[n+1]=levels[n]+([1,10,20,40].includes(n)?8:4);
  const elevation=n=>levels[Math.min(50,Math.max(1,n|0))];

  // One local, repeating, four-channel wash used for clouds, old stone and iron.
  function paper(){
    const n=256,rand=dice(4623),a=new Uint8Array(n*n*4);
    function octave(w,h){
      const grid=Float32Array.from({length:w*h},rand);
      return(x,y)=>{
        const a=x*w/n,b=y*h/n,p=a|0,q=b|0,u=a-p,v=b-q,t=u*u*(3-2*u),s=v*v*(3-2*v);
        const i=(p+1)%w,j=(q+1)%h;
        return mix(mix(grid[p+q*w],grid[i+q*w],t),mix(grid[p+j*w],grid[i+j*w],t),s);
      };
    }
    const l=octave(6,5),m=octave(18,17),h=octave(67,64),g=octave(97,7),r=octave(34,8);
    for(let j=0,y=0;y<n;y++)for(let x=0;x<n;x++,j+=4){
      const a0=l(x,y),a1=m(x,y),a2=h(x,y),s=rand();
      a[j]=(a0*.46+a1*.306+a2*.194+s*.04)*255;
      a[j+1]=(r(x,y)*.6+g(x,y)*.28+s*.12)*255;
      a[j+2]=(s*.69+a2*.31)*255;
      a[j+3]=(a1*.42+a2*.29+s*.29)*255;
    }
    const brush=new T.DataTexture(a,n,n);
    brush.wrapS=brush.wrapT=T.RepeatWrapping;
    brush.minFilter=new T.Texture().minFilter;brush.magFilter=T.LinearFilter;
    brush.generateMipmaps=true;brush.needsUpdate=true;
    return brush;
  }

  // Flat ink laid over real bevels. All static detail is batched by part.
  class Clay{
    constructor(){this.p=[];this.col=[];this.uv=[];this.id=[];this.index=[]}
    face(pts,c,k=0,aux=0,key=0,tex=unit){
      const base=this.p.length/3,col=tint(c);
      for(let i=0;i<pts.length;i++){
        const t=tex[i&3];this.p.push(...pts[i]);this.id.push(k,aux,key);
        this.col.push(...col);this.uv.push(...t);
        if(i>=2)this.index.push(base,base+i-1,base+i);
      }
    }
    tile(x,y,z,w,h,c,k,aux,key,tex){
      this.face([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],c,k,aux,key,tex);
    }
    // x,y are bottom left. z is the front. Extrusion travels away from camera.
    box(x,y,z,w,h,d,c,k=0,aux=0,key=0,back=false){
      const b=z-d,u=x+w,v=y+h;
      const l=[x,y,z],r=[u,y,z],tl=[x,v,z],tr=[u,v,z],L=[x,y,b],R=[u,y,b],TL=[x,v,b],TR=[u,v,b];
      this.face([l,r,tr,tl],c,k,aux,key);
      this.face([L,l,tl,TL],dark(c,.72),k,aux,key);
      this.face([r,R,TR,tr],dark(c,.579),k,aux,key);
      this.face([L,R,r,l],dark(c,.488),k,aux,key);
      this.face([tl,tr,TR,TL],dark(c,1.112),k,aux,key);
      if(back)this.face([R,L,TL,TR],dark(c,.8),k,aux,key);
    }
    // A very narrow feathered line following the contour of a surface.
    pen(x,y,z,u,v,w,r,c,k=0,aux=0,key=0){
      const dx=u-x,dy=v-y,l=Math.hypot(dx,dy)||1,px=-dy*r/l,py=dx*r/l;
      this.face([[x-px,y-py,z],[u-px,v-py,w],[u+px,v+py,w],[x+px,y+py,z]],c,k,aux,key);
    }
    round(x,y,z,r,R,h,n,c,k=0,aux=0,key=0){
      const q=(i,a,Y)=>[x+a*Math.cos(TAU*i/n),Y,z+a*Math.sin(TAU*i/n)];
      for(let i=0;i<n;i++){
        const a=(i+.5)*TAU/n;
        const shade=.68+.234*Math.sin(a)+.13*Math.cos(a);
        this.face([q(i,r,y),q(i+1,r,y),q(i+1,R,y+h),q(i,R,y+h)],dark(c,shade),k,aux,key);
      }
    }
    disc(x,y,z,r,n,color,k=0,aux=0,key=0){
      for(let i=0;i<n;i++){
        const p=j=>[x+r*Math.cos(j*TAU/n),y+r*Math.sin(j*TAU/n),z];
        this.face([[x,y,z],p(i),p(i+1)],color,k,aux,key);
      }
    }
    mesh(root,name,shader,uniforms,vertex,placements){
      const geo=new T.BufferGeometry();
      for(const [k,a,d] of [['position',this.p,3],['ink',this.col,3],['style',this.id,3],['uv',this.uv,2]])
        geo.setAttribute(k,new T.Float32BufferAttribute(a,d));
      geo.setIndex(this.index);
      const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:vertex,fragmentShader:shader});
      let m;
      if(placements){
        m=new T.InstancedMesh(geo,mat,placements.length);
        const matrix=new T.Matrix4(),color=new T.Color();
        placements.forEach(([x,y,z,w,h,d,c],i)=>{
          matrix.makeScale(w,h,d);matrix.setPosition(x,y,z);m.setMatrixAt(i,matrix);
          const [r,g,b]=tint(c);m.setColorAt(i,color.setRGB(r,g,b));
        });
      }else m=new T.Mesh(geo,mat);
      m.name="Ascent / "+name;m.frustumCulled=false;root.add(m);
      return m;
    }
  }

  const vsIn=`
    attribute vec3 ink,style;
    varying vec3 point,pigment,kind;
    varying vec2 page;
  `;
  const common=`
    varying vec3 point,pigment,kind;
    varying vec2 page;
    uniform sampler2D brush;
    uniform float clock,phase;
    void emit(vec3 c,float a){
      c=clamp(c,0.,1.);c+=vec3(.052,.077,.135)*(1.-smoothstep(.02,.52,max(c.r,max(c.g,c.b))));
      gl_FragColor=sRGBTransferEOTF(vec4(c,a));
      #include <colorspace_fragment>
    }
    vec3 clouds(vec3 ray){
      float tilt=phase<.5?.951:.228;
      vec2 p=vec2(ray.x,ray.y+tilt*ray.z)+vec2(-clock*.009,clock*.001);
      vec4 wash=texture2D(brush,p*vec2(.267,.722)+vec2(.514,.841));
      vec4 dab=texture2D(brush,p*vec2(1.347,2.839)+vec2(.753,.192));
      float d=wash.r*.64+dab.r*.237+dab.a*.122;
      float moon=1.-smoothstep(0.,1.54,length(ray.xy-vec2(.08,.621)));
      vec3 s=mix(vec3(.044,.097,.177),vec3(.119,.219,.354),.294+moon*.512);
      float bright=smoothstep(.356,.715,d);
      s+=vec3(.057,.069,.086)*(bright-.527)+vec3(.058,.079,.113)*smoothstep(.511,.671,d-.013);
      s-=vec3(.028,.037,.051)*(1.-smoothstep(.236,.495,wash.r+.022*dab.a));
      s+=vec3(.008,.012,.018)*(dab.b-.5);
      return s;
    }
  `;
  function sky(stage){
    const b=new Clay();
    if(stage.onLift){
      const image=new Image();
      image.decoding='async';
      stage.u.paintedSky={value:stage.u.brush.value};
      stage.u.cloudReady={value:0};
      image.onload=()=>{
        if(stage.disposed)return;
        const map=new T.Texture(image);
        map.wrapS=T.RepeatWrapping;map.generateMipmaps=false;map.minFilter=T.LinearFilter;map.needsUpdate=true;
        stage.textures.push(map);
        stage.u.paintedSky.value=map;stage.u.cloudReady.value=1;
      };
      // Browsers do not allow a file: image as the source for a WebGL texture.
      if(location.protocol==='file:'){
        const file=document.createElement('script');
        file.src='art/film/sky-file.js';
        file.onload=()=>{image.src=window.pmLocalClouds;delete window.pmLocalClouds;file.remove()};
        document.head.appendChild(file);
      }else image.src='art/film/sky.webp';
    }
    b.tile(-1,-1,0,2,2,0xffffff);
    const m=b.mesh(stage.root,"wind above the roofs",common+`
      uniform float onLift,climb,storey;
      uniform sampler2D paintedSky;
      uniform float cloudReady;
      float dice(vec2 key){
        vec3 h=fract(vec3(key.xyx)*vec3(.1071,.1133,.1019));
        h+=dot(h,h.yzx+23.56);return fract((h.x+h.y)*h.z);
      }
      vec3 roofs(vec3 c,float angle,float h,float top,float n,float seed,vec3 ink){
        float u=angle*n,x=floor(u),cap=top-.062*dice(vec2(x,seed));
        float y=cap-h;
        if(y<0.)return c;
        vec2 cell=vec2(u*5.,y*58.);
        vec2 gap=abs(fract(cell)-.5);
        float lit=step(gap.x,.18)*step(gap.y,.19)*step(.019,y)*step(.78,dice(floor(cell)+seed));
        return mix(ink,vec3(128.,85.,47.)/255.,lit);
      }
      vec3 night(vec3 r){
        if(cloudReady<.5)return vec3(18.,58.,104.)/255.;
        float az=atan(r.z,r.x+.00001)/6.2831853+.5,h=clamp(r.y,-1.,1.);
        float drift=.0007*clock;
        vec3 horizon=texture2D(paintedSky,vec2(az-drift,asin(h)*.716+.025)).rgb;
        vec3 overhead=texture2D(paintedSky,vec2(.12+.16*r.x-drift,.5+.7*r.z)).rgb;
        vec3 sky=mix(horizon,overhead,smoothstep(.80,.95,h));
        sky*=.98+vec3(.62,.46,.34)*(1.-smoothstep(.1,1.35,distance(r,vec3(0.,.42,-.9))));
        float dawn=smoothstep(36.,48.,storey)*(1.-smoothstep(-.02,.15,h));
        vec3 newSky=mix(sky,vec3(163.,107.,77.)/255.,dawn);
        float fall=clamp(climb/212.,0.,1.);
        vec3 c=roofs(newSky,az,h,mix(.135,-.006,fall),128.,13.,vec3(16.,30.,57.)/255.);
        return roofs(c,az,h,mix(.055,-.034,fall),86.,51.,vec3(9.,17.,35.)/255.);
      }
      void main(){
        vec3 r=normalize(point);
        if(onLift>.5){
          gl_FragColor=sRGBTransferEOTF(vec4(night(r),1.));
          #include <colorspace_fragment>
          return;
        }
        vec3 sky=clouds(r);
        sky*=1.-.183*dot(page-.5,page-.5);
        emit(sky,1.);
      }`,stage.u,vsIn+`
      void main(){
        vec2 ray=position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
        point=(vec4(ray,-1.,0.)*viewMatrix).xyz;
        page=uv;kind=style;pigment=ink;gl_Position=vec4(position.xy,1.,1.);
      }`);
    m.material.depthWrite=false;m.renderOrder=-40;
  }

  // Local atlas brushes.
  function atelier(width,height,seed){
    const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext("2d",{alpha:false});
    const random=dice(seed);
    function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
    function path(c,pts,stroke){
      ctx.beginPath();ctx.moveTo(pts[0],pts[1]);
      for(let i=2;i+1<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);
      if(stroke){ctx.lineWidth=stroke;ctx.strokeStyle=c;ctx.stroke()}
      else{ctx.closePath();ctx.fillStyle=c;ctx.fill()}
    }
    function line(x,y,u,v,c,w=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()}
    function oval(x,y,w,h,c){ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,TAU);ctx.fillStyle=c;ctx.fill()}
    function colors(g,inks){inks.forEach((ink,i)=>g.addColorStop(i/(inks.length-1),ink));return g}
    function stripe(x,y,w,h,...inks){return colors(ctx.createLinearGradient(x,y,x+w,y+h),inks)}
    function halo(x,y,r,...inks){return colors(ctx.createRadialGradient(x,y,0,x,y,r),inks)}
    function blemish(x,y,w,h,r,n=17){
      const out=[];
      for(let i=0;i<n;i++){
        const a=TAU*i/n,t=1-r*random();
        out.push(x+w*t*Math.cos(a),y+h*t*Math.sin(a));
      }
      return out;
    }
    function crazing(x,y,size){
      let u=x,v=y;
      const dir=random()<.5?-1:1;
      for(let j=0;j<7;j++){
        const d=(random()-.29)*size*dir,e=(.34+random())*size;
        line(u,v,u+d,v+e,"#32282580",1);
        if(j===3||j===5)path("#3429237a",[u,v,u-d,v+e*.67,u-d*1.1,v+e*1.46],.9);
        u+=d;v+=e;
      }
    }
    function brick(x,y,rx,ry,lights=false){
      const tint=lights?["#6d493b","#896149","#825445","#4b3a35"]:["#6e463b","#694035","#573936","#704134"];
      ctx.save();
      const edge=blemish(x,y,rx,ry,.417,24);
      path("#3b3633",edge);ctx.clip();
      for(let row=0;row<ry*2/10+1;row++){
        for(let j=0;j<rx*2/25+2;j++){
          const a=x-rx+25*j-(row%2?12:0),b=y-ry+10*row;
          rect(a,b,24,9,sample(tint,random));
          rect(a,b,24,.9,"#ffe7bd38");rect(a,b+7,24,2,"#120f1249");
        }
      }
      ctx.restore();path("#44312e80",edge,1.6);
    }
    function scatter(w,h,d,n){
      for(let i=0;i<n;i++){
        const x=random()*w,y=random()*h,r=1+(random()**4)*d;
        if(i%4===0)rect(x,y,r*.567,r*(.65+random()),"#1a152024");
        else rect(x,y,r,.37+.7*random(),i%2?"#fff3d41c":"#15162039");
      }
    }
    function map(){
      const image=new T.CanvasTexture(canvas);image.anisotropy=2;
      return image;
    }
    return {ctx,random,rect,path,line,oval,stripe,halo,blemish,crazing,brick,scatter,map};
  }

  function facadeMap(){
    const w=400,h=300;
    const {ctx:c,random:r,rect:box,path,line,oval,stripe,blemish,crazing,brick,scatter,map}=atelier(w*4,h*3,81919);
    const plaster=["#cebca4","#b1b0b0","#bc8c78","#acadb0","#cba878","#909591","#ac7b6e","#b5a997","#999fa1","#b39479","#ab957e","#a5a696"];
    for(let n=0;n<12;n++){
      c.save();c.translate(n%4*w,Math.floor(n/4)*h);
      c.beginPath();c.rect(0,0,w,h);c.clip();
      box(0,0,w,h,plaster[n]);
      // A weather line from the leaking sill, salt in the corners, and the
      // darker older coat where chunks of lime plaster have fallen away.
      for(let j=0;j<65;j++){
        const x=r()*w,y=r()*h;
        path(j%3?"#241e2320":"#fff0c927",blemish(x,y,5+r()**2*39,3+r()*18,.47,11));
        if(j%2===0)box(x,0,r()*8+.6,r()**2*159+8,"#39232a18");
      }
      for(let j=0;j<4;j++)crazing(r()*w,r()*h,4+r()*9);
      const x=n%2===0?12:362,y=106+r()*164;
      if(n%3)brick(x,y,r()*57+36,r()*31+19);
      if(n%2===0)brick(98+r()*231,297,102,29);
      box(0,0,w,118,stripe(0,0,0,118,"#100f1c96","#22202944","#31202600"));
      box(0,0,24,h,stripe(0,0,24,0,"#24232e90","#24232e00"));
      box(0,h-39,w,39,stripe(0,h-39,0,39,"#130f1500","#1415196a"));
      const door=n%3===0,wide=n===4||n===7||n===9,count=wide?3:2;
      const x0=door?119:wide?67:96,y0=door?49:76,u=door?162:wide?266:209,v=door?246:149;
      const old=sample(["#444343","#344c4d","#594943","#2d373d","#4b4541","#324244"],r);
      box(x0-16,y0-16,u+32,v+36,"#291f2688");
      box(x0-9,y0-9,u+18,v+19,"#706255");
      box(x0-5,y0-4,u+12,v+11,"#171a21");
      for(let j=0;j<count;j++){
        const W=u/count,X=x0+j*W;
        box(X,y0,W-2,v,old);
        box(X+2,y0+2,3,v-5,"#d1b39052");box(X+W-6,y0+1,4,v,"#0c111d85");
        box(X+7,y0+9,W-16,v-17,"#141a21");
        if(n%4<3){
          for(let b=0;b<(v-22)/8;b++){
            const t=y0+9+b*8;
            box(X+8,t,W-18,6,old);line(X+8,t,X+W-10,t,"#d8c6a453",1);
            line(X+8,t+6,X+W-10,t+6,"#121421");
          }
        }else{
          box(X+8,y0+8,W-18,v-18,stripe(X+7,y0,W*.6,v,"#263240","#303b44","#162330"));
          box(X+W*.49,y0+8,3,v-16,"#796354");
          for(let b=1;b<3;b++)box(X+8,y0+b*v/3,W-18,3,"#736050");
        }
        line(X+2,y0+v-5,X+W-4,y0+v-5,"#c3a78452");
      }
      if(!door){
        for(let a=0;a<9;a++)box(x0+6+a*(u-14)/8,y0,2.2,v,"#242027d8");
        for(let a=0;a<2;a++)box(x0,y0+v*(.47+.36*a),u,3,"#171622b8");
        box(x0-11,y0+v+1,u+23,9,"#928777");
        box(x0-12,y0+v+8,u+25,2,"#2c282d");
        box(x0-13,y0+v+11,u+26,41,stripe(0,y0+v+11,0,41,"#241b2388","#241b2300"));
      }else{
        box(182,166,36,8,"#262325");line(184,166,216,166,"#ad895c",2);
        oval(205,177,4.8,6,"#b59060");oval(205,179,2,2,"#362c27");
      }
      if(n===3||n===10||n===7){
        for(let j=0;j<12;j++){
          const x=65+22*j;
          box(x,22,17,19,"#8e816b");
          oval(x+8.5,32,7,8,"#262931");line(x,41,x+17,41,"#c8b596");
        }
        box(61,41,270,3,"#6d6257");
      }
      box(x0-19,y0-13,u+41,7,"#827465");box(x0-20,y0-13,u+41,2,"#bcad95");
      box(x0-19,y0-6,u+41,32,stripe(0,y0-6,0,32,"#18171dda","#15131d16"));
      for(let j=0;j<17;j++){
        const a=x0+r()*u;
        box(a,y0+v+12,1+r()*4,10+r()**2*76,"#362b284a");
      }
      scatter(w,h,9,787);c.restore();
    }
    return map();
  }

  const towerVertex=vsIn+`
    uniform float clock,lineTop,lineX,lineWidth,phase,climb,onLift;
    uniform vec2 lamp,windowRadius;
    void main(){
      point=position;kind=style;pigment=ink;page=uv;
      #ifdef USE_INSTANCING
        point=(instanceMatrix*vec4(point,1.)).xyz;
        kind.y=mod(floor(float(gl_InstanceID)*7.+float(gl_InstanceID/5)*2.+floor(float(gl_InstanceID/19))*5.),12.);
        #ifdef USE_INSTANCING_COLOR
          pigment*=instanceColor;
        #endif
      #endif
      if(style.x==3.){
        float wave=.048*sin(2.19*clock+style.z+point.y)+.066;
        wave*=1.+onLift*min(1.5,climb*.007);
        point.x+=wave*style.y;point.z+=wave*style.y*.81;point.y+=abs(wave)*onLift*style.y;
      }
      if(style.x==5.){
        point.x=position.x*lineWidth+lineX;
        point.y=position.y*lineTop;point.z=phase<.202?2.632:position.z;
      }
      if(onLift>.5&&style.x==6.){
        point=vec3(position.x*1.74,213.14+position.y*1.71,.284);
      }else if(style.x==6.){
        // Anchor to the projected top floor. The tiny square has four
        // corners even when the roof is viewed almost edge on.
        gl_Position=vec4(lamp+position.xy*2.*windowRadius,.992,1.);
        return;
      }
      if(style.x==7.){
        point=vec3(lineX,lineTop,phase<.202?2.672:3.521)+
           (vec4(position.xy*lineWidth,0.,0.)*viewMatrix).xyz;
      }
      gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
      if(onLift>.5){point.y-=climb;point.z-=20.;}
    }`;
  const towerShader=common+`
    uniform sampler2D paint;
    uniform float lineWidth,dark,climb,onLift;
    float strokeDist(vec2 p,vec2 a,vec2 b){
      vec2 ab=b-a;
      return length(p-a-ab*clamp(dot(p-a,ab)/dot(ab,ab),0.,1.));
    }
    void main(){
      vec3 p=point;
      float k=kind.x;
      float storey=p.y+climb;
      if(onLift>.5){
        if(k==6.&&dark>=215.999){emit(vec3(0.),1.);return;}
        if(k==8.){
          float w=step(.045,page.x)*step(page.x,.955)*step(.05,page.y)*step(page.y,.94);
          w*=smoothstep(.012,.026,abs(page.x-.514))*smoothstep(.018,.032,abs(page.y-.738));
          float who=kind.y;
          vec3 warm=vec3(.72549,.47451,.24706)*(.74+.40*fract(who*5.+.2));
          vec3 dim=vec3(.27,.155,.10);
          vec2 q2=page-vec2(.5,0.);
          float gone=0.;
          if(who<.25)gone=step(page.x,.34+.05*sin(page.y*9.+who*30.)+.10*(1.-page.y));                    // curtain
          else if(who<.45){vec2 h=page-vec2(.62+.03*sin(clock*.9+who*40.),0.);gone=max(step(length((h-vec2(0.,.57))*vec2(1.,.92)),.115),step(abs(h.x),.21-.20*max(0.,h.y-.30))*step(h.y,.44));} // someone looks out
          else if(who<.62)gone=max(step(abs(q2.x),.012)*step(.66,page.y),step(abs(q2.x),.13*(.72-page.y)/.10)*step(.60,page.y)*step(page.y,.70)); // hanging lamp
          else if(who<.75)gone=step(page.y,.17+.10*step(.35,fract(page.x*4.))*step(fract(page.x*4.),.80));  // pots on the sill
          warm=mix(warm,dim,gone);
          float alive=1.-step(kind.z,dark);
          // The top edge of the shade twitches once per bank of lamps.
          if(kind.z-dark<.59&&kind.z>dark)alive=.29+.62*step(.53,fract(clock*32.));
          emit(mix(vec3(.052,.061,.078),warm,w*alive)*(.15+.85*alive),1.);return;
        }
        if(k==9.){emit(vec3(.54,.40,.273)*(.8+.2*page.y),1.);return;}
        if(k!=4.&&k!=6.&&storey<dark&&dark>0.){emit(vec3(.004,.006,.009),1.);return;}
      }
      if(k==6.){
        // A small head, a tuft, raised elbows and two fists on bars.
        vec2 d=vec2(abs(page.x-.5),page.y);
        float head=length((d-vec2(0.,.616))*vec2(1.,.936))-.16;
        head=min(head,strokeDist(page,vec2(.446,.733),vec2(.391,.791))-.026);
        float chest=max(d.x-.171+.069*page.y,page.y-.468);
        float sleeve=strokeDist(d,vec2(.089,.391),vec2(.272,.515))-.05;
        float grip=length(d-vec2(.29,.531))-.062;
        float inks=min(min(head,chest),min(sleeve,grip));
        inks=min(inks,abs(d.x-.29)-.024);
        float edge=min(.5-d.x,min(page.y,1.-page.y));
        vec3 room=mix(vec3(.961,.566,.182),vec3(1.,.89,.488),smoothstep(.0,.193,edge));
        float w=max(.013,fwidth(page.y)*.523);
        vec3 color=mix(vec3(.068,.08,.105),room,smoothstep(-w,w,min(inks,edge-.029)));
        emit(color,1.);return;
      }
      if(k==5.){
        // Each braid follows a fixed length of real rope. So the
        // strands already tied below never slide as the line goes up.
        float x=page.x-.5;
        float twist=point.y/max(.02,lineWidth)*1.247+x*.78;
        float aa=1.-smoothstep(.23,.734,fwidth(twist));
        float seam=fract(twist);
        float face=cos((seam-.398)*6.2832);
        float crown=.795+.168*face-.258*smoothstep(.745,.958,seam);
        float width=.449+aa*.029*cos(twist*6.2832);
        if(abs(x)>width)discard;
        float light=1.-.57*smoothstep(.089,.434,abs(x+.042));
        float lit=mix(.916,crown,aa);
        vec3 strand=pigment*light*lit+vec3(.163,.108,.058)*light*(1.-smoothstep(.04,.273,abs(x+.141)));
        emit(strand,1.);return;
      }
      if(k==7.){
        vec2 v=page-.5;
        float turn=floor(page.y*3.);
        float y=fract(page.y*3.+.141*v.x)-.5;
        if(abs(v.x)>.462-.063*abs(turn-1.)-.129*y*y)discard;
        float shade=.61+.44*(1.-smoothstep(.066,.496,abs(y)));
        emit(pigment*shade*(1.-.56*smoothstep(.09,.476,abs(v.x+.057))),1.);return;
      }
      vec2 q=vec2(p.x+p.z*.53,p.y+p.z*.914);
      vec4 g=texture2D(brush,q*.103);
      vec4 h=texture2D(brush,q*.393+vec2(.841,.395));
      vec3 c=pigment;
      float dist=length(point-cameraPosition);
      if(k==1.){
        vec2 uv=(vec2(mod(kind.y,4.),2.-floor(kind.y*.25))+page*.977+.011)/vec2(4.,3.);
        c*=texture2D(paint,uv).rgb;
      }
      if(k<4.){
        // Rain streaks, chipped lime and cool daylight in the same pass.
        c*=.617+.437*g.r+.218*h.b+.269*g.g;
        c*=1.-.23*step(.712,g.g+.216*(h.r-.5));
        c+=vec3(.067,.062,.063)*step(.734,g.a+.371*(h.r-.5));
        c*=vec3(.642,.603,.632);
        if(k==2.){c*=.948+.14*step(.067,min(page.y,1.-page.y));c*=1.-.213*step(.663,g.a+.276*(h.r-.45));}
        if(k==1.)c*=.78+.246*smoothstep(.0,.187,page.x);
      }
      float high=smoothstep(.0,65.,p.y);
      vec3 mist=vec3(.061,.103,.173);
      if(phase<1.){
        c=c*mix(vec3(.938,.97,1.06),vec3(.443,.534,.71),high)+vec3(.006,.017,.035);
        c=mix(c,mist,.555*smoothstep(11.,142.,dist));
        vec3 ray=normalize(p-cameraPosition);
        vec4 a=texture2D(brush,vec2(ray.x*.63-.008*clock,p.y*.0187+ray.z*.495));
        float cloud=smoothstep(.482,.723,a.r)*smoothstep(19.,54.,p.y)*(1.-smoothstep(75.,150.,p.y));
        c=mix(c,vec3(.153,.194,.288),cloud*.328);
      }else{
        c=mix(c*vec3(.356,.434,.606),vec3(.046,.101,.154),.164);
        c*=.84+.253*smoothstep(8.,214.,p.y);
        c=mix(c,mist,.06+.28*smoothstep(138.,291.,dist));
        if(k==4.)c=mix(pigment,c,.593)*(.87+.202*g.r);
        if(k==4.)c=mix(c,vec3(.054,.081,.117),.345*(1.-smoothstep(-15.,15.,p.y)));
      }
      emit(c,1.);
    }`;
  function exterior(stage){
    const u=stage.u,root=stage.outside,rand=dice(3134);
    const flats=new Clay(),slab=new Clay(),balcony=new Clay(),cask=new Clay(),lines=new Clay();
    const panels=[],floors=[],porches=[],tanks=[];
    const h=4,w=W/5,d=1.493;
    // The lens supplies the convergence.
    flats.tile(0,0,0,w,h,0xffffff,1);
    flats.tile(-.048,0,.011,.084,h,0x827769);
    flats.box(.024,3.84,.161,w-.024,.172,.169,0x403832);
    slab.box(-14,-.223,.256,28,.223,11.52,0x7a6d61);
    slab.box(-14.098,-.096,.324,28.194,.069,11.708,0x928577);
    slab.box(-14.072,-.127,.295,28.142,.035,11.645,0x373133);
    slab.box(-14,0,-.051,28,4.004,10.846,0x615954);
    // Recessed balustrades and lintels.
    balcony.box(0,-.216,d,4.854,.219,d+.12,0xaa9a8c,2);
    balcony.box(-.062,-.099,d+.046,4.985,.116,d+.12,0xbcafa1,2);
    for(const x of [.153,4.366]){
      balcony.box(x,-.596,d-.126,.334,.375,d-.098,0x9d8b75,2);
      balcony.face([[x,-.58,.08],[x,-.922,.08],[x,-.58,.96]],0x594b41,2);
      balcony.face([[x+.33,-.58,.08],[x+.33,-.922,.08],[x+.33,-.58,.96]],0x514539,2);
      balcony.face([[x,-.922,.08],[x+.33,-.922,.08],[x+.33,-.58,.96],[x,-.58,.96]],0x4a423a,2);
    }
    balcony.box(.025,0,d,4.807,.801,.168,0xb4a494,2);
    balcony.box(-.03,.806,d+.064,4.919,.08,.268,0xd2c4b1,2);
    balcony.box(.025,.713,d+.026,4.807,.069,.165,0x726654,2);
    balcony.box(.058,.009,d+.019,4.741,.114,.204,0x897765,2);
    for(const x of [.021,4.61]){
      balcony.box(x,0,d+.013,.214,.856,d-.057,0x988571,2);
      balcony.box(x-.036,.824,d+.064,.283,.125,d-.02,0xb6a78e,2);
    }
    for(let i=0;i<11;i++){
      const x=.32+.383*i;
      balcony.face([[x,.169,d+.002],[x+.225,.169,d+.002],[x+.225,.557,d+.002],[x+.184,.646,d+.002],
        [x+.059,.646,d+.002],[x,.557,d+.002]],0x211f26,2);
      balcony.tile(x,.169,d+.007,.036,.437,0x463b36);
      balcony.tile(x+.226,.172,d+.007,.029,.389,0xdac9b6);
    }
    // Ribbed rooftop tanks with off-centre caps, never pointed spires.
    cask.round(0,.038,0,.651,.663,1.138,13,0x333641,2);
    cask.round(0,1.174,0,.663,.356,.218,13,0x41414b,2);
    cask.round(0,1.384,0,.361,.361,.086,13,0x383640,2);
    cask.round(0,1.47,0,.366,.012,.032,13,0x25272f,2);
    for(let j=0;j<4;j++)cask.round(0,.115+.266*j,0,.676,.676,.044,13,0x1e212e,2);
    cask.round(0,.044,0,.657,0,-.031,13,0x20222a,2);
    cask.pen(.45,1.258,.13,.506,1.73,.134,.032,0x272635);
    cask.pen(.478,1.723,.13,.689,1.707,.136,.022,0x272635);

    function sheet(x,y,z,w,h,c){
      const stretch=rand()*5,fall=.047+rand()*.093;
      for(let j=0;j<5;j++){
        const at=(f,g)=>[x+f*w,y-h*g-fall*Math.sin(f*Math.PI),
          z+Math.sin(stretch+f*13)*.087*(.45+g*.58)];
        const a=j/5,b=(j+1)/5;
        const c0=dark(c,[.928,.8,1.06,.76,1][j]),s=lines.p.length/3;
        lines.face([at(a,0),at(b,0),at(b,1),at(a,1)],c0,3,0,stretch);
        lines.id[(s+2)*3+1]=1; lines.id[(s+3)*3+1]=1;
      }
    }
    function hanging(x,y,z){
      const count=2+Math.floor(rand()*3),wash=[0xce9f90,0xb09675,0x84858d,0xc2bcac,0x7a6f75,0x996b5e];
      for(let i=0;i<6;i++){
        const sag=n=>y-.162*Math.sin(n*Math.PI/6);
        lines.pen(x+.664*i,sag(i),z,x+.664*(i+1),sag(i+1),z,.017,0x2a2324);
      }
      for(let i=0;i<count;i++){
        const X=.343+i*3.538/count;
        sheet(x+X,y-.164*Math.sin((X+.27)*Math.PI/4),z,Math.min(3.11/count,.556+rand()*.694),.491+rand()*.686,sample(wash,rand));
      }
    }
    function awning(x,y,z,w){
      const j=14;
      for(let i=0;i<j;i++){
        const t=i*w/j,p=i%2?.023:-.023,a=x+t,b=x+t+w/j;
        lines.face([[a,y+p,z],[b,y-p,z],[b,y-.24-p,z+.9],[a,y-.24+p,z+.9]],i%2?0x635958:0x4b4344,2);
        lines.face([[a,y-.24+p,z+.9],[b,y-.24-p,z+.9],[b,y-.29-p,z+.9],[a,y-.29+p,z+.9]],0x29272a,2);
      }
      for(const X of [x+.171,x+w-.176])lines.pen(X,y-.716,z,X+.01,y-.269,z+.834,.027,0x26262a);
    }
    function plant(x,y,z){
      lines.box(x-.163,y+.026,z,.322,.243,.323,0x744937);
      lines.box(x-.188,y+.214,z+.028,.376,.071,.368,0x965f43);
      for(let n=0;n<17;n++){
        const a=x+(rand()-.5)*.84,b=y+.246+rand()*.523;
        const c=sample([0x4d5949,0x596349,0x253329,0x72805e],rand);
        lines.pen(x,y+.231,z-.05,a,b,z-.043,.011,0x4a513d);
        lines.face([[a-.093,b,z],[a+.14,b+.11,z],[a+.046,b-.079,z-.02]],c,3,.162,rand()*8);
      }
    }
    const pigments=[0xe5ddd4,0xbbcfd6,0xe1c1a2,0x91b6c9,0xe9d4c0,0x95b4a0];
    let story=0;
    for(let i=1;i<50;i++){
      const base=levels[i],tops=(levels[i+1]-base)/h;
      for(let j=0;j<tops;j++,story++){
        const y=base+j*h;
        floors.push([0,y,0,1,1,1,0xffffff]);
        for(let m=0;m<5;m++){
          const x=-14+m*w,z=.105+rand()*.595,side=rand()>.45;
          panels.push([x,y,z,1,1,1,sample(pigments,rand)]);
          if(stage.onLift){
            // Three of every five bays are occupied. Each has a different
            // blackout edge and keeps its own glazing and sill.
            const bank=(m*3+story*7)%5;
            if(bank<3){
              const stop=base+(levels[i+1]-base)*(bank+1)/3;
              const left=x+(side?.612:2.536);
              lines.tile(left,y+.844,z+.038,2.15,2.212,0xb9793f,8,((m*7+story*5)%11)/11,stop);
              lines.box(left-.072,y+.801,z+.154,2.28,.081,.168,0x594637);
            }
          }
          const ledge=rand()<.355||story===2&&(m<2||m===3)||story===0||story===4&&(m===1||m===4);
          const px=x+.123+rand()*.611,depth=story===2&&m===1?1.335:.492+rand()*.463;
          if(ledge){
            porches.push([px,y,z,.844+rand()*.176,.861+rand()*.296,depth,sample(pigments,rand)]);
            if(story===2&&m===1)porches[porches.length-1][6]=0xeedac0;
            if(rand()<.509||story===2&&m===1)tanks.push([px+(side?3.319:.812),y,z+d*depth-.377,.966,1.358,.966,0xf6f7fc]);
            if(rand()<.463)plant(px+(side?.69:3.411),y,z+d*depth+.047);
          }
          if(!stage.cheap&&rand()<.314)hanging(x+.678,y+2.56,z+(ledge?1.448:.827));
          if(story<18&&rand()<.388)awning(x+.903,y+3.465,z+.052,3.553);
          if(!ledge||story<9){
            lines.box(x+.48,y+.024,z+.259,4.603,.128,z+.527,0x928275,2);
            lines.box(x+.48,y+.153,z+.297,4.603,.046,z+.525,0xb3a292,2);
          }
          if(side&&rand()<.3){
            lines.box(x+.156,y+3.383,z+.244,.63,.364,.229,0x736858);
            lines.tile(x+.233,y+3.429,z+.251,.429,.162,0x342a27);
          }
        }
      }
    }
    // Vertical drains and short clips catch the last cold edge of the moon.
    for(let i=0;i<6;i++){
      const x=-13.932+i*5.567,z=.883;
      lines.box(x-.044,0,z,.103,TOP,.094,0x343237);
      lines.tile(x-.025,0,z+.011,.022,TOP,0x9e9483);
      for(let y=2.315;y<TOP;y+=4)lines.tile(x-.082,y,z+.031,.18,.097,0x54473c);
    }
    floors.push([0,TOP,0,1,.013,1,0xfefefe]);
    tanks.push([-11.181,TOP,-.138,1.2,1.51,1.2,0xfdfdfd],[7.22,TOP,-1.27,1.63,1.9,1.63,0xffffff]);
    lines.box(-4.7,TOP,-.04,8.998,2.117,6.183,0x343643);
    lines.box(-5,TOP+2.116,.198,9.645,.351,6.952,0x434659);
    lines.pen(-8.1,212,0,-8.1,216,0,.071,0x313849);
    lines.pen(-9.412,215.534,.04,-6.998,215.869,.04,.034,0x2f303f);
    lines.pen(-8.1,214.78,.04,-7.026,214.81,.04,.048,0x434155);
    // A wound cap at the moving end and a lit window over the top landing.
    if(!stage.onLift)lines.tile(-.5,0,3.473,1,1,0xf47d44,5);
    if(!stage.onLift)lines.tile(-.741,-.664,0,1.482,1.066,0xe48145,7);
    lines.tile(-.5,-.5,0,1,1,0xffd272,6);
    flats.mesh(root,"245 bays of worn lime",towerShader,u,towerVertex,panels);
    slab.mesh(root,"53 landings",towerShader,u,towerVertex,floors);
    balcony.mesh(root,"carved balconies",towerShader,u,towerVertex,porches);
    if(!stage.cheap)cask.mesh(root,"ribbed water tanks",towerShader,u,towerVertex,tanks);
    lines.mesh(root,"rinsed laundry and drains",towerShader,u,towerVertex);
    const veil=new Clay();
    // Two banks cross the facade and continue into open sky. Their parallax
    // against a fixed window is the cue for the distance still to climb.
    for(const [y,z,w,h,seed] of [[18,3.46,47,41,.243],[39,4.01,72,81,.793]])
      veil.tile(-w*.5,y,z,w,h,0xffffff,0,seed);
    const haze=veil.mesh(root,"clouds over the lane",common+`
      void main(){
        if(phase>.5)discard;
        vec2 uv=page*vec2(.683,.287)+vec2(kind.y-clock*.009,kind.y*.619);
        vec4 g=texture2D(brush,uv);
        vec4 h=texture2D(brush,uv*4.491);
        float sheet=1.-smoothstep(.0,.552,abs(page.y-.395+.234*(g.r-.5)));
        sheet*=1.-smoothstep(.362,.5,abs(page.x-.5));
        float a=smoothstep(.344,.658,g.r*.871+h.r*.129)*sheet*(.346+.275*h.r);
        emit(vec3(.208,.274,.36)+vec3(.106,.151,.185)*(h.r-.5),a);
      }`,u,towerVertex);
    haze.material.transparent=true;haze.material.depthWrite=false;haze.material.forceSinglePass=true;haze.renderOrder=9;stage.haze=haze;
  }

  function skyline(stage){
    const b=new Clay(),rand=dice(5967);
    const palette=[0x283147,0x253548,0x324859,0x233753,0x455060];
    // Only the roof light is lit.
    function house(x,y,z,w,h,c){
      b.box(x,y,z,w,h,5.271,c,4);
      b.box(x-.23,y+h,z+.49,w+.45,.321,5.893,dark(c,1.239),4);
      b.box(x+.116,y+h+.264,z+.023,w-.214,.641,4.351,dark(c,.778),4);
      for(let j=0;j<3;j++){
        const u=x+.47+w*.3*j;
        b.tile(u,y+h-2.262,z+.024,w*.187,1.68,dark(c,.417),4);
        b.box(u-.114,y+h-.516,z+.262,w*.187+.226,.135,.301,dark(c,.937),4);
        for(let level=1;level<6;level++){
          const top=y+h-2.487-level*2.961;
          b.tile(u,top,z+.054,w*.178,1.376,dark(c,rand()<.09?1.11:.537),stage.onLift&&(level*5+j+Math.round(x*11))%7===0?9:4);
          b.tile(u-.061,top-.073,z+.123,w*.192,.136,dark(c,.813),4);
        }
        if(rand()<.394)b.tile(u+.133,y+h-2.115,z+.037,w*.083,.871,0x4e4a47,4);
      }
      if(rand()>.55){
        const X=x+w*(rand()*.67+.153);
        b.round(X,y+h+.913,z-.811,.828,.84,1.335,8,dark(c,.579),4);
        b.round(X,y+h+2.246,z-.811,.861,.323,.246,8,dark(c,.853),4);
      }
      if(rand()<.29){
        const X=x+w*.349;
        b.pen(X,y+h,z,X+.072,y+h+3.268,z,.057,dark(c,.698),4);
        b.pen(X-.716,y+h+2.919,z,X+.973,y+h+3.091,z,.052,dark(c,.712),4);
      }
    }
    for(let j=0;j<4;j++){
      for(let s of [-1,1]){
        let x=16+j*7;
        for(let i=0;i<19;i++){
          const w=5.7+rand()*9.6,z=-43+j*26+rand()*3.88;
          house(s>0?x:-x-w,-39,z,w,43+rand()*13.6+i*.266,sample(palette,rand));x+=w;
        }
      }
    }
    for(let i=0;i<15;i++)house(-58+7.82*i,-39,-26.81,7.98,42+rand()*2.62,0x213247);
    for(let i=0;i<8;i++)house(-36.58+i*10.251,-41.5,19+rand()*23,10.54,32.826+rand()*5.42,0x1a2337);
    const houseLayer=b.mesh(stage.outside,"the sleeping lane",towerShader,stage.u,towerVertex);
    stage.street=houseLayer;
  }

  // Frame the yellow light through the active lens.
  function cameraAt(cam,eye,target,fov,far){
    cam.near=.043;cam.far=far;cam.fov=fov;cam.zoom=1;
    cam.up.set(0,1,0);cam.position.copy(eye);cam.lookAt(target);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
  }
  function frameTower(stage,s,opening){
    const c=s.camera,u=stage.u,m=stage.marks;
    const {from=1,to=10,reduced=false}=s,t=Math.max(0,s.time||0),a=c.aspect;
    const phone=a<.911,k=clamp((a-.437)/1.265);
    const balcony=opening||(!phone&&from===1);
    stage.outside.visible=true;stage.street.visible=!balcony;stage.haze.visible=balcony;
    if(stage.inside)stage.inside.visible=false;
    u.phase.value=opening?0:balcony?.25:2;
    u.clock.value=reduced?0:t;
    m.hanging=false;m.land=m.impact=m.rise=0;
    m.heroVisible=opening;m.enemyVisible=false;
    if(balcony){
      const age=clamp(t/(s.duration??1));
      const motion=reduced?.58:opening?ease(-.3,2.314,t):ease(-.105,1.071,age);
      const fov=mix(66.4,60.2,k);
      const y=.926+.093*motion,z=8.281-.504*motion+(opening?0:.704*(1-motion)),x=-.094+.121*motion;
      const aim=Math.atan2(TOP+2.143-y,z-3.657)-Math.atan(Math.tan(.5*fov*RAD)*(.925+.021*motion));
      cameraAt(c,V(x,y,z),V(x+.01*(1-motion),y+Math.sin(aim),z-Math.cos(aim)),fov,324);
      const height=Math.tan(.5*fov*RAD);
      const levelX=(8.153-2.632)*Math.cos(aim)+(8-.966)*Math.sin(aim);
      // Ease in projected height. A constant rise in metres would rush
      // through the lower balconies and stall during the second half.
      const rise=reduced?1:ease(.016,.933,age),target=Math.max(8,elevation(to));
      u.lineTop.value=opening?8:1/mix(1/10.5,1/(target+2.5),rise)-2.5;
      u.lineWidth.value=opening?mix(.155,.312,k):mix(.267,.427,k);
      u.lineX.value=-.659*a*height*levelX;
      // Locate the head in lens space. Aman is standing in the very near
      // foreground and the camera looks past his shoulder, up the facade.
      const depth=mix(1.648,1.183,k);
      m.hero.set(mix(.274,.436,k)*depth*a*height, -mix(.496,.361,k)*depth*height, -depth)
        .applyMatrix4(c.matrixWorld);
      m.hero.y-=1.739;m.yaw=.23-.024*motion;
    }else{
      const duration=s.duration??(from<=1?1:.7);
      const q=clamp(t/duration),motion=reduced?.51:ease(-.19,1.28,q);
      const y=39.35+1.64*motion,z=206.11-motion*3.01,x=22.7-motion*3.828;
      const low=Math.atan2(-11.39-y,z-3.473),high=Math.atan2(TOP+6.24-y,z-3.473);
      const aim=(low+high)*.5,tilt=Math.atan2(x,z-3.568),dy=Math.sin(aim),flat=Math.cos(aim);
      cameraAt(c,V(x,y,z),V(x-Math.sin(tilt)*flat,y+dy,z-Math.cos(tilt)*flat),(high-low)/RAD+4.6,590);
      u.lineWidth.value=2;u.lineX.value=-13.071;
      u.lineTop.value=mix(Math.max(1.6,elevation(from)),elevation(to),reduced?1:ease(.073,.843,q));
    }
    const pixels=phone?18:14;
    const height=typeof inkViewport!=="undefined"&&inkViewport.y>1?inkViewport.y:phone?844:720;
    u.windowRadius.value.set(pixels/(height*a),pixels/height);
    // Drop the centre one half-height plus the lintel below the top
    // edge of the actual façade, so the square never floats in the sky.
    m.goal.set(0,TOP+2.116,.198).project(c);
    m.goal.y-=(pixels+9)/height;
    u.lamp.value.set(m.goal.x,m.goal.y);
    m.goal.unproject(c);m.tip.set(u.lineX.value,u.lineTop.value,opening?2.632:3.473);
    return m;
  }


  // Ten interiors share a local paint atlas.
  function rooms(){
    const width=1200,height=200;
    const pencil=atelier(width,10*height,993161);
    const {ctx:c,rect:b,random:r,oval:o,line:l,path:p,blemish,brick,crazing,stripe:g,halo,scatter,map}=pencil;
    const soot="#2c2425",ink="#221c20",wood="#674635",dim="#3d2b27",gold="#b98c5b",edge="#dda967";
    function post(x,y,u,v,w=5,col=wood){
      l(x,y,u,v,ink,w+2.2);l(x,y,u,v,col,w);
      l(x-w*.32,y,u-w*.32,v,"#ffcf874d",1.1);
    }
    function woodbox(x,y,w,h,bare){
      b(x-2,y-2,w+4,h+4,"#251c1bde");
      b(x,y,w,h,g(x,y,w,h*.08,bare?"#79533b":"#503829","#926242","#4e3529"));
      for(let j=0;j<8;j++){
        const dx=x+r()*w;
        b(dx,y,r()*2,r()*h,r()<.45?"#ffcd7721":"#30171156");
      }
      l(x,y,x+w,y,"#ffcf8c91",1.2);
      l(x+.7,y,x+.7,y+h,"#deb37368",1);
      l(x+w-1,y,x+w-1,y+h,"#1a101a89",2);
    }
    function shadow(x,y,w=36){
      o(x-4,y,w,4.3,"#231a1da0");
      o(x+6,y+2,w*.81,2.5,"#16131a95");
    }
    function cabinet(x,y,w,h){
      b(x-15,y-h-4,w+23,h+5,"#2b202595");
      woodbox(x,y-h,w,h);
      for(let j=0;j<2;j++){
        const X=x+5+j*(w/2-2);
        woodbox(X,y-h+4,w*.5-7,h-8,1);
        b(X+6,y-h+11,w/2-17,h-22,"#452c2140");
        b(X+7,y-h+13,w/2-20,h-26,"#dd984f1a");
        const a=x+w*.5+(j===0?-8:8);
        b(a-3,y-h*.55-2,7,22,"#38241c");
        post(a,y-h*.55,a+.1,y-h*.55+13,3.1,gold);
      }
      woodbox(x-3,y-h-5,w+7,6);
      shadow(x+w/2,y,w*.59);
    }
    function cup(x,y,k=1,tall=false){
      const w=6.8*k,h=(tall?32:15)*k;
      const X=x-w,Y=y-h;
      const silver=g(X,Y,w*2,0,"#2d2329","#856a51","#ede0b8","#8c7f6c","#53463c","#211d22");
      o(x-3,y,w+4,2.2,"#160f18bd");
      p(silver,[X,Y,X+w*2,Y,x+w*.71,y,x-w*.71,y]);
      o(x,Y,w*1.036,1.7,"#d0b895");o(x,Y+.35,w*.961,.95,"#2d2527");
      l(x-w*.31,Y+3,x-w*.267,y-2,"#fff3c1c6");
      l(x-w*.73,y-1,x+w*.75,y-1,"#d0ad86",1.1);
      if(tall)p("#a99883",[x+w,Y+4,x+w+6,Y+7,x+w+5,y-8,x+w-.4,y-6],1.9);
    }
    function table(x,y,w,h,radio){
      shadow(x+w*.5,y,w*.56);
      for(const dx of [4,w-9])post(x+dx,y-h+4,x+dx-1,y,5);
      woodbox(x+2,y-h+3,w-4,6);
      woodbox(x-3,y-h-3,w+6,6,true);
      b(x+4,y-h+10,w-8,12,g(0,y-h+10,0,12,"#160f11a7","#160f1100"));
      if(w<66)return;
      if(radio){
        const a=x+w-68,t=y-h-36;
        woodbox(a,t,63,31);
        b(a+3,t+4,57,16,"#2f2825");b(a+6,t+6,51,12,"#5f4a35");
        for(let j=0;j<13;j++)l(a+9+j*3.6,t+7,a+9+j*3.6,t+17,"#322519",1.1);
        b(a+16,t+23,31,4,"#986e40");
        for(let j=0;j<11;j++)l(a+18+j*2.68,t+24,a+18+j*2.68,t+26,"#d9b27f");
        for(const dx of [7,55]){o(a+dx,t+24,4.2,4.2,"#130f14");o(a+dx-1,t+23,2.2,2.2,"#cfa868")}
        l(a+45,t+2,a+74,t-42,"#99836a",1.15);
      }
      cup(x+18,y-h-4,.88);cup(x+38,y-h-4,.73);
      if(!radio){cup(x+w-27,y-h-4,1.19,true);cup(x+w-55,y-h-4,.96)}
    }
    function fabric(x,y,w,h,col,tilt){
      const f=x+w,dx=tilt??r()*8-4;
      p("#291d1c86",[x+1,y,f+7,y,f+dx+6,y+h+5,x+dx-2,y+h+2]);
      p(col,[x,y,f,y+2,f+dx,y+h-1,x+dx+w*.6,y+h+2,x+dx+w*.12,y+h-2,x+dx,y+h]);
      for(let t=0;t<4;t++){
        const a=x+w*(.116+t*.225);
        p("#2c1b2142",[a,y,a+1.5,y,a+dx+6,y+h*.986,a+dx+1.9,y+h*.955]);
        l(a-1,y+2,a+dx-1,y+h*.714,"#fff1be4c",.84);
      }
      l(x+dx+1,y+h-4,f+dx-1,y+h-3,"#f0c99779",.86);
    }
    function cot(x,y,w,n){
      shadow(x+w*.5,y,w*.526);
      b(x+6,y-26,w-11,22,g(x,y-26,0,22,"#1f191adc","#3425285f"));
      for(const s of [x,x+w-7]){
        post(s,y,s,y-53,6.4);
        o(s,y-53,4.2,5,wood);o(s-.68,y-55,3.3,1.2,gold);
        for(let i=0;i<3;i++)l(s-3.2,y-9-i*3,s+3.1,y-9-i*3,"#a27142");
      }
      woodbox(x-2,y-35,w-4,9);
      b(x+5,y-39,w-16,11,g(x,y-39,0,11,"#b98651","#664530","#38271f"));
      for(let j=5;j<w-14;j+=5){
        l(x+j,y-39,x+j+3,y-30,"#301e18",1.8);
        l(x+j+2,y-39,x+j+5,y-33,"#d6a66a",1.16);
      }
      const a=x+w-57;
      p("#d1ae8d",[a-10,y-41,a-3,y-48,a+21,y-52,a+42,y-50,a+49,y-43,a+41,y-41]);
      l(a+1,y-46,a+28,y-49,"#f9d9b2");l(a-4,y-42,a+44,y-43,"#705243",2);
      if(n%3){
        const X=x+(n%2?.113:.531)*w;
        fabric(X,y-42,w*.237,34,n%2?"#9a6959":"#79635a");
        for(let i=0;i<3;i++)l(X+6+i*4,y-40,X+6+i*4,y-9,"#dcba95",1.8);
      }
    }
    function clothes(x,y){
      const n=3+Math.floor(r()*2);
      let prev=x,top=y;
      for(let j=0;j<n;j++){
        const X=x+j*43,Y=y+8*Math.sin(j*Math.PI/n);
        l(prev,top,X+1,Y,"#2e2322",1.5);prev=X;top=Y;
        const d=35+r()*19;
        l(X,Y,X+46,y+8*Math.sin((j+1)*Math.PI/n),"#2e2322",1.5);
        fabric(X+1,Y,d,33+r()*38,sample(["#c7a789","#c0a389","#8f6356","#615e5e","#80655b"],r));
        l(X+2,Y-3,X+3,Y+4,"#654633",2.31);l(X+d-6,Y-2,X+d-5,Y+4,"#755036",2.16);
      }
    }
    function lamp(x){
      const y=44;
      const segment=halo(x,y,219,"#ffa045c4","#fc963f59","#ed962f22","#f4882d00");
      b(x-220,0,440,200,segment);
      b(x-63,0,126,110,halo(x,y,62,"#ffdc999b","#ffad4328","#ff953800"));
      post(x,0,x,y-16,1.6,"#634835");
      p("#a1662a",[x-10,y-6,x-6,y+8,x+6,y+8,x+10,y-6]);
      p("#ffc167",[x-8,y-5,x-5,y+7,x+5,y+7,x+8,y-5]);
      o(x,y,3.9,5.7,"#ffe2a4");o(x,y,1.86,4.91,"#fff5cc");
      p("#54331b",[x-13,y-6,x,y-19,x+13,y-6]);
      p("#8c5724",[x-11,y-7,x-2,y-17,x+3,y-7]);
      l(x-11,y-5,x+11,y-5,"#c08039",1.9);l(x-6,y+8,x+6,y+8,"#482719",2);
      l(x-5,y-4,x-2,y+7,"#8c521b",.92);l(x+5,y-4,x+2,y+7,"#8c521b",.92);
    }
    for(let i=0;i<10;i++){
      c.save();c.translate(0,i*height);c.beginPath();c.rect(0,0,width,height);c.clip();
      const light=390+(i*123)%337;
      b(0,0,width,height,i%3===1?g(0,0,0,height,"#383033","#816250","#785142","#6e594a","#48352b"):i%3===2?g(0,0,0,height,"#323238","#686262","#796963","#625951","#343239"):g(0,0,0,height,"#433333","#8d7360","#796455","#765f4f","#4b3830"));
      for(let j=0;j<181;j++){
        const x=width*r(),y=height*r(),a=r()**2;
        p(j%3?"#160f1b17":"#fff2c81a",blemish(x,y,2+36*a,2+28*a,.572,14));
        if(j%4===0)b(x,0,r()*8+.7,r()*109+6,"#140e1921");
      }
      for(let j=0;j<8;j++)crazing(r()*width,r()*height,6+r()*8);
      brick(21+r()*101,48+r()*129,72,54,true);
      brick(1027+r()*149,52+r()*119,93,64,true);
      if(i%3===2)brick(348,107,59,32,true);
      b(0,0,width,66,g(0,0,0,66,"#100c19a8","#21161913","#22171600"));
      b(0,0,width,height,g(0,0,width,0,"#1d1419a2","#2116150a","#22191c28","#2214177b"));
      const bottom=196;
      // A bedroom, a kitchen shelf, then another family’s room above it.
      if(i%4===0){
        cabinet(324,bottom,86,132);table(481,bottom,118,58,false);cot(672,bottom,138,i);
      }else if(i%4===1){
        cot(339,bottom,174,i);table(552,bottom,119,49,true);cabinet(744,bottom,74,111);
      }else if(i%4===2){
        clothes(381,22);table(436,bottom,106,52,false);cot(613,bottom,157,i);table(791,bottom,48,34);
      }else{
        cabinet(707,bottom,89,121);table(509,bottom,142,56,true);cot(334,bottom,147,i);clothes(351,18);
      }
      const lampX=i%4===3?(i===3?523:652):light;
      lamp(lampX);
      b(0,0,width,51,g(0,0,0,51,"#16132179","#24161e00"));
      for(let j=0;j<10;j++){
        const x=12+117*j;
        p("#19111b7c",[x-8,0,x+21,0,x+23,15,x,27]);
        b(x,0,13,19,"#4930278f");
      }
      for(let j=0;j<2;j++)b(j===0?271:851,0,11,height,"#221b2080");
      b(0,184,width,17,g(0,184,0,17,"#19131b00","#20171b73"));
      scatter(width,height,9,570);
      c.restore();
    }
    return map();
  }


  const A=-7.21,B=6.678,BEAM=43.281,LEDGE=39.168,ARC=LEDGE+.3065625;
  const LEFT0=A-1.773,LEFT1=A+1.836,RIGHT0=B-4.178,RIGHT1=B+4.382;
  const cutVertex=vsIn+`
    void main(){
      point=position;page=uv;kind=style;pigment=ink;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
    }`;
  const cutShader=common+`
    uniform sampler2D home;
    uniform float span;
    void main(){
      float k=kind.x;
      vec3 p=point;
      vec2 q=vec2(p.x+.277*p.z,p.y-.514*p.z);
      vec4 g=texture2D(brush,q*.118),m=texture2D(brush,q*.653+vec2(.316,.014));
      vec3 c=pigment;
      if(k==1.){
        vec2 uv=vec2(.5+span*(page.x-.5),(9.-kind.y+page.y*.961+.0195)/10.);
        c=texture2D(home,uv).rgb;
        c*=.644+.361*g.r+.316*m.r+.089*m.b;
        c*=1.-.167*smoothstep(.592,.789,m.a+.218*(g.r-.51));
        c+=vec3(.081,.063,.05)*(m.b-.492);
        float west=1.-smoothstep(.023,.213,abs(page.x-.201));
        float east=1.-smoothstep(.073,.247,abs(page.x-.795));
        c=mix(c,c*vec3(.624,.651,.724),max(west,east)*.66);
      }else{
        c*=.706+.394*g.r+.201*m.b+.128*(m.a-.5);
        if(k==2.){
          float exposed=step(.667,g.r*.484+.433*m.r+.113*m.b);
          c=mix(c,vec3(.244,.149,.12),exposed*.568);
          c*=1.073-.261*step(.672,m.a);
        }else if(k==3.){
          vec3 streak=texture2D(brush,p.yx*vec2(.513,.066)).rgb;
          c*=.71+.483*streak.g+.214*streak.r;
          c-=vec3(.061,.036,.031)*step(.731,g.a);
        }else if(k==4.){
          c+=vec3(.065,.053,.039)*step(.608,g.a);
          c*=.863+.265*step(.712,m.r);
        }else if(k>4.5&&k<6.5)c*=1.18;
        if(k<5.)c=mix(c,vec3(.115,.135,.207),.05+.234*smoothstep(9.6,12.31,abs(p.x)));
      }
      c+=vec3(.012,.017,.038)*(1.-smoothstep(9.8,14.,abs(p.x)));
      emit(c,1.);
    }`;

  function carpentry(stage){
    const b=new Clay(),rand=dice(32794),u=stage.u;
    const frontage=stage.house;
    const wall=0x93735d,plank=0x775140,light=0xb98b64,night=0x32252a,mortar=0x55423a;
    const yOf=i=>LEDGE-4*(10-i);
    function brace(x,y,dx,dy,z,w,c){
      b.pen(x,y,z,x+dx,y+dy,z,w,0x291e20,3);
      b.pen(x,y,z+.018,x+dx,y+dy,z+.018,w*.826,c,3);
      b.pen(x-.021,y+.044,z+.026,x+dx-.021,y+dy+.044,z+.026,w*.134,0xb68b61,3);
    }
    function rawEdge(x,y,s){
      // Split lath and plaster, with grain following each splinter.
      const n=2+Math.floor(2*rand());
      for(let j=0;j<n;j++){
        const w=.148+rand()*.56,h=rand()*.28;
        const v=y-.128+rand()*.144;
        b.face([[x,v,.865],[x+w*s,v-.184+h,.818],[x+s*w*.68,v-.24,.731],[x,v-.191,.874]],j%2?plank:0xa18769,2);
        b.face([[x,v,.883],[x+w*s,v-.181+h,.847],[x+w*s*.508,v-.13+h*.52,.862]],0xd7ad86,2);
      }
      const a=x-.34*s;
      brace(a,y-.168,s*(.26+rand()*.84),-.436-rand()*.666,.28+rand()*.261,.105,plank);
    }
    function ledge(x,u,y,left,right){
      if(u-x<.043)return;
      const w=u-x;
      b.box(x,y-.213,.797,w,.218,3.482,0x664e43,2);
      b.box(x-.012,y-.218,.822,w+.024,.062,3.258,0x38282a,3);
      b.box(x,y-.034,.839,w,.036,2.991,0xba9776,2);
      b.box(x+.031,y-.307,.372,w-.062,.116,2.217,0x3b2b28,3);
      const count=Math.ceil(w/1.091);
      for(let i=0;i<count;i++){
        const X=x+i*w/count;
        b.tile(X,y-.211,.83,.017,.199,0x392b2b,2);
        if(i%2===0)b.box(X+.139,y-.407,.212,.189,.128,2.002,0x6f5141,3);
        if(i%3){
          const l=X+rand()*.39;
          b.face([[l,y-.05,.842],[l+.564,y-.036,.842],[l+.241,y-.178,.842],[l+.29,y-.116,.842]],0x91715a,2);
        }
      }
      if(left)rawEdge(x,y,-1);
      if(right)rawEdge(u,y,1);
    }
    for(let i=-3;i<=10;i++){
      const y=yOf(i),n=[3,1,7,6,4,2,5,8,3,9,6,1,7,0][i+3];
      const base=i===0?.005:y;
      b.tile(-12.07,base,-2.421,24.14,yOf(i+1)-base+(i===-1?.862:.038),0xffffff,1,n);
      // Post-and-lintel structure is in front of the painted interior.
      for(let k=0;k<10;k++){
        const x=-11.64+2.45*k;
        if((i>=0&&x>LEFT0-.21&&x<LEFT1)||(x>RIGHT0-.21&&x<RIGHT1))continue;
        const joist=i===-1?-.406:yOf(i+1)-.416;
        b.box(x,joist,.671,.184,.227,3.18,0x493328,3);
        b.tile(x+.015,joist+.043,.686,.139,.15,0x77513d,3);
      }
      if(i<=0)ledge(-12.1,RIGHT0,base,false,true);
      else{
        ledge(-12.1,LEFT0,base,false,true);
        ledge(LEFT1,RIGHT0,base,true,true);
      }
      ledge(RIGHT1,12.1,base,true,false);
      // Raised treads where the feet leave and return to the cut edge.
      if(i===0||i===10){
        const x=i===0?LEFT0:LEFT1,w=i===0?LEFT1-LEFT0:3.825,z=i===0?1.471:1.997;
        b.box(x,base-.189,z,w,.194,z,0x674435,3);
        b.box(x-.018,base-.036,z+.045,w+.036,.039,z,0x90684b,3);
        for(let m=1;m<5;m++)b.tile(x+w*m/5,base-.19,z+.04,.023,.148,0x392927,3);
      }
      // Broken plaster angles outward from the edges of the empty shaft.
      for(const x of i>0?[A,B]:[B]){
        for(let n=0;n<9;n++){
          const w=.18+rand()*.377,h=.066+rand()*.282,s=n%2?-1:1;
          const p=x+s*(x===A?1.51:3.524)+s*rand()*.597,z=-2.25;
          b.face([[p,y+.103,z],[p+s*w,y+.18,z],[p+s*w*.382,y-h,z],[p-s*w*.708,y-.226,z]],n%2?0x392c29:0x493632,2);
        }
      }
    }
    // Continue the shaft below the lens on tall screens.
    b.tile(-12.207,-28.88,-2.44,24.414,16.21,0x362d2d,2);
    b.box(-12.066,-24.2,-.511,14.57,11.204,2.78,0x594538,2);
    // Old uprights, split stringers and iron nails left in the right shaft.
    for(let n=1;n<=10;n++){
      const y=yOf(n);
      for(const s of [-1,1]){
        const x=s<0?RIGHT0:RIGHT1;
        const d=(.64+rand()*1.16)*s,h=(rand()-.4)*1.36;
        const u=.174+rand()*.079;
        brace(x+d*.25,y-.158,-d,h,.065,u,0x6e5241);
        for(let j=0;j<4;j++){
          const l=j*.067*s;
          b.face([[x+l,y-.226,.672],[x+l+.178,y-.048,.671],
            [x+l-d*(.33+rand()*.58),y+h*(.31+rand())-.125,.376]],j%2?0x754836:0xb69971,2);
        }
      }
    }
    // Masonry cheeks. Individual blocks and iron anchors are visible right
    // up to the broken cornice in the last beat.
    for(const s of [-1,1]){
      const x=s*11.904;
      b.box(x-.289,-15.03,1.167,.578,74.285,3.845,0x8e735d,2);
      b.box(x-.177,-15.03,1.217,.343,74.397,.373,0x745849,2);
      b.box(x-.116,-15.03,1.23,.064,74.282,.113,0xc9a37a,2);
      for(let j=0;j<119;j++){
        const y=-14+j*.619+rnd()*.036;
        b.tile(x-.261,y,1.243,.502,.016+rand()*.036,0x463438,2);
        if(rand()<.268)b.tile(x-.229,y+.04,1.241,.36+rand()*.177,.488,0x8c6351,2);
      }
      function rnd(){return rand()}
      for(let j=0;j<18;j++){
        const y=-9+j*4;
        b.box(x-.436,y-.167,1.286,.872,.227,3.197,0x513729,3);
        b.box(x-.287,y-.293,1.293,.578,.499,.117,0x534445,4);
        for(const dx of [-1,1])for(const dy of [-1,1])
          b.disc(x+dx*.191,y+dy*.146-.026,1.32,.037,6,0xab8b69,4);
        brace(x,y-1.374,-s*1.247,1.167,.286,.143,0x5d3c32);
      }
      b.box(x+.386*s-.053,-12.446,.369,.11,71.37,.26,0x272935,4);
      for(let j=0;j<23;j++)b.box(x+.386*s-.119,-12+j*3.21,.451,.231,.109,.28,0x5e5350,4);
      brace(x,BEAM-1.472,-s*1.65,1.19,.733,.123,plank);
    }
    const deck=BEAM-.464;
    // The pulley is bolted into the next floor, not a gable. In the
    // counterweight's pause we can see intact storeys still to come.
    for(let i=11;i<=14;i++){
      const y=yOf(i);
      b.tile(-12.07,y,-2.421,24.14,4.038,0xffffff,1,(i*7)%10);
      ledge(-12.1,12.1,y,false,false);
      for(let j=0;j<9;j++){
        const x=-10.4+j*2.6;
        b.box(x-.076,y+3.449,.51,.152,.213,2.974,0x41313a,3);
        b.tile(x-.072,y+3.485,.538,.144,.101,0x815444,3);
      }
    }
    b.box(-12.23,deck,.962,24.46,.215,3.651,0x50352b,3);
    b.box(-10.503,BEAM-.72,1.417,20.792,.756,1.492,0x36313a,4);
    b.box(-10.548,BEAM-.665,1.491,20.903,.087,.121,0x181d2b,4);
    b.box(-10.564,BEAM-.084,1.515,20.938,.076,.135,0x857064,4);
    for(let i=-8;i<=8;i++)for(const dy of [-.162,-.521]){
      const x=i*1.224;
      b.disc(x,BEAM+dy,1.49,.054,8,0x242330,4);
      b.disc(x-.013,BEAM+dy+.025,1.503,.032,7,0x9d8870,4);
    }
    for(const x of [A,B]){
      b.box(x-.563,BEAM-.833,1.541,1.126,1.102,.121,0x504340,4);
      for(const s of [-1,1])for(const v of [-1,1]){
        b.disc(x+.459*s,BEAM-.294+.436*v,1.577,.074,7,0x2b2630,4);
        b.disc(x+.459*s-.007,BEAM-.259+.436*v,1.587,.039,6,0xbda58c,4);
      }
      b.disc(x,BEAM-.167,1.63,.309,18,0x221f28,4);
      b.disc(x,BEAM-.167,1.644,.244,18,0x7f6350,4);
      b.disc(x,BEAM-.167,1.658,.114,14,0x3e3130,4);
      b.disc(x,BEAM-.167,1.662,.055,6,0xc7ad8b,4);
    }
    b.mesh(frontage,"the cutaway and iron pulley",cutShader,u,cutVertex);
  }


  // A short draw on the slack lets us see both figures. The cable runs
  // faster as the counterweight falls, then the brake catches at the top.
  function heightAt(t){
    const u=clamp(t/1.1);
    return ARC*u**3.46*(4.46-3.46*u);
  }
  function atHeight(y){
    let lo=0,hi=1.1;
    for(let i=0;i<24;i++){
      const m=.5*(lo+hi);
      if(heightAt(m)<y)lo=m;else hi=m;
    }
    return hi;
  }
  const impact=i=>atHeight(1+4*i);
  function interior(stage){
    const tex=rooms();
    stage.textures.push(tex);
    stage.u.home={value:tex};stage.u.span={value:1};
    stage.house=group(stage.inside,"The old building");
    carpentry(stage);
    splitBeams(stage);
  }
  // Follow the raised hand. Translating the whole house and the rival by
  // the same amount keeps a metre of cable on either side of the pulley.
  function ride(stage,s){
    const c=s.camera,a=c.aspect,k=clamp((a-.437)/1.31),m=stage.marks;
    const {from=1,to=10,reduced=false}=s,first=from===1;
    const dur=first?1.1:(to-from>10?1.2:.6),pause=first?.25:.16,step=first?.25:.24;
    const t=Math.max(0,s.time||0);
    let frame=reduced?(t<dur*.5?0:1.1):1.1*clamp(t/dur);
    const down=reduced?+(frame>=1.1):clamp((t-dur-pause)/step);
    const y=heightAt(frame)-.3065625*down*down;
    const tick=frame+step*down;
    const twoShot=Math.max(9.64/a,13.41);
    const width=clamp((a*twoShot-9.64)/14.21);
    const xs=mix(.356,.831,width),fov=mix(22.3,31.55,k);
    const closeIn=ease(.464,1.06,frame);
    const h=mix(twoShot,mix(15.638,12.46,k),closeIn);
    const z=.8+h/(2*Math.tan(fov*RAD*.5));
    const x=A*xs+a*h*mix(mix(.332,.278,width),.238,closeIn);
    const cy=h*.069+.638;
    stage.outside.visible=false;stage.inside.visible=true;
    stage.house.position.y=-y;stage.house.scale.x=xs;
    stage.u.phase.value=1;stage.u.clock.value=tick;stage.u.span.value=mix(.581,.927,width);
    cameraAt(c,V(x,cy,z),V(x,cy,0),fov,120);
    m.heroVisible=true;
    m.enemyVisible=y<h*.298+4.25;
    m.hanging=down<.058;
    // Only move the elbows down after the pause. Switching pose at the
    // apex would jump his grip from above his head to his hip in one frame.
    m.pose=down<.586?"rise":"land";
    m.age=m.pose==="rise"?.18+.88*frame+.357*down:.311*(down-.586)/.414;
    m.land=down;m.rise=y/ARC;m.impact=Math.min(10,Math.floor((heightAt(frame)+3.00001)*.25));
    const stepAcross=ease(0,1,down);
    m.yaw=-1.24-.908*stepAcross;m.enemyYaw=.117;
    const kick=ease(.906,1.1,frame);
    m.hero.set(A*xs-.26+.146*kick+(1.836*xs+.833)*stepAcross,0,.798+.519*ease(0,.562,down));
    m.enemy.set(B*xs,-2*y,2.39);
    m.left.set(A*xs,BEAM+.153-y,1.754);
    m.right.set(B*xs,BEAM+.153-y,1.754);
    m.goal.copy(m.left);m.tip.copy(m.hero);
    if(stage.scatter)stage.scatter(tick);
    return m;
  }


  // Six solid boards and 31 fragments for each break.
  function splitBeams(stage){
    const b=new Clay(),powder=new Clay(),rand=dice(567241);
    const shards=[];
    for(let i=-4;i<10;i++){
      const up=i>=0,ys=up?3.168+4*i:i===-1?.005:LEDGE-4*(9-i);
      const x=up?A:B,lo=up?LEFT0:RIGHT0,hi=up?LEFT1:RIGHT1;
      const when=up?impact(i):i===-1?0:atHeight(-ys);
      const corners=[lo];
      for(let j=1;j<6;j++){
        corners.push(j===3?x:mix(lo,hi,j/6)+(rand()-.5)*.205);
      }
      corners.push(hi);
      for(let j=0;j<6;j++){
        const side=j<3?-1:1,t=when+.007*Math.abs(j-2.5)-.012;
        const l=corners[j],r=corners[j+1],w=r-l,px=(l+r)/2;
        const v=b.p.length,y=ys-.218;
        const raw=sample([0x976955,0x675141,0x77594b,0x93644a],rand);
        b.box(l,y,.793,w,.219,2.726,raw,2,0,0,true);
        b.box(l,y-.129,.552,w,.131,2.622,0x50352b,3);
        b.box(l,y+.186,.803,w,.036,2.516,0xab7e5d,2);
        b.box(l,y-.025,.819,w,.061,.213,0x492f27,3);
        b.tile(l,y,.824,.018,.207,0x271b20,3);
        for(let h=0;h<2;h++){
          const u=l+rand()*.52*w;
          b.face([[u,y+.116,.832],[u+w*.36,y+.148,.832],[u+w*.21,y+.068,.832]],
            h?0xb88c6a:0x734e40,2);
        }
        // In the last plane he lands on the intact ledge. The heavier
        // beam goes behind that shoulder and leaves a clear path.
        const ring=1-clamp((Math.abs(j-2.5)-.5)/2);
        shards.push({v,end:b.p.length,px,py:ys-.13,pz:-.575,t,side,
          dx:side*(2.4+rand()*3.42+ring*7.42),dy:up?4*ring+rand()*3.6+1:-5.72-rand()*4.5,
          dz:-2.42-rand()*.868,spin:side*(3+rand()*6),pitch:(rand()-.5)*3.1,big:true});
      }
      for(let j=0;j<31;j++){
        const v=b.p.length,side=j%2?-1:1;
        const px=x+side*rand()*(hi-lo)*.451,py=ys-.11+rand()*.11,pz=.264+rand()*.235;
        const len=j<6?.235+rand()*.694:.047+rand()*.153;
        const h=.021+rand()*.068;
        b.face([[px-len*.5,py-h,pz],[px+len*.47,py-h*.376,pz],
          [px+len*.41,py+.81*h,pz],[px-len*.26,py+.944*h,pz]],sample([0xb3845c,0xe9d5b5,0xc6a181,0x6b5141],rand),j<6?3:2);
        b.face([[px-len*.5,py-h,pz],[px+len*.47,py-h*.376,pz],[px,py-h*1.4,pz-.112]],0x52382f,3);
        b.face([[px-len*.26,py+.944*h,pz],[px+len*.41,py+.81*h,pz],[px-len*.131,py+.83*h,pz-.141]],0xe9c798,3);
        shards.push({v,end:b.p.length,px,py,pz,t:when+rand()*.022-.005,side,
          dx:side*(1.36+rand()*11.47),dy:(up?1:-1)*(1.1+rand()*8.4),dz:-.23-rand()*3.75,
          spin:(rand()-.5)*28,pitch:(rand()-.5)*15});
      }
      for(let j=0;j<8;j++){
        const side=j%2?-1:1;
        const px=x+side*(.21+rand()*(hi-lo)*.381),py=ys-.236+.37*rand(),pz=.266;
        const half=j===2||j===3?1.21:rand()*.333+.464;
        powder.tile(px-half,py-half,pz,half*2,half*2,j%3?0xffdeaa:0xd8b595,
          when+.032*rand(),side*(.6+rand()*1.15),(up?1:-1)*(.342+rand()*1.69));
      }
    }
    const solids=b.mesh(stage.house,"six boards, joists and plaster",cutShader,stage.u,cutVertex);
    const pos=solids.geometry.attributes.position,buffer=pos.array,base=buffer.slice();
    // The broken ends graze the rope. Orient them away from the body so
    // that no corner can sweep through his ankles or crossed hands.
    const brake=impact(9)-.015;
    for(const q of shards){
      q.pz-=.542;
      q.front=q.px<0?.302:1.016;
      if(q.px>A&&q.t>brake){q.dy*=-.41;q.pitch*=.634;q.spin+=3.14;}
      const ys=q.big?[-.236,.131]:[-.158,.158];
      const zs=q.big?[-1.471,1.409]:[-.141,0];
      q.ys=ys;q.zs=zs;
      for(let j=q.v+2;j<q.end;j+=3)base[j]=buffer[j]=base[j]-.542;
    }
    pos.setUsage(T.DynamicDrawUsage);
    const puf=powder.mesh(stage.house,"ten lifted dust clouds",common+`
      void main(){
        float a=clock-kind.x;
        if(a<0.||a>.742)discard;
        vec2 p=page*2.-1.;
        vec2 q=(point.xy+kind.xy)*.438;
        vec4 u=texture2D(brush,q);
        vec4 v=texture2D(brush,q*2.41-u.r*.16);
        float d=length(p)+.428*(u.r-.498)+.233*(v.b-.5);
        float edge=1.-smoothstep(.366,.958,d);
        float alpha=edge*.607*(1.-smoothstep(.064,.726,a));
        vec3 col=pigment*(.617+.442*u.r+.105*v.r);
        emit(col,alpha);
      }`,stage.u,vsIn+`
      uniform float clock;
      void main(){
        float t=clamp(clock-style.x,0.,.742);
        point=position;
        point.xy+=t*style.yz;
        point.y-=.83*t*t;
        point.xy+=(uv-.5)*(-.42+1.97*smoothstep(0.,.462,t));
        page=uv;kind=style;pigment=ink;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
      }`);
    puf.material.transparent=true;puf.material.forceSinglePass=true;puf.material.depthWrite=false;
    puf.renderOrder=3;
    stage.scatter=t=>{
      for(const q of shards){
        const v=clamp((t-q.t)/1.6)*1.6;
        if(q.time===v)continue;
        q.time=v;
        if(v===0){buffer.set(base.subarray(q.v,q.end),q.v);continue}
        // Angular velocity decays on impact with the splintering rear joist.
        const speed=(1-Math.exp(-v*4.32))/4.32;
        const x=q.px+q.dx*speed;
        const y=q.py+q.dy*v-4.905*v*v;
        const a=q.spin*v,c=Math.cos(a),s=Math.sin(a);
        const r=q.pitch*v,C=Math.cos(r),S=Math.sin(r);
        const farZ=S*q.ys[+(S>0)]+C*q.zs[+(C>0)];
        const z=Math.min(q.pz+q.dz*speed,q.front-farZ);
        for(let j=q.v;j<q.end;j+=3){
          const l=base[j]-q.px,h=base[j+1]-q.py,d=base[j+2]-q.pz;
          const v0=h*C-d*S;
          buffer[j]=x+l*c-v0*s;buffer[j+1]=y+l*s+v0*c;buffer[j+2]=z+d*C+h*S;
        }
      }
      pos.needsUpdate=true;
    };
    stage.beams={shards,solids};
  }
  return class Ascent{
    static elevation(n){return elevation(n)}
    constructor(scene,options={}){
      this.onLift=!!options.lift;this.cheap=!!options.touch;
      this.root=group(scene,"Ascent");this.outside=group(this.root,"Exterior");
      this.root.visible=false;this.inside=null;
      this.u={storey:{value:1},climb:{value:0},dark:{value:0},onLift:{value:this.onLift?1:0},brush:{value:paper()},paint:{value:facadeMap()},clock:{value:0},phase:{value:0},
        lamp:{value:new T.Vector2()},windowRadius:{value:new T.Vector2()},lineX:{value:0},lineTop:{value:0},lineWidth:{value:2}};
      this.textures=[this.u.brush.value,this.u.paint.value];
      this.marks={hero:V(),enemy:V(),left:V(),right:V(),goal:V(),tip:V(),yaw:0,enemyYaw:0,
        land:0,rise:0,impact:0,heroVisible:false,enemyVisible:false,hanging:false};
      sky(this);exterior(this);skyline(this);
      if(this.onLift){
        this.outside.position.z=-20;this.root.visible=true;this.haze.visible=false;
        this.u.phase.value=1;this.u.lineTop.value=0;
      }
    }
    prepare(){
      if(!this.inside&&!this.disposed){
        this.inside=group(this.root,"Cross section");
        this.inside.visible=false;interior(this);
      }
      return this;
    }
    draw(s){
      const mode=s.mode||'open';
      this.root.visible=true;
      if(mode==='ride'){this.prepare();return ride(this,s)}
      return frameTower(this,s,mode==='open');
    }
    dispose(){
      if(this.disposed)return;
      this.disposed=true;this.root.parent?.remove(this.root);
      this.root.traverse(m=>{
        if(m.isInstancedMesh)m.dispose();
        m.geometry?.dispose();m.material?.dispose();
      });
      this.textures.forEach(tex=>tex.dispose());
    }
  };
})();

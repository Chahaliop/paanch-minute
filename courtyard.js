"use strict";
// The Laugher's courtyard. All dimensions in metres. EVENTS are a retained
// log, measured on the same clock as the fighters. A freeze frame, a seek,
// rotating the phone and a second run must all agree about which stones fell.
const Courtyard=(()=>{
  const T=THREE, TAU=Math.PI*2;
  const sat=x=>Math.max(0,Math.min(1,x));
  const stream=s=>()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
  const rgb=c=>typeof c==="number"?[(c>>16)/255,(c>>8&255)/255,(c&255)/255]:c;
  const shades=c=>rgb(c).map(k=>k*.62);
  const square=[[0,0],[1,0],[1,1],[0,1]];
  class Batch {
    constructor(){this.p=[];this.col=[];this.uv=[];this.codes=[];this.index=[];this.side=0}
    face(points,color,kind=0,rect,tag=0){
      const start=this.p.length/3,c=rgb(color);
      for(let k=0;k<points.length;k++){
        const v=points[k],u=square[k&3];
        this.p.push(...v);this.col.push(...c);this.codes.push(kind,this.side,tag);
        if(rect)this.uv.push(rect[0]+rect[2]*u[0],1.-rect[1]-rect[3]*u[1]);
        else this.uv.push(v[0],v[2]);
        if(k>=2)this.index.push(start,start+k-1,start+k);
      }
    }
    build(name,root,shader,uniforms,vert=baseVertex){
      const g=new T.BufferGeometry();
      for(const [k,a,n] of [['position',this.p,3],['pen',this.col,3],['uv',this.uv,2],['codes',this.codes,3]]){
        g.setAttribute(k,new T.Float32BufferAttribute(a,n));
      }
      g.setIndex(this.index);
      const material=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:vert,fragmentShader:shader});
      const mesh=new T.Mesh(g,material);mesh.name=name;
      mesh.frustumCulled=false;root.add(mesh);
      return mesh;
    }
  }
  const inputs=`
    varying vec3 at,ink;
    varying vec2 page;
    varying vec2 style;
  `;
  const baseVertex=inputs+`
    attribute vec3 pen,codes;
    void main(){
      at=position;ink=pen;page=uv;style=codes.xz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      // The house closest to the lens opens up when the camera orbits.
      if(abs(codes.y)<1.5&&codes.y*cameraPosition.x>5.95)gl_Position=vec4(2.,2.,2.,1.);
      if(codes.y==3. && cameraPosition.z< -9.73)gl_Position=vec4(2.,2.,2.,1.);
      if(codes.y== -3. && cameraPosition.z>10.38)gl_Position=vec4(2.,2.,2.,1.);
    }`;
  const write=`
    void finish(vec3 s){
      s=clamp(s,0.,1.);s+=vec3(.052,.077,.135)*(1.-smoothstep(.02,.52,max(s.r,max(s.g,s.b))));
      gl_FragColor=sRGBTransferEOTF(vec4(s,1.));
      #include <colorspace_fragment>
    }`;
  const skyVertex=inputs+`
    attribute vec3 pen,codes;
    void main(){
      page=uv;at=position;style=codes.xz;ink=pen;
      vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      gl_Position=clip.xyww;
    }`;
  const skyShader=inputs+write+`uniform float clock,wind,skyLift;
    uniform sampler2D dusk,grain;
    void main(){
      vec3 dir=normalize(at);
      float y=clamp(dir.y*1.69+.03,0.,1.);
      vec2 ray=vec2(page.x*.855,.407+.186*y);
      vec2 dx=dFdx(ray),dy=dFdy(ray);
      float u=fract(page.x-clock*.0019*wind)*.855;
      // The embedded dusk map is an atlas of five skies. Stay inside
      // the blue storm panel, fading into bare ink over the upper edge.
      vec4 mapA=textureGrad(dusk,vec2(u+.144,ray.y),dx,dy);
      vec4 mapB=textureGrad(dusk,vec2(u-.711,ray.y),dx,dy);
      vec3 paint=sRGBTransferOETF(mix(mapA,mapB,smoothstep(.712,.855,u))).rgb;
      vec3 s=mix(paint*vec3(.505,.443,.581)+vec3(.069,.083,.168),
                 vec3(.049,.083,.161),smoothstep(.88,1.,y));
      s+=vec3(.047,.078,.093)*(1.-smoothstep(.0,.416,y));
      // Cold skylight picks out the upper silhouette even on a dim phone.
      vec3 toward=normalize(vec3(0.,4.+skyLift*27.5,-31.22)-cameraPosition);
      float gap=length((dir-toward)*vec3(1.,1.028,.63));
      vec2 haze=dir.xy*vec2(.875,1.41)+dir.z*vec2(.611,.418)-vec2(clock*wind*.0027,0.);
      vec3 col=texture2D(grain,haze).rgb;
      float fluff=col.r*.65+col.b*.12+.23*texture2D(grain,2.742*haze).r;
      float spill=1.-smoothstep(.008,.492,gap);
      float wrinkle=smoothstep(.392,.773,fluff);
      s+=vec3(.078,.126,.184)*spill*(.594+wrinkle*.534);
      s+=vec3(.052,.078,.093)*(wrinkle-.35)*smoothstep(.03,.327,dir.y);
      finish(s);
    }`;

  const live=`
    uniform vec3 lampL,lampR,lampC,lumens,swing;
    uniform vec3 hero,enemy,leftToe,rightToe,knuckle;
    uniform float hStrength,eStrength,fStrength;
    uniform float clock,wind,inhale,rattle,portrait,skyLift,wideCourt;
    uniform vec3 blast;
  `;
  const marketVertex=inputs+live+`uniform float wallFall;
    vec3 hinged(vec3 p,float side){
      if(wallFall<=0.||abs(side)<.5)return p;
      vec2 n=abs(side)>1.5?vec2(0.,-sign(side)):vec2(side,0.);
      float q=wallFall*wallFall*(2.-wallFall);
      float spin=q*1.79,s=sin(spin),c=cos(spin),edge=dot(p.xz,n)-15.;
      p.xz+=n*(p.y*s+edge*(c-1.)+q*q*.94);
      p.y=p.y*c-edge*s-15.6*q*q;
      return p;
    }

    attribute vec3 pen,codes;
    void main(){
      at=position;ink=pen;page=uv;style=codes.xz;
      if(codes.x==3.){
        at.y+=rattle*.03*sin(position.y*12.+clock*123.);
      }else if(codes.x==4.){
        at.x+=.053*wind*codes.z*(.68+.32*sin(clock*2.89+position.x*3.3+position.z));
      }else if(codes.x>=5.&&codes.x<=7.){
        int j=int(mod(codes.z,3.));
        vec3 q=j==0?lampL:j==1?lampR:lampC;
        float phi=j==0?swing.x:j==1?swing.y:swing.z;
        vec3 l=position;
        if(codes.x>5.){
          vec2 d=vec2(l.x,l.y-.443);
          l.xy=vec2(cos(phi)*d.x-sin(phi)*d.y,sin(phi)*d.x+cos(phi)*d.y+.443);
        }
        if(wideCourt>.5){
          // Every bracket is mounted to its own wall. Local +Z is in.
          l.x+=(float(j)-1.)*9.68;
          l.y+=j==1?3.29:3.142;l.z-=14.472;
          q=vec3(0.);
          if(codes.y==1.)l.xz=vec2(-l.z,l.x);
          if(codes.y== -1.)l.xz=vec2(l.z,-l.x);
          if(codes.y== -3.)l.xz=-l.xz;
        }else if(portrait<.5&&j<2)l.xz=(j==0?1.:-1.)*vec2(l.z,-l.x);
        at=q+l;
      }else if(codes.x==8.||codes.x==9.){
        at.y=4.+(at.y-4.)*skyLift;
      }
      // The two middle sconces on the side posts stay in the lift.
      bool keep=abs(codes.y)==1.&&codes.x>=5.&&codes.x<=7.&&mod(codes.z,3.)==1.;
      if(wideCourt>.5&&!keep)at=hinged(at,codes.y);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);
      if(wideCourt>.5&&!keep&&wallFall>=1.)gl_Position=vec4(2.,2.,2.,1.);
      if(abs(codes.y)<1.5&&codes.y*cameraPosition.x>(wideCourt>.5?14.11:6.8))gl_Position=vec4(2.,2.,2.,1.);
      if(codes.y==3.&&cameraPosition.z<(wideCourt>.5?-14.11:-7.13))gl_Position=vec4(2.,2.,2.,1.);
      if(codes.y== -3.&&cameraPosition.z>(wideCourt>.5?14.11:7.78))gl_Position=vec4(2.,2.,2.,1.);
    }`;
  const marketShader=inputs+write+live+`
    uniform sampler2D wall,grain,plaster;
    float fall(vec3 q,float phi){
      vec3 d=at-q;
      float t=(wideCourt>.5?abs(q.x)>abs(q.z):portrait<.5&&abs(q.x)>5.1)?d.z*sign(-q.x):d.x;
      float r=length(vec2((t-.441*phi)*(.989+.133*clamp(d.y,-1.,1.)),d.y*(d.y<0.?.588:.817)));
      float reach=length(d);
      return (1.-smoothstep(1.16,2.51,reach))*
        ((1.-smoothstep(.109,.551,r))*.303+(1.-smoothstep(.413,1.084,r))*.427+(1.-smoothstep(.5,1.86,r))*.261);
    }
    void main(){
      vec3 c=ink;float k=style.x,dist=length(at-cameraPosition);
      bool xwall=wideCourt>.5?abs(at.x)>abs(at.z):abs(at.x)>6.845;
      vec2 masonry=vec2(xwall?at.z:at.x,at.y);
      vec3 data=texture2D(grain,masonry*.56).rgb;
      if(k==2.){
        vec3 surface=sRGBTransferOETF(texture2D(wall,page)).rgb;
        float value=dot(surface,vec3(.64,.261,.106));
        float gouge=clamp((value-.294)*3.428,-.33,.512);
        float weather=texture2D(grain,masonry*vec2(.52,.087)).r;
        float wallX=xwall?(at.z-.426)*sign(at.x):at.x;
        vec3 lime=texture2D(plaster,vec2(wallX/16.41+.5,(at.y+.227)/4.753)).rgb;
        float chip=smoothstep(.472,.507,.681*weather+.213*data.r+.112*data.b);
        c=mix(c,lime,.827)*(.905+.516*gouge+data.b*.236-.122+(weather-.5)*.669);
        c*=.831+.227*chip;
        c+=vec3(.056,.064,.071)*step(.685*chip+.354,data.r*.661+data.b*.331);
        float border=1.-smoothstep(.0,.155,abs(at.y-3.97));
        c*=1.-smoothstep(3.44,4.48,at.y)*(.405+.46*weather);
        c*=1.-.129*border;
      }else if(k==3.){
        float rust=smoothstep(.62,.796,data.r+.425*(.62-at.y)+.179*data.b);
        c=mix(c,vec3(.218,.159,.139),rust*.681);
        c*=.729+.278*data.b+.093*data.r;
      }else if(k==1.)c*=.83+data.b*.25;
      float fog=(1.-smoothstep(.053,2.53,at.y))*smoothstep(4.1,15.,dist);
      if(k<6.){
        float a=fall(lampL,swing.x)*lumens.x+fall(lampR,swing.y)*lumens.y+fall(lampC,swing.z)*lumens.z;
        if(wideCourt>.5){
          // Resolve the nearest lantern in wall space, including the
          // turned corners, without twelve full light calculations.
          float i=clamp(floor(masonry.x/9.68+.5),-1.,1.);
          float k=i*9.68;
          vec3 source=vec3(k,i==0.?3.29:3.142,sign(at.z)*14.472);
          if(xwall)source.xz=vec2(sign(at.x)*14.472,k);
          a=fall(source,i<0.?swing.x:i>0.?swing.z:swing.y)*(i<0.?lumens.x:i>0.?lumens.z:lumens.y);
        }
        float reflectivity=clamp((c.g-.033)*5.13,.079,1.);
        c=c*.875+a*vec3(1.043,.601,.267)*(.786+.283*data.r)*reflectivity;
        if(k==2.)c+=a*vec3(.147,.085,.064)*data.b;
        if(k==4.)c*=.853+.31*data.r;
      }
      if(k==7.){
        int j=int(style.y);
        c*=j==0?lumens.x:j==1?lumens.y:lumens.z;
      }
      if(k==8.){
        c*=.829+.27*data.b+.233*(data.r-.4);
        c=mix(c,vec3(.095,.146,.234),.426*(1.-smoothstep(3.5,24.,at.y)));
      }
      else if(k!=9.)c=mix(c,vec3(.289,.326,.412),.094*smoothstep(5.,25.,dist)+fog*(.222+.33*data.r));
      finish(c);
    }`;
  // Three different brush sizes share one 256px data map. The strokes run
  // across the paving, so a wet reflection breaks into narrow slivers.
  function grain(){
    const n=256,data=new Uint8Array(n*n*4),rand=stream(1984);
    const noise=(w,h)=>{
      const samples=Float32Array.from({length:w*h},rand);
      return(x,z)=>{
        const u=x*w/n,v=z*h/n,i=u|0,j=v|0,s=u-i,t=v-j;
        const r0=j*w,r1=(j+1)%h*w,b=(i+1)%w;
        return (samples[r0+i]*(1-s)+samples[r0+b]*s)*(1-t)+(samples[r1+i]*(1-s)+samples[r1+b]*s)*t;
      };
    };
    const big=noise(5,7),water=noise(28,133),small=noise(45,57),edge=noise(17,24);
    for(let z=0,j=0;z<n;z++)for(let x=0;x<n;x++,j+=4){
      const g=big(x,z),d=small(x,z),s=edge(x,z),r=rand();
      data[j]=255*(g*.52+s*.26+d*.15+r*.07);
      data[j+1]=255*(water(x,z)*.78+d*.13+r*.09);
      data[j+2]=255*(d*.28+s*.18+r*.54);data[j+3]=255;
    }
    const map=new T.DataTexture(data,n,n);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.magFilter=map.minFilter=T.LinearFilter;
    map.needsUpdate=true;return map;
  }
  const stoneShader=inputs+write+live+`
    uniform sampler2D grain,fractures;
    uniform float climb,dark,wallFall,strikeLight;uniform vec3 strikeAt;
    // A flat cutout on the paving: planted feet, a widening coat, shoulders and head.
    float castFigure(vec2 root,float reach){
      vec2 v=(at.xz-root)/reach;
      vec2 q=vec2(dot(v,vec2(.89,.45)),dot(v,vec2(-.45,.89)));
      float leg=abs(abs(q.x)-(.068-.067*q.y))-.044;
      float coat=max(abs(q.x)-.11-.087*q.y,max(.36-q.y,q.y-.80));
      float head=length((q-vec2(0.,.875))*vec2(1.1,1.))-.128;
      return step(min(min(max(leg,max(-q.y,q.y-.48)),coat),head),0.);
    }
    vec3 roomCast(vec3 pigment){
      float d=at.z+19.7;
      vec2 r=vec2(at.x+.42*d+14.,d*.34+climb);
      vec2 grid=vec2(5.6,4.),cell=floor(r/grid),q=abs(mod(r,grid)-.5*grid);
      // Match the five facade bays, including the four double-height stories.
      float story=cell.y,bank=mod(cell.x*3.+story*7.,5.);
      float pair=step(min(min(abs(story-.5),abs(story-10.5)),min(abs(story-21.5),abs(story-42.5))),.5);
      float bottom=story-pair*step(.5,mod(story+step(20.,story)*(1.-step(31.,story)),2.));
      float offAt=bottom*4.+(bank+1.)*(1.+pair)*4./3.;
      if(at.z>=6.2)pigment*=vec3(.66,.76,.93);
      float shade=max(step(.1,eStrength)*castFigure(enemy.xy,8.5),step(.25,hStrength)*castFigure(hero.xy,1.7));
      if(shade>.5)return pigment*.6;
      if(cell.x>=0.&&cell.x<5.&&story<53.&&bank<3.&&offAt>dark&&max(q.x,q.y)<1.45&&min(q.x,q.y)>.091)
        pigment*=vec3(2.30,1.52,.80);
      return pigment;
    }
    uniform vec3 splitA,splitB,bootL,bootR,drill;
    uniform vec3 thread[6];
    uniform float jute;
    float castHemp(vec3 a,vec3 b){
      vec2 line=b.xy-a.xy,pt=at.xz-a.xy;
      float f=clamp(dot(pt,line)/max(.00001,dot(line,line)),0.,1.);
      float height=max(.0,mix(a.z,b.z,f)-at.y-.045);
      vec2 q=pt-f*line-vec2(.12,.05)*height;
      float v=length(q);
      return ((1.-smoothstep(.008,.062+.16*height,v))*.742+(1.-smoothstep(.03,.14+.24*height,v))*.258)*(1.-smoothstep(.0,.159,height));
    }
    float lace(vec3 boot){
      vec2 q=abs(at.xz-boot.xy);
      float toe=length(vec2(max(0.,q.x-.06),max(0.,q.y-.116)));
      float d=length(q/vec2(.217,.32));
      return ((1.-smoothstep(.017,.075,toe))*.65+(1.-smoothstep(.27,1.,d))*.35)*boot.z;
    }
    float cracks(vec3 epicentre,float turn){
      if(epicentre.z<.0001)return 0.;
      vec2 v=page-epicentre.xy;
      v=turn>0.?v:vec2(.783*v.x-.622*v.y,.783*v.y+.622*v.x);
      if(dot(v,v)>9.36)return 0.;
      float grow=1.-smoothstep(epicentre.z-.102,epicentre.z,length(v));
      return texture2D(fractures,v/6.32+.5).r*grow;
    }
    float caster(vec3 p,vec2 base){
      vec2 v=(at.xz-p.xy)/base*max(.82,p.z);
      float d=dot(v,v);
      return .61*(1.-smoothstep(.03,1.,d))+.39*(1.-smoothstep(.85,1.,d));
    }
    float bounced(vec2 d){
      return (1./(1.+d.x*d.x*15.8+d.y*d.y*.235))+.125/(1.+d.x*d.x*.53+d.y*d.y*.065);
    }
    void main(){
      vec3 c=ink;
      float k=style.x;
      if(k==2.&&drill.z>.01&&length(page-drill.xy)<drill.z)discard;
      if(k<.5){
        vec3 g=texture2D(grain,page*.352).rgb;
        vec3 p=texture2D(grain,page.yx*.787).rgb;
        float water=g.r*.69+p.r*.23+g.b*.08;
        float damp=smoothstep(.495,.55,water);
        float grit=g.b*.40+.25*p.b+.35*p.r;
        float wet=damp*(.33+.67*g.g);
        float edge=wideCourt>.5?1.-smoothstep(12.3,15.3,max(abs(at.x),abs(at.z))):1.-smoothstep(4.8,6.38,abs(at.x));
        float bounce=smoothstep(-10.,-6.4,at.z);
        float pool=edge*(.36+.64*bounce);
        c*=.745+.36*grit+.077*step(.507,p.r)-.052*step(.59,g.r);
        c=mix(c*.65,c,pool)+vec3(.056,.074,.087)*wet*(.3+.7*pool);
        c+=vec3(.028,.039,.052)*step(.715,grit);
        vec2 reflected=(at.xz-cameraPosition.xz)/max(.32,cameraPosition.y-at.y);
        vec2 distort=vec2((g.g-.5)*1.12+(g.b-.5)*.38,(g.r-.5)*4.+(p.g-.5));
        vec2 m=at.xz+distort;
        float line=bounced(m+reflected*lampL.y-lampL.xz-vec2(.44*swing.x,0.))*lumens.x+
              bounced(m+reflected*lampR.y-lampR.xz-vec2(.44*swing.y,0.))*lumens.y+
              bounced(m+reflected*lampC.y-lampC.xz-vec2(.44*swing.z,0.))*lumens.z*.463;
        vec2 wash=at.xz-(at.x<0.?lampL.xz:lampR.xz);
        float warmth=max(.0,1.-dot(wash,wash)*.097);
        float lampTurn=at.x<0.?lumens.x:lumens.y;
        float f=1.-smoothstep(1.,4.434,length(wash));
        float stripe=(1.-smoothstep(0.,2.1,abs(abs(at.x)-4.482)))*(1.-smoothstep(1.57,4.481,abs(at.z+.76)));
        if(wideCourt>.5){
          vec2 lane=abs(at.x)>abs(at.z)?at.zx:at.xz;
          float j=clamp(floor(lane.x/9.68+.5),-1.,1.);
          vec2 q=vec2(lane.x-j*9.68,14.472-abs(lane.y));
          float echo=j<0.?lumens.x:j>0.?lumens.z:lumens.y;
          warmth=max(0.,1.-dot(q,q)*.073);f=1.-smoothstep(.21,4.56,length(q));
          float wetBand=abs(q.x+.18*(grit-.5)+.08*sin(at.x+at.z));
          stripe=(1.-smoothstep(.0,.319,wetBand))*(1.-smoothstep(1.,6.55,q.y));
          line=bounced(q+distort)*1.673*echo;lampTurn=echo;
        }
        c+=vec3(.99,.561,.241)*((warmth*.194+f*.133+stripe*.103)*(.336+.704*grit)*lampTurn+
          max(0.,line)*(.058+.347*damp+.212*step(.604,g.g))*g.g*1.324);
        if(strikeLight>0.){
          vec3 delta=at-strikeAt;delta.y*=.46;
          float r2=dot(delta,delta)+.33*(grit-.5);
          float pool=(1.-step(15.,r2))*.10+(1.-step(6.,r2))*.17;
          c+=vec3(1.,.371,.067)*pool*strikeLight*(.67+.35*wet);
        }
        float edgeSplit=max(cracks(splitA,1.),cracks(splitB,-1.));
        c=mix(c,vec3(.041,.061,.091),clamp(edgeSplit*1.155,.0,.978));
      }
      if(k==4.){
        vec2 edge=min(page,1.-page);
        float thickness=min(edge.x,edge.y);
        float grainy=texture2D(grain,page*.42).r;
        c*=.77+.33*grainy;
        c=mix(c,vec3(.36,.39,.43),.45*(1.-smoothstep(.008,.063,edge.y)));
        c*=.41+.59*smoothstep(.004,.034,thickness);
      }
      if(k<2.5){
        float h=max(caster(hero,vec2(.732,.323))*.457,max(lace(bootL),lace(bootR)))*hStrength;
        if(jute>.5&&abs(at.x-hero.x)<2.12&&abs(at.z-hero.y)<1.476){
          float left=max(castHemp(thread[0],thread[1]),castHemp(thread[1],thread[2]));
          float right=max(castHemp(thread[3],thread[4]),castHemp(thread[4],thread[5]));
          h=max(h,.84*max(left,right));
        }
        float heel=max(caster(leftToe,vec2(.699,.942)),caster(rightToe,vec2(.699,.931)));
        float e=max(caster(enemy,vec2(2.194,1.331))*.586,heel)*eStrength;
        float f=caster(knuckle,vec2(.865,.947))*fStrength;
        c*=1.-max(f,max(h,e))*.822;
      }
      float fog=smoothstep(7.85,26.,length(at-cameraPosition));
      float veil=.49+.24*texture2D(grain,at.xz*.147).r;
      float side=smoothstep(3.43,6.34,abs(at.x));
      vec3 pigment=mix(c,vec3(.213,.279,.377),fog*veil+side*.081);
      if(k<2.5)pigment*=vec3(1.16,1.22,1.27);
      if(wallFall>0.&&wideCourt>.5&&k<2.5)pigment=roomCast(pigment);
      finish(pigment);
    }`;
  // Local x follows the wall. Depth is measured out of the plaster so
  // the shutters, chipped masonry and curled edges survive a side view.
  // Whitewash flakes, runnels below the mortar, and cracks drawn in two
  // strokes so even the thin exposed edge catches light at grazing angles.
  function limewash(){
    const c=document.createElement("canvas"),w=c.width=1536,h=c.height=448;
    const q=c.getContext("2d"),r=stream(724313);
    function line(x,y,u,v,c,k){q.strokeStyle=c;q.lineWidth=k;q.beginPath();q.moveTo(x,y);q.lineTo(u,v);q.stroke()}
    function fleck(x,y,u,v,count,c){
      q.beginPath();q.fillStyle=c;
      for(let j=0;j<count;j++){
        const a=TAU*j/count,d=.325+.703*r();
        q.lineTo(x+u*Math.sin(a)*d,y+v*Math.cos(a)*d);
      }
      q.closePath();q.fill();
    }
    const base=q.createLinearGradient(0,0,0,h);
    base.addColorStop(0,'#1f2938');base.addColorStop(.174,'#505b62');base.addColorStop(.573,'#61626a');base.addColorStop(1.,'#384351');
    q.fillStyle=base;q.fillRect(0,0,w,h);
    for(let i=0;i<234;i++){
      const x=r()*w,y=r()*h,d=4+r()**2*88;
      fleck(x,y,d,d*(r()+.651),14,i%3?'#12213525':'#b7ae9b46');
      if(i%2===0)line(x,y,x+.97,y+r()**2*114,"#161d2d38",.591+r()*5);
    }
    for(let i=0;i<79;i++){
      const x=i*w/79+4.66*r(),y=28+140*r()**3;
      line(x,34,x+r()*3,y+52,'#11192657',.7+r()*6.2);
      for(let j=0;j<23;j++){
        const v=y*r();
        fleck(x+r()**2*21,v,1+r()*12,3+r()**2*27,8,"#151d2933");
      }
    }
    for(const spot of [[394,223,44,84],[1142,217,47,97],[761,247,39,94],[138,174,57,52],[1367,143,43,81],[511,104,74,41],[972,77,69,47]]){
      const [x,y,u,v]=spot;
      fleck(x,y,u,v,39,'#3e3840');
      for(let j=0;j<163;j++){
        const a=r()*TAU,s=.416+r()*.944,p=x+u*s*Math.sin(a),b=y+v*s*Math.cos(a);
        fleck(p,b,.7+r()**2*14,.9+r()**3*22,8,j%2?'#29282d91':j%3?'#9087769a':'#73675d92');
      }
    }
    for(let j=0;j<34;j++){
      let x=r()*w,y=r()*.686*h;const dx=r()-.54;
      for(let i=0;i<12;i++){
        const u=x+(dx+r()-.5)*18,v=y+r()*14;
        line(x+.931,y,u+.917,v,"#a8a29978",1.104);
        line(x,y,u,v,"#1b171c9b",.7+r());
        if(i%5===2)line(u,v,u-9*dx,v+8*r(),"#171a1f86",1);
        x=u;y=v;
      }
    }
    for(let i=0;i<1172;i++){
      const x=r()*w,y=r()*h;
      line(x,y,x+.412,y+1+r()**3*33,i%2?"#171b2349":"#eadcbd39",r()**2*4+.5);
    }
    const m=new T.CanvasTexture(c);m.anisotropy=4;return m;
  }

  function makeWall(b,axis,rand,wide=false){
    const front=Math.abs(axis)===3,n=wide?15.045:front?7.18:8.13;
    b.side=axis;
    const p=(u,y,d=0)=>wide?
      (front?[u*Math.sign(axis),y,(d-15)*Math.sign(axis)]:[axis*(15-d),y,u*axis]):
      front?[u,y,d-7.68]:[axis*(7.118-d),y,.426+u*axis];
    const tile=(lo,hi,y,h,d,c,k=0,r,w=0)=>b.face([p(lo,h,d),p(hi,h,d),p(hi,y,d),p(lo,y,d)],c,k,r,w);
    const ledge=(lo,hi,y,h,d,w,c,top)=>{
      tile(lo,hi,y,h,d,c);
      for(const x of [lo,hi])b.face([p(x,y,d),p(x,h,d),p(x,h,d-w),p(x,y,d-w)],shades(c));
      b.face([p(lo,h,d),p(hi,h,d),p(hi,h,d-w),p(lo,h,d-w)],top);
      b.face([p(lo,y,d),p(hi,y,d),p(hi,y,d-w),p(lo,y,d-w)],shades(c));
    };
    const opening=(x,w,height,arch)=>{
      const h=height-(arch?.269:0),a=x-w,hi=x+w;
      tile(a-.054,hi+.054,.015,h,.048,0x101624);
      tile(a,hi,.016,h,.055,0x2e3440,3);
      for(let y=.031;y<h-.036;y+=.091){
        tile(a,hi,y,y+.015,.068,0x121b29,3);
        tile(a,hi,y+.019,y+.029,.067,0x485360,3);
      }
      for(const v of [a,hi]){
        ledge(v-.048,v+.049,.0,h+.04,.133,.158,0x1b2533,0x465468);
        tile(v-.012,v+.013,.0,h,.137,0x3a4151,3);
      }
      if(arch){
        const q=(s,d,offset=0)=>p(x+(s*2-1)*(w+.036+offset),h+4*s*(1-s)*.27+offset,d);
        for(let i=0;i<16;i++){
          const s=i/16,t=(i+1)/16;
          b.face([p(a+i/8*w,h-.01,.056),p(a+(i+1)/8*w,h-.01,.056),q(t,.059),q(s,.059)],0x151f2d);
          b.face([q(s,.146),q(t-.002,.146),q(t-.002,.165,.147),q(s,.165,.147)],
            i%3===0?0x303b4b:0x354051,1);
          b.face([q(s,.055),q(t,.055),q(t,.146),q(s,.146)],0x0e1927);
        }
      }else ledge(a-.064,hi+.064,h-.027,h+.035,.125,.146,0x131b29,0x56606a);
      ledge(a-.113,hi+.114,.0,.051,.24,.236,0x141f28,0x3b4656);
    };
    tile(-n,n,-.239,4.474,0,0x404957,2,[.021,.023,2.356,.919]);
    ledge(-n,n,.0,.134,.114,.168,0x1b2633,0x323e47);
    tile(-n,n,.668,.681,.015,0x1f2a36);
    tile(-n,n,.682,.693,.018,0x525969);
    tile(-n,n,3.976,4.007,.019,0x162332);
    if(wide){
      for(let j=-3;j<=3;j++){
        const u=4.066*j+(j===0?0:Math.sign(j)*.13);
        opening(u,j===0?1.332:1.024+rand()*.364,2.538+.407*rand(),front||Math.abs(j)===3);
      }
    }else if(front){
      opening(0,1.322,2.886,true);opening(-5.364,1.018,2.66,true);opening(5.265,1.058,2.642,true);
    }else{
      for(let j=0;j<4;j++)opening(-5.908+3.916*j,1.313,j%2?2.89:2.956,false);
    }
    // Five patches of bare brick. Break the horizontal joints and vary the
    // silhouettes, rather than drawing an outline around a decal.
    const patch=(x,y,r)=>{
      for(let j=0;j<6;j++){
        const w=(j===0||j===5?.61:j===1||j===4?.81:1)*r;
        const lo=x-w*(.55+rand()*.44),hi=x+w*(.6+rand()*.5);
        let start=lo;
        while(start<hi-.018){
          const end=Math.min(hi,start+.13+rand()*.22),row=y+j*.131;
          const c=[0x2a2c37,0x383940,0x242e39,0x383747,0x433932][Math.floor(rand()*5)];
          tile(start,end,row,row+.128,.032,0x192430);
          tile(start+.006,end-.004,row+.008,row+.12,.036,c,1);
          tile(start+.006,end-.004,row+.112,row+.126,.038,0x515054,1);
          start=end;
        }
      }
    };
    if(wide){for(let k=-2;k<=3;k++)patch(k*4.048-2.054,.381+rand()*1.713,.371+.211*rand())}
    else if(front)patch(-2.53,1.361,.677);else{patch(-.05,1.8,.568);patch(3.95,.792,.465)}
    // The roof is a run of rounded clay tiles with ink-dark undercuts.
    ledge(-n-.09,n+.09,4.246,4.364,.209,.38,0x161f2c,0x374052);
    ledge(-n-.08,n+.08,4.341,4.4,.284,.452,0x283441,0x3e4c5c);
    const count=Math.ceil(n*2/.223),gap=2*n/count;
    for(let i=0;i<count;i++){
      const u=-n+gap*(i+.5),y=4.402+rand()*.033;
      const q=(s,k)=>p(u+Math.cos(s*Math.PI/4)*gap*.497,y+Math.sin(s*Math.PI/4)*.101+k*.156,.371-k*.62);
      for(let j=0;j<4;j++){
        b.face([q(j,0),q(j+1,0),q(j+1,1),q(j,1)],[0x213146,0x47586c,0x2e3f55,0x172739][j],1);
        b.face([p(u,y,.367),q(j,0),q(j+1,0)],0x162435);
      }
    }
    // Individual vine leaves are attached at their stem. Motion grows with
    // distance from the stem and never moves the root out of the masonry.
    for(let i=0;i<14;i++){
      const x=rand()*n*2-n,len=.315+rand()**3*1.905;
      for(let j=0;j<12;j++){
        const f=j/12,v=x+.066*Math.sin(j*.81),y=4.362-len*f,d=.159+.026*rand();
        const width=(j%2?-1:1)*(.058+rand()*.128);
        b.face([p(v,y,d),p(v+width*.48,y+.026,d+.036),p(v+width,y-.108,d),
          p(v+width*.42,y-.132,d),p(v,y-.076,d+.004)],[0x193033,0x253938,0x33423d,0x1b2c35][j%4],4,null,f);
        b.face([p(v-.009,y,d),p(v+.009,y,d),p(x+.066*Math.sin((j+1)*.81),y-len/12,d)],0x192631,4,null,f);
      }
    }
    // Older ivy on the eaves. The long runners nearest the camera cast a
    // blue shadow on the plaster. A lighter line splits each folded leaf.
    const r=stream(187313+(axis+3)*2081);
    function runner(x,len,hang){
      const n=Math.ceil(len/.091),dx=r()*.24-.12,d=.361+r()*.082;
      let last=p(x,4.564,d);
      for(let j=1;j<=n;j++){
        const f=j/n,v=x+dx*f+.033*Math.sin(9.77*f+hang),y=4.563-len*f;
        const start=p(v,y,d+f*.028),size=(.114+r()*.054)*(.82+.34*(1.-f)),side=(j%2?1:-1)*size;
        b.face([last,start,p(v+.013,y+.028,d)],0x1f2926,4,null,f);
        last=start;
        const tick=.012+r()*.083;
        const a=p(v+side*.549,y+.029,d+.056),t=p(v+side,y-tick,d+.09),h=p(v+side*.562,y-tick-.038,d+.031);
        const green=[0x28403a,0x233b37,0x3c5041,0x243938,0x283c3c,0x314638];
        const shade=green[Math.floor(r()*green.length)];
        b.face([start,a,t],shade,4,null,f);
        b.face([start,t,h],shades(shade),4,null,f);
        if(j%3===1)b.face([start,t,p(v+side*.468,y-tick*.416+.008,d+.058)],0x62684a,4,null,f);
        if(j%2)b.face([p(v,y-.035,.044),p(v+side,y-.06,.046),p(v+side*.61,y-.164,.045)],0x172632);
      }
    }
    const vines=wide?[[-12.52,1.39],[-8.2,.734],[-1.152,1.173],[4.71,.963],[9.81,.661],[13.829,1.912]]:front?[[-6.681,1.627],[-1.853,.635],[2.77,.634],[5.792,1.911]]:
      [[axis*-2.073,1.911],[axis*-3.08,.572],[axis*-5.624,1.273],[axis*1.811,1.429]];
    for(const [v,length] of vines){
      runner(v,length,.718);
      for(let j=0;j<(wide?3:5);j++)runner(v+(j%2?-1:1)*(.065+.072*j),length*(.771-.074*j),j);
      for(let j=0;j<(wide?2:4);j++)runner(v+(r()-.5)*1.479,.314+.341*r(),j);
    }
  }
  function lantern(b,index){
    const face=(q,c,k=5)=>b.face(q,c,k,null,index);
    const line=(x,y,d,u,v,z,r,c,k=5)=>{
      const p=[x,y,d],q=[u,v,z];
      face([[x-r,y,d],[x+r,y,d],[u+r,v,z],[u-r,v,z]],c,k);
      face([[x,y-r,d],[x,y+r,d],[u,v+r,z],[u,v-r,z]],c,k);
      face([[x,y,d-r],[x,y,d+r],[u,v,z+r],[u,v,z-r]],c,k);
    };
    // Forged scroll bracket fixed into the plaster.
    const iron=0x111725;
    line(0,-.19,-.518,0,.636,-.518,.028,iron);
    line(0,.428,-.547,0,.428,.05,.019,iron);
    for(let i=0;i<18;i++){
      const a=i*.401,u=(i+1)*.401,r=.16-.0068*i,R=r-.0068;
      line(0,.149+r*Math.sin(a),-.343+r*Math.cos(a),0,.149+R*Math.sin(u),-.343+R*Math.cos(u),.009,iron);
    }
    line(0,-.035,-.511,0,.428,-.08,.013,iron);
    line(0,.443,0,0,.254,0,.02,iron,6);
    const point=(j,r,y)=>[Math.cos(j*Math.PI/3)*r,y,Math.sin(j*Math.PI/3)*r];
    const tier=(h,w,H,W,c,k)=>{
      for(let i=0;i<6;i++)face([point(i,w,h),point(i+1,w,h),point(i+1,W,H),point(i,W,H)],Array.isArray(c)?c[i%3]:c,k);
    };
    tier(.217,.089,.322,.027,0x151b27,6);
    tier(.133,.274,.252,.072,[0x192235,0x303548,0x182334],6);
    tier(.102,.281,.137,.276,iron,6);
    tier(-.164,.128,.099,.214,[0xffca70,0xffe6ac,0xffd186],7);
    tier(-.167,.128,-.151,.13,0x613d2c,6);
    tier(-.055,.173,-.043,.176,0x8e572d,6);
    tier(-.226,.065,-.155,.15,0x251f23,6);
    tier(-.247,.032,-.226,.068,0x121823,6);
    for(let i=0;i<6;i++)line(...point(i,.132,-.167),...point(i,.222,.103),.009,0x422b22,6);
  }
  function city(u,root,wide){
    const sky=new Batch(),r=52;
    for(let j=0;j<28;j++){
      const p=(n,h)=>[r*Math.sin(TAU*n/28),h,-r*Math.cos(TAU*n/28)];
      sky.face([p(j-14,60),p(j-13,60),p(j-13,-42),p(j-14,-42)],0,0,[j/28*4+.587,0,4/28,1]);
      sky.face([p(j-14,60),p(j-13,60),[0,60,0]],0,0,[j/28*4+.587,0,4/28,1]);
    }
    const dome=sky.build("Courtyard / deep blue sky",root,skyShader,u,skyVertex);
    dome.material.depthWrite=false;dome.renderOrder=18;
    const b=new Batch(),rand=stream(362);
    for(const side of wide?[-1,1,3,-3]:[-1,1,3]){
      makeWall(b,side,rand,wide);
      if(wide)for(let j=0;j<3;j++)lantern(b,j);
    }
    b.side=0;
    if(wide)return b.build('Courtyard / old court',root,marketShader,u,marketVertex);
    if(!wide)for(let j=0;j<3;j++)lantern(b,j);
    // A straight, flat-roofed tenement, always the same breadth. Some
    // landings have balcony rails, tarps, a pipe or a hanging sheet.
    const sheet=(x,y,z,w,h,c,k=8)=>b.face([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],c,k);
    sheet(-3.075,-8.,-31.8,6.15,40.12,0x0a1120);
    sheet(-3.44,-.62,-31.776,.382,31.497,0x0c1727);
    sheet(2.819,1.198,-31.778,.553,28.218,0x0a1323);
    for(let i=0;i<24;i++){
      const y=3+i*1.205,w=3.05+rand()*.337;
      const shift=(i%3-1)*.164;
      sheet(-w,y,-31.585,w*2,.123,0x111b2a);
      sheet(-w,y+.138,-31.532,w*2,.021,0x263144);
      sheet(-w+.093,y+.023,-31.492,w*2-.183,.048,0x080d1b);
      sheet(-w+.169,y+.21,-31.562,1.234,.048,0x172235);
      if(i%3<2){
        const x=i%3===0?1.342:-2.948;
        sheet(x,y+.26,-31.524,1.394,.069,0x152135);
        for(let j=0;j<4;j++)sheet(x+j*.448,y+.15,-31.593,.052,.164,0x142033);
      }
      for(let j=-2;j<3;j++){
        const x=j*1.203-.267+shift;
        sheet(x,y+.218,-31.62,.538,.613,0x060d19);
        sheet(x-.048,y+.83,-31.612,.661,.073,0x111b2a);
      }
      const r=stream(32747*i+471);
      const u=-3.121+Math.floor(r()*4)*1.5;
      const p=i%3===2?.315:.461;
      sheet(u,y+.106,-31.417,1.824,p,0x111f31);
      sheet(u-.044,y+p+.102,-31.384,1.928,.049,0x1e2b3c);
      for(let j=0;j<7;j++)sheet(u+.095+j*.244,y+.169,-31.341,.076,p-.118,0x0a1222);
      if(i%3===0){
        const v=u>0?u-1.823:u+1.914;
        sheet(v,y+.752,-31.414,1.163,.036,0x223143);
        for(let j=0;j<3;j++)sheet(v+.039+.373*j,y+.349-r()*.131,-31.355,.247+r()*.094,.453,[0x19263a,0x121d2f,0x1c2433][j]);
      }
      if(i%5===0)sheet(w-3.22,y+1.006,-31.53,.033,1.302,0x131c29);
    }
    sheet(-2.113,4.612,-31.257,.057,24.315,0x1b2739);
    sheet(1.361,6.59,-31.245,.082,18.482,0x111e31);
    sheet(-1.481,31.48,-31.44,2.56,.721,0x080f1a);
    sheet(1.614,31.617,-31.473,.984,1.108,0x0c1425);
    sheet(1.574,32.676,-31.441,1.045,.124,0x0c1425);
    sheet(1.517,31.973,-31.24,1.146,.063,0x17223a);
    sheet(1.949,32.8,-31.285,.368,.093,0x0c1425);
    sheet(-2.32,31.56,-31.25,.066,1.274,0x0a1220);
    sheet(-2.579,32.516,-31.662,.667,.046,0x0a1220);
    sheet(-.188,31.055,-31.146,.376,.439,0xffd272,9);
    return b.build("Courtyard / old court",root,marketShader,u,marketVertex);
  }


  // A local, seeded canopy. Branches taper, fork and carry separate
  // clusters of leaves. Two layers give the sky depth on a camera move.
  function canopy(stage){
    const tex=document.createElement("canvas");tex.width=1024;tex.height=384;
    const c=tex.getContext("2d"),rand=stream(5835);
    const leaf=(x,y,tilt,size,col)=>{
      const dx=Math.cos(tilt)*size,dy=Math.sin(tilt)*size;
      c.fillStyle=col;c.beginPath();c.moveTo(x,y);
      c.quadraticCurveTo(x+dx*.35-dy*.24,y+dy*.35+dx*.24,x+dx,y+dy);
      c.quadraticCurveTo(x+dx*.5+dy*.25,y+dy*.5-dx*.25,x,y);c.fill();
    };
    function bough(x,y,r,len,phi,n,deep){
      const u=x+len*Math.cos(phi),v=y+len*Math.sin(phi);
      c.fillStyle=deep?"#121e31":"#0c1725";
      const w=r*Math.cos(phi),h=r*Math.sin(phi);
      c.beginPath();c.moveTo(x-h,y+w);c.lineTo(u-h*.54,v+w*.54);c.lineTo(u+h*.54,v-w*.54);c.lineTo(x+h,y-w);c.fill();
      if(n){
        bough(u,v,r*.672,len*(.569+rand()*.292),phi+rand()*.653-.164,n-1,deep);
        bough(u,v,r*.639,len*(.62+rand()*.174),phi-rand()*.731-.153,n-1,deep);
      }else{
        for(let j=0;j<13;j++){
          const a=rand()*TAU,d=rand()*21;
          leaf(u+d*Math.cos(a),v+d*Math.sin(a),a,5.3+rand()*12.2,deep?"#18263b":rand()<.82?"#0b1523":"#192739");
        }
      }
    }
    for(const x of [78,201,338,714,856,943]){
      const bend=x<512?.129:-.129;
      bough(x,431,11,105+rand()*23,-1.584+bend+rand()*.19-.091,6,x===201||x===856);
      bough(x-19,427,7,78+rand()*32,-1.583-bend*.584,5,false);
    }
    // Sweep one crown into the upper left corner rather than lining the
    // whole horizon with evenly spaced upright trees.
    bough(84,433,16,131,-1.401,6,false);
    bough(979,428,11,116,-1.778,6,true);
    const map=new T.CanvasTexture(tex);map.colorSpace=T.SRGBColorSpace;stage.owned.push(map);
    stage.u.trees={value:map};
    const leaves=new Batch();
    for(const k of [0,1]){
      if(stage.wide){
        const d=k?25.8:18.24,h=k?15.44:11.97;
        for(const sign of [-1,1]){
          leaves.side=sign;
          leaves.face([[d*sign,h,-d],[d*sign,h,d],[d*sign,-1.4,d],[d*sign,-1.4,-d]],0,k,[k?.18:.04,0,.806,1]);
          leaves.side=3*sign;
          leaves.face([[-d,h,-d*sign],[d,h,-d*sign],[d,-1.4,-d*sign],[-d,-1.4,-d*sign]],0,k,[0,0,1,1]);
        }
        continue;
      }
      const l=k?17.3:9.462,h=k?12.33:11.828;
      for(const side of [-1,1]){
        const x=l*side,z=-15.3;
        leaves.face([[x,h,z],[x,h,9.73],[x,-1.4,9.73],[x,-1.4,z]],0,k,[0,0,1,1]);
        if(side===1){
          const back=k?-15.13:-10.31,wid=k?17.52:14.214;
          leaves.face([[-wid,h,back],[wid,h,back],[wid,.038,back],[-wid,.038,back]],0,k,[0,0,1,1]);
        }
      }
    }
    leaves.build("Courtyard / treetops",stage.root,inputs+write+`uniform sampler2D trees;
      void main(){
        vec4 branch=texture2D(trees,page);
        if(branch.a<.406||page.y>.992)discard;
        finish(vec3(.044,.083,.141));
      }`,stage.u,stage.wide?baseVertex.replace("void main(){","uniform float wallFall;\n    vec3 hinged(vec3 p,float side){\n      if(wallFall<=0.||abs(side)<.5)return p;\n      vec2 n=abs(side)>1.5?vec2(0.,-sign(side)):vec2(side,0.);\n      float q=wallFall*wallFall*(2.-wallFall);\n      float spin=q*1.79,s=sin(spin),c=cos(spin),edge=dot(p.xz,n)-15.;\n      p.xz+=n*(p.y*s+edge*(c-1.)+q*q*.94);\n      p.y=p.y*c-edge*s-15.6*q*q;\n      return p;\n    }\nvoid main(){").replace("vec4(position,1.);","vec4(hinged(position,codes.y),1.);if(wallFall>=1.)gl_Position=vec4(2.,2.,2.,1.);").replace('>5.95','>14.11').replace('< -9.73','< -14.11').replace('>10.38','>14.11'):baseVertex);
  }
  function mist(stage){
    const sheets=new Batch();
    if(stage.wide){
      for(const s of [-1,1])for(const j of [0,1]){
        const d=s*(13.9-j*2.93),w=14.95,h=2.547-.879*j,k=j*2;
        sheets.face([[-w,h,d],[w,h,d],[w,-.19,d],[-w,-.19,d]],0,k,[0,0,1,1]);
        sheets.face([[d,h,-w],[d,h,w],[d,-.19,w],[d,-.19,-w]],0,k,[0,0,1,1]);
      }
    }else for(let i=0;i<4;i++){
      const z=[-6.56,-3.718,-1.076,2.116][i],h=[2.677,2.379,1.883,.896][i];
      sheets.face([[-7.1,h,z],[7.1,h,z],[7.1,-.16,z],[-7.1,-.16,z]],0,i,[0,0,1,1]);
    }
    const vapor=sheets.build("Courtyard / ground fog",stage.root,inputs+live+`
      uniform sampler2D grain;
      uniform float closeIn;
      void main(){
        vec2 d=at.xz-enemy.xy;
        float fade=1.-smoothstep(.09,.945,page.y);
        float pull=inhale*.179*exp(-.214*dot(d,d));
        float lateral=(wideCourt>.5&&abs(at.x)>abs(at.z))?at.z:at.x;
        vec2 p=vec2(lateral*.138-wind*clock*.023+pull*d.x,at.y*.492+style.x*.318+clock*.016);
        p.y+=.052*sin(p.x*13.43+clock*.588)+.011*sin(p.x*31.4);
        p.y+=pull*.606;
        vec2 dp=at.xz-blast.xy;
        p+=vec2(dp.x,.13)*.165*blast.z/(.42+dot(dp,dp));
        float billow=texture2D(grain,p*.673).r+.393*texture2D(grain,p*1.438).r;
        float veil=(.106+billow*.674)*fade*(.986-.203*style.x);
        float bank=.561+.442*smoothstep(2.015,5.09,abs(at.x-hero.x));
        float curl=.359+.109*sin(at.x*1.085+style.x+.46*clock)+.3*(billow-.657);
        veil+=.206*exp(-52.*pow(abs(page.y-curl),2.))*smoothstep(.449,.943,billow);
        veil+=.167*exp(-91.*pow(abs(page.y-curl*1.355),2.))*smoothstep(.633,.979,billow);
        veil+=.119*smoothstep(.45,.86,billow)*exp(-146.*pow(abs(page.y-.489-.11*sin(at.x*1.547+style.x)-.079*billow),2.));
        veil+=closeIn*exp(-.304*dot(d,d))*fade*billow*.351;
        float front=1.-smoothstep(2.,3.,style.x);
        veil*=1.+.5*(1.-smoothstep(1.,2.,style.x));
        if(wideCourt>.5)veil*=.6*smoothstep(1.,6.65,length(cameraPosition.xz-at.xz))*(1.-smoothstep(8.5,14.2,abs(lateral)));
        float clearHead=1.-(1.-front)*.77*(1.-smoothstep(1.,2.5,abs(at.x-hero.x)));
        vec3 tint=vec3(.207,.268,.366)+billow*vec3(.117,.115,.119);
        float rim=step(1.9,style.x)*(1.-smoothstep(.0,.175,page.y));
        gl_FragColor=sRGBTransferEOTF(vec4(tint,clamp((veil+.176*rim)*bank*clearHead,.0,.629)));
        #include <colorspace_fragment>
      }`,stage.u);
    vapor.material.transparent=true;vapor.material.depthWrite=false;
    vapor.material.forceSinglePass=true;vapor.renderOrder=2;
  }

  // Dust and leaves move with the same clock and wind as the grass.
  // All the quads below share a single small dynamic buffer.
  function makeAir(stage){
    const b=new Batch();
    for(let i=0;i<512;i++)b.face([[0,0,0],[0,0,0],[0,0,0],[0,0,0]],0,1,[0,0,1,1]);
    const mesh=stage.air=b.build("Courtyard / lifted dust and leaves",stage.root,inputs+`
      uniform sampler2D grain;
      void main(){
        vec2 v=2.*page-1.;
        float a=ink.x;
        vec3 tint=vec3(.47,.523,.61);
        if(style.x<1.5){
          float grainy=texture2D(grain,.343*page+vec2(style.y*.117,style.y*.076)).r;
          a*=(1.-smoothstep(.27,.83,length(v)*.886+.394*(.53-grainy)))*(.386+.759*grainy);
          tint=mix(vec3(.369,.411,.498),vec3(.764,.622,.494),ink.y);
        }else if(style.x<2.5){
          if(abs(v.y)+v.x*v.x>.947)discard;
          tint=mix(vec3(.196,.244,.195),vec3(.739,.673,.314),ink.y);
          if(v.y<0.)tint*=.65;
          if(abs(v.y)<.09)tint+=.129;
        }else if(style.x<3.5){
          tint=vec3(.59,.493,.368);
          a*=1.-smoothstep(.31,1.,length(v));
        }else if(style.x<4.5){
          tint=vec3(.933,.806,.624);
          a*=1.-smoothstep(.18,1.,abs(v.y));
        }else if(style.x<5.5){
          float plume=texture2D(grain,vec2(style.y*.623,v.y*.118+style.y*.113)).r;
          float grit=texture2D(grain,vec2(style.y*1.364,v.y*.156)).b;
          a*=(1.-smoothstep(.0,1.,abs(v.y+.397*(plume-.5)+.167*(grit-.5))))*(.105+1.68*plume)*(.157+grit*1.797);
          tint=mix(vec3(.349,.353,.408),vec3(.862,.724,.592),plume);
        }else{
          if(abs(v.x)+abs(v.y-.23*v.x)>.899)discard;
          tint=vec3(.417,.327,.278)+vec3(.321,.256,.211)*ink.y;
          if(v.y<.021)tint*=.313;
        }
        if(a<.017)discard;
        gl_FragColor=sRGBTransferEOTF(vec4(tint,a));
        #include <colorspace_fragment>
      }`,stage.u);
    mesh.material.transparent=true;mesh.material.depthWrite=false;mesh.material.forceSinglePass=true;
    mesh.visible=false;mesh.renderOrder=3;
    for(const key of ["position","pen","codes"])mesh.geometry.attributes[key].setUsage(T.DynamicDrawUsage);
    let cursor=0,rx=1,rz=0,lens;
    const attrs=mesh.geometry.attributes;
    function add(x,y,z,w,h,roll,kind,alpha,gold,seed,nx=rx,nz=rz){
      if(lens&&kind===2){
        // Near the glass the projected size matters more than metres.
        const m=lens;
        const depth=(m[12]-x)*m[8]+(m[13]-y)*m[9]+(m[14]-z)*m[10];
        if(depth<.88)return;
        const fit=Math.min(.73,depth*.023/w);
        w*=fit;h*=fit;alpha*=sat((depth-.88)/.964);
      }
      if(lens&&kind===1){
        const m=lens,depth=(m[12]-x)*m[8]+(m[13]-y)*m[9]+(m[14]-z)*m[10];
        alpha*=sat((depth-3.2)/3.8);
      }
      if(alpha<.019||cursor>=512)return;
      if(stage.liftState&&kind===1){const press=stage.liftState.liftPress;y*=1-.76*press;h*=1-.66*press;w*=1+.37*press}
      const a=Math.sin(roll),b=Math.cos(roll);
      for(let i=0;i<4;i++){
        const u=i===1||i===2?w:-w,v=i<2?h:-h;
        const s=b*u-a*v,p=cursor*4+i;
        attrs.position.setXYZ(p,x+nx*s,Math.max(.008,y+u*a+b*v),z+nz*s);
        attrs.pen.setXYZ(p,alpha,gold,0);
        attrs.codes.setXYZ(p,kind,0,seed);
      }
      cursor++;
    }
    // A soft curl and the crest of a billow share exactly the same
    // orbit as the leaves. The leading end curls up and away from the foot.
    function sweep(ox,oz,angle,radius,length,layer,power,fall,gust){
      const count=layer===0?31:14;
      let ax=0,ay=0,az=0,bx=0,by=0,bz=0,aa=0,seed=0;
      for(let n=0;n<=count;n++){
        const u=n/count;
        const theta=angle-length*(1-u),ca=Math.cos(theta),sa=Math.sin(theta);
        const curl=u*u*u;
        const xrad=radius+.263*(1.-u)+.123*Math.sin(3*theta+gust)+curl*(.128+.196*fall);
        const width=Math.sin(Math.PI*(.013+.953*u));
        const thin=layer===1;
        const lift=.222-.165*ca+.067*Math.sin(theta*2.13+gust)+.037*u+curl*(.126+(.113+.109*fall)*Math.sin(angle*2.+gust)**2);
        const y=.02+lift*(.654+.346*power)+fall*u*.166;
        const x=ox+sa*xrad,z=oz+ca*(xrad*.884);
        const w=(thin?.055:.126+.157*u)*width;
        const a=y+w,b=Math.max(.019,y-w);
        const inner=thin?.008:w*.414;
        const A=x-sa*inner,B=z-ca*inner,C=x+sa*inner,D=z+ca*inner;
        const alpha=power*(thin?.263:.683)*width**.64;
        const speed=layer+u*1.292+gust;
        if(n>0&&cursor<512){
          const p=cursor*4;
          attrs.position.setXYZ(p,ax,ay,az);attrs.position.setXYZ(p+1,A,a,B);
          attrs.position.setXYZ(p+2,C,b,D);attrs.position.setXYZ(p+3,bx,by,bz);
          for(let j=0;j<4;j++){
            attrs.pen.setXYZ(p+j,j===1||j===2?alpha:aa,.84,0);
            attrs.codes.setXYZ(p+j,thin?4:5,0,j===1||j===2?speed:seed);
          }
          cursor++;
        }
        ax=A;ay=a;az=B;bx=C;by=b;bz=D;aa=alpha;seed=speed;
      }
    }
    stage.airStep=(time,events,cam,hero,enemy,wind)=>{
      const m=lens=cam?.matrixWorld.elements;
      if(m){rx=m[0];rz=m[2]}
      cursor=0;
      const yard=stage.liftState;
      if(yard?.torn){
        const age=yard.clock-yard.breakAt;
        if(age>=0&&age<1.56)for(let j=0;j<88;j++){
          const layer=j%4,at=age-.003*(j%22);
          if(at<0||at>1.45)continue;
          const w=14.63-1.64*at,edge=layer<2?w:-w,across=13.54*Math.sin(j*17.313);
          const opacity=.77*(1-sat(at/1.45))*(.8+.2*Math.sin(j+3.4*at));
          add(layer%2===0?edge:across,.23+at*(1.4+.81*Math.sin(j)),layer%2===0?across:edge,
            .67+at*1.95,.43+.97*at,Math.sin(j+at),1,opacity,.57,j);
        }
      }
      let hold=null,end=null;
      for(const e of events){
        const x=e.x??0,z=e.z??0,a=time-e.time;
        if(e.kind==="turn"&&a>=0){hold=e;end=null;continue}
        if(e.kind==="letgo"&&a>=0){end=e;continue}
        if(a>1.44||a<-.165)continue;
        const rand=stream(14711+Math.round(e.time*319));
        if(e.kind==="dash"){
          const n=12;
          for(let i=0;i<n;i++){
            const f=i/n,u=(a-f*(e.duration??.167))/.516;
            if(u<=0||u>1)continue;
            const s=(i%2?-1:1)*(.434+u*.52);
            add(x+(e.toX-x)*f+s,.058+.29*u,z+(e.toZ-z)*f,.31+u*.659,.146+.366*u,.04,1,.63*(1-u),.18,i);
          }
        }
        if(["slam","step","pull","drill","laugh"].includes(e.kind)){
          const step=e.kind==="step",hit=e.kind==="slam"||e.kind==="drill",heel=e.kind==="pull";
          const t=a-(step?.09:0);
          if(t<0||t>.93)continue;
          if(hit){
            // Contact is the peak-force frame, held while the dust is
            // already clearing the knuckles. Its outer edge outruns the grit.
            const deep=e.kind==="drill",u=sat(t/(deep?.32:.449));
            const radius=deep?2.15+5.848*sat(t/.25):1.43+1.85*(1-(1-u)**2);
            const count=deep?43:31;
            for(let j=0;j<count&&u<1;j++){
              const turn=(j+.46*rand())*TAU/count;
              const up=.33+rand()*.385,dx=Math.sin(turn),dz=Math.cos(turn);
              const r=radius*(.9+.183*rand());
              const w=(.69+.502*rand())*(1+u*(deep?2.04:.81));
              const lift=.413+.181*rand(),speed=.75+rand()*.28;
              add(x+r*dx,lift*(.74+u*1.08),z+r*dz,w,up*(.73+.527*u),
                -.45*dx,1,(1-u)*speed*(deep?.88:.417-.19*Math.max(0,dz)),.066+rand()*.18,j);
            }
            continue;
          }
          const n=step?15:13;
          for(let j=0;j<n;j++){
            const u=sat(t/(.477+rand()*.431));
            if(u===1)continue;
            const spin=j*TAU/n+rand()*.227;
            const width=.341+rand()*.319,rad=(step?1.46:heel?.73:hit?2.17:1.28);
            const lead=1-(1-u)**3;
            const d=(hit?.243:.137)+rad*lead*(.78+rand()*.316);
            const y=.051+Math.sin(u*2.286)*(.221+rand()*(hit?.487:.276));
            const alpha=(hit?.871:step?.581:.436)*(1-u**1.283);
            add(x+Math.sin(spin)*d+u*wind*.238,y,z+Math.cos(spin)*d,
                width*(.469+lead),width*(.256+lead*.63),.1*rand(),1,alpha,heel?.782:step?.23:.117,j);
          }
        }
        if(e.kind==="rise"&&a>=-.15&&a<.12){
          for(let j=0;j<13;j++){
            const f=sat(1-(a+.15)/.21),ang=j*2.38+f;
            const d=f*(.66+rand()*.75);
            add(x+d*Math.cos(ang),.12+Math.sin(f*2.94)*.26,z+d*Math.sin(ang),.078,.039,j+f*1.79,2,.91*sat(f*7),.83*rand(),j);
          }
        }
      }
      if(hold&&hero&&time-hold.time>=.3&&(!end||time-end.time<.675)){
        const t=time-hold.time-.3,fall=end?sat((time-end.time)/.675):0;
        const power=sat(t/.179)*(1-fall*fall);
        const fly=sat(t/1.224),start=end?.x??hero.x,oz=end?.z??hero.z;
        const r=stream(8372),ox=start+.211*wind*fall;
        // The orbit accelerates under the actual throw; the wake lingers.
        const spin=t*(3.362+1.11*fly)-fall*.748;
        for(let j=0;j<4;j++){
          const phase=TAU*(j/4)+spin+.163*Math.sin(j*1.76);
          const radius=1.376-fly*.271+r()*.396+fall*(.767+.371*r());
          const len=2.261+r()*.648;
          sweep(ox,oz,phase,radius,len,0,power,fall,j*.977);
          if((j&1)===1)sweep(ox,oz,phase-.081,radius+.073,len*.537,1,power,fall,j*.977);
        }
        for(let j=0;j<136;j++){
          const a=TAU*(j/136+.108*r())+spin*(.926+.093*r());
          const radius=.913+r()*.724+(1-fly)*(.26+r()*.93)+fall*(.794+.382*r());
          const curl=.197*Math.sin(2.5*t+j*.167);
          const R=radius+curl;
          const h=.087+(.251+.497*r())*(.529+.46*Math.sin(t*3.414+j))*(1-fall);
          const x=ox+R*Math.sin(a),z=oz+R*Math.cos(a);
          if(j%5===2){
            const size=.042+.062*r(),side=Math.cos(a);
            const turn=.772*Math.sin(t*4.749+j)-.497*side;
            add(x,h+.019,z,size,size*.347*(.529+.618*Math.abs(Math.cos(j+t*5.14))),turn,2,power,.336+.645*r(),j);
          }else if(j%2===1){
            add(x,.082+h*.432-.072*Math.cos(a),z,.321+r()*.406,.179+.172*r(),Math.cos(a)*.121,1,power*(.12+.158*r()),.427,j);
          }else{
            const sz=.005+r()**2*.018;
            add(x,h*.741,z,sz,sz*(.596+.421*r()),.21+j+t*3,6,power*(.713+r()*.284),.29+r()*.486,j);
          }
        }
      }
      mesh.visible=cursor>0;
      if(!cursor)return;
      mesh.geometry.setDrawRange(0,cursor*6);
      for(const attr of [attrs.position,attrs.pen,attrs.codes]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,cursor*12);attr.needsUpdate=true;
      }
    };
  }

  function environment(stage,s){
    const u=stage.u,cam=s.camera,t=s.time||0,phone=(cam?.aspect??innerWidth/innerHeight)<.91;
    u.portrait.value=phone?1:0;
    if(stage.wide){
      u.lampL.value.set(-14.472,3.29,0);u.lampR.value.set(14.472,3.29,0);
      u.lampC.value.set(0,3.29,-14.472);u.skyLift.value=1;
    }else if(phone){u.lampL.value.set(-4.06,3.2,-7.09);u.lampR.value.set(4.11,3.,-7.09)}
    else{u.lampL.value.set(-6.53,3.2,-2.643);u.lampR.value.set(6.53,3,-3.48)}
    if(!stage.wide)u.lampC.value.x=phone?.572:1.092;
    if(cam&&!stage.wide){
      const f=(cam.fov||60)*Math.PI/360;
      const pitch=Math.asin(Math.max(-1,Math.min(1,2*(cam.quaternion.x*cam.quaternion.w-cam.quaternion.y*cam.quaternion.z))));
      const depth=cam.position.z+31.55;
      u.skyLift.value=Math.max(.413,Math.min(1.9,(cam.position.y+depth*Math.tan(pitch+Math.atan(Math.tan(f)*.849))-4)/27.45));
    }
    u.clock.value=s.effects===false?0:t;u.wind.value=stage.reduced||s.effects===false?0:s.wind??1;
    u.inhale.value=stage.reduced||s.effects===false?0:s.inhale||0;u.rattle.value=0;
    u.splitA.value.set(0,0,0);u.splitB.value.set(0,0,0);
    stage.hole.visible=false;u.drill.value.set(0,0,0);
    u.blast.value.set(0,0,0);const power=u.lumens.value,angle=u.swing.value;
    power.set(1,1,1);angle.set(0,0,0);u.closeIn.value=0;
    if(s.effects===false)return;
    let split=0,spinStart=-999,spinEnd=-999;
    for(const e of s.events||[]){
      const a=t-e.time;
      if(a<0)continue;
      if(e.kind==="drill"){
        const r=(e.radius??2.61)*.982*(.923+.077*sat(a/.119));
        const split=stage.u.splitB;
        split.value.set(e.x,e.z,3.42+sat(a/.12)*2.16);
        u.drill.value.set(e.x,e.z,r);
        stage.hole.position.set(e.x,0,e.z);stage.hole.scale.set(r,1,r);
        stage.hole.visible=r>.002;
      }
      if(e.kind==="slam"){
        const spread=stage.reduced?1:sat((a+.072)/.132);
        const crack=split++%2?u.splitB:u.splitA;
        crack.value.set(e.x||0,e.z||0,3.052*(1-(1-spread)**2));
      }
      if(stage.reduced)continue;
      if(e.kind==="turn"){spinStart=e.time;spinEnd=-999}
      if(e.kind==="letgo")spinEnd=e.time;
      if(e.kind==="pull"){
        const snap=Math.sin(a*11.2)*.367*Math.exp(-a*1.84);
        angle.x+=snap;angle.y+=snap*.91;angle.z+=snap*.77;
      }
      if(a>3)continue;
      if((e.kind==="step"||e.kind==="slam")&&a<2.5&&!stage.reduced){
        u.blast.value.set(e.x||0,e.z||0,Math.sin(Math.PI*sat((a+(e.kind==="slam"?.105:0))/.489)));
        const r=Math.sin(a*9.11)*.1435*Math.exp(-a*1.96);
        angle.x+=r;angle.y+=r*.88;angle.z+=r*.761;
        if(a<.366)u.rattle.value=(1-a/.366)**2;
      }
      if(e.kind==="slam"&&a<.2&&!stage.reduced){
        let gap=Infinity,id=0;
        for(const [j,k] of ["lampL","lampR","lampC"].entries()){
          const p=u[k].value,r=(e.x-p.x)**2+(e.z-p.z)**2;
          if(r<gap){gap=r;id=j}
        }
        power.setComponent(id,1.-.765*Math.sin(Math.PI*a/.2));
      }
      if(e.kind==="vanish")u.closeIn.value=Math.sin(Math.PI*sat(a/.96));
      if(e.kind==="laugh"&&a<.69)u.inhale.value-=Math.sin(Math.PI*a/.69);
    }
    if(spinStart>=0&&(spinEnd<spinStart||t-spinEnd<1.5)){
      const load=t-spinStart,tail=spinEnd>spinStart?t-spinEnd:0;
      const force=sat(load/1.28)*Math.exp(-tail*2.74);
      const drive=load*5.37+.29*Math.sin(1.371*load);
      angle.x+=.412*force*Math.sin(drive);
      angle.y-=.342*force*Math.sin(drive-.179);
      angle.z+=.367*force*Math.sin(drive-.544);
      power.x*=1+force*(.096+.177*Math.sin(drive-.144));
      power.y*=1+force*(.079+.139*Math.sin(drive-.222));
      power.z*=1+force*(.071+.14*Math.sin(drive-.6));
      u.wind.value+=force*(.43+.713*Math.sin(drive));
    }
  }

  const Y_BASE=-.306, THICK=.142;
  function crackMap(){
    // A crack is painted in slab UVs first, then the individual solids can
    // lift or tip without an outline hanging in mid-air above a broken joint.
    const tex=document.createElement('canvas');tex.width=tex.height=384;
    const c=tex.getContext('2d'),rand=stream(133184);
    c.fillStyle="#000";c.fillRect(0,0,384,384);
    c.lineCap="round";c.strokeStyle="#fff";
    function fissure(x,y,heading,n,thick,width){
      while(n--){
        const a=heading+(.5-rand())*1.369,r=width*(.19+.811*rand()),dx=r*Math.cos(a),dy=r*Math.sin(a);
        c.lineWidth=Math.max(.8,thick);c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);c.stroke();
        x+=dx;y+=dy;thick*=.882;
        if(n>1&&width>12&&rand()<.255)fissure(x,y,a+(rand()<.5?1:-1)*.73,4,thick*.82,11.223);
      }
    }
    for(let j=0;j<8;j++){
      const angle=(j+rand()*.478)*TAU/8;
      fissure(192,192,angle,14,5.682,23.615);
    }
    const map=new T.CanvasTexture(tex);
    return map;
  }
  // The play field ends at the shutter line. The paving does not. This
  // apron is outside the ring, with no face under the breakable tiles.
  // The broken centre looks into the warm floor below. The joint bed
  // gets a real aperture. A separate inner face keeps the sky out.
  function throat(stage){
    const b=new Batch(),rand=stream(3741);
    const p=(i,r,y)=>[r*Math.cos(i*TAU/24),y,r*Math.sin(i*TAU/24)];
    for(let i=0;i<24;i++){
      const band=(r,y,t,c)=>b.face([p(i,r,y),p(i+1,r,y),p(i+1,r,t),p(i,r,t)],c);
      band(1.039,-.281,-8.707,i%4?0x232332:0x352d2e);
      band(1.034,-.373,-.541,i%2?0x5c4031:0x523e35);
      band(1.023,-.512,-.585,0xb57e54);
      const x=.988-rand()*.046;
      band(x,-.623,-1.397-rand()*.571,i%3?0x50352d:0x68473a);
      band(x-.013,-.606,-.657,0xc38d64);
      band(.984,-2.729,-2.88,0x493126);
      b.face([p(i,1.064,-8.702),p(i+1,1.064,-8.702),[0,-8.702,0]],0x0a0c17);
    }
    stage.hole=b.build("Courtyard / broken storey",stage.root,inputs+write+`
      void main(){finish(ink*(1.-.62*smoothstep(.44,4.17,-at.y)));}`,stage.u);
    stage.hole.visible=false;
  }
  function approach(b){
    const r=stream(78348291),z0=8.613,z1=17.467;
    const quad=(x,z,u,v,c)=>b.face([[x,-.123,z],[u,-.123,z],[u,-.123,v],[x,-.123,v]],c,2);
    quad(-21,z0,21,z1,0x0b1221);
    quad(-21,-14,-7.159,z0,0x111e2a);
    quad(7.159,-14,21,z0,0x111e2a);
    for(let j=0;j<9;j++){
      const a=z0+j*.976;
      for(let x=-12.9+(j%2)*.569;x<12.91;){
        const w=.941+r()*.367,l=x+.011,u=x+w-.016,z=a+.011,v=a+.962;
        const dx=.056+r()*.053,k=.98-j*.042-r()*.097;
        const c=[.245*k,.269*k,.312*k];
        const rim=[[l+dx,z],[u-dx,z],[u,z+.109],[u,v-.059],[u-.063,v],[l+.095,v],[l,v-.121],[l,z+.046]];
        const top=rim.map(([X,Z])=>[X,-.003,Z]);
        b.face(top,c);
        if(j<5||Math.abs(x)<5.5)for(let i=0;i<8;i+=2){
          const v=top[i],a=top[i+1];
          const end=p=>[p[0]+(i===2?.013:i===6?-.013:0),-.031,p[2]+(i===4?.014:i===0?-.012:0)];
          b.face([v,a,end(a),end(v)],i===0||i===6?0x475868:0x1e2a35,1);
        }
        x+=w;
      }
    }
  }
  function paving(stage){
    const b=new Batch(),rand=stream(5771),pieces=stage.pieces=[];
    const turf=(x,z)=>{
      const n=8+Math.floor(rand()*8);
      for(let i=0;i<n;i++){
        const r=rand()*.147,w=.006+rand()*.016,h=.047+rand()*.146;
        const u=x+(rand()-.5)*.084,v=z+(rand()-.5)*.049;
        const tip=[u+(.5-rand())*2*r,h,v+(.5-rand())*.18];
        b.face([[u-w,-.014,v],[u+w,-.014,v-.018],tip],rand()>.36?0x28392f:0x152729,3);
        if(i%3===0)b.face([[u,.006,v],[u+w,.002,v-.008],tip],0x4a5a45,3);
      }
    };
    // The bed is a single dark face below the joints, not a fracture decal.
    const wide=stage.wide,rows=wide?22:16,depth=wide?1.373:1.023,edgeX=wide?15.084:7.17;
    if(wide)b.face([[-15.08,Y_BASE,-15.09],[15.08,Y_BASE,-15.09],[15.08,Y_BASE,15.09],[-15.08,Y_BASE,15.09]],0x111c29,2);
    else b.face([[-7.2,Y_BASE,-7.74],[7.2,Y_BASE,-7.74],[7.2,Y_BASE,8.66],[-7.2,Y_BASE,8.66]],0x0c111a,2);
    for(let j=0;j<rows;j++){
      const z=(wide?-15.093:-7.934)+j*depth,r=.008+rand()*.008;
      let left=wide?-edgeX:-7.158;
      for(let i=0;left<edgeX;i++){
        const end=left+((i===0&&j%2?.573:.926)+rand()*.369)*(wide?1.34:1);
        const right=end>edgeX-.47?edgeX:end;
        const L=left+.008+rand()*.009,R=right-.008-rand()*.009,
              B=z+r,A=z+(wide?depth-.011:j===15?1.197:1.012)-rand()*.006,w=R-L;
        const dx=rand()*.087+.031,dz=rand()*.063+.027;
        const pts=[[L+dx,B],[R-.047-rand()*.139,B],[R,B+dz],[R,A-.062-rand()*.087],
          [R-.037-rand()*.074,A],[L+.054+rand()*.107,A],[L,A-.06-rand()*.116],[L,B+.04+rand()*.042]];
        const mx=L+w*(.32+.36*rand()),mz=B+(.33+.37*rand())*(wide?1.32:1),edge=.02+rand()*.013;
        const k=.89+.18*rand(),base=[k*.239,k*.257,k*.303],top=q=>[q[0],0,q[1]];
        // Contract each chipped outline. All four wedges share exactly
        // the same vertices, normals, UVs and pigment until the impact.

        const inset=pts.map(([x,z])=>top([x+(x<L+.2?edge:-edge),z+(z<B+.2?edge:-edge)]));
        const belt=pts.map(([x,z])=>[x,-.027,z]);
        const bottom=v=>[v[0],-THICK,v[2]];
        const start=b.p.length,split=[mx,0,mz];
        for(let a=0;a<8;a+=2){
          const m=(a+1)%8,n=(a+2)%8;
          const from=b.p.length;
          b.face([split,inset[a],inset[m],inset[n]],base);
          for(const e of [a,m]){
            const next=(e+1)%8;
            b.face([inset[e],inset[next],belt[next],belt[e]],e===0||e===6?0x4b5965:e>4?0x334250:0x172432,1);
            b.face([belt[e],belt[next],bottom(belt[next]),bottom(belt[e])],e%2?0x13212a:0x0d1a23,1);
          }
          // Fresh facets reveal thin, blue-grey mineral layers against
          // a very dark split. No seams are present on an intact slab.
          for(const e of [a,n]){
            const p=inset[e],q=belt[e],t=[mx,-.022,mz];
            b.face([split,p,q,t],e===a?0x536477:0x344457,1);
            b.face([t,q,bottom(q),bottom(t)],e===a?0x253b4a:0x122432,1);
          }
          b.face([bottom(split),bottom(belt[a]),bottom(belt[m]),bottom(belt[n])],0x09151f,1);
          const x=(mx+inset[a][0]+inset[m][0]+inset[n][0])*.25;
          const zz=(mz+inset[a][2]+inset[m][2]+inset[n][2])*.25;
          const minX=Math.min(mx,inset[a][0],inset[m][0],inset[n][0]),maxX=Math.max(mx,inset[a][0],inset[m][0],inset[n][0]);
          const minZ=Math.min(mz,inset[a][2],inset[m][2],inset[n][2]),maxZ=Math.max(mz,inset[a][2],inset[m][2],inset[n][2]);
          pieces.push({x,z:zz,minX,maxX,minZ,maxZ,from,end:b.p.length,id:pieces.length,jump:rand(),bias:rand()-.5,turn:rand()-.5});
        }
        // Tilt the whole slab through one shared plane. Its highest edge
        // remains below the resting soles even on the shallowest camera.
        const tx=Math.sin(i*89.145+j*18.196)*.0127,tz=Math.cos(i*29.413-j*83.712)*.0132;
        if(z>2.162||A<1.183||L>1.553||R< -1.553){
          for(let v=start;v<b.p.length;v+=3)b.p[v+1]+=Math.min(.0038,-.005+(b.p[v]-left-w*.5)*tx+(b.p[v+2]-z-.512)*tz);
        }
        if(wide?Math.max(Math.abs(left),Math.abs(z))>11.04:Math.abs(left)>2.87||Math.abs(z)>5.2){
          if(rand()<.42)turf(left+.003,z+.22+rand()*.64);
          if(rand()<.65)turf(L+rand()*w,z-.001);
        }else if(rand()<.313)turf(left,z+.3+rand()*.38);
        left=right;
      }
    }
    if(!wide)approach(b);
    const gust=baseVertex.replace('gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);',`
      if(codes.x==3.&&position.y>0.){
        vec2 v=enemy.xy-position.xz;
        at.xz+=position.y*((.315+.077*sin(clock*3.31+position.z))*wind*vec2(1.,.0)+
          v*inhale*.656/max(.858,length(v)));
        vec2 r=at.xz-blast.xy;
        at.xz+=r*position.y*blast.z/max(1.,dot(r,r));
        float heroRoom=mix(1.,smoothstep(.735,.976,length(hero.xy-at.xz)),hStrength);
        float shoeRoom=mix(1.,smoothstep(.681,1.02,min(length(leftToe.xy-at.xz),length(rightToe.xy-at.xz))),eStrength);
        float potRoom=mix(1.,smoothstep(.732,.938,length(knuckle.xy-at.xz)),fStrength);
        // A lens just above the paving should see the runner's heel.
        float nearLens=smoothstep(.95,1.93,cameraPosition.y);
        float front=mix(smoothstep(5.5,7.19,distance(at.xz,cameraPosition.xz)),
                        smoothstep(.71,1.42,distance(at.xz,cameraPosition.xz)),nearLens);
        at.y=at.y*min(front,min(heroRoom,min(shoeRoom,potRoom)))-.008;
      }
      gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);`);
    stage.field=b.build("Courtyard / split limestone",stage.root,stoneShader,stage.u,live+gust);
    const positions=stage.field.geometry.attributes.position;
    positions.setUsage(T.DynamicDrawUsage);stage.positions=positions;
    stage.rest=positions.array.slice();
    // A broad phase for deformed pavement. Include lateral slide + twist.
    const grid=stage.cell=Array.from({length:1296},()=>[]);
    for(const p of pieces){
      for(let iz=Math.floor(p.minZ+17.51);iz<=Math.floor(p.maxZ+18.49);iz++){
        for(let ix=Math.floor(p.minX+17.51);ix<=Math.floor(p.maxX+18.49);ix++){
          grid[ix+iz*36].push(p);
        }
      }
    }
  }

  function impacts(stage,events){
    // Precompute which pieces each blow reaches. The retained log is tiny.
    // Do this only once per attack; the idle draw never uploads the mesh.
    const slots=stage.active=[];
    for(const p of stage.pieces)p.events=null;
    const work=events.slice().sort((a,b)=>a.time-b.time);
    castChips(stage,work);
    for(const e of work){
      const drill=e.kind==="drill",rush=e.kind==="dash",heel=e.kind==="pull";
      if(!drill&&!rush&&!heel&&e.kind!=="slam")continue;
      const ux=rush?(e.toX??e.x)-e.x:0,uz=rush?(e.toZ??e.z)-e.z:0;
      const D=ux*ux+uz*uz||1,R=e.radius??(heel?.754:drill?2.61:rush?.921:1.679);
      let heels;
      if(heel){
        heels=[];
        for(const s of [-1,1]){
          let best=Infinity,at=0;
          for(let j=0;j<stage.pieces.length;j+=4){
            const p=stage.pieces[j],q=stage.pieces[j+2];
            const d=((p.x+q.x)*.5-e.x-s*.53)**2+((p.z+q.z)*.5-e.z-.113)**2;
            if(d<best&&j!==heels[0]){best=d;at=j}
          }
          heels.push(at);
        }
      }
      for(const p of stage.pieces){
        const u=sat(((p.x-e.x)*ux+(p.z-e.z)*uz)/D);
        const dx=p.x-e.x-u*ux,dz=p.z-e.z-u*uz,d=Math.hypot(dx,dz);
        if(heel?!heels.includes(p.id&~3):d>R*(.94+.093*p.jump))continue;
        if(!p.events){p.events=[];slots.push(p)}
        if(heel){
          p.events.push({kind:e.kind,arrival:e.time,nc:0,ns:-1,heelZ:e.z+.319,kick:.147,hop:.083,bump:.13,
            first:e.time+.147,second:e.time+.23});
          continue;
        }
        const k=1-sat(d/R),centre=drill&&d<R*.949;
        const arrival=(e.time||0)+(rush?u*(e.duration??.167)+d*.023:0);
        const advance=rush?0:centre?.28:drill?.126:.087-.022*d;
        const tilt=(.091+.092*k)*(.67+.55*p.jump);
        const kick=(heel?.17:rush?.252+.131*p.jump:.486+.148*p.jump)*(.79+.265*k);
        const hop=(rush?.084:.113)+p.jump*.042;
        const nc=d<.0001?0:dx/d,ns=d<.0001?1:dz/d;
        const spin=p.turn*(rush?.14:.32)*(.35+.65*k);
        const yaw=tilt*(rush?.64:drill?2.22:2.01);
        const outward=(.034+.105*k+.025*p.bias)*(rush?.84:drill?1.33:1);
        p.events.push({kind:e.kind,arrival,k,centre,kick,hop,nc,ns,spin,yaw,outward,advance,
          first:arrival+kick-advance,second:arrival+kick+hop-advance,bump:hop*(.357+.186*p.jump)});
      }
    }
  }
  const pose={};
  function choose(p,time){
    let i=p.events.length;
    while(i--)if(time>=p.events[i].arrival)return p.events[i];
    return null;
  }
  // Pin a slab with the weight of an actual shoe. Leave a little room
  // around it for the few centimetres of side travel during the kick.
  function footSpace(p,actor,big){
    if(!actor||actor.y>.42||actor.shadow===0)return 1;
    if(Math.abs(p.x-actor.x)>3.527||Math.abs(p.z-actor.z)>2.704)return 1;
    let room=1;
    if(big&&actor.fist&&actor.fist.y<1.529){
      const f=actor.fist,x=Math.max(0,p.minX-f.x,f.x-p.maxX),z=Math.max(0,p.minZ-f.z,f.z-p.maxZ);
      room=Math.max(sat((x*x+z*z-.34)*1.824),sat((f.y-.881)*1.544));
    }
    for(let j=0;j<2;j++){
      const foot=j?actor.footL:actor.footR,s=j?1:-1;
      const x=foot?.x??actor.x+s*(big?.906:.538),z=foot?.z??actor.z+(big?.062+s*.258:.04);
      const dx=Math.max(p.minX-x,x-p.maxX,0)/(big?.659:.389);
      const dz=Math.max(p.minZ-z,z-p.maxZ,0)/(big?.916:.457);
      const t=sat((dx*dx+dz*dz-1)*.66);
      room=Math.min(room,t*t*(3-2*t));
    }
    return room;
  }
  function moveChunk(p,e,time,reduced,hero,enemy){
    const dt=time-e.arrival+(e.advance||0);
    const rush=e.kind==="dash",k=e.k;
    if(e.kind==="pull"){
      const a=sat(dt/.36),kick=Math.sin(a*Math.PI)*(1-a*.316);
      pose.x=p.x;pose.z=p.z;pose.spin=0;
      pose.pitch=reduced?0:kick*.167;
      pose.y=(p.z-e.heelZ)*Math.sin(pose.pitch);
      return;
    }
    if(e.centre){
      const t=Math.min(.79,dt);
      pose.x=p.x+e.nc*t*.154;pose.z=p.z+e.ns*t*.154;
      pose.y=-t*t*12.188;pose.pitch=t*(reduced?.29:1.64+.73*p.turn);
      pose.spin=t*e.spin*2.7;return;
    }
    const f=sat(dt/e.kick),g=sat((dt-e.kick)/e.hop);
    const h=sat((dt-e.kick-e.hop)/e.bump);
    // Free flight under gravity, then two smaller, off-axis bounces.
    // The random energy split is derived from the slab, never the frame.
    const first=4.905*e.kick*e.kick*f*(1-f),second=4.905*e.hop*e.hop*g*(1-g);
    const third=4.905*e.bump*e.bump*h*(1-h);
    const air=Math.min(footSpace(p,hero,false),footSpace(p,enemy,true));
    const peak=reduced?0:air*(.63+.37*k);
    const slide=1-(1-f)*(1-f);
    const pressure=air+(1-air)*g;
    const toss=e.outward*(slide*.896+g*.09+h*.014)*pressure;
    pose.x=p.x+e.nc*toss-e.ns*g*p.bias*.041;
    pose.z=p.z+e.ns*toss+e.nc*g*p.bias*.041;
    const weight=e.yaw*(rush?.37:.48);
    const sunk=(.019+.056*k+weight*.39)*(.77+.43*p.jump);
    pose.y=(first+second+third)*peak-sunk*(f*.85+g*.14+h*.01)*pressure;
    pose.pitch=weight*slide*pressure+peak*(first*2.45+second*5.1)*e.yaw*(.7+p.jump);
    pose.spin=e.spin*(f*.84+g*.143+h*.017)*pressure+(second*3.9-third*7.3)*p.bias*air;
  }
  function stoneStep(stage,time){
    if(!stage.active.length)return;
    const pts=stage.positions,base=stage.rest,a=pts.array;
    let lo=a.length,hi=0;
    for(const p of stage.active){
      const e=choose(p,time);
      if(!e&&p.resting===null)continue;
      const done=e&&time>=(e.centre?e.arrival+.79:e.second+e.bump);
      if(done&&p.resting===e)continue;
      lo=Math.min(lo,p.from);hi=Math.max(hi,p.end);
      p.resting=e?(done?e:undefined):null;
      if(!e){
        a.set(base.subarray(p.from,p.end),p.from);
        p.current=null;continue;
      }
      moveChunk(p,e,time,stage.reduced,stage.hero,stage.enemy);
      const cos=Math.cos(pose.pitch),sin=Math.sin(pose.pitch),cs=Math.cos(pose.spin),sn=Math.sin(pose.spin);
      const u=e.nc,v=e.ns;
      let low=Infinity,high=-Infinity;
      for(let i=p.from;i<p.end;i+=3){
        const x=base[i]-p.x,y=base[i+1],z=base[i+2]-p.z;
        const along=x*u+z*v,turn=along*(cos-1)+y*sin;
        const xx=x+turn*u,zz=z+turn*v;
        a[i]=pose.x+cs*xx-sn*zz;
        a[i+1]=pose.y+y*cos-along*sin;
        a[i+2]=pose.z+cs*zz+sn*xx;
        if(i<p.from+12){
          low=Math.min(low,a[i+1]);high=Math.max(high,a[i+1]);
        }
      }
      if((done||stage.reduced)&&high>.005){
        const trim=high-.005;
        for(let i=p.from+1;i<p.end;i+=3)a[i]-=trim;
        low-=trim;high=.005;
      }
      p.current=e;p.wx=pose.x;p.wz=pose.z;p.low=low;p.high=high;
    }
    if(hi>lo){
      pts.clearUpdateRanges();pts.addUpdateRange(lo,hi-lo);pts.needsUpdate=true;
    }
  }

  // A few pieces fly clear of a fresh break. These are solid tapered chips
  // in the same material as the new edges, not screen-space particles.
  const CHIP_MAX=80;
  function chisel(stage){
    const b=new Batch(),slots=stage.chips=[];
    const rand=stream(2303);
    for(let n=0;n<CHIP_MAX;n++){
      const from=b.p.length;
      const w=.44+rand()*.53,h=.37+rand()*.48;
      const crown=[[-1,.34,-w*.68],[.572,h*.68,-w],[.943,h*.591,w*.73],[-.71,h*.644,w]];
      const base=crown.map(([x,y,z])=>[x*.76,0,z*.8]);
      b.face(crown,0x6b7e8d,4,[0,0,1,1]);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        b.face([crown[i],crown[j],base[j],base[i]],i===1?0x554940:i===3?0x394853:0x1c2933,4,[0,0,1,1]);
      }
      b.face(base,0x0b1721,1);
      slots.push({from,end:b.p.length,first:b.index.length-36});
    }
    stage.bits=b.build("Courtyard / stone chips",stage.root,stoneShader,stage.u);
    stage.bits.visible=false;
    stage.chipPos=stage.bits.geometry.attributes.position;
    stage.chipPos.setUsage(T.DynamicDrawUsage);
    stage.chipRest=stage.chipPos.array.slice();
  }
  // An impact peels open successive rings, from the nearest edge of
  // the front tile out to the broken paving beside both feet.
  const splitRun=[
    [-.732,.753,.533,.188],[-.018,1.029,.502,.175],[.78,.967,.647,.162],
    [-1.184,.463,.893,.242],[-1.317,-.21,1.168,.174],[1.397,.667,1.123,.234],
    [.862,-.383,.942,.21],[1.793,-.311,.522,.295]
  ];
  function castChips(stage,events){
    const queue=[];
    for(const e of events){
      const drill=e.kind==="drill",rush=e.kind==="dash";
      if(!drill&&!rush&&e.kind!=="slam")continue;
      const dx=rush?(e.toX??e.x)-e.x:0,dz=rush?(e.toZ??e.z)-e.z:0;
      const n=rush?10:drill?25:18;
      const rand=stream(16739+(e.x*782|0)+(e.z*523|0));
      const direction=Math.atan2(dx,dz),turn=rand()*TAU;
      for(let j=0;j<n;j++){
        const f=rush?j/n:0;
        const count=drill?16:8,slab=!rush&&j<count;
        // Fan the near-attack slabs sideways from the knuckles. Keep
        // the direct line between impact, player and lens unobstructed.
        const angle=rush?direction+(j%2===0?1:-1)*(1.05+.61*rand()):slab&&!drill?
          (j%2?1:-1)*(1.47+Math.floor(j/2)*.427+rand()*.193):turn+TAU*(j+rand()*.54)/(slab?count:n);
        const dirX=Math.sin(angle),dirZ=Math.cos(angle);
        if(slab&&!drill){
          const [cx,cz,height,scale]=splitRun[j];
          const advance=.192+rand()*.087;
          const kick=height/(4.905*advance)+advance;
          const v=1/Math.hypot(cx,cz),f=.89*advance/kick;
          const wx=cx*v*.88,wz=cz*v*.705;
          queue.push({slab:true,deep:false,t0:e.time,advance,kick,hop:.133+.067*rand(),
            x:e.x+cx-wx*f,z:e.z+cz-wz*f,dx:wx,dz:wz,
            yaw:angle*.994+(j===0?.923:j===1?-.746:0),roll:(rand()-.5)*4.65,scale,spin:(rand()-.5)*6.81});
          continue;
        }
        if(slab){
          // Sample the first flight at contact before the hit stop,
          // then restore normal ballistic motion for the fall.
          const advance=drill?.46+rand()*.109:.219+rand()*.114;
          const kick=drill?1.397+.155*rand():.759+.196*rand();
          const scale=drill?.235+.208*rand():.162+.133*rand();
          const first=drill?2.699+.664*rand():.823+rand()*.416;
          const distance=drill?1.626+1.45*rand():.851+rand()*.98;
          queue.push({slab:true,deep:drill,t0:e.time,advance,kick,hop:.15+.09*rand(),
            x:e.x+first*dirX,z:e.z+first*dirZ,dx:distance*dirX,dz:distance*dirZ,
            yaw:angle,roll:(rand()-.5)*7.92,scale,spin:(rand()-.5)*6.78});
          continue;
        }
        const start=(rush?.49:drill?1.64:.235)+rand()*.33;
        const distance=(.557+rand()*1.18)*(rush?.68:drill?1.225:1);
        const kick=(.53+rand()*.391)*(rush?.57:drill?1.057:1);
        const t0=(e.time||0)+(rush?f*(e.duration??.167):0)+.017*start+rand()*.028;
        const hop=.063+kick*(.092+.101*rand());
        const scale=(rush?.63:drill?1.24:1)*(.042+.128*rand()**2)*(j%7===0?1.3:1);
        queue.push({t0,kick,hop,x:e.x+dx*f+dirX*start,z:e.z+dz*f+dirZ*start,
          dx:distance*dirX,dz:distance*dirZ,yaw:angle,roll:(rand()-.5)*8.73,scale,spin:(rand()-.5)*4.98});
      }
    }
    stage.chipLog=queue;
  }
  function chipStep(stage,time){
    const plan=stage.chipLog,mesh=stage.bits,base=stage.chipRest,attr=stage.chipPos,pos=attr.array;
    if(stage.reduced||!plan?.length){mesh.visible=false;return}
    let used=0,dirty=false;
    for(let j=plan.length-1;j>=0&&used<CHIP_MAX;j--){
      const c=plan[j],clock=time-c.t0;
      if(clock<0)continue;
      const t=clock+(c.advance||0);
      const bump=.419*c.hop,h=sat((t-c.kick-c.hop)/bump);
      const f=sat(t/c.kick),g=sat((t-c.kick)/c.hop);
      const path=.89*f+g*(.136-.04*g)+h*(.022-.008*h);
      let x=c.x+c.dx*path,z=c.z+c.dz*path;
      if(stage.wide){
        // Bounce back from the edge instead of clipping through a shutter.
        const limit=14.456-c.scale;
        if(Math.abs(x)>limit)x=Math.sign(x)*(limit-.58*(Math.abs(x)-limit));
        if(Math.abs(z)>limit)z=Math.sign(z)*(limit-.58*(Math.abs(z)-limit));
      }else if(Math.abs(x)>5.99||z< -9.92||z>11.)continue;
      const y=4.905*(c.kick**2*f*(1-f)+c.hop**2*g*(1-g)+bump**2*h*(1-h));
      // A chip kicked towards a planted foot deflects away, never into it.
      for(let k=0;k<2;k++){
        const actor=k?stage.enemy:stage.hero;
        if(!actor||actor.shadow===0||actor.y>y+.36)continue;
        const dx=x-actor.x,dz=z-actor.z,d=Math.hypot(dx,dz),r=(c.slab&&!c.deep?(k?.788:.501):k?1.53:.853)+c.scale;
        if(k&&c.slab&&actor.fist&&actor.fist.y<2){
          const fx=x-actor.fist.x,fz=z-actor.fist.z,fd=Math.hypot(fx,fz),clear=.816+1.063*c.scale;
          if(fd>.001&&fd<clear){x+=fx*(clear/fd-1);z+=fz*(clear/fd-1)}
        }
        if(d>0&&d<r){x+=dx*(r/d-1);z+=dz*(r/d-1)}
      }
      const slot=stage.chips[used++],atRest=h===1;slot.slab=!!c.slab;slot.clearance=y;slot.born=c.t0;
      if(atRest&&slot.held===c&&slot.x===x&&slot.z===z&&stage.quiet)continue;
      dirty=true;slot.held=atRest?c:null;slot.x=x;slot.z=z;
      const a=c.yaw+c.spin*(.922*f+.058*g+.02*h),b=c.roll*(1-f)-.401*4*g*(1-g)+.357*h*(1-h);
      const sa=Math.sin(a),ca=Math.cos(a),sb=Math.sin(b),cb=Math.cos(b);
      let bottom=Infinity;
      for(let i=slot.from;i<slot.end;i+=3){
        const u=base[i]*c.scale,v=base[i+1]*c.scale,w=base[i+2]*c.scale;
        const xx=cb*u-sb*v,yy=sb*u+cb*v;
        pos[i]=x+ca*xx-sa*w;pos[i+1]=yy;pos[i+2]=z+sa*xx+ca*w;
        bottom=Math.min(bottom,yy);
      }
      // Ground contact samples the currently deformed pavement, not y=0.
      let floor=-bottom;
      if(y<.488){
        floor=stage.surface(x,z)-bottom;
        for(let i=slot.end-12;i<slot.end;i+=3)floor=Math.max(floor,stage.surface(pos[i],pos[i+2])-pos[i+1]);
      }
      for(let i=slot.from+1;i<slot.end;i+=3)pos[i]+=floor+y;
    }
    mesh.visible=used>0;
    if(!used)return;
    mesh.geometry.setDrawRange(0,used*36);
    if(dirty){attr.clearUpdateRanges();attr.addUpdateRange(0,stage.chips[used-1].end);attr.needsUpdate=true;}
  }
  function maps(stage,artist){
    const pending=[];
    for(const key of ["dusk","wall"]){
      if(artist&&typeof artist.texture==="function"){
        stage.u[key]={value:artist.texture(key)};continue;
      }
      const tex=new T.DataTexture(new Uint8Array([111,102,96,255]),1,1);
      tex.colorSpace=T.SRGBColorSpace;
      tex.needsUpdate=true;stage.owned.push(tex);
      const uniform=stage.u[key]={value:tex};
      if(typeof MARKET==="undefined"||!MARKET[key])continue;
      const pic=new Image();pic.decoding="async";pic.src=MARKET[key];
      pending.push(pic.decode().then(()=>{
        if(stage.disposed)return;
        const map=new T.Texture(pic);map.colorSpace=T.SRGBColorSpace;
        map.anisotropy=2;
        map.needsUpdate=true;uniform.value=map;stage.owned.push(map);
      }).catch(()=>stage.missing.push(key)));
    }
    return Promise.all(pending).then(()=>stage);
  }
  function caster(u,w,p){
    if(!p){w.value=0;return}
    const rise=Math.max(0,p.y||0);
    u.value.set(p.x,p.z,1.+rise*.316);
    w.value=sat((p.shadow??1)*sat(1.-rise*.595));
  }
  function triangle(a,i,j,k,x,z){
    const x0=a[i],z0=a[i+2],dx=x-x0,dz=z-z0;
    const ux=a[j]-x0,uz=a[j+2]-z0,vx=a[k]-x0,vz=a[k+2]-z0,D=ux*vz-uz*vx;
    if(Math.abs(D)<1e-10)return -Infinity;
    const u=(dx*vz-dz*vx)/D,v=(ux*dz-uz*dx)/D;
    return u<0||v<0||u+v>1?-Infinity:a[i+1]*(1-u-v)+u*a[j+1]+v*a[k+1];
  }
  return class Courtyard {
    constructor(scene,artist,wide=false){
      this.wide=!!wide;
      this.root=new T.Group();this.root.name="Courtyard";scene.add(this.root);
      const brush=grain(),cracks=crackMap(),plaster=limewash();
      this.owned=[brush,cracks,plaster];this.missing=[];this.active=[];this.key="";
      this.u={thread:{value:Array.from({length:6},()=>new T.Vector3())},jute:{value:0},plaster:{value:plaster},fractures:{value:cracks},grain:{value:brush},hero:{value:new T.Vector3(0,0,1)},enemy:{value:new T.Vector3(0,0,1)},
        leftToe:{value:new T.Vector3()},rightToe:{value:new T.Vector3()},knuckle:{value:new T.Vector3()},fStrength:{value:0},hStrength:{value:0},eStrength:{value:0}};
      this.ready=maps(this,artist);
      for(const key of ["clock","wind","inhale","rattle","portrait","skyLift","closeIn"])this.u[key]={value:0};
      for(const key of ["lampL","lampR","lampC","lumens","swing","blast","splitA","splitB","bootL","bootR","drill"])this.u[key]={value:new T.Vector3()};
      this.u.lampC.value.set(0,3.28,-7.1);
      this.u.strikeAt={value:V3()};this.u.strikeLight={value:0};this.u.climb={value:0};this.u.dark={value:0};this.u.wideCourt={value:this.wide?1:0};this.u.wallFall={value:0};
      city(this.u,this.root,this.wide);canopy(this);paving(this);chisel(this);mist(this);makeAir(this);throat(this);
      this.time=0;
    }
    reset(clearDoor=true){
      if(clearDoor){this.hole.visible=false;this.u.drill.value.set(0,0,0)}
      this.air.visible=false;this.bits.visible=false;this.chipLog=null;this.quiet=false;
      for(const p of this.active){p.events=p.current=p.resting=null}
      this.key="";this.time=0;
      if(!this.active.length)return;
      this.active=[];this.positions.array.set(this.rest);
      this.positions.clearUpdateRanges();this.positions.needsUpdate=true;
    }
    // time is animation seconds, NOT requestAnimationFrame time. Each
    // event has kind, time, x, z. A dash also has toX, toZ and duration.
    draw({time=0,events=[],hero,enemy,reduced=false,effects=true}={}){
      const u=this.u;
      this.liftState=arguments[0]?.elevator||null;
      u.wallFall.value=this.liftState?.wallFall||0;
      this.hero=hero;this.enemy=enemy;this.reduced=reduced;
      environment(this,arguments[0]||{});
      if(this.liftState){
        const g=this.liftState,v=g.lightPower??1;
        u.lumens.value.multiplyScalar(v);
        u.lumens.value.z*=1-sat(g.wallFall*1.7);
        u.wind.value=arguments[0].wind||1;
      }
      caster(u.hero,u.hStrength,hero);caster(u.enemy,u.eStrength,enemy);
      if(hero){
        const L=hero.footL,R=hero.footR;
        u.bootL.value.set(L?.x??hero.x-.434,L?.z??hero.z+.034,1-sat(((L?.y||0)-.017)*3.44));
        u.bootR.value.set(R?.x??hero.x+.434,R?.z??hero.z+.034,1-sat(((R?.y||0)-.017)*3.44));
      }
      const rope=arguments[0]?.rope;
      u.jute.value=0;
      if(rope?.paths?.length&&rope.v){
        let slot=0;
        const line=u.thread.value;
        for(const path of rope.paths){
          if(slot>=6)break;
          const last=path.start+path.count-1;
          let a=path.start,b=last;
          while(a<last&&rope.v[a].y>.197)a++;
          while(b>a&&rope.v[b].y>.197)b--;
          if(a===b)continue;
          if(a>path.start)a--;
          if(b<last)b++;
          for(let i=0;i<3;i++){
            const p=rope.v[Math.round(a+(b-a)*i*.5)];
            line[slot++].set(p.x,p.z,p.y);
          }
        }
        if(slot){
          u.jute.value=1;
          while(slot<6)line[slot++].set(0,0,4);
        }
      }
      caster(u.knuckle,u.fStrength,enemy?.fist);
      if(enemy?.fist)u.fStrength.value*=sat(enemy.shadow??1);
      if(enemy){
        u.leftToe.value.set(enemy.footL?.x??enemy.x-.881,enemy.footL?.z??enemy.z+.046,1);
        u.rightToe.value.set(enemy.footR?.x??enemy.x+.881,enemy.footR?.z??enemy.z+.142,1);
      }
      let key=effects&&reduced?"r":"";
      if(effects)for(const e of events)if(!this.wide||e.kind==="slam"||e.kind==="dash"||e.kind==="drill"||e.kind==="pull")key+=
        "|"+e.kind+":"+e.time+","+e.x+","+e.z+","+e.toX+","+e.toZ+","+e.duration+","+e.radius;
      if(this.key!==key){
        this.reset(false);this.key=key;
        if(key)impacts(this,events);
      }
      this.time=time;
      if(time<this.previous||this.active.some(p=>p.events.some(e=>e.arrival>this.previous&&e.arrival<=time)))this.quiet=false;
      stoneStep(this,time);chipStep(this,time);this.previous=time;
      if(effects&&!reduced)this.airStep(time,events,arguments[0]?.camera,hero,enemy,u.wind.value);else this.air.visible=false;
      this.quiet=this.active.every(p=>!!p.resting||p.current===null);
    }
    // Read-only QA probes; the renderer never calls these while playing.
    contacts(){
      const hits=[];
      for(const p of this.active)if(p.current){
        const e=p.current,t=this.time-e.arrival+(e.advance||0);
        hits.push({kind:e.kind,x:p.wx,z:p.wz,y:p.low,top:p.high,id:p.id,
          first:e.centre?null:e.first,second:e.centre?null:e.second,third:e.centre?null:e.second+e.bump,
          speed:e.centre?-9.81*t:t<e.kick?9.81*(e.kick*.5-t):
            t<e.kick+e.hop?9.81*(e.hop*.5+e.kick-t):t<e.kick+e.hop+e.bump?9.81*(e.bump*.5+e.kick+e.hop-t):0});
      }
      return hits;
    }
    // Height of the highest top triangle hit by a vertical ray. An open
    // joint reads as the recessed, dark stone bed.
    surface(x,z){
      const a=this.positions.array,d=this.u.drill.value;
      let top=d.z>.01&&(x-d.x)**2+(z-d.y)**2<d.z*d.z?-8.702:Y_BASE;
      const cells=this.cell[Math.floor(x+18)+Math.floor(z+18)*36];
      if(!cells)return top;
      for(const p of cells){
        const i=p.from;top=Math.max(top,triangle(a,i,i+3,i+6,x,z),triangle(a,i,i+6,i+9,x,z));
      }
      return top;
    }
    dispose(){
      if(this.disposed)return;this.disposed=true;
      this.root.parent?.remove(this.root);
      this.root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});
      for(const m of this.owned)m.dispose();
    }
  };
})();

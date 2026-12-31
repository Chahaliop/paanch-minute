
"use strict";
// Shape language for the moving cels. One baked triangle buffer per character.
// Each vertex belongs to a rigid joint. The reverse hull is part of that same
// buffer so the outline moves with the form and has a constant width on glass.
const Black=0x1a1a1a, Steam=0xaee2fc, Paper=0xf5f0e3, Clay=0xe0693a;
const inkViewport = new THREE.Vector2(1,1);
const snap12=t=>Math.floor(t*12+.00001)/12;
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const move01=x=>clamp(x,0,1);
function lineRGB(c){return [(c>>16&255)/255,(c>>8&255)/255,(c&255)/255]}
class Drawing {
  constructor(){this.points=[];this.paints=[];this.darks=[];this.weights=[];this.indices=[];this.labels=[];this.on(0)}
  span(a=0,b=99){this.from=a;this.till=b;return this}
  on(id){this.j=id;return this}
  // Each surface defines its light and shadow colours and line weight.
  part(v,idx,c,d=c,ink=0){
    const start=this.points.length/3,lit=lineRGB(c),shade=lineRGB(d);
    for(let i=0;i<v.length;i++){
      this.points.push(...v[i]);
      this.paints.push(...lit);this.darks.push(...shade);
      this.weights.push(ink);this.labels.push(this.j);if(this.lives)this.lives.push(this.from??0,this.till??99);
    }
    for(const n of idx)this.indices.push(start+n);
  }
  rings(rows,c,d=c,ink=0,n=16){
    const v=[],index=[];
    for(let i=0;i<rows.length;i++){
      const row=rows[i];
      for(let j=0;j<n;j++){
        v.push(row(j,n));
        const k=n*i+j,l=n*i+(j+1)%n;
        if(i>0)index.push(k-n,l-n,k,k,l-n,l);
      }
    }
    const base=(rows.length-1)*n;
    for(let j=1;j<n-1;j++)index.push(0,j+1,j,base,base+j,base+j+1);
    this.part(v,index,c,d,ink);
  }
  // A stack of cross sections [height, xRadius, zRadius, xOffset, zOffset,
  //                             slopeX, slopeZ]. Slopes give hems an uneven fall.
  loft(rows,c,d=c,ink=0,n=16,profile=null){
    this.rings(rows.map(([y,w,r=w,x=0,z=0,ax=0,az=0],i)=>(j,n)=>{
      const a=j*TAU/n;
      const u=Math.sin(a),v=Math.cos(a);
      const puff=profile?profile(i,a,j):1;
      return [x+w*u*puff,y+ax*u+az*v,z+r*v*puff];
    }),c,d,ink,n);
  }
  egg(x,y,z,rx,ry,rz,c,d=c,ink=0,n=12,m=8){
    const rows=[];
    for(let k=0;k<=m;k++){
      const a=PI*(k/m-.5),w=Math.max(.005,Math.cos(a));
      rows.push([y+Math.sin(a)*ry,rx*w,rz*w,x,z]);
    }
    this.loft(rows,c,d,ink,n);
  }
  // Bent, tapered volumes. A strand can flatten, twist and come to a point.
  tube(knots,c,d=c,ink=0,n=7,flat=1){
    let axis=V3(0,0,1);
    const rows=knots.map(([x,y,z,r],i)=>{
      const a=knots[i===0?0:i-1],b=knots[Math.min(i+1,knots.length-1)];
      const t=V3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
      if(Math.abs(t.dot(axis))>.98)axis=Math.abs(t.y)<.9?V3(0,1,0):V3(1,0,0);
      const u=V3().crossVectors(t,axis).normalize();
      const v=V3().crossVectors(u,t).normalize();
      axis=v;
      return (j,n)=>{
        const a=r*Math.sin(TAU*j/n),b=r*Math.cos(TAU*j/n)*flat;
        return [x+u.x*a+v.x*b,y+u.y*a+v.y*b,z+u.z*a+v.z*b];
      };
    });
    this.rings(rows,c,d,ink,n);
  }
  patch(v,c){
    const ix=[];for(let i=1;i<v.length-1;i++)ix.push(0,i,i+1,0,i+1,i);
    this.part(v,ix,c,c,0);
  }
  bake(){
    const geo=new THREE.BufferGeometry();
    const attr=(name,array,n=3)=>geo.setAttribute(name,new THREE.Float32BufferAttribute(array,n));
    attr("position",this.points);
    geo.setIndex(this.indices);geo.computeVertexNormals();
    const norm=Array.from(geo.attributes.normal.array);
    const offset=this.labels.length,extra=new Map();
    for(let i=0;i<offset;i++){
      const width=this.weights[i];
      if(!width)continue;
      // Reverse winding of the expanded shell. Front faces write depth.
      extra.set(i,this.labels.length);
      this.points.push(this.points[i*3],this.points[i*3+1],this.points[i*3+2]);
      norm.push(norm[i*3],norm[i*3+1],norm[i*3+2]);
      this.labels.push(this.labels[i]);this.weights.push(-width);if(this.lives)this.lives.push(this.lives[i*2],this.lives[i*2+1]);
      this.paints.push(.102,.102,.102);this.darks.push(.102,.102,.102);
    }
    const l=this.indices.length;
    for(let i=0;i<l;i+=3){
      if(!extra.has(this.indices[i]))continue;
      this.indices.push(extra.get(this.indices[i+1]),extra.get(this.indices[i]),extra.get(this.indices[i+2]));
    }
    attr("position",this.points);attr("normal",norm);attr("lit",this.paints);attr("shade",this.darks);
    attr("stroke",this.weights,1);if(this.lives)attr("life",this.lives,2);attr("joint",this.labels,1);
    geo.setIndex(this.indices);
    geo.userData.size=Math.max(...new Set(this.labels))+1;
    return geo;
  }
}
const celVert=`
attribute float joint;
attribute float stroke;
attribute vec3 lit;
attribute vec3 shade;
uniform mat4 bones[NUM];
uniform vec2 windowSize;
uniform float pen;
varying float key;
varying float edgeLight;
varying vec3 sunColour;
varying vec3 coolColour;
void main(){
  mat4 b=bones[int(joint)];
  vec4 v=b*vec4(position,1.);
  vec3 n=normalize(mat3(b)*normal);
  edgeLight=stroke<0.?0.:pow(max(0.,1.-abs((mat3(viewMatrix)*n).z)),3.)*n.x;
  key=dot(n,vec3(-.52,.72,.46));
  sunColour=lit;
  coolColour=shade;
  gl_Position=projectionMatrix*viewMatrix*v;
  if(stroke<0.0){
    vec2 outwards=(mat3(viewMatrix)*n).xy;
    gl_Position.xy+=(-stroke*pen)*outwards/max(.42,length(outwards))*2.*gl_Position.w/windowSize;
    gl_Position.z+=.000019*gl_Position.w;
  }
}`;
const celFrag=`
uniform vec4 pmLamps;
varying float key;
varying float edgeLight;
varying vec3 sunColour;
varying vec3 coolColour;
void main(){
  vec3 ink=key<.114 ? coolColour : sunColour;
  vec3 rim=edgeLight<0.?vec3(1.,.68,.32):mix(vec3(.98,.63,.32),vec3(.48,.73,.91),pmLamps.z);
  gl_FragColor=vec4(mix(ink,rim,abs(edgeLight)*(edgeLight<0.?.32:.2)),1.);
}`;
class Puppet {
  constructor(scene,geo,pen=1){
    this.bones=Array.from({length:geo.userData.size},()=>new THREE.Matrix4());
    const mat=new THREE.ShaderMaterial({
      vertexShader:celVert,fragmentShader:celFrag,defines:{NUM:this.bones.length},
      uniforms:{pmLamps:windowLights.pmLamps,bones:{value:this.bones},windowSize:{value:inkViewport},pen:{value:pen}}});
    this.mesh=new THREE.Mesh(geo,mat);
    this.mesh.frustumCulled=false;
    this.mesh.renderOrder=2;
    this.mesh.visible=false;
    scene.add(this.mesh);
    this.obj=new THREE.Object3D();
    this.a=V3();this.dir=V3();this.scale=V3();this.q=new THREE.Quaternion();this.up=V3(0,1,0);
  }
  pose(i,parent,x,y,z,yaw=0,pitch=0,roll=0,w=1,h=w,d=w){
    const o=this.obj;o.position.set(x,y,z);o.rotation.set(pitch,yaw,roll,"YXZ");
    o.scale.set(w,h,d);o.updateMatrix();
    if(parent<0)this.bones[i].copy(o.matrix);
    else this.bones[i].multiplyMatrices(this.bones[parent],o.matrix);
  }
  limb(i,parent,from,to,width=1){
    const a=this.a.set(...from),v=this.dir.set(...to).sub(a),len=v.length();
    this.q.setFromUnitVectors(this.up,v.normalize());
    const mat=this.bones[i];
    mat.compose(a,this.q,this.scale.set(width,len,width)).premultiply(this.bones[parent]);
  }
  off(i){this.bones[i].makeTranslation(0,-80,0)}
  pen(w){this.mesh.material.uniforms.pen.value=w}
}

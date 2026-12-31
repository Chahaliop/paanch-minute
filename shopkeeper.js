
"use strict";
// The same small paper folds appear in the storm, on the road and in the
// close-up. The two twists are pinched cross sections, not flat bow decals.
function wrapperMesh(){
  const d=new Drawing(),pink=0xf0a3ae,plum=0x9b5269;
  d.egg(0,0,0,.91,.88,.862,pink,plum,.83,12,7);
  for(const k of [-1,1]){
    const rows=[[.54,.51],[.83,.65],[1.02,.191],[1.19,.239],[1.67,.665]];
    d.rings(rows.map(([x,r],i)=>(j,n)=>{
      const a=j*TAU/n,s=r*(j%2?.716:1);
      return [k*(x+(i===4?.107*Math.cos(2*a+.5):0)),s*Math.sin(a+i*.35),-k*s*Math.cos(a+i*.35)];
    }),pink,plum,.74,10);
    d.patch([[k*.809,.183,.444],[k*1.051,.05,.197],[k*1.60,.39,.218],[k*1.119,.186,.277]],0xc97187);
    d.patch([[k*1.219,.13,.224],[k*1.62,.269,.351],[k*1.52,.518,.13]],0xffd5ce);
    d.tube([[k*.51,.29,.643,.012],[k*.796,.076,.402,.061],[k*.989,.059,.236,.012]],0xba667b,0x864459,0,4);
  }
  d.patch([[-.555,.43,.508],[-.209,.66,.495],[.136,.662,.552],[-.331,.381,.743]],0xffe0d8);
  d.tube([[.1,-.72,.48,.008],[.44,-.48,.641,.027],[.625,-.334,.525,.01]],0xbc6477,0xbc6477,0,4);
  return d.bake();
}
function changeMesh(){
  const d=new Drawing();
  // Flat stamped steel. A shaded, milled edge and a second inset lip
  // read at phone size even if the coin is only twelve pixels across.
  d.loft([[-.134,.9],[-.103,1],[.095,1],[.122,.935]],0x716678,0x403c53,.88,28);
  for(let j=0;j<22;j++){
    const a=j*TAU/22,q=Math.sin(a),r=Math.cos(a);
    const pt=(s,h)=>[1.011*Math.sin(a+s),h,1.011*Math.cos(a+s)];
    d.patch([pt(0,-.081),pt(.112,-.081),pt(.112,.08),pt(0,.08)],0xc6bec8);
  }
  d.loft([[.122,.963],[.149,.922]],0xe9decc,0xb2a6a5,0,28);
  d.loft([[.15,.79],[.16,.78]],0x514b5e,0x625a68,0,28);
  d.loft([[.16,.678],[.17,.66]],0xaaa4b3,0x938f9f,0,28);
  d.patch([[-.623,.177,-.17],[-.487,.177,-.43],[.552,.177,.305],[.376,.177,.534]],0xf8ebd6);
  d.patch([[.06,.182,-.51],[-.195,.182,-.294],[-.058,.182,-.168],[.046,.182,-.25],[.046,.182,.425],[.247,.182,.425],[.247,.182,-.51]],0x554e60);
  return d.bake();
}
function jarMesh(){
  const d=new Drawing(),back=0x2e2637,deep=0x1f1c2a,glass=0x978396,
        red=0xc23b4e,wine=0x782439,iron=0x493947,ironShadow=0x241f2b;
  // A dark back, a drawn rim, two sharp white reflections. No transparent
  // layers sorting over the eyes. Front contents occupy the open half.
  d.on(1);
  d.loft([[.314,.8,.51,0,-.213],[.375,1.043,.63,0,-.213],[.5,1.163,.671,0,-.213],
    [2.56,1.165,.67,0,-.213],[2.745,1.132,.637,0,-.213],[2.915,.985,.534,0,-.211],
    [3.028,.814,.512,0,-.212],[3.21,.805,.501,0,-.21]],back,deep,1.17,32);
  d.loft([[.288,.893,.718],[.345,1.084,.901],[.412,1.16,.983],[.465,1.173,.993]],
    0x846878,0x4c3e53,1.07,32);
  d.loft([[.434,1.172,.997],[.473,1.184,.997],[.52,1.181,.994]],
    0x97899c,0x5f526a,.61,32);
  d.loft([[2.993,.776,.758],[3.024,.829,.791],[3.105,.844,.806],[3.222,.8,.776]],
    0x847188,0x473146,.87,28);
  d.loft([[3.093,.835,.783],[3.141,.9,.848],[3.19,.898,.849]],0xd5bea9,0x8a7680,.87,32);
  d.loft([[3.19,.85,.8],[3.211,.876,.844],[3.247,.872,.85]],deep,deep,.85,28);
  for(const sign of [-1,1]){
    const edge=(x,y,z,r)=>[sign*x,y,z,r];
    d.tube([edge(1.055,.378,.212,.052),edge(1.17,.577,.147,.033),edge(1.178,2.57,.164,.049),
      edge(1.137,2.757,.251,.051),edge(.984,2.926,.278,.045),edge(.8,3.03,.334,.019)],glass,0x57485a,.82,7);
    d.tube([edge(1.042,.47,.527,.009),edge(1.09,.62,.499,.022),edge(1.1,2.54,.495,.023),
      edge(1.059,2.694,.50,.043),edge(.881,2.906,.606,.003)],0xb19fa6,0xb19fa6,0,6);
    // Uneven lengths, with a missing chip on the sunny edge.
    const top=sign<0?2.694:2.516,bottom=sign<0?1.06:.62;
    d.tube([edge(.965,bottom,.718,.002),edge(1.008,bottom+.157,.673,.035),
      edge(1.013,top-.18,.691,.046),edge(.973,top,.733,.041),edge(.93,top+.059,.76,.005)],
      0xffeddb,0xffeddb,0,6,.35);
    for(let i=0;i<7;i++){
      const y=.73+i*.273,x=.95+.116*Math.cos(i*4.29);
      d.patch([[sign*x,y,.79],[sign*(x-.11),y+.135,.861],[sign*(x-.038),y+.018,.847]],i%3?0x958497:0x554b62);
    }
    d.egg(1.156*sign,2.26,-.016,.137,.14,.14,iron,ironShadow,.9);
  }
  d.patch([[-.93,2.768,.718],[-.728,2.93,.631],[-.388,2.97,.848],[-.691,2.893,.831]],Paper);
  d.patch([[-.895,.469,.724],[-.761,.56,.831],[-.31,.502,1.01]],0xffefdc);
  // Bent, ribbed red tin cap, with a dark lip below the screw line.
  d.on(2);
  d.loft([[0,.916,.89],[.045,.964,.941],[.302,.956,.922],[.364,.833,.812]],red,wine,1.1,36,
    (i,a)=>1-.063*Math.exp(-60*(a-.715)**2)*(i<2?.22:1));
  d.loft([[.005,.969,.947],[.036,.992,.966],[.074,.98,.958]],0x8d2c43,0x5a2433,.69,36);
  d.loft([[.307,.915,.89],[.351,.905,.874],[.367,.871,.846]],0xdd5357,0x8b2738,.68,36);
  for(let j=0;j<44;j++){
    const a=j*TAU/44;
    const edge=(r,h,w)=>[r*Math.sin(a),h,.971*r*Math.cos(a),w];
    d.tube([edge(.973,.089,.007),edge(.973,.266,.017),edge(.968,.289,.006)],j%4?0x782439:0xfb7365,0x6b2134,0,4);
  }
  // Iron shoes, flexing wire arms and hands with separately bent fingers.
  for(const side of [-1,1]){
    const n=side<0?3:4;
    d.on(n);
    d.loft([[.007,.346,.444],[.094,.368,.455],[.184,.332,.406],[.254,.261,.302,0,-.068],
      [.413,.277,.244,0,-.121]],iron,ironShadow,1.1,15);
    d.loft([[.021,.357,.46],[.076,.38,.483],[.092,.37,.46]],0x322638,deep,.7,16);
    d.patch([[-.25,.17,.304],[-.146,.226,.252],[.092,.203,.299],[-.128,.161,.359]],glass);
    const arm=side<0?5:8;
    for(const index of [arm,arm+1]){
      d.on(index);d.loft([[-.036,.029],[.037,.055],[.97,.052],[1.05,.044]],0x776876,0x453544,.96,9);
      d.egg(0,.984,0,.074,.067,.074,0x897181,ironShadow,.81,8);
    }
    d.on(arm+2);
    for(let i=0;i<4;i++){
      const x=side*(i-.96)*.099,len=[.419,.49,.46,.355][i];
      d.tube([[0,.01,0,.038],[x,.235,.004,.034],[x*1.47,.261+len*.55,.072,.032],
        [x*1.52,.21+len,.016,.033],[x*1.417,.198+len,-.088,.024]],glass,iron,.81,7);
    }
    d.tube([[0,.03,0,.041],[-side*.24,.226,.067,.044],[-side*.29,.38,.061,.04],[-side*.262,.425,-.089,.028]],glass,iron,.82);
    // Eye, sliding upper lid, pupil. The lid has a separate pivot.
    const k=side<0?11:14;
    d.on(k);d.egg(0,0,0,.397,.389,.143,0xfbf0df,0xc7a7a3,1.02,20,10);
    d.on(k+1);d.egg(0,-.017,.149,.064,.079,.028,Black,Black,.48,10,6);
    d.on(k+2);
    d.loft([[-.018,.397,.179],[.101,.397,.169],[.232,.349,.126],[.334,.23,.083],[.392,.073,.037]],0x6a5260,0x433144,.91,20);
    d.tube([[-.413,-.016,.008,.006],[-.343,-.022,.122,.023],[.017,-.022,.193,.025],[.351,-.013,.123,.021],[.419,-.026,.02,.003]],Black,Black,0);
    d.tube([[-.416,.177,.016,.008],[-.293,.297,.114,.046],[.068,.35,.102,.067],[.362,.254,.056,.035],[.423,.123,.045,.009]],Black,Black,.28);
  }
  for(let j=0;j<2;j++){
    d.on(17+j);
    const m=j?-1:1;
    const points=[[1.108,2.72,.566],[.894,2.45,.79],[1.023,2.208,.707],[.739,2.072,.94],[.875,1.807,.904],[.515,1.55,1.098]];
    d.tube(points.map(([x,y,z],i)=>[m*x,y-j*.508,z+.155,i===5?.002:.016]),0xe5d2ca,0xceb6c4,.64,6);
    d.tube([[.738*m,2.073-j*.508,1.107,.014],[.588*m,2.27-j*.508,1.173,.008],[.4*m,2.258-j*.508,1.196,.001]],0xe5d2ca,0xe5d2ca,0);
  }
  return d.bake();
}


function smooth(u){u=move01(u);return u*u*(3-2*u)}
function shopPose(g,e,t){
  const r=g.rack;
  const age=t-(e.since||0),swing=e.state==="change",end=g.phase==="won";
  const idle=e.state==="wait";
  const coin=swing&&e.stage===2;
  const hide=coin?smooth((age-.48)/.54)*(1-smooth((age-3.29)/.62)):0;
  const open=e.state==="warning"?smooth((RULES.warning-e.wind-.28)/.31):
    e.state==="row"?1:e.state==="caught"?1-smooth((t-r.loadedAt)/.55):0;
  const fling=e.state==="row"?smooth((t-r.start-.59)/.26):
    e.state==="caught"?1-smooth((t-r.loadedAt)/.48):0;
  const nervous=coin?smooth((age-1.97)/.16):0;
  const shake=e.wind>0||e.state==="row"&&!r?.loaded?Math.sin(t*28)*.139:0;
  const tip=end?0:fling*.164+shake*.16+.097*e.hit/.11-(swing?.22*Math.max(0,1-age/.51):0);
  const height=end?0:.062*Math.abs(Math.sin(t*5))+Math.max(0,.175*Math.sin(t*8.3))*(idle||swing?1:0);
  const roll=end?0:(swing?.12*Math.sin(12*age)*Math.max(0,1-age):0)+shake+Math.cos(2.4*t)*.018;
  const eye=(coin?.32*hide:0)+(swing?mix([2.51,1.97,1.23][e.stage-1],[2.51,1.97,1.23][e.stage],smooth(age/.94)):[2.51,1.97,1.23][e.stage]);
  return {r,age,hide,open,fling,nervous,tip,height,roll,eye};
}
function actJar(m,g,s,e,x,z,t,yaw,small=1){
  const {r,age,hide,open,fling,nervous,tip,height,roll,eye}=shopPose(g,e,t);
  const demo=g.phase==="choice",lost=g.phase==="won";
  const arrive=demo?g.choice.elapsed:g.time+1;
  const offer=lost?0:(1-smooth((arrive-.45)/.49));
  const shock=fling+nervous;
  const cap=lost?0:.084+.906*open-.044*Math.sin(t*7);
  const gaze=hide*.2*Math.sin(12*t);
  const n=g.hold.limit+9-(demo&&g.choice.elapsed<.48?0:1);
  let left=lost?0:[n,g.hold.limit,0][e.stage];
  const launchOffset=r?t-r.start-.6:0;
  let swept=r&&launchOffset>=0?Math.min(r.data.count,Math.floor(launchOffset/r.interval)+1):0;
  // When a row stretches between him and the player, the chocolates
  // cannot also be in the glass. On a miss they roll all the way back.
  if(r?.guard||r?.missed)swept=r.data.count;
  if(r?.missed)swept=Math.round(swept*(1-smooth((t-r.recall-.451)/.24)));
  if(r?.data.kind==="toffee")left-=swept;
  const count=Math.max(0,left);
  const money=lost?0:Math.max(0,6-(r?.data.kind==="coin"?swept:0));
  m.mesh.visible=true;
  m.pose(0,-1,x,0,z,yaw,0,0,small);
  m.pose(1,0,0,lost&&small<.51?-.28:height,0,0,tip,roll);
  m.pose(2,1,hide*.612,mix(3.227+.844*Math.sin(cap),.421,hide),mix(.80*(Math.cos(cap)-1),1.265,hide),0,mix(-cap,PI*.395,hide),-.077+.076*hide+gaze,1-.22*hide);
  for(const k of [-1,1]){
    if(lost&&small<.51){
      for(let i=3;i<=16;i++)m.off(i);
      break;
    }
    const step=lost?0:Math.max(0,k*Math.sin(t*5.67));
    m.pose(k<0?3:4,0,k*.587,step*.108,.026+step*.17,k*.27,.1*step,k*.014);
    const base=k<0?11:14,a=k<0?5:8;
    m.pose(base,1,k*.414,eye,1.025,0,-.21);
    m.pose(base+1,base,-k*.06+gaze*.59,-.108+.127*e.stage*.48+.061*shock,0);
    m.pose(base+2,base,0,.04+.24*shock+(k>0?.098:0),.017,0,0,k*.14,1,1-.57*shock,1);
    const far=k<0;
    const hand=far?
      [-1.59+offer*.39-fling*.61,1.308+.36*Math.sin(t*3)+offer*.92+fling*.42,1.08+offer*.65-fling*1.52]:
      [.75+.18*hide+fling*1.38,.79-hide*.17+fling*1.35,1.45+.254*hide-fling*1.84];
    const elbow=[k*(1.787+.18*fling),1.475+.17*Math.cos(4.62*t)+.405*offer,far?.236:.813];
    m.limb(a,1,[1.135*k,2.286,0],elbow);
    m.limb(a+1,1,elbow,hand);
    m.pose(a+2,1,...hand,far?-.36:.19,far?.114:-.09,far?-2.46+2.181*offer+fling*.7:1.685-1.25*fling);
  }
  for(let j=0;j<2;j++){
    if(e.stage>j&&!lost)m.pose(17+j,1,0,0,0);
    else m.off(17+j);
  }
  s.shade(x,z,2.83*small,1.69*small);
  s.push(x,height*small,z,yaw,tip,roll,small);
  const offset=demo?Math.min(arrive,1.02):t;
  const drift=offset*1.53+.81*fling;
  for(let i=0;i<count;i++){
    const band=i/(Math.max(1,count-1));
    const a=drift+TAU*band*2.7+.162*Math.sin(i*8.2);
    const y=.948+band*(eye-1.319)+.07*Math.sin(a*1.5+i*.79);
    const x=.81*Math.cos(a),z=.733+.243*Math.sin(a);
    const size=.131+.019*Math.sin(i*11.86);
    s.form("toffee",x,y,z,size,size,size,Paper,.28*Math.sin(a),.45*Math.cos(a),a*.73+i*.924);
  }
  for(let i=0;i<money;i++){
    // Six separate beats of weight before the last throw. The coins
    // lift one at a time, sitting just clear of the eyes and hands.
    const lift=e.stage===2&&e.lifted?smooth(((e.state==="change"?age:6.23)-3.94-.246*i)/.523):0;
    const x=(i-2.5)*.255+.347*Math.sin(lift*PI)*(i%2?1:-1);
    const y=.674+.061*(i%2)+lift*(1.854+.163*Math.cos(2.51*i));
    s.form("coin",x,y,1.066-x*x*.31,.186,.186,.186,Paper,.57+.134*Math.cos(i*3+lift*TAU),.17*Math.cos(i),.28+.229*Math.sin(i*3+lift*3));
  }
  // Short bands spiral in the same direction as the paper.
  if(count>0)for(let j=0;j<3;j++)for(let i=0;i<8;i++){
    const k=drift+j*2.085+i*.165;
    const arm=a=>[Math.cos(a)*.981,1.034+(.29*j+.071*i)*(eye-1.04),.798+.241*Math.sin(a)];
    const a=arm(k),b=arm(k+.168);b[1]+=.071*(eye-1.04);
    s.rod(...a,...b,.006+.031*Math.sin((i+1)*PI/9),Steam,"_peg");
  }
  if(offer>.41&&!lost)s.form("toffee",-1.098,2.825,1.702,.20,.20,.20,Paper,0,.21,.18);
  s.pop();
}
function fallingSweets(g,s,t){
  const r=g.rack;
  if(!r||g.phase==="lost")return;
  const p=g.p,e=g.enemies[0];if(!e)return;
  const data=r.data, coin=data.kind==="coin";
  const freeze=g.slow>0&&g.cine?.kind==="catch";
  // Front of the row reaches the hand first. The remaining sweets
  // compress to fit the palm-to-lid line during the last-moment stop.
  const returning=r.missed||r.returned;
  const bounce=returning?move01((t-(r.recall??r.sentAt))/.708):0;
  if(bounce===1)return;
  const start=r.guard&&r.firstPull!=null?r.firstPull:r.first;
  const ux=e.ax,uz=e.az,nearX=p.x-ux*.741,nearZ=p.z-uz*.741;
  for(let i=r.seen;i<data.count;i++){
    let x,y,z,progress;
    if(freeze||r.guard){
      const gap=data.count>8?1/data.count:1/(data.count-.2);
      const pull=freeze?0:Math.max(0,(t-start)/r.interval);
      const u=clamp((i-pull)*gap,0,1);
      progress=1-u;
      x=mix(nearX,e.x+ux*.681,u);
      z=mix(nearZ,e.z+uz*.681,u);y=mix(1.746,3.008,u);
    }else{
      progress=(t-r.start-.6-i*r.interval)/r.flight;
      if(progress<0&&!returning)continue;
      progress=clamp(progress,0,1);
      x=mix(r.fromX+ux*.86,r.x-ux*.82,progress);
      z=mix(r.fromZ+uz*.86,r.z-uz*.82,progress);
      y=mix(3.24,1.746,progress)+.279*Math.sin(progress*PI);
    }
    if(r.missed){
      const q=(i-.5*data.count)*.264;
      x=mix(r.x+uz*q,r.fromX,bounce);z=mix(r.z-ux*q,r.fromZ,bounce);
      y=.1+(1-bounce)**4*1.71+Math.sin(bounce*PI*2)**2*.416+bounce**4;
    }else if(r.returned){
      x+=bounce*2*(i-r.seen-1.5);y+=Math.sin(PI*bounce)*1.8-bounce*1.23;z-=bounce*3.68;
    }
    const scale=(coin?.263:data.count>8?Math.min(.13,1.91/data.count):.163)*(returning?1-bounce:1);
    s.form(data.kind,x,y,z,scale,scale,scale,Paper,coin?.381+.139*Math.sin(4*t+i):.19,.11*Math.sin(i*1.06),.45*Math.sin(i*2+t*10));
    s.shade(x,z,.378,.201);
  }
}


"use strict";
// Seven metres of shirt and clay. All dimensions in metres. Local +Z faces
// Aman. Every cue can be sampled in isolation, with a paused visual clock.
const Laugher=(()=>{
  const cloth=0x555d58, shade=0x2d3332, seam=0x202723, crease=0x1b2123, fold=0x5c6965;
  const earth=0xa35a35, burnt=0x5c3325, dark=0x3b231b, edge=0xd6854e;
  const trousers=0x343339,purple=0x22222a,denim=0x171820,trim=0x434348;
  const hipR=1.47,hipD=.91,hinge=.658,lip=.623;
  const durations={idle:1.4,laugh:1.4,back:.42,look:.8,fold:.77,wind:.9,dash:.167,slam:.30,hop:.30,vanish:.9,rise:.20,turn:.70,spin:.47};
  const ease=x=>{x=move01(x);return x*x*(3-2*x)};
  const step=(a,b,x)=>ease((x-a)/(b-a));
  const wave=(p,a,b,c)=>step(a,b,p)*(1-step(b,c,p));
  const sin=Math.sin,cos=Math.cos,sleeveBones=[5,6,14,15];
  // A cloth section has an uneven profile. Each tapered ink fold follows
  // the volume, including around the far side when the camera comes round.
  function weave(d,rows,light,shadow,pen,n=20,amount=.045){
    function ring(y,i,a,out){
      const [h,w,r=w,x=0,z=0,slant=0]=rows[i];
      const rip=1+amount*(.53*sin(5*a+.54*i)+.42*cos(7*a-.34*i)+.17*sin(3*a-.19*i));
      return [x+(w*rip+out)*sin(a),y+slant*sin(a),z+(r*rip+out)*cos(a)];
    }
    const curves=[],heights=[];
    for(let i=0;i<rows.length;i++){
      const point=(q,k,count)=>{
        q=clamp(q,0,rows.length-1);
        return ring(rows[q][0],q,k*TAU/count,0);
      };
      curves.push((k,n)=>point(i,k,n));
      heights.push(rows[i][0]);
      if(i===rows.length-1||rows[i+1][0]-rows[i][0]<.064)continue;
      const h=j=>rows[clamp(j,0,rows.length-1)][0];
      heights.push(.5*(h(i)+h(i+1))+.049*(h(i)+h(i+1)-h(i-1)-h(i+2)));
      curves.push((k,n)=>{
        const a=point(i-1,k,n),b=point(i,k,n),c=point(i+1,k,n),f=point(i+2,k,n);
        return [0,1,2].map(j=>.5*(b[j]+c[j])+.049*(b[j]+c[j]-a[j]-f[j]));
      });
    }
    // Each painted crease follows the exact triangles on the sleeve,
    // including the extra smooth shoulder rows. This keeps a crease
    // from becoming a separate spike when the camera passes the seam.
    const size=n+4;
    const grid=curves.map(row=>Array.from({length:size},(_,k)=>row(k,size)));
    d.rings(grid.map(row=>k=>row[k]),light,shadow,pen,size);
    function at(a,y,out=.007){
      y=clamp(y,heights[0],heights[heights.length-1]);
      let j=1;
      while(j<heights.length-1&&heights[j]<y)j++;
      const lo=heights[j-1],hi=heights[j],u=(y-lo)/(hi-lo);
      const arc=a*size/TAU,k=Math.floor(arc),w=arc-k;
      const x=(k%size+size)%size,z=(x+1)%size;
      const A=grid[j-1][x],B=grid[j][x],C=grid[j-1][z],D=grid[j][z];
      const triple=i=>u+w>1?(1-w)*B[i]+(1-u)*C[i]+(u+w-1)*D[i]:(1-u-w)*A[i]+w*C[i]+u*B[i];
      return [triple(0)+out*sin(a),triple(1),triple(2)+out*cos(a)];
    }
    at.fold=(a,h,b,k,width,curve,c,trim=0)=>{
      const dx=b-a,dy=k-h,ratio=Math.max(.1,(rows[rows.length-1][0]-rows[0][0])*.75);
      const len=Math.hypot(dx,dy/ratio)||1;
      const side=-dy/ratio/len,along=dx*ratio/len;
      const point=(t,r,o)=>at(a+dx*t+side*r,h+dy*t+along*r,o);
      const stroke=(i,s,o)=>{
        const t=i/9,w=Math.max(0,sin(t*PI));
        return point(t,curve*w+width*s*w*(1.35-.7*t),o);
      };
      for(let j=0;j<9;j++){
        const div=Math.abs(width)>.17?2:1;
        for(let i=0;i<div;i++)d.patch([stroke(j,i/div,.016),stroke(j+1,i/div,.016),
          stroke(j+1,(i+1)/div,.016),stroke(j,(i+1)/div,.016)],c);
        if(trim)d.patch([stroke(j,0,.012),stroke(j+1,0,.012),stroke(j+1,-.16,.012),stroke(j,-.16,.012)],trim);
      }
    };
    return at;
  }
  function shirt(d){
    d.on(1);
    // An empty shirt hangs from the rim and both shoulders. Broad planes
    // sweep to a low placket. No raised pectorals, belt or tucked waist.
    const body=weave(d,[[-.386,1.483,.77],[-.201,1.46,.791],[.19,1.371,.758],
      [.554,1.385,.789],[1.092,1.427,.758,.016,-.012,.008],
      [1.466,1.59,.692],[1.706,1.718,.607,0,0,.061],
      [1.894,1.478,.511],[2.076,.98,.416],[2.18,.513,.401]],cloth,shade,.84,32,.019);
    body.fold(-1.336,1.826,-.035,.625,.187,-.126,0x363f3b);
    body.fold(-1.304,1.406,-.205,.052,.17,-.241,0x333a37);
    body.fold(.012,.203,1.05,1.855,.199,.148,0x323b39);
    body.fold(.323,-.114,1.311,1.511,.17,.135,0x363f3b);
    // Keep the back a single quiet plane across all four coats. Both
    // creases pull outwards from the yoke, ending above the waist.
    for(const s of [-1,1])body.fold(PI+s*.61,1.635,PI+s*1.18,.972,s*.101,s*.058,0x313938);
    for(const [a,h,b,k,w,c] of [[-1.22,1.02,-.17,.24,.11,-.10],[1.20,1.24,.17,.40,.11,.10],[1.24,.62,.19,.05,.12,.08],[-1.16,.42,-.21,-.12,.10,-.06]])body.fold(a,h,b,k,w,c,crease);
    // The empty neck and the collar have distinct edges, even under the rim.
    d.loft([[1.69,.685,.551],[1.995,.712,.583],[2.116,.588,.458]],shade,seam,1.01,24);
    const neck=[[.597,.01,.847],[.978,.289,.822],[1.35,.541,.756],[1.727,.67,.664],[1.954,.614,.48]];
    for(let i=1;i<neck.length;i++){
      const [a,r,u]=neck[i-1],[b,q,v]=neck[i];
      d.patch([[-r,a,u],[r,a,u],[q,b,v],[-q,b,v]],0x12151a);
    }
    for(const s of [-1,1]){
      const p=(x,y,z)=>[s*x,y,z];
      const a=p(.537,2.131,.36),b=p(.897,1.984,.525),c=p(1.119,1.202,.729);
      const j=p(.728,1.421,.87),k=p(.62,1.312,.855);
      d.patch([a,b,j],0x434d48);
      d.patch([b,c,j],s<0?0x5b6963:0x3b4845);
      d.patch([a,j,k],seam);
      d.patch([j,c,p(.85,1.062,.791),p(.493,1.237,.876)],0x222b2b);
      d.patch([k,p(.849,1.144,.781),p(.025,.602,.91)],crease);
      d.tube([a.concat(.005),b.concat(.009),c.concat(.022),j.concat(.018),k.concat(.011)],seam,seam,0,5);
      d.tube([p(.044,.574,.935).concat(.003),p(.445,1.062,.905).concat(.011),k.concat(.014),a.concat(.008)],0x10171a,0x10171a,0,4);
      d.patch([p(.717,1.924,.53),p(.897,1.978,.549),p(1.017,1.627,.645)],fold);
      const seamPts=[];
      for(let q=0;q<=7;q++)seamPts.push(body(s*(1.55+q*.22),1.681-.17*sin(PI*q/8),.015).concat(.012));
      d.tube(seamPts,seam,seam,0,4);
    }
    for(const a of [-.067,.077]){
      const run=[];for(let i=0;i<=9;i++)run.push(body(a,.623-.094*i,.018).concat(.011));
      d.tube(run,crease,crease,0,4);
    }
    for(const h of [.557,.059,-.204]){
      const [x,y,z]=body(.011,h,.028);
      d.egg(x,y,z,.046,.045,.025,0x44352b,0x261d19,.51,10,5);
      d.egg(x-.012,y+.012,z+.024,.012,.009,.005,0xa68161,0xa68161,0,6,4);
    }
    // One star shaped crumple for every third floor, where a heavy blow landed.
    const star=(a,y,r,c)=>{const n=7;for(let i=0;i<n;i++){const q=i*TAU/n+a,l=r*(.62+.38*((i*3)%n)/n),w=.17;
      d.patch([body(a+.10*r*sin(q-w*4),y+.13*r*cos(q-w*4),.02),body(a+l*.62*sin(q),y+l*cos(q),.022),body(a+.10*r*sin(q+w*4),y+.13*r*cos(q+w*4),.02)],c)}
      d.patch([0,1,2,3,4,5].map(i=>body(a+.10*r*sin(i*TAU/6),y+.15*r*cos(i*TAU/6),.024)),c)};
    for(const [f,l] of [[1,11],[12,23],[24,35],[36,49]])
      [[-.62,.86,.46],[.66,.30,.52],[-.44,.02,.44],[.95,1.12,.50]].forEach(([a,y,r],i)=>{d.span(f+2+i*3,l);star(a,y,r,0x26302e)});
    d.span();
    // Only the tails below the coils lag behind a change of direction.
    d.on(10);
    // Loose hems separate at the last button. Two generous points hang
    // lower than the short side seams, each one creased along the grain.
    const skirt=weave(d,[[-.579,1.66,1.2,.028,.013,-.041],[-.32,1.6,1.04],
      [-.134,1.5,.9],[.06,1.376,.76]],cloth,shade,.86,26,.017);
    skirt.fold(-1.286,-.115,-.28,-.462,.248,-.074,crease);
    skirt.fold(.982,-.092,.104,-.43,.146,-.093,crease);
    for(const s of [-1,1]){
      const p=(x,y,z)=>[x*s*1.06,y,z+.34*Math.min(1,Math.max(0,-y-.15)*2.6)];
      const hem=p(s<0?.472:.427,s<0?-1.122:-1.047,1.192);
      const start=p(.008,-.193,.878),split=p(.005,-.643,1.148);
      const hip=p(1.459,-.305,.674),edge=p(1.244,-.565,1.007);
      const mid=p(.11,-.52,1.117),fold=p(.779,-.464,1.119);
      d.patch([start,hip,fold,mid],cloth);
      d.patch([hip,edge,fold],shade);
      d.patch([start,mid,split],0x242b29);
      d.patch([mid,fold,hem,split],cloth);
      d.patch([fold,edge,hem],shade);
      d.tube([start.concat(.009),split.concat(.014),hem.concat(.016),edge.concat(.01)],seam,seam,0,4);
      d.patch([p(.055,-.53,1.134),p(.441,-.899,1.164),p(.297,-.55,1.098)],0x333a38);
    }
  }
  function sleeves(d){
    for(const s of [-1,1]){
      d.on(s<0?5:14);
      const seamStart=d.points.length;
      // Long, sloped shoulder line and a loose sleeve. Let the fabric
      // gather once at the elbow then fall over the narrower finished cuff.
      const upper=weave(d,[[-.109,.484,.479],[.013,.742,.744,.004,0,.046*s],
        [.162,.805,.792,-s*.047],[.42,.821,.78,-s*.083],[.696,.719,.748,-s*.157],
        [.961,.608,.638,-s*.231],[1.039,.476,.534,-s*.177],[1.126,.289,.318,-s*.097],[1.146,.071,.127]],
        cloth,shade,.879,22,.024);
      upper.fold(s*.883,1.039,-s*.191,.027,.226*s,-.211*s,0x333c38);
      upper.fold(-s*.128,1.038,-s*.572,.126,-.19*s,.206*s,0x323a36);
      upper.fold(3.626,.912,2.136,.101,.209,-.086,crease);
      for(const [a,h,b,k,w,c] of [[-.55,.98,-.95,.30,.10,.07],[.05,1.0,.22,.38,.11,.06],[.62,.99,1.02,.22,.10,-.07]])upper.fold(a,h,b,k,w,c,crease);
      // Compression along the inside seam gives the binding space.
      // The exposed side keeps the full width and long hanging folds.
      if(s<0)for(let i=seamStart;i<d.points.length;i+=3){
        const x=d.points[i],h=d.points[i+1];
        if(x>0)d.points[i]=x*(1-.417*step(.166,.56,h));
      }
      d.on(s<0?6:15);
      const lower=weave(d,[[.052,.471,.506],[.213,.57,.579],[.342,.675,.638],
        [.408,.843,.772,.004,0,-.064],[.537,.777,.753],
        [.721,.834,.817,0,.039,.057],[.923,.748,.736],
        [1.057,.647,.607],[1.14,.395,.36],[1.17,.149,.137]],cloth,shade,.972,22,.025);
      for(const [a,h,b,k,w,c] of [[-.75,.10,-.42,.92,.12,.07],[-.05,.09,.28,.70,.13,.06],[.55,.10,.98,.88,.11,-.07]])lower.fold(a,h,b,k,w,c,crease);
      lower.fold(2.458,.875,4.549,.312,.213,-.152,crease);
      d.loft([[-.083,.507],[.016,.574,.569,0,0,-.023],[.2,.5,.5]],0x424c49,shade,.86,22);
      d.loft([[-.046,.532],[-.024,.569],[.001,.568]],seam,seam,.1,22);
      d.patch([[-.056,.081,.566],[-.204,.314,.541],[-.437,.184,.394]],crease);
    }
  }
  function legs(d){
    d.on(16);
    d.loft([[-.49,.737,.512],[ -.305,1.081,.644],[-.098,1.319,.701],
      [.164,1.368,.692],[.29,1.244,.622]],trousers,purple,1.08,24);
    for(const s of [-1,1]){
      const id=s<0?17:19;
      d.on(id);
      const top=weave(d,[[-.152,.366,.429],[-.031,.579,.593],[.139,.612,.645],
        [.392,.643,.619],[.62,.653,.63],[.771,.586,.592],[.95,.514,.465],[1.13,.276,.317]],
        trousers,purple,1.13,21,.06);
      top.fold(-.78,.922,.16,.067,.068,-.061,0x16161d);
      top.fold(.55,.93,-.12,.20,.085,.06,0x16161d);top.fold(-.1,.97,-.75,.42,.075,-.05,0x16161d);
      d.on(id+1);
      const shin=weave(d,[[-.076,.431,.43,0,-.056],[.026,.537,.528,0,-.054],[.117,.642,.613,0,.016,.041*s],
        [.177,.531,.527],[.247,.581,.556,.016,0,-.058*s],[.318,.529,.524],
        [.543,.568,.568],[.821,.591,.56],[.944,.601,.599],[1.069,.531,.586],[1.172,.351,.376]],
        trousers,purple,1.07,19,.078);
      shin.fold(.054,.974,.727,.15,.052,-.046,0x16161d);
      shin.fold(-.62,.10,.08,.60,.10,.06,0x16161d);shin.fold(.45,.08,-.30,.42,.09,-.06,0x16161d);shin.fold(-.7,.98,.02,.72,.09,.05,0x16161d);
      const seamPts=[];
      for(let i=0;i<=11;i++)seamPts.push(shin(1.279*s,.099+.077*i,.011).concat(.009));
      d.tube(seamPts,denim,denim,0,4);
    }
  }
  function fired(d,profile,c,s,pen,n=30,cy=0,cz=0){
    d.loft(profile.map(([y,r])=>[cy+y,r,r,0,cz]),c,s,pen,n);
    const at=(a,y,out=.009)=>{
      let j=1;
      while(j<profile.length-1&&profile[j][0]<y)j++;
      const [p,r]=profile[j-1],[q,t]=profile[j],u=mix(r,t,(y-p)/(q-p))+out;
      return [u*sin(a),y+cy,cz+u*cos(a)];
    };
    at.arc=(a,b,y,width,colour,out=.011,k=12,slip=0)=>{
      const pts=[];
      for(let i=0;i<=k;i++){
        const t=i/k;
        pts.push(at(mix(a,b,t),y+t*slip,out).concat(width*(i===0||i===k?.16:1)));
      }
      d.tube(pts,colour,colour,0,4);
    };
    return at;
  }
  // A turned clay vessel, not a face. The opening, the lip's thickness
  // and the two screws on each brass hinge are visible from either side.
  function head(d){
    d.on(2);
    const pot=fired(d,[[-.712,.296],[-.696,.41],[-.637,.534],[-.523,.661],
      [-.398,.749],[-.225,.806],[-.041,.828],[.123,.798],[.319,.731],
      [.481,.622],[.527,.608],[.549,.653],[.598,.667],[.613,.651]],earth,burnt,1,36);
    d.loft([[.578,.651],[.614,.68],[.625,.672]],0x984a2c,0x582d22,.45,36);
    d.loft([[.625,.62],[.631,.604]],dark,0x261615,.24,36);
    d.loft([[.632,.565],[.635,.56]],0x171416,0x151823,0,36);
    for(const s of [-1,1]){
      const x=s*.18;
      d.tube([[x-.07,.65,-.635,.026],[x+.07,.65,-.635,.026]],0x82624e,0x443c39,.55,10);
      d.patch([[x-.058,.489,-.602],[x+.058,.489,-.602],[x+.064,.624,-.64],[x-.064,.624,-.64]],0x775843);
    }
    for(let n=0;n<10;n++){
      const q=n*2.4+.4,L=.30+.055*n,run=[],o=[.18,.02];
      for(let k=0;k<=5;k++){const t=k/5,z=(k%2?1:-1)*.045*(k>0&&k<5?1:0);
        run.push(pot(o[0]+(cos(q)*L*t-sin(q)*z)/.8,clamp(o[1]+sin(q)*L*t+cos(q)*z,-.6,.5),.012).concat(.020*(1-t)+.004))}
      d.span(2+n,99);d.tube(run,0x2c1712,0x2c1712,0,4);
      const e=run[3];d.tube([e.slice(0,3).concat(.011),pot(o[0]+(cos(q+.6)*L*.95)/.8,clamp(o[1]+sin(q+.6)*L*.95,-.6,.5),.012).concat(.003)],0x2c1712,0x2c1712,0,4);
    }
    d.span();
    d.on(3);
    fired(d,[[.012,.669],[.021,.695],[.106,.699],[.118,.681]],
      0x975336,0x633222,.82,36,0,hinge);
    d.loft([[.119,.625,.625,0,hinge],[.121,.618,.618,0,hinge]],0x8e4f34,0x4b3024,.22,36);
    d.loft([[.003,.644,.644,0,hinge],[.017,.661,.661,0,hinge]],0x71381f,dark,.28,36);
    d.loft([[-.001,.595,.595,0,hinge],[.002,.599,.599,0,hinge]],0x8a4b30,0x75412d,.17,36);
    for(const s of [-1,1]){
      const x=s*.18;
      d.patch([[x-.056,-.009,-.008],[x+.056,-.009,-.008],[x+.062,-.009,.111],[x-.062,-.009,.111]],0x896348);
      for(const q of [-1,1])
        d.egg(x+.029*q,-.011,.062,.012,.011,.012,0xdbc8a5,0x483b32,.33,7,4);
    }
    d.on(4);
    d.loft([[.637,.596],[.64,.607]],Steam,Steam,.19,40);
  }
  function gauntlet(d){
    d.on(7);
    fired(d,[[-.782,.394],[-.757,.485],[-.664,.582],[-.531,.661],
      [-.36,.703],[-.163,.72],[.053,.688],[.256,.607],[.404,.503],[.496,.411],
      [.522,.402],[.546,.445],[.597,.451],[.622,.399],[.711,.38]],earth,burnt,1.01,30);
    d.loft([[-.792,.379],[-.782,.416],[-.756,.463]],0x854329,0x49251d,.47,30);
    d.loft([[.587,.439],[.598,.454],[.631,.44],[.637,.404]],0x593122,dark,.44,24);
  }
  // Where the cloth returns, start with its cuff, then pull the full
  // silhouette out of the small vessel. The radii increase towards the pot.
  function stream(d){
    d.on(21);
    const flow=weave(d,[[0,.092,.088,0,0],[.3,.121,.094,-.083,.08],[.77,.181,.17,-.241,.018],
      [1.207,.233,.204,-.517,.084],[1.635,.302,.263,-.863,.06],
      [1.928,.364,.306,-1.028,-.134],[2.32,.37,.348,-1.094,-.39],
      [2.794,.422,.399,-.881,-.55],[3.28,.463,.509,-.662,-.55],[3.81,.634,.574,-.655,-.366],
      [4.256,.812,.73,-.94,-.231],[4.77,.909,.879,-1.462,.125],
      [5.01,.891,.895,-2.02,.18],[5.14,.807,.758,-2.297,.26]],cloth,shade,1.02,24,.112);
    for(let i=0;i<8;i++){
      const h=.34+.32*(i%3);
      flow.fold(i*.779,h,1.53+i*.779,h+1.54,.28,.266,crease,fold);
      flow.fold(.632+i*.779,1.59+h,i*.779-.724,h+3.57,.43,-.387,seam);
    }
  }
  function shoes(d){
    for(const s of [-1,1]){
      d.on(s<0?8:9);
      // Two empty, scuffed canvas shoes. A rear cuff taller than the vamp
      // and a recessed black well make the missing legs easy to see.
      d.loft([[.012,.309,.631,0,.104],[.038,.348,.687,0,.129],
        [.132,.352,.694,0,.127,0,.027],[.169,.324,.672,0,.141,0,.023]],
        0x817772,0x453e42,1.15,22);
      d.loft([[.053,.354,.694,0,.136,0,.011],[.08,.358,.694,0,.136,0,.016]],dark,Black,.16,22);
      d.loft([[.15,.344,.672,0,.123,0,.022],[.213,.317,.636,0,.102],
        [.282,.314,.55,0,.031,0,-.051],[.35,.303,.376,0,-.07,0,-.044],
        [.421,.289,.298,0,-.132,.014,-.026],[.493,.288,.281,0,-.134,.021,-.04]],
        0x56505a,0x302e38,1.09,21);
      d.loft([[.479,.298,.297,0,-.139,.022,-.04],[.505,.292,.297,0,-.139,.022,-.04]],
        0x6a6060,0x322e36,.54,20);
      d.loft([[.511,.246,.248,0,-.135,.024,-.041],[.517,.233,.243,0,-.135,.024,-.041]],Black,Black,.31,19);
      d.egg(0,.207,.537,.28,.12,.281,0x77696a,0x474147,.52,23,11);
      // The tongue runs up under the eyelets. These shoes sit right
      // behind Aman's heel in the opening, at almost road height.
      d.loft([[.206,.226,.318,0,.288],[.265,.238,.278,0,.337],
        [.316,.214,.223,0,.39],[.349,.21,.164,0,.393],
        [.397,.204,.125,0,.278],[.434,.182,.073,0,.219],
        [.444,.164,.063,0,.198]],0x51474c,0x35303a,.61,24);
      for(const a of [-1,1]){
        d.tube([[.145*a,.425,.169,.041],[.154*a,.398,.251,.056],
          [.151*a,.354,.397,.056],[.139*a,.299,.562,.046]],0x695961,0x443b44,.42,10,.72);
      }
      for(let i=0;i<4;i++){
        const y=.425-i*.031,z=.224+i*.105;
        for(const a of [-1,1]){
          d.egg(a*.149,y,z,.025,.017,.025,0x292223,0x1b1c22,.14,10,6);
          if(i<3)d.tube([[a*.149,y,z,.012],[.055*a,y+.018,z+.03,.013],[-.085*a,y+.004,z+.072,.013],[-.149*a,y-.031,z+.105,.01]],0xc9b19c,0x947e71,.27,6);
        }
      }
      d.tube([[s*.241,.194,.503,.01],[s*.321,.204,.309,.013],[s*.319,.245,.134,.005]],0x81716a,0x38333c,0,5);
      for(let i=0;i<14;i++){
        const a=(i-7)*.214;
        d.tube([[.355*sin(a),.113+.024*cos(a),.13+.702*cos(a),.004],
          [.355*sin(a+.141),.113+.024*cos(a+.141),.13+.702*cos(a+.141),.004]],0x463539,0x463539,0,4);
      }
    }
  }
  function cups(d){
    for(let i=0;i<3;i++){
      d.on(11+i);
      const at=fired(d,[[.013,.299],[.063,.33],[.121,.31],[.22,.395],
        [.382,.421],[.486,.384],[.606,.269],[.631,.174]],earth,burnt,1.05,20);
      d.loft([[.011,.338],[.036,.359],[.083,.346]],0xb45530,dark,.63,18);
      d.loft([[.604,.214],[.631,.24],[.657,.224]],dark,burnt,.72,18);
      d.loft([[.65,.172],[.665,.162]],burnt,0x733921,.23,18);
      for(const s of [-1,1]){
        d.tube([[s*.296,.093,0,.032],[s*.404,.084,.005,.035],
          [s*.463,.155,.009,.032],[s*.393,.24,0,.03]],earth,dark,.48,7);
      }
      at.arc(-1.82,1.85,.179,.021,edge,.01,13);
      at.arc(-1.09,-.379,.434,.024,edge);
      at.arc(-1.45,1.521,.529,.013,dark);
    }
  }
  // Keep the real edge and silhouette, transfer the key light from just
  // one egg and eight cylinders. Local occlusion stays put as a limb turns.
  function broadFolds(geo){
    const {normal,position,joint}=geo.attributes;
    const field=new Float32Array(position.count*4),n=V3(),detail=V3();
    for(let i=0;i<position.count;i++){
      const j=joint.getX(i),x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      detail.fromBufferAttribute(normal,i);
      let shadow=0;
      if(j===1||j===10){
        const h=j===1?y:y-.202;
        n.set(x/2.55,(h-.72)/3.26,z/.81);
        const under=step(1.58,2.08,h)*(1-step(.42,.932,Math.abs(x)));
        const seam=step(1.156,1.453,Math.abs(x))*step(-.1,.27,h)*(1-step(1.03,1.48,h));
        shadow=Math.max(under,seam*.83);
      }else if(j===5||j===6||j===14||j===15){
        const s=j<14?-1:1,upper=j===5||j===14;
        n.set(x+(upper?.155*y*s:0),0,z);
        shadow=step(.18,.49,-s*x)*(upper?.87:.574);
        if(!upper)shadow=Math.max(shadow,step(.74,1.08,y)*.664);
      }else if(j>=17&&j<=20){
        n.set(x,0,z);
        shadow=step(.053,.519,x*(j<19?1:-1))*.754;
        if(j===17||j===19)shadow=Math.max(shadow,.87*step(.592,.973,y));
      }else if(j===16){
        n.set(x*.5,0,z);shadow=.78;
      }else {n.copy(detail);shadow=-1}
      if(n.lengthSq()<.000001)n.copy(detail);
      if(n.lengthSq()<.000001)n.set(0,0,1);
      n.normalize().multiplyScalar(.97).addScaledVector(detail,.03).normalize();
      field[4*i]=n.x;field[4*i+1]=n.y;field[4*i+2]=n.z;field[4*i+3]=shadow;
    }
    geo.setAttribute('drape',new THREE.Float32BufferAttribute(field,4));
    return geo;
  }
  const KINDS=[
    {ids:[2,3,4,7],hinge,lip,jaw:9,top:.118,chin:0,open:0,up:0,fore:0,dye:[1,1,1],leg:[1,1,1]},
    {ids:[22,23,24,25],mark:.28,hinge:.98,lip:.42,jaw:2.0,tall:.93,shoe:[.62,.62,.62],top:.62,chin:-.42,open:.14,up:.10,fore:.06,dye:[1.51,1.30,1.19],leg:[1.15,1.0,.85]},
    {ids:[26,27,28,29],mark:.26,hinge:.98,lip:.40,jaw:2.0,weave:1,top:.70,chin:-.42,open:.14,up:.22,fore:.06,dye:[1.15,.88,1.22],leg:[1.13,1.35,1.4]},
    {ids:[30,31,32,33],mark:.60,hinge:0,lip:.42,jaw:9,flip:true,tall:1.09,weave:2,shoe:[.36,.38,.46],top:1.12,chin:-.60,open:-.30,up:.40,fore:-.02,dye:[1.38,1.35,1.53],leg:[.8,.96,1.12]}];
  const lift=(rows,dy,cz=0)=>rows.map(([y,r])=>[y+dy,r,r,0,cz]);
  function stripe(d,at,a,b,y0,y1,c,k=6){
    for(let i=0;i<k;i++){const p=y0+(y1-y0)*i/k,q=y0+(y1-y0)*(i+1)/k;d.patch([at(a,p,.012),at(b,p,.012),at(b,q,.012),at(a,q,.012)],c)}
  }
  function cooker(d){
    const S=0xa9b2b6,T=0x56626a,B=0x555d68,N=0x1b2026,W=0xe6ebea,L=0x7c878d,E=0x94a5b1;
    d.on(22);
    const at=fired(d,[[-.62,.66],[-.59,.79],[-.50,.89],[-.36,.93],[.18,.94],[.23,1.02],[.33,1.04],[.41,1.02]],S,T,1,36);
    stripe(d,at,-.78,-.60,-.42,.16,W);stripe(d,at,-.53,-.48,-.42,.16,W);stripe(d,at,.62,.88,-.42,.16,L);
    const dent=(a,y,r,lean)=>{const w=(q,k)=>at(a+(r*1.5*k*cos(q)*cos(lean)-r*.8*k*sin(q)*sin(lean))/.93,clamp(y+r*1.5*k*cos(q)*sin(lean)+r*.8*k*sin(q)*cos(lean),-.57,.40),.016);
      const moon=(q0,q1,thick,c)=>{for(let i=0;i<8;i++){const f=i/8,g=(i+1)/8,e=q=>1-thick*sin(q*PI);d.patch([w(mix(q0,q1,f),1),w(mix(q0,q1,g),1),w(mix(q0,q1,g),e(g)),w(mix(q0,q1,f),e(f))],c)}};
      moon(.1,PI-.1,.85,0x46535b);moon(PI+.25,TAU-.25,.24,0xe9eeec)};
    [[.10,-.12,.20,.2],[-.40,-.30,.15,-.5],[.46,.03,.14,.7],[-.14,.10,.12,-.2],[1.0,-.2,.19,.1],[.36,-.38,.14,-.3],[-.92,-.05,.18,.4],[-.02,-.42,.12,.1],[-.36,-.02,.13,.8],[.72,-.36,.15,.3],[-.70,-.40,.14,0],[.20,.13,.10,-.4]]
      .forEach(([a,y,r,l],n)=>{d.span(12+n,99);dent(a,y,r,l)});d.span();
        d.tube([[.90,.20,0,.13],[1.20,.22,0,.16],[1.85,.19,0,.16],[2.12,.13,0,.12]],B,N,1,9,.8);
    d.tube([[1.10,.345,.02,.022],[1.95,.30,.02,.022]],E,E,0,5);
    d.tube([[-.90,.10,0,.10],[-1.20,.18,0,.13],[-1.32,.27,0,.10]],B,N,1,8,.8);
    d.loft([[.40,.97],[.415,.93]],0x3b454c,0x1c2227,0,36);
    d.on(23);
    const z=.98;
    d.loft(lift([[0,1.03],[.06,1.05],[.11,.98],[.18,.78],[.24,.45],[.27,.15]],0,z),0xb7bfc2,0x5d6970,1,36);
    d.tube([[.88,.12,z,.11],[1.20,.17,z,.13],[1.82,.14,z,.13],[2.06,.08,z,.10]],B,N,1,9,.8);
    d.tube([[1.10,.285,z+.02,.02],[1.90,.245,z+.02,.02]],E,E,0,5);
    d.on(34);
    d.loft([[0,.09],[.09,.09],[.11,.21],[.29,.22],[.37,.16],[.42,.06]],B,N,1,16);
    d.loft([[.18,.222],[.20,.232],[.24,.232]],E,E,0,16);
    d.on(24);d.loft([[.42,.86],[.425,.88]],Steam,Steam,.19,40);
    d.on(25);
    const f=fired(d,[[-.78,.52],[-.75,.62],[-.66,.68],[.10,.70],[.14,.77],[.26,.77],[.30,.66],[.42,.42],[.71,.36]],S,T,1,30);
    stripe(d,f,-.78,-.55,-.6,.05,W);stripe(d,f,.62,.9,-.6,.05,L);
    d.tube([[.66,.02,0,.08],[.90,.05,0,.10],[1.02,.10,0,.08]],B,N,.9,8);
  }
  function lattu(d){
    const R=0x7b3a48,Q=0x3a1f2c,C=0xcbbd9a,CC=0x7b6d57,H=0xc39a66,HH=0x6f5033,I=0x9aa3a8,J=0x4a545b,O=0x8b6a4b,P=0x4c3627;
    d.on(26);
    d.loft([[-1.02,.02],[-.86,.05],[-.80,.05]],I,J,.8,10);
    d.loft([[-.84,.14],[-.72,.21],[-.5,.36],[-.26,.60],[-.10,.78],[0,.86]],O,P,1,30);
    [[-.25,.66],[-.37,.54],[-.49,.43],[-.61,.33],[-.73,.24]].forEach(([y,r],n)=>{d.span(0,25+n*2);
      d.loft([[y-.05,r-.03],[y-.03,r+.035],[y+.03,r+.055],[y+.055,r+.02]],H,HH,.8,30)});d.span();
    const at=fired(d,[[-.10,.78],[.02,.88],[.12,.94],[.30,1.0],[.39,.99]],R,Q,1,36);
    stripe(d,at,-.8,-.62,-.05,.36,0xc98f97,4);
    d.loft([[.10,.945],[.12,.965],[.18,.975],[.20,.955]],C,CC,.4,36);
    for(let n=0;n<6;n++){
      const L=1+.34*n/1.28,y=-.25-.12*Math.min(n,4),r=.68-.11*Math.min(n,4);
      d.span(n?24+n*2:0,25+n*2);
      d.tube([[r*.93,y,r*.36,.05],[r*.93+.28,y-.26*L,.36,.05],[r*.93+.34,y-.70*L,.40,.045],[r*.93+.22,y-1.05*L,.46,.05],[r*.93+.30,y-1.28*L,.50,.02]],H,HH,.8,7);
    }
    [[.15,.10],[-.5,.22],[.62,.28],[-.2,.30],[.42,.02],[-.75,.06]].forEach(([a,y],n)=>{d.span(25+n*2,99);
      d.patch(Array.from({length:9},(_,i)=>at(a+.115*cos(i*TAU/9)*(i%2?1:.7),clamp(y+.085*sin(i*TAU/9)*(i%3?1:.65),-.09,.37),.022)),0xa98a62)});d.span();
    d.loft([[.385,.95],[.395,.91]],0x2a1a20,0x1a1014,0,36);
    d.on(27);
    const z=.98,rows=[[0,1.0],[.12,.96],[.26,.80],[.36,.56],[.42,.30],[.45,.15],[.56,.13],[.60,.24],[.72,.25],[.78,.14]];
    d.loft(lift(rows,0,z),R,Q,1,36);
    d.loft(lift([[.115,.965],[.13,.975],[.19,.91],[.20,.885]],0,z),C,CC,.4,36);
    d.loft(lift([[.30,.735],[.31,.745],[.35,.62],[.36,.585]],0,z),0x3f6a6d,0x1f3a40,.4,36);
    d.on(28);d.loft([[.405,.88],[.41,.90]],Steam,Steam,.19,40);
    d.on(29);
    d.loft([[-.79,.02],[-.66,.05],[-.62,.05]],I,J,.8,10);
    const f=fired(d,[[-.64,.13],[-.50,.28],[-.36,.44],[-.18,.60],[.02,.69],[.20,.70],[.34,.60],[.44,.42],[.71,.36]],R,Q,1,30);
    d.loft([[-.02,.69],[0,.705],[.07,.715],[.09,.705]],C,CC,.4,30);
    for(const [y,r] of [[-.52,.29],[-.42,.40]])d.loft([[y-.04,r-.03],[y-.02,r+.03],[y+.03,r+.045],[y+.05,r+.02]],H,HH,.6,24);
  }
  const scal=(a,w)=>{const k=Math.pow(Math.abs(Math.cos(4*a)),.7);return [1-.04*(1-k)*w,.2*(1-k)*w]};
  function brolly(d){
    const I=0xb4bcc0,J=0x5a646b,A=0x56616f,B=0x343d49,N=0x171c24,K=0x12161c,M=0xd8cfb9,MM=0x8d8778;
    d.on(30);d.loft([[-.9,.06],[1.2,.06]],I,J,.8,10);
    d.on(31);
    const rows=[[0,1.60],[.07,1.585],[.26,1.50],[.46,1.33],[.64,1.08],[.78,.78],[.86,.46],[.90,.18],[.92,.07]];
    const pt=(i,a,o=0)=>{const [y,r]=rows[i],w=Math.max(0,(r-.55)/1.05),[m,h]=scal(a,w);return [(r*m+o)*sin(a),y+h+o*.5,(r*m+o)*cos(a)]};
    d.rings(rows.map((_,i)=>(j,n)=>pt(i,j*TAU/n)),B,N,1.1,64);
    // eight panels, two tones, so it is read as an umbrella from every side
    for(let q=0;q<8;q+=2)for(let i=0;i<rows.length-1;i++)for(let k=0;k<4;k++){
      const a=(q+k/4)*TAU/8,b=(q+(k+1)/4)*TAU/8;
      d.patch([pt(i,a,.012),pt(i,b,.012),pt(i+1,b,.012),pt(i+1,a,.012)],A);
    }
    for(let k=0;k<64;k++){const a=k*TAU/64,b=(k+1)*TAU/64;d.patch([pt(0,a,.02),pt(0,b,.02),pt(1,b,.02),pt(1,a,.02)],M)}
    for(let q=0;q<8;q++){const run=[];for(let i=0;i<rows.length;i++)run.push(pt(i,q*TAU/8,.016).concat(.016));d.tube(run,K,K,0,4);
      const e=pt(0,q*TAU/8,.02),order=[1,4,7,2,5,0,3,6][q],u=sin(q*TAU/8),w=cos(q*TAU/8);
      d.span(0,36+order);d.egg(e[0],e[1]-.02,e[2],.05,.05,.05,I,J,.5,8,5);
      d.span(37+order,99);d.tube([[e[0],e[1],e[2],.03],[e[0]+u*.20,e[1]+.10,e[2]+w*.20,.03],[e[0]+u*.30,e[1]-.22-.05*(q%3),e[2]+w*.30,.026],[e[0]+u*.26,e[1]-.50-.07*(q%3),e[2]+w*.26,.018]],I,J,.6,6);d.span();}
    [[.4,.30],[2.0,.34],[5.5,.28],[1.2,.36],[4.9,.32]].forEach(([a,w],n)=>{d.span(45+n,99);
      const l=pt(0,a-w/2,.03),m=pt(0,a+w/2,.03),z=pt(0,a,.05);d.patch([l,m,[z[0]*1.03,z[1]-.42-.06*n,z[2]*1.03]],B)});d.span();
    d.loft([[.90,.08],[1.06,.065],[1.24,.02]],I,J,.8,10);
    d.on(32);
    const cup=[[.0,.07],[.05,.36],[.18,.70],[.36,1.0],[.58,1.24],[.80,1.40],[.79,1.37],[.60,1.21],[.38,.97],[.21,.68],[.09,.35],[.05,.05]];
    const qt=(i,a,o=0)=>{const [y,r]=cup[i],w=Math.max(0,(r-.5)/.9),[m,h]=scal(a,w);return [(r*m+o)*sin(a),y-h*.9,(r*m+o)*cos(a)]};
    d.rings(cup.map((_,i)=>(j,n)=>qt(i,j*TAU/n)),0xaee2fc,0xaee2fc,1.1,64);
    for(let q=0;q<8;q++){const run=[];for(let i=0;i<6;i++)run.push(qt(i,q*TAU/8).concat(.040));
      const e=run[5],f=run[4];run.push([e[0]+(e[0]-f[0])*.9,e[1]+(e[1]-f[1])*.7,e[2]+(e[2]-f[2])*.9,.02]);d.tube(run,K,K,0,5)}
    d.loft([[-.9,.055],[.05,.055]],I,J,.8,10);
    d.on(33);
    d.loft([[-.79,.02],[-.60,.04],[-.56,.04]],I,J,.8,10);
    d.loft([[-.58,.10],[-.36,.24],[-.10,.40],[.12,.50],[.28,.46],[.40,.28],[.46,.24],[.71,.32]],B,N,1,30,(i,a)=>1+.09*Math.cos(8*a));
    d.loft([[.02,.495],[.03,.51],[.10,.53],[.12,.515]],I,J,.5,30);
  }
  function moreHeads(d){cooker(d);lattu(d);brolly(d)}

  let geometry;
  function baked(){
    if(!geometry){
      const d=new Drawing();
      d.lives=[];
      shirt(d);sleeves(d);legs(d);stream(d);head(d);gauntlet(d);moreHeads(d);shoes(d);cups(d);
      geometry=broadFolds(d.bake());
    }
    return geometry;
  }

  // Only the cloth vertices are dynamic. Keep a private position stream
  // on each figure while sharing its index, colour, line and normal data.
  const wound=[1,10,14,15,16,17,19];
  function tailored(){
    const source=baked(),geo=new THREE.BufferGeometry();
    geo.setIndex(source.index);
    for(const k in source.attributes)geo.setAttribute(k,k==="position"?
      source.attributes.position.clone().setUsage(THREE.DynamicDrawUsage):source.attributes[k]);
    geo.userData.size=source.userData.size;
    return geo;
  }
  // Porous clay and the spattered soles carry a tiny shared stochastic
  // surface, sampled in local space. Mip levels prevent shimmer at a distance.
  let grain;
  function clayGrain(){
    if(!grain){
      const data=new Uint8Array(128*128*4);
      let seed=938;
      for(let j=0;j<data.length;j+=4){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        data[j]=seed>>>24;data[j+1]=(seed>>>13)&255;data[j+2]=(seed>>>7)&255;data[j+3]=255;
      }
      grain=new THREE.DataTexture(data,128,128);
      grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
      // The compact Three build does not export the named mip filter.
      grain.minFilter=THREE.LinearMipmapLinearFilter??new THREE.Texture().minFilter;
      grain.magFilter=THREE.LinearFilter;
      grain.generateMipmaps=true;grain.needsUpdate=true;
    }
    return grain;
  }
  // A hard-cut night cel. Edge colours come from the actual three lamps
  // and a broad cool light overhead. No halo or screen-space outline card.
  const nightVertex=`
    attribute float joint,stroke;
    attribute vec3 lit,shade;
    #ifdef DYED
    varying vec3 chipMap;
    attribute vec2 life;uniform float floorNow;uniform vec3 dyeShoe;varying vec3 thread;
    #endif
    uniform mat4 bones[NUM];
    uniform vec2 windowSize;
    uniform float pen;
    uniform vec3 lampL,lampR,lampC,lumens,swing;
    #ifdef DYED
    uniform vec3 dye,dyeLeg;
    #endif
    uniform float climb;
    varying vec4 pane;
    varying vec3 surface,shadow;
    uniform vec3 strikeAt;
    varying vec4 strikePoint;
    varying vec4 lighting;
    #ifdef FIRED
      attribute vec4 drape;
      varying vec4 earth;
    #endif
    float lantern(vec3 n, vec3 p){
      float d=max(.07,dot(p,p));
      return max(0.,dot(n,p)*inversesqrt(d))/(1.+.022*d);
    }
    void main(){
      mat4 b=bones[int(joint)];
      vec4 v=b*vec4(position,1.);strikePoint=vec4(v.xyz,0.);
      #ifdef DYED
        bool shell=(joint>=2.&&joint<=4.)||(joint>=22.&&joint<=34.&&joint!=25.&&joint!=29.&&joint!=33.);
        chipMap=vec3(position.xy+vec2(.39,.63)*position.z,shell&&stroke>=0.?1.:0.);
        // The loose string trails over the paving after the top springs free.
        // Hidden joints live below the world and must stay there.
        if(joint==26.&&v.y> -10.&&v.y<.05&&position.y<-.85){
          v.x+=b[0].x*(.05-v.y);v.z+=b[0].z*(.05-v.y);v.y=.05;
        }
      #endif
      mat3 basis=mat3(b);
      vec3 scales=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
      vec3 n=normalize(basis*(normal/max(vec3(.0001),scales)));
      strikePoint.w=dot(n,normalize(strikeAt-v.xyz+.0001));
      vec4 eye=viewMatrix*v;gl_Position=projectionMatrix*eye;
      #if defined(FIRED) && !defined(CANVAS)
        if(joint==10.&&eye.z<-.40){eye.z+=.34;vec4 front=projectionMatrix*eye;gl_Position.z=front.z/front.w*gl_Position.w;}
      #endif
      surface=lit;shadow=shade;
      #ifdef DYED
        if(floorNow<life.x||floorNow>life.y||v.y < -47.){
          gl_Position=vec4(2.,2.,2.,1.);lighting=vec4(1.,0.,0.,1.);return;
        }
        bool shirt=joint==1.||joint==5.||joint==6.||joint==10.||joint==14.||joint==15.;
        if(shirt){surface*=dye;shadow*=dye;}
        else if(joint>=16.&&joint<=20.){surface*=dyeLeg;shadow*=dyeLeg;}
        else if(joint==8.||joint==9.){surface*=dyeShoe;shadow*=dyeShoe;}
        thread=stroke>=0.&&shirt&&!all(equal(lit,shade))?vec3(position.x,position.y*((joint==1.||joint==10.)?1.:2.3),1.):vec3(0.);
      #endif
      pane=vec4(-1.,(v.y+climb)*.25,-1.,0.);
      #ifdef FIRED
        #ifdef CANVAS
          earth=vec4(position*4.1,(joint==12.||joint==18.)?.49:0.);
        #else
          float clay=(joint==2.||joint==3.||joint==7.||(joint>=11.&&joint<=13.))?1.:0.;
          earth=vec4(position,joint==7.?1.56:joint==3.?1.2:clay+(joint==8.||joint==9.?.39:0.));
        #endif
      #endif
      // Flat, double-sided paint has no physical normal. It should keep
      // its colour on the pottery and never catch a random glint as it turns.
      if(stroke==0. && all(equal(lit,shade))){
        lighting=vec4(1.,0.,0.,1.);
        return;
      }
      if(stroke<0.){
        vec2 outwards=(mat3(viewMatrix)*n).xy;
        float nib=clamp(15./gl_Position.w,.9,2.6)*windowSize.y/720.*(.72+.5*abs(sin(dot(position,vec3(2.1,3.7,1.9)))));
        gl_Position.xy+=(-stroke*pen*nib)*outwards/max(.42,length(outwards))*2.*gl_Position.w/windowSize;
        gl_Position.z+=.000019*gl_Position.w;
        lighting=vec4(smoothstep(.30,.72,n.y),0.,0.,-1.);
        return;
      }
      float wide=step(windowSize.y,windowSize.x);
      vec3 l=mix(vec3(-4.06,3.2,-7.09),vec3(-6.53,3.2,-3.72),wide);
      vec3 r=mix(vec3(4.11,3.,-7.09),vec3(6.53,3.,-3.48),wide);
      vec3 center=vec3(0.,3.28,-7.1);
      if(lampC.z<-.05){l=lampL;r=lampR;center=lampC;}
      l.x+=.47*swing.x;r.x+=.47*swing.y;center.x+=.47*swing.z;
      float amber=max(lantern(n,l-v.xyz)*lumens.x,
                  max(.31*lantern(n,r-v.xyz)*lumens.y,
                      .41*lantern(n,center-v.xyz)*lumens.z));
      // Rim only on an outward surface facing a real source. No glowing
      // trouser seam between the knees, even when the stance crosses.
      #ifdef FIRED
        #ifdef CANVAS
          bool leg=joint>=10.&&joint<=12.||joint>=16.&&joint<=18.;
        #else
          bool leg=joint>=16.&&joint<=20.||joint==8.||joint==9.;
        #endif
        if(leg){
          vec3 across=normalize(bones[0][0].xyz);
          float side=sign(dot(v.xyz-bones[0][3].xyz,across));
          amber*=smoothstep(.15,.66,dot(n,across)*side);
        }
      #endif
      float moon=dot(n,vec3(.143,.815,-.55));
      float key=dot(n,vec3(-.55,.781,.411));
      #ifdef FIRED
        if(drape.w>=0.){
          vec3 lightN=normalize(mat3(viewMatrix)*basis*(drape.xyz/max(vec3(.0001),scales)));
          // The cool large source travels left of the lens. The silhouette
          // still picks up the lamps in the actual position in the street.
          key=dot(lightN,vec3(-.779,.527,.345))+.107-1.33*drape.w;
          amber*=1.-drape.w;
          moon*=1.-drape.w;
        }
      #endif
      // The tower always stands at -z. Its light comes from that side of the picture.
      vec3 nv=mat3(viewMatrix)*n;float hid=0.;
      #ifdef FIRED
        if(drape.w>=0.){nv=mat3(viewMatrix)*basis*(drape.xyz/max(vec3(.0001),scales));hid=drape.w;}
      #endif
      nv=normalize(nv);
      float from=-viewMatrix[2].x>.20?1.:-1.;
      pane.x=dot(nv,normalize(vec3(.74*from,.60,-.32)))-.35*hid-(joint==17.||joint==19.?.50:0.);
      pane.z=dot(nv,normalize(vec3(-.34,.86,-.22)));
      float edge=abs(dot(n,normalize(cameraPosition-v.xyz)));
      lighting=vec4(key,moon,amber,edge);
    }`;
  const nightFragment=`
    #ifdef DYED
    varying vec3 thread;uniform float weave;
    varying vec3 chipMap;uniform float fracture;
    // Nine cells, sampled in the unposed head. No texture lookup or screen noise.
    vec3 cracks(vec3 base,vec2 point){
      vec2 p=point*2.36,cell=floor(p),uv=fract(p);
      float a=9.,b=9.,seed=0.,edgeSeed=0.;
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
        vec2 i=vec2(float(x),float(y)),key=cell+i;
        vec3 h=fract(vec3(key.xyx)*vec3(.1153,.1099,.1031)+.137);
        h+=dot(h,h.yzx+31.32);
        vec3 pin=fract((h.xxy+h.yzz)*h.zyx);
        vec2 offset=i+.12+pin.xy*.76-uv;
        float d=dot(offset,offset);
        if(d<a){b=a;edgeSeed=seed;a=d;seed=pin.z;}
        else if(d<b){b=d;edgeSeed=pin.z;}
      }
      float gap=sqrt(b)-sqrt(a),aa=clamp(fwidth(gap)*.56,.003,.039);
      float crack=smoothstep(0.,.13,fracture-.76*(seed+edgeSeed)*.50);
      float ink=crack*(1.-smoothstep(.014+.042*fracture-aa,.014+.042*fracture+aa,gap));
      float broken=smoothstep(.72+seed*.67,.75+seed*.67,fracture);
      return mix(base,vec3(.10196),max(ink,.87*broken));
    }
    #endif
    uniform float flat2,rise,strikeLight;
    uniform vec3 strikeAt;
    varying vec4 pane;
    varying vec3 surface,shadow;
    varying vec4 strikePoint;
    varying vec4 lighting;
    #ifdef FIRED
      varying vec4 earth;
      uniform sampler2D pores;
    #endif
    void main(){
      if(lighting.w<0.){gl_FragColor=vec4(flat2>.5?vec3(.102):mix(vec3(.071,.082,.118),vec3(.56,.76,.92),lighting.x),1.);return;}
      if(flat2>.5&&surface.b>.961&&surface.g>.846){gl_FragColor=vec4(vec3(.102),1.);return;}
      if(surface.b>.961&&surface.g>.846){
        vec3 milk=surface;
        #if defined(FIRED) && !defined(CANVAS)
          float throat=1.-smoothstep(-.231,-.188,earth.z-.079*earth.x*earth.x);
          milk=mix(surface,vec3(.118,.31,.525),throat);
        #endif
        gl_FragColor=vec4(milk,1.);return;
      }
      float sun=lighting.x,moon=lighting.y,lamp=lighting.z,slope=lighting.w;
      vec3 lit=surface*vec3(1.05,1.08,1.10);
      vec3 shade=shadow*vec3(1.03,1.07,1.10)+vec3(.012,.030,.055);
      float cut=max(fwidth(sun)*.8,.0015);
      vec3 paint=mix(shade,lit,smoothstep(.214-cut,.214+cut,sun));
      float ink=smoothstep(.13,.29,max(surface.r,surface.g));
      float arc=1.-smoothstep(.014,.428,slope);
      float warm=arc*smoothstep(.134,.395,lamp)*ink;
      float cold=arc*smoothstep(.246,.548,moon)*ink;
      #ifdef FIRED
        if(earth.w>.97){
          vec3 rough=texture2D(pores,(earth.w>1.1&&earth.w<1.3?earth.xz:vec2(.62*atan(earth.x,earth.z),earth.y))*1.7).rgb;
          float torn=sun+.16*(rough.g-.5)+.10*(rough.b-.5),t2=max(fwidth(sun)*.8,.004);
          float tone=smoothstep(.10-t2,.10+t2,torn),core=smoothstep(-.52-t2,-.52+t2,torn);
          paint=mix(shade*vec3(1.02,.96,.92),lit,tone);paint*=mix(.74,1.,core);
          paint+=vec3(.044,.023,.012)*(1.-smoothstep(.0,.111,abs(earth.y+.08)));
          warm=max(warm,(1.-smoothstep(.169,.719,slope))*smoothstep(.059,.348,lamp)*ink);
        }
        #ifdef CANVAS
        if(earth.w==0.){
          // The big pools of light on cloth stay flat. Bounce drops
          // away where cloth folds under its own silhouette.
          float facing=smoothstep(-.81,.349,sun);
          paint*=mix(.807,1.,facing);
        }
        #endif
      #endif
      #ifdef DYED
      if(weave>.5&&thread.z>.98){
        vec2 q=thread.xy*(weave<1.5?1./.53:1./.22),w=max(fwidth(q),vec2(.0005)),f=abs(fract(q)-.5);
        vec2 b=weave<1.5?smoothstep(.25-w,.25+w,f):vec2(smoothstep(.055,.055+w.x,f.x),1.);
        paint*=weave<1.5?(.80+.10*b.x+.10*b.y+.02):mix(1.34,1.,b.x);
      }
      #endif
      // Bounce stays inside the shadow side, separate from the edge light.
      paint+=vec3(.041,.022,.009)*smoothstep(.312,.611,lamp)*ink;
      paint=mix(paint,vec3(.535,.657,.809),.229*cold);
      paint=mix(paint,vec3(.972,.646,.295),.342*warm);
      #ifdef FIRED
        if(earth.w>.01){
          vec2 uv=earth.xy+earth.z*vec2(.438,.734);
          if(earth.w>1.1&&earth.w<1.3)uv=earth.xz;else if(earth.w>.97)uv=vec2(.62*atan(earth.x,earth.z),earth.y);
          vec3 speck=texture2D(pores,uv*.77).rgb;
          vec3 broad=texture2D(pores,uv*.195).rgb;
          float worn=smoothstep(.722,.934,speck.r)*.122+smoothstep(.842,.977,broad.g)*.087;
          float tooth=(speck.g-.5)*.078+(broad.b-.5)*.041-worn;
          if(earth.w>1.3){
            // Keep the pitting but drop the wheel ridges on the firing line.
            float pits=smoothstep(.75,.877,speck.r)*smoothstep(.625,.814,broad.g);
            paint+=.27*tooth-pits*.119;
          }else if(earth.w>.97)paint+=.35*tooth-smoothstep(.75,.877,speck.r)*smoothstep(.625,.814,broad.g)*.10;else paint+=earth.w*tooth;
        }
      #endif
      float floorY=fract(pane.y);
      float lit4=step(.20,floorY)*(1.-step(.65,floorY));
      float at=mix(.78,.52-.60*rise,lit4),w2=max(fwidth(pane.x)*.8,.002);
      float gold=smoothstep(at-w2,at+w2,pane.x);
      vec3 sunny=surface*.25+vec3(.725,.475,.247)*(.60+.35*max(surface.r,surface.g));
      paint=mix(paint,sunny,gold);
      #ifdef DYED
        if(chipMap.z>.5&&fracture>0.)paint=cracks(paint,chipMap.xy);
      #endif
      if(strikeLight>0. && lighting.w>=0.){
        float l=(strikePoint.w*.5+.5)*(1.-smoothstep(.5,3.3,length(strikePoint.xyz-strikeAt)));
        float w=max(fwidth(l),.004),coat=.5*smoothstep(.24-w,.24+w,l)+.5*smoothstep(.5-w,.5+w,l);
        paint=mix(paint,surface*vec3(1.72,.92,.42)+vec3(.15,.045,0.),.62*coat*strikeLight);
      }
      paint=mix(paint,vec3(.60,.79,.94),.72*smoothstep(-.02,.03,pane.z-.36-2.3*slope));
      if(flat2>.5)paint=flat2>1.5?vec3(224.,105.,58.)/255.:vec3(245.,240.,227.)/255.;
      gl_FragColor=vec4(paint,1.);
    }`;
  return class Laugher extends Puppet {
    static useLights(rig,u){
      const target=(rig.rig||rig).mesh.material.uniforms;
      for(const key of ['lampL','lampR','lampC','lumens','swing'])if(u[key])target[key]=u[key];
    }
    static atNight(rig,earthen=false){
      const material=rig.mesh.material;
      material.vertexShader=nightVertex;
      material.fragmentShader=nightFragment;
      material.uniforms.strikeLight={value:0};material.uniforms.strikeAt={value:V3()};
      for(const key of ['lampL','lampR','lampC','swing'])material.uniforms[key]={value:V3()};
      material.uniforms.lumens={value:V3(1,1,1)};material.uniforms.climb={value:0};material.uniforms.flat2={value:0};material.uniforms.rise={value:0};
      if(earthen){
        material.defines.FIRED=1;
        if(earthen==='canvas')material.defines.CANVAS=1;
        material.uniforms.pores={value:clayGrain()};
      }
    }
    constructor(scene){
      super(scene,tailored(),.83);
      Laugher.atNight(this,true);
      const material=this.mesh.material;
      material.defines.DYED=1;material.uniforms.fracture={value:0};
      material.uniforms.dye={value:V3(1,1,1)};material.uniforms.dyeLeg={value:V3(1,1,1)};material.uniforms.floorNow={value:1};material.uniforms.dyeShoe={value:V3(1,1,1)};material.uniforms.weave={value:0};
      this.kind=0;this.head=KINDS[0].ids;this.headNow=V3();this.headFrom=V3();this.oldFlight=null;
      this.rollMatrix=new THREE.Matrix4();
      this.marks={mouth:V3(),top:V3(),waist:V3(),fist:V3(),footL:V3(),footR:V3(),
        waistR:hipR,waistDepth:hipD,waistMatrix:new THREE.Matrix4(),coilOffset:0,
        elbow:V3(),cups:[V3(),V3(),V3()]};
      this.shoulder=V3();this.elbow=V3();this.wrist=V3();this.centre=V3();
      this.hip=V3();this.knee=V3();this.ankle=V3();
      this.clayAxis=V3();this.potQ=new THREE.Quaternion();this.one=V3(1,1,1);
      this.shirtM=new THREE.Matrix4();this.localPot=new THREE.Matrix4();
      this.flatM=new THREE.Matrix4();this.baseM=new THREE.Matrix4();
      this.gird=new THREE.Matrix4();this.ungird=new THREE.Matrix4();
      this.pin=new THREE.Matrix4();this.unpin=new THREE.Matrix4();this.bound=0;
      const J=baked().attributes.joint,ids=this.stitches=this.bones.map(()=>[]);
      for(let j=0;j<J.count;j++)if(wound.includes(J.getX(j)))ids[J.getX(j)].push(j*3);
    }
    // Same map for a CPU contact probe and for the on-screen geometry.
    // Leave the free hand and shoulder outside the tightened coil.
    bindPoint(point,id,reverse=false){
      if(!this.bound||!wound.includes(id))return point;
      point.applyMatrix4(this.ungird);
      const f=1-this.bound*(1-step(.445,1.29,Math.abs(point.y)));
      const k=reverse?1/f:f;
      point.x=(point.x+.747)*k-.747;point.z*=k;
      return point.applyMatrix4(this.gird);
    }
    cinch(strain){
      if(!this.bound&&!strain)return;
      const p=this.mesh.geometry.attributes.position,v=p.array,rest=baked().attributes.position.array;
      this.bound=strain;
      if(!strain){v.set(rest);p.needsUpdate=true;return}
      const m=this.marks;
      this.gird.copy(m.waistMatrix);this.ungird.copy(this.gird).invert();
      for(const id of wound){
        const a=this.pin.multiplyMatrices(this.ungird,this.bones[id]).elements;
        const b=this.unpin.copy(this.pin).invert().elements;
        const ids=this.stitches[id];
        for(let j=0;j<ids.length;j++){
          const i=ids[j],x=rest[i],y=rest[i+1],z=rest[i+2];
          const dy=a[1]*x+a[5]*y+a[9]*z+a[13];
          const f=-strain*(1-step(.445,1.29,Math.abs(dy)));
          const dx=f*(a[0]*x+a[4]*y+a[8]*z+a[12]+.747);
          const dz=f*(a[2]*x+a[6]*y+a[10]*z+a[14]);
          v[i]=x+b[0]*dx+b[8]*dz;
          v[i+1]=y+b[1]*dx+b[9]*dz;
          v[i+2]=z+b[2]*dx+b[10]*dz;
        }
      }
      p.needsUpdate=true;
      m.waistMatrix.multiply(this.pin.makeTranslation(-.747*strain,0,0));
      m.waist.setFromMatrixPosition(m.waistMatrix);
      m.coilOffset*=1-strain;m.waistR*=1-strain;m.waistDepth*=1-strain;
    }
    hide(){this.mesh.visible=false}
    // The length of a sleeve or a trouser leg varies with compression,
    // the cuffs follow their owner. "to" is the higher attachment point.
    cloth(id,from,to,girth=1){
      const v=this.dir.copy(to).sub(from),len=v.length();
      this.q.setFromUnitVectors(this.up,v.normalize());
      this.bones[id].compose(from,this.q,this.scale.set(girth,len,girth)).premultiply(this.bones[0]);
    }
    rimTop(){
      const lid=this.bones[3],e=lid.elements;
      const K=KINDS[this.kind];
      if(K.flip){this.marks.top.set(0,K.lip+K.top,0).applyMatrix4(this.bones[2]);return}
      if(this.kind){this.marks.top.set(0,K.top,K.hinge).applyMatrix4(lid);return}
      const h=.7/Math.max(.0001,Math.hypot(e[1],e[9]));
      this.marks.top.set(h*e[1],e[5]>0?.118:.009,hinge+h*e[9]).applyMatrix4(lid);
    }
    draw(state={}){
      this.kind=Number.isInteger(state.kind)&&KINDS[state.kind]?state.kind:0;this.head=KINDS[this.kind].ids;this.hop=0;
      const {x=0,y=0,z=0,yaw=0,time=0,pose='idle',age=0,less=false,hit=0,
        turns=0,open=pose==='laugh',pots=null,real=0,inhale=0,wind=0}=state;
      const duration=state.duration||durations[pose]||1;
      const t=time,ageIn=Math.max(0,age),a=ageIn;
      const tied=pose==='spin'&&!!state.hanging;
      const tug=tied?sin((a-.57)*9.77)*(less?.36:1):0;
      const u=move01(a/duration),motion=less?.36:1;
      const rebound=pose==='back'||pose==='fold'||pose==='turn';
      const carry=rebound?1-step(0,pose==='fold'?.19:.157,a):
        pose==='wind'&&state.aperture>0?1-step(0,.282,a):0;
      const breath=sin(t*2.79+.18)*motion,weight=move01((turns-carry)/3);
      const gulp=pose==='laugh'&&turns===0?1-step(0,.194,a):move01(inhale);
      const live=pose==='idle'||pose==='laugh'||pose==='look';
      const sway=sin(t*2.291)*motion*(live?1:carry);
      const breeze=.12*motion*clamp(wind,0,2);
      const m=this.marks;
      let rise=4.12+.037*breath-.11*weight+.069*gulp,lean=.361+.041*weight-.079*gulp;
      let side=.027*sway,fore=.018*breath,turn=-.053+.021*sway,bank=.046+.009*sway;
      let headYaw=.061-.012*sway,chin=.488+.019*breath-.061*gulp,tilt=.159;
      let fistX=-3.156+.047*sway,fistY=2.365+.048*breath-.152*weight,fistZ=1.201+.061*sway;
      let elbowX=-2.866,elbowY=4.508-.078*weight,elbowZ=.513;
      let tail=(live?.046*sin((t-.164)*2.291)*motion:0)+breeze;
      let heel=0,twist=0,fall=0,slack=0,shoes=0,headLift=0,gatherIn=0,snap=0;
      let jaw=open?2.411:0,slide=0,rattle=0,compression=0,echo=0;
      const free=!!state.free,kneel=state.kneel||0;
      let stride=0,pace=0,plant=0,stamp=0,freeLid=0;
      if(free){
        const drop=(pose==='hands'||pose==='knee')?step(0,.28,u)*(1-step(.605,1,u)):0;
        if(drop){
          const hands=pose==='hands';
          rise-=(hands?1.39:1.18)*drop;lean+=(hands?.762:.34)*drop;chin+=.29*drop;
          fore+=.63*drop;bank+=hands?0:.245*drop;turn+=.106*drop;
          fistY=mix(fistY,1.01,drop);fistZ=mix(fistZ,2.61,drop);
          elbowY=mix(elbowY,2.14,drop);elbowZ=mix(elbowZ,2.06,drop);
        }
        const rage=move01(state.rage||0),hurt=move01(state.hurt||0);
        const windUp=pose==='wind',swing=pose==='dash',land=pose==='slam',reset=pose==='recover';
        const walk=pose==='walk',atk=state.atk;
        // One gait cycle covers two strides. The planted part travels at
        // exactly the speed of the root in the opposite direction.
        stride=(state.walk||0)/3.44;
        pace=state.steps??(walk?1:windUp?1-step(0,.48,u):reset?step(.54,1,u):0);
        const walkRoll=sin(TAU*stride),swingArm=cos(TAU*stride)*pace;
        const bob=.5-.5*cos(2*TAU*(stride-.05)),heave=sin(t*4.81)*motion;
        rise+=.164*pace*bob+.066*heave-.142*rage;
        side+=.253*pace*walkRoll;turn+=.138*swingArm;bank-=.057*pace*walkRoll;
        lean+=.081*pace+.079*rage;chin+=.115*rage-.055*pace;
        headYaw-=.103*swingArm;headLift-=.073*pace*bob;
        fistZ+=.77*swingArm;elbowZ+=.375*swingArm;
        fistY+=.174*pace*bob+.053*heave;elbowY+=.151*pace*bob;
        tail+=.108*pace*walkRoll;
        const prep=windUp?step(0,.862,u):swing||land||reset?1:0;
        const fade=state.retreat!=null?1-state.retreat:reset?1-step(0,1,u):1;
        freeLid=motion*(.135+.233*rage)*(.5+.5*sin(t*13.34))*(1-prep*fade);
        if(atk==='steam'&&prep>0){
          const w=Math.min(2,Math.floor(a/.42)),q=a-w*.42,wh=windUp?step(0,.05,q)*(1-step(.12,.24,q)):0,sit=(windUp?step(0,.3,a):1-u)*(land||reset?0:1);
          this.hop=.27*wh;rise-=.42*sit;lean+=.10*sit;headLift+=.15*wh;tilt+=windUp?.045*sin(t*58)*step(.2,1.09,a):0;
          fistX=mix(fistX,-2.35,sit);fistY=mix(fistY,2.55,sit)+.12*wh;fistZ=mix(fistZ,1.5,sit);elbowX=mix(elbowX,-3.1,sit);elbowY-=.5*sit;
          if(swing){rise+=.75*u;lean-=.36*u;chin-=.2*u}
        }else if(atk==='spin'&&prep>0){
          const c=windUp?step(0,.7,u):0;
          turn-=1.0*c;rise-=.42*c+(swing?.25:0);lean-=.10*c;fistX=mix(fistX,-3.5,c);fistY=mix(fistY,3.5,c);fistZ=mix(fistZ,-1.6,c);elbowZ-=1.1*c;
          if(swing){const inn=step(.45,1,u);twist=TAU*4*Math.pow(u,1.35);turn=0;lean=.05;chin=.30;fistX=mix(-4.5,-2.5,inn);fistY=3.5;fistZ=.2;elbowX=mix(-3.0,-2.3,inn);elbowY=4.4;elbowZ=.1;tail+=.5}
        }else if(atk==='roll'&&prep>0){
          const c=windUp?step(.1,1,u):fade;lean+=.12*c;rise-=.25*c;headLift+=windUp?.5*step(.45,1,u):0;chin-=.1*c;fistX-=.5*c;fistY+=.4*c;
        }else if(atk==='sweep'&&prep>0){
          // The clay stays outside the stance all the way around.
          // Recover by drawing a larger arc, rather than passing through
          // the knees or pulling the sleeve through the chest.
          const q=swing?move01(a/.46):windUp?0:1;
          const unwind=reset?step(.04,.91,u):0;
          const angle=PI*(q*(1-unwind)-.5),s=sin(angle),c=cos(angle);
          const travel=prep*fade,whip=sin(PI*q)*travel;
          const high=reset?sin(PI*u):0;
          const dip=windUp?step(.38,.978,u):1;
          side+=.44*s*travel;rise-=.902*travel-.216*whip;
          fore+=.165*travel;turn+=(.492+1.046*s)*travel;
          lean+=.234*travel;bank+=.172*s*travel;headYaw-=(.369+.815*s)*travel;
          tilt+=.106*travel;tail-=.44*whip;
          fistX=mix(fistX,s*4.40,travel);
          fistY=mix(fistY,2.205-1.568*dip+.081*whip,travel)+.79*high;
          fistZ=mix(fistZ,c*4.40,travel)+1.54*high;
          elbowX=mix(elbowX,-.45+2.593*s,travel);
          elbowY=mix(elbowY,2.76+.319*whip,travel)+.461*high;
          elbowZ=mix(elbowZ,2.084+1.296*c,travel)+.663*high;
        }else if(atk==='stomp'&&prep>0){
          // The lifted knee leads its sole and takes the shock back up
          // through the hip. The outside boot stays planted throughout.
          const load=windUp?step(.05,.59,u)*(1-step(.677,1,u)):0;
          const strike=(windUp?step(.714,1,u):1)*fade;
          const squash=land?sin(PI*u):0;
          plant=(windUp?step(.068,.63,u):1)*fade;stamp=1.39*load;
          side-=.738*load-.171*strike;bank+=.121*load+.139*strike;
          rise+=.24*load-.71*strike-.179*squash;fore+=.236*strike;
          lean-=.168*load-.325*strike;turn-=.274*load-.176*strike;
          chin+=.139*load-.182*strike;headLift-=.067*squash;
          elbowX-=.608*load;elbowY+=.795*load-.73*strike;
          fistX-=1.039*load;fistY+=1.723*load-.482*strike;
          fistZ-=.648*load-.425*strike;tail-=.43*strike;
        }else if(prep>0){
          // The fist comes down outside the face. Its underside is
          // clamped to the ground by the clay profile later in the rig.
          const push=swing?step(0,1,u):windUp?0:1;
          const drive=push*fade,load=(prep-push)*fade;
          const arc=swing?sin(PI*u)*fade:0,up=reset?sin(PI*u):0;
          const weight=land?sin(PI*u):0;
          lean+=.137*load+.429*drive+.052*weight;
          rise-=.607*load+.871*drive+.099*weight-.257*arc;
          fore+=.186*drive-.232*load;turn+=.622*drive-.592*load;
          side+=.123*load-.16*drive;bank+=.143*drive-.171*load;
          headYaw+=.416*load-.519*drive;chin-=.19*load+.406*drive;
          tilt+=.06*load-.214*drive;
          fistX=mix(fistX,-3.297,load);fistX=mix(fistX,0.,drive)-1.45*arc-.614*up;
          fistY=mix(fistY,6.252,load);fistY=mix(fistY,.65,drive)+1.121*arc+.402*up;
          fistZ=mix(fistZ,-.589,load);fistZ=mix(fistZ,1.78,drive)+1.672*arc+.823*up;
          elbowX=mix(elbowX,-3.435,load);elbowX=mix(elbowX,-1.47,drive)-.913*arc;
          elbowY+=.365*load-1.463*drive;
          elbowZ-=.982*load-2.023*drive-.49*arc;
          heel=.203*drive;shoes=.144*prep*fade;compression=.794*drive;
          tail+=.215*load-.359*drive;
        }
        // A strike hits the chest before the cap catches up. Never alter
        // a committed fist target, even on a simultaneous counter.
        const recoil=hurt*(1-.43*prep*fade);
        lean-=.311*recoil;rise-=.166*recoil;fore-=.182*recoil;
        chin-=.155*recoil;tilt+=.124*recoil;headYaw+=.205*recoil;
        bank-=.073*recoil;tail+=.206*recoil;
        fistY+=.336*recoil*(1-prep*fade);
        jaw=freeLid+.348*recoil;
      }else if(pose==='laugh'){
        // Four laughs. The shoulders lead, then the lip rolls back and
        // the lid hits the stop. The final clap leaves the target clear.
        const cycle=v=>v<.158?v/.158:v<.318?1+(v-.158)/.160:v<.542?2+(v-.318)/.224:3+(v-.542)/.240;
        const p=Math.min(4,cycle(a)),follow=step(.782,.953,a);
        const pulse=sin(p*PI)**2;
        const crest=sin(Math.min(4,cycle(Math.max(0,a-.022)))*PI)**2;
        rattle=motion*(crest-.50)*step(.049,.165,a)*(1-follow);
        const lower=(1-pulse)*step(.033,.152,a)*(1-follow);
        const tip=step(0,.189,a),arch=step(0,.162,a);
        // The pot is tilted down. Measure opening from the upright
        // stop, so the lip stays visible even on the closing beat.
        jaw=open?(3.443-.118*(1-follow)-1.219*lower*motion)*step(.002,.119,a):0;
        lean+=.243*arch-.046*rattle;
        rise-=1.241*arch-.30*rattle;fore-=.641*arch+.104*wave(a,.036,.136,.212);
        bank-=.043*arch+.034*rattle;
        chin+=1.171*tip-.254*arch+.303*rattle;
        tilt-=.14*tip+.042*rattle;headLift+=.083*rattle;
        const slap=(wave(a,.19,.349,.47)+wave(a,.553,.749,.901))*motion;
        fistX-=.164*arch-.777*slap;fistY-=.111*arch+.505*slap-.142*rattle;
        fistZ+=.541*slap;
        elbowX-=.101*arch-.296*slap;elbowY-=.046*arch+.209*slap-.124*rattle;
        elbowZ+=.258*slap;tail+=.045*rattle;
      }else if(pose==='back'){
        // The shirt goes first, followed by the neck. At 180 ms a crease
        // reaches the cuffs. Their recoil continues through the upswing.
        const body=wave(a,0,.094,.417),neck=wave(a,.04,.148,.41);
        const arm=wave(a,.138,.242,.42),returning=wave(u,.58,.787,1);
        echo=arm*motion;
        lean-=.498*body-.058*returning;
        fore-=.318*body;rise+=.121*body-.133*returning;
        side+=.136*body;bank+=.084*body;turn+=.186*body;
        chin+=.245*body-.293*neck+.049*returning;
        headYaw+=.404*neck;tilt-=.176*neck;headLift+=.134*neck;
        elbowX-=.219*arm;elbowY+=.608*arm;elbowZ-=.505*body;
        fistX-=.377*arm;fistY+=.964*arm;fistZ+=.396*arm;
        tail+=.412*neck-.226*returning;slide=.194*wave(u,0,.36,1);
      }else if(pose==='look'&&state.intro==null){
        const bend=wave(u,0,.32,1),notice=wave(u,.072,.44,1);
        lean+=.199*bend;chin+=.558*notice;headYaw+=.229*notice;
        side+=.087*bend;bank+=.088*notice;fistX-=.124*notice;
        tilt-=.207*notice;rise-=.116*bend;elbowY-=.106*bend;
      }else if(pose==='fold'){
        const drop=step(0,.246,u)*(1-.922*step(.537,1,u));
        const neck=step(.061,.314,u)*(1-step(.637,1,u)),swing=wave(u,.113,.432,.972);
        echo=wave(a,.148,.265,.63)*motion;
        lean+=.541*drop;chin+=.372*neck;tilt+=.149*neck;turn+=.029*drop;
        rise-=.682*drop;side-=.121*drop;fore+=.116*drop;bank-=.048*drop;
        elbowX-=.404*drop;elbowY-=.626*drop;elbowZ+=1.091*drop;
        fistX-=.174*swing;fistY-=.686*drop;fistZ+=1.392*swing;
        tail-=.283*step(.079,.347,u)*(1-step(.614,1,u));heel=.176*drop;
      }else if(pose==='wind'||pose==='dash'||pose==='slam'){
        // Set the feet, wind up, drive through. The fist's arc is continuous
        // across all three states; the final 33 ms land on the stone.
        const windUp=pose==='wind',run=pose==='dash',down=pose==='slam';
        const release=down?step(.48,1,u):0;
        const winding=(windUp?step(.245,.84,a):1)*(1-release);
        const brace=(windUp?step(.295,.825,a):1)*(1-release);
        const speed=run?step(0,1,u):down?1:0;
        const drive=speed*(1-release);
        const slam=down?step(0,.033,a)*(1-release):0;
        const swing=run?sin(PI*u):0,load=winding-drive;
        const kick=windUp?wave(a,.262,.464,.695):0;
        turn-=.46*load;turn+=.537*drive;
        lean+=.148*load+.453*drive+.034*slam;
        rise-=.691*brace+.328*slam-.188*swing;
        fore-=.217*load;fore+=.114*drive;
        side+=.189*load-.179*drive;
        bank-=.159*load;bank+=.238*drive;
        chin-=.138*load+.431*drive;
        headYaw+=.318*load-.306*drive;tilt+=.124*load-.181*drive;
        const liftOff=down?sin(PI*release):0;
        // Lead with the outside knuckle. The last inward arc happens as
        // the fist falls past the cheek, not across the player's nose.
        const arc=down?step(.001,.019,a)*(1-release):0;
        fistX=mix(mix(fistX,-3.237,load),-.181,drive)+.111*arc-.364*kick-.799*swing-.337*liftOff;
        fistY=mix(mix(fistY,6.214,load),1.409,drive)+.126*kick-.515*slam+1.252*swing;
        fistZ=mix(mix(fistZ,-.494,load),1.693,drive)+.019*slam+1.28*swing+.37*kick+.481*liftOff;
        elbowX-=.441*load;elbowX+=.419*drive-.076*slam-.548*swing;
        elbowY+=.243*load-.893*drive-.234*slam;
        elbowZ-=.988*load;elbowZ+=2.067*drive+.337*swing;
        tail=windUp?.247*step(.253,.808,a):run?.247-.587*step(.242,1,u)+.133*wave(u,0,.42,.96):
          -.34*(1-step(.22,.839,u))-.21*wave(u,0,.235,.64)+.12*wave(u,.54,.78,1);
        // The punch comes forward while the rear foot remains a brace.
        heel=.193*drive;shoes=.155*brace;slide=.163*drive;compression=drive;
      }else if(pose==='hop'){
        const jump=4*u*(1-u);
        headLift+=1.30*jump;chin+=.058*jump;tilt+=.183*jump;
        lean-=.096*jump;elbowX-=.372*jump;fistX-=.195*jump;
        rise-=.08*jump;tail-=.121*jump;
      }else if(pose==='vanish'||pose==='rise'){
        // The shirt exhales into its own folds. Only the sleeves take
        // all 350 ms to settle. A cuff emerges before the body expands.
        const gone=pose==='vanish';
        fall=gone?step(0,.289,a):1-step(.29,.97,u);
        slack=gone?step(.108,.35,a):1-step(.229,.95,u);
        const burst=gone?0:wave(u,.39,.836,1);
        rise+=.189*burst;side+=.089*fall;tilt+=.132*burst;
        lean+=.043*fall-.083*burst;bank+=.045*burst;
        fistX-=.177*burst;elbowX-=.114*burst;fistY+=.34*burst;
        fore-=.111*fall;tail-=.22*burst;
      }else if(pose==='turn'||pose==='spin'){
        const spin=pose==='spin',p=spin?1:step(0,.39,u);
        const hitTurn=spin?0:wave(u,.008,.267,.679);
        lean-=.328*hitTurn;chin-=.127*hitTurn;
        bank+=.112*hitTurn;rise+=.163*hitTurn;
        headYaw+=PI*p+.121*hitTurn;
        tilt+=.198*p;headLift+=.142*hitTurn;
        elbowX-=.208*hitTurn;fistX-=.319*hitTurn;
        fistY+=.22*hitTurn;
        if(spin){
          const windUp=step(0,.4,u),down=step(.26,1,u);
          twist=less||state.externalSpin?0:TAU*3*(.31*u+.69*u*u);
          turn-=.341*windUp;lean+=.134*down;bank-=.143*windUp;
          rise-=.437*down;elbowX-=.243*windUp;elbowY+=.518*windUp;
          fistX-=1.191*windUp;fistY+=1.122*windUp;fistZ-=.798*windUp;
          tail+=.474*windUp;shoes+=.251*windUp;
        }
      }
      if((pose==="turn"||pose==="spin")&&state.finish!=null&&!tied){
        // Pin the shoes, load the shirt and then let the weight of both
        // pots trail the rope. Match the spin to the end of the live pull.
        const spin=pose==="spin",sec=spin?.7:state.finish;
        const after=spin?1-step(.02,.29,a):1;
        const load=step(.246,.507,sec)*(1-step(.596,.69,sec));
        snap=step(.579,.702,sec)*after;
        const struggle=wave(sec,.41,.517,.594)*sin((sec-.41)*84)*motion;
        const hammer=wave(sec,.309,.617,.7);
        const reel=spin?step(.317,.553,a):0;
        gatherIn=reel;
        lean+=.26*load-.655*snap+.023*struggle;
        turn-=.181*load+.134*snap;bank+=.083*load-.157*snap;
        fore+=.281*load+.617*snap;
        rise+=-.285*load+.133*snap+.034*struggle;
        chin+=.143*load-.244*snap;headLift-=.127*load;
        tail+=.106*hammer-.282*snap;compression+=.184*hammer;
        elbowX-=.06*load+.477*snap;elbowY-=.282*load+.66*snap;
        elbowZ+=.104*load-.345*snap;fistX-=.102*load+.687*snap;
        fistY-=.354*load+.706*snap;fistZ+=.26*load-.71*snap;
        if(state.poster){
          // One clear diagonal between the cap, the chest and a lifted
          // boot. The stage supplies the tilt of the complete silhouette.
          rise=4.124;fore=.1;lean=-.098;turn=-.191;bank=-.073;
          chin=.476;tilt=.074;headYaw=1.526;
          fistX=-2.311;fistY=2.814;fistZ=-1.691;
          elbowX=-2.84;elbowY=4.221;elbowZ=-1.144;
          snap=1;
        }else if(spin){
          const flail=sin(PI*step(0,.536,a));
          fistY+=.481*flail;tail+=.267*flail*motion;
          // Both shoes and then the outside elbow fold inward before
          // passing through the sharp, broken stone lip.
          shoes=mix(shoes,-1.14,reel);
          elbowX=mix(elbowX,-1.232,reel);elbowY=mix(elbowY,3.443,reel);elbowZ=mix(elbowZ,.315,reel);
          fistX=mix(fistX,-1.418,reel);fistY=mix(fistY,2.071,reel);fistZ=mix(fistZ,.502,reel);
          fore=mix(fore,-.018,reel);lean=mix(lean,.154,reel);
          turn=mix(turn,.029,reel);bank=mix(bank,0,reel);
          chin=mix(chin,.12,reel);tail=mix(tail,-.171,reel);
        }
      }
      const opening=Number.isFinite(state.intro);
      const teasing=opening||free?0:pose==='idle'&&turns===0?wave(a,.06,.168,.23)+wave(a,.25,.359,.445):0;
      if(!free&&(opening||(pose==='idle'&&turns===0))){
        // Look over him before the first laugh. The last frame of the
        // reveal is the first playable pose, with no jump at the seam.
        const bow=opening?step(2.90,3.30,state.intro):(1-step(.32,.924,a));
        rise-=.636*bow-.146*teasing;
        lean+=.187*bow-.042*teasing;chin+=.258*bow+.121*teasing;
        fore+=.059*bow;tilt-=.07*bow;headLift-=.112*bow;
        elbowY-=.288*bow-.115*teasing;fistY-=.237*bow-.074*teasing;
        elbowZ+=.18*bow;fistZ+=.118*bow;
        jaw=1.631*teasing;
      }
      if(tied){
        // In the travelling shot three coils bind both sleeves. The boots
        // dangle under the hips, then tip forward as the cable takes up.
        twist=0;rise=4.184-.065*tug;lean=.171-.041*tug;bank=-.027;
        turn=-.02;fore=0;side=0;chin=.122+.039*tug;tilt=.098+.045*tug;
        elbowX=-1.264;elbowY=3.845-.081*tug;elbowZ=.289;
        fistX=-1.847+.083*tug;fistY=2.352-.134*tug;fistZ=.718+.136*tug;
        headYaw+=.087*tug;tail=-.204+.16*tug;
      }
      // The impact freezes the last open shape, so releasing the stop
      // drives the shoulders back from that shape rather than teleporting.
      if(carry>0){
        rise-=1.241*carry;fore-=.641*carry;lean+=.243*carry;bank-=.043*carry;
        chin+=.917*carry;tilt-=.14*carry;jaw=3.443*carry;
        fistX-=.164*carry;fistY-=.111*carry;
        elbowX-=.101*carry;elbowY-=.046*carry;
      }
      if(hit>0){
        const h=move01(hit);
        chin-=.095*h;headLift+=.097*h;lean-=.108*h;bank+=.067*h;
      }
      this.mesh.visible=true;
      // Keep the old shirt and shoes fixed where they fell on the first
      // frame of the return. The cuff appears from the live pot first.
      // Only then do the boots skid back into place under the new stance.
      if(state.swap){const T=state.swap.t,s=.40*step(.1,.42,T)*(1-step(.75,1.10,T));rise-=2.5*s;lean+=.5*s;elbowY-=1.5*s;fistY-=1.2*s;headLift=0;rise+=.22*wave(T,.75,.84,1.05)}
      // Apply the travelling force before solving the sleeves and legs.
      // Feet and the committed fist retain their exact attack coordinates.
      const impulse=state.response;
      if(impulse){
        const w=impulse;
        rise-=w.down;fore+=w.fore;side+=w.side;
        bank+=w.bank;turn+=w.turn;lean+=w.lean;
        chin+=w.chin;headLift+=w.head+w.shock;tail+=w.tail;
        headYaw+=.41*w.turn;tilt+=.28*w.bank+w.shock*.60;
        if(!w.lock){
          elbowZ+=w.fore-.58*w.turn;elbowY-=w.down*.53;elbowX+=.77*w.side;
          fistZ+=w.fore-.42*w.turn;fistY-=w.down*.47;fistX+=w.side;
        }
      }
      const emerge=pose==='rise'&&Number.isFinite(state.vanishX);
      const recover=emerge?step(.205,.981,ageIn/duration):1;
      const bx=emerge?mix(state.vanishX,x,recover):x;
      const bz=emerge?mix(state.vanishZ,z,recover):z;
      const facing=emerge?mix(state.vanishYaw??0,yaw,recover):yaw;
      if(kneel){
        rise=mix(rise,2.63,kneel);fore=mix(fore,.11,kneel);
        lean=mix(lean,.41,kneel);turn=mix(turn,-.09,kneel);bank=mix(bank,.048,kneel);
        fistX=mix(fistX,-2.36,kneel);fistY=mix(fistY,1.01,kneel);fistZ=mix(fistZ,1.83,kneel);
        elbowY=mix(elbowY,2.56,kneel);elbowZ=mix(elbowZ,1.13,kneel);
      }
      this.pose(0,-1,bx,y,bz,facing*(1-fall)+twist);
      this.baseM.copy(this.bones[0]);
      this.off(21);
      // The ankle stays centred in the shoe through stance, heel lift,
      // and the single fading wobble left by the departing weight.
      const tremor=pose==='vanish'?sin(TAU*move01((a-.23)/.43))*(1-step(.23,.66,a))*motion:0;
      for(let s=-1;s<=1;s+=2){
        const id=s<0?8:9;
        const move=slide*(s>0?1:.47),knee=s<0?17:19;
        const empty=step(.06,1,fall);
        let footX=tied?s*(.791+.044*tug):mix((s<0?-2.533:2.119)+s*shoes,s*.877,empty);
        const back=pose==='rise'?1-step(.624,.982,ageIn/duration):empty;
        let footZ=tied?.574+.068*s+.168*tug:mix(s*.116-move,-1.794+.058*s,back);
        let yaw=tied?s*.153:mix(s*.421-.028+s*shoes*.47,s*.147-.074,empty);
        const roll=tremor*s*.156;let tip=tied?-.427-.063*tug:s<0?heel*.516:0;
        const lift=snap*(s<0?.043:.404);
        let up=0,swingLeg=0;
        if(free){
          const p=(stride+(s<0?.5:0))%1;
          const travel=step(.554,1,p),flight=move01((p-.554)/.446);
          const toe=sin(PI*flight)*pace,stomps=s>0?plant:0;
          swingLeg=toe*toe;
          footX=mix(s*(1.53+shoes),1.17,stomps);
          footZ=mix(.093*s+3.44*(.277-p+travel)*pace-.071,.879,stomps);
          yaw=mix(s*(.219-.134*pace),0,stomps);
          tip+=.16*sin(TAU*flight)*pace+(s>0?.109*stamp:0);
          up=.386*swingLeg+(s>0?stamp:0);
        }
        if(impulse&&impulse.leg===s&&!impulse.lock){
          up+=impulse.raise;footZ-=impulse.step;tip+=.24*impulse.raise;
        }
        if(kneel){
          footX=mix(footX,s*1.22,kneel);footZ=mix(footZ,s<0?-1.45:1.61,kneel);
          yaw=mix(yaw,.135*s,kneel);tip=mix(tip,s<0?.47:0,kneel);up*=1-kneel;
        }
        this.pose(id,0,footX,tied?.285+.031*s+.051*tug:Math.abs(roll)*.56+Math.abs(tip)*1.132+lift+up,footZ-.274*snap,yaw,tip+lift*.44,roll,1.811,1.676,1.415);
        (s<0?m.footR:m.footL).set(0,.014,.071).applyMatrix4(this.bones[id]);
        if(fall>.894){
          this.off(knee);this.off(knee+1);
        }else{
          const v=this.ankle.set(0,.393,-.12).applyMatrix4(this.obj.matrix);
          const sink=4.12-rise;
          this.hip.set(s*.743+side,rise-.518,fore-.182);
          this.knee.set((s<0?-1.927:1.693)+s*(.178*sink+shoes),
            (s<0?2.582:2.621)-.814*sink,.628+.097*sink+footZ-.26*compression);
          if(free)this.knee.set(.77*footX+.095*side,2.49-.526*sink+.623*up,.706+.627*footZ+.436*swingLeg+.47*up);
          if(kneel){
            this.knee.x=mix(this.knee.x,s*1.29,kneel);
            this.knee.y=mix(this.knee.y,s<0?.61:2.11,kneel);
            this.knee.z=mix(this.knee.z,s<0?.44:1.88,kneel);
          }
          if(impulse)this.knee.y=Math.max(.67,this.knee.y);
          if(tied)this.knee.set(s*.735,2.17+.041*s,.304+.221*tug);
          this.cloth(knee,this.knee,this.hip,1+.126*sink);
          this.cloth(knee+1,v,this.knee,1+.052*sink);
          if(fall>0){
            // Compress from the ankle up rather than sinking the soles.
            this.flatM.set(1-fall*.55,0,0,footX*fall*.55,
              0,1-fall,.0,.603*fall,0,0,1-fall*.6,0,0,0,0,1);
            this.flatM.premultiply(this.baseM).multiply(this.localPot.copy(this.baseM).invert());
            this.bones[knee].premultiply(this.flatM);this.bones[knee+1].premultiply(this.flatM);
          }
        }
      }
      if(fall>0){
        this.flatM.set(1+.06*fall,0,0,-.656*fall,0,1-fall,.038*fall,.151*fall,
          0,-.426*fall,1-fall,4.384*fall,0,0,0,1);
        this.bones[0].multiply(this.flatM);
      }
      if(fall>.703)this.off(16);else this.pose(16,0,side,rise-.392,fore-.056,turn*.282,lean*.226,bank*.271);
      this.pose(1,0,side,rise,fore,turn,lean,bank,1+.046*gulp,1+.016*gulp,1+.062*gulp);
      this.shirtM.copy(this.obj.matrix);
      const gather=step(.075,.823,4.133-rise+.19*Math.abs(lean));
      this.pose(10,1,0,-.202,.04,-turn*.12,tail*.51,tail*.337,1.03+.04*gather,1.16-.313*gather,1);
      // Waist is a rigid world frame. Its ellipse encloses the permanent
      // left pocket and cuff, leaving the punching sleeve outside.
      m.coilOffset=.747;
      m.waistR=hipR+.855+.066*gather+.105*snap;
      m.waistDepth=hipD+.604+.143*gather;
      if(tied){m.coilOffset=0;m.waistR=2.641;m.waistDepth=1.314}
      this.obj.position.set(side+m.coilOffset,rise+(tied?.52:.256),fore+.202+.104*gather);
      this.obj.rotation.set(.46*lean,.30*turn,0,'YXZ');this.obj.scale.set(1,1,1);this.obj.updateMatrix();
      m.waistMatrix.multiplyMatrices(this.bones[0],this.obj.matrix);
      m.waist.setFromMatrixPosition(m.waistMatrix);

      // Pull the hinge back with the yoke as the mouth rolls forward.
      const calling=pose==='laugh'?step(0,.211,a):carry;
      const flare=1+.269*calling;
      if(state.lockLid&&state.vulnerable)chin=Math.max(chin,.94);
      if(state.lockLid)jaw=state.vulnerable?2.54:0;
      else if(state.ice>0)jaw=Math.max(jaw,1.72*step(0,.08,state.ice));
      this.mesh.material.uniforms.floorNow.value=state.floor||1;
      const ET=state.endAge??-1;
      if(ET>=0)jaw=1.5;
      const K=KINDS[this.kind],opened=step(.25,1.2,jaw);
      this.mesh.material.uniforms.dye.value.set(...K.dye);this.mesh.material.uniforms.dyeLeg.value.set(...K.leg);this.mesh.material.uniforms.dyeShoe.value.set(...(K.shoe||[1,1,1]));this.mesh.material.uniforms.weave.value=K.weave||0;
      chin+=K.chin*(1-opened)+K.open*opened;headLift+=K.up;
      this.pose(2,1, .044,2.126+headLift+.037*calling,.649+K.fore,headYaw,chin,tilt*(this.kind?.45:1),flare,1,flare);
      const LT=state.taunt??-1,lol=LT>=0&&LT<.8&&!state.vulnerable&&ET<0;let clap=0;
      if(lol&&this.kind===2){this.pose(2,1,.044,2.126+headLift+.12*Math.sin(PI*LT/.8),.649+K.fore,headYaw+TAU*2*step(0,.8,LT),chin+.42*Math.sin(PI*LT/.8),0,1,1,1)}
      if(lol&&this.kind===1){clap=Math.abs(Math.sin(PI*LT/.2));this.pose(2,1,.044,2.126+headLift+.07*clap,.649+K.fore,headYaw,chin-.10*clap,tilt*.45,1,1,1)}
      if(lol&&this.kind===3){clap=(1-Math.cos(TAU*LT/.2667))/2;this.pose(3,2,0,K.lip-.10*clap,0,0,0,0,1-.62*clap,1+.45*clap,1-.62*clap)}
      else if(lol&&this.kind===1)this.pose(3,2,0,K.lip,-K.hinge,0,-.35*clap,0);
      else if(K.flip){if(opened>=.5)this.off(3);else this.pose(3,2,0,K.lip,0,0,0,0,1,1-opened*1.9,1)}else this.pose(3,2,0,K.lip,-K.hinge,0,-Math.min(jaw,K.jaw),0);
      this.clap=lol&&this.kind===1?clap:0;
      if((state.vulnerable||open||state.ice>0||freeLid>.21||teasing>.02||carry>.229)&&jaw>.005&&(!K.flip||opened>=.5))this.pose(4,2,0,K.flip?K.lip-.05:0,0,0,0,0,1,K.flip?clamp(opened*2-1,.05,1):1,1);
      else this.off(4);
      this.rimTop();
      m.mouth.set(0,K.mark??.64,0).applyMatrix4(this.bones[2]);

      const shoulder=this.shoulder.set(-1.429-.166*compression,1.652+.105*compression,.013+.11*compression).applyMatrix4(this.shirtM);
      const elbow=this.elbow.set(elbowX,elbowY,elbowZ);
      const centre=this.centre.set(fistX,fistY,fistZ);
      const v=this.clayAxis;
      // Support of the turned profile in the ground normal. Strike at a
      // slant without grinding its side or the neck through the floor.
      for(let k=0;k<4;k++){
        v.copy(elbow).sub(centre).normalize();
        const h=Math.hypot(v.x,v.z);
        let stop=Math.max(.792*v.y+.379*h,.782*v.y+.416*h,.757*v.y+.485*h,
          .664*v.y+.582*h,.531*v.y+.661*h,.36*v.y+.703*h,.163*v.y+.72*h,
          -.053*v.y+.688*h,-.256*v.y+.607*h,-.404*v.y+.503*h,-.637*v.y+.44*h);
        if(this.kind===1)stop=Math.max(stop,.78*v.y+.52*h,.75*v.y+.62*h,.66*v.y+.68*h,-.14*v.y+.77*h);
        if(centre.y>stop+.014)break;
        centre.y=stop+.014;
      }
      this.wrist.copy(centre).addScaledVector(v,.67);
      // As the torso deflates, elbows and loose cuffs are the last to land.
      if(fall>0){
        const linger=fall-slack;
        this.shirtM.premultiply(this.flatM);
        this.bones[0].copy(this.baseM);
        shoulder.applyMatrix4(this.flatM);
        this.wrist.applyMatrix4(this.flatM);elbow.applyMatrix4(this.flatM);
        elbow.x=mix(elbow.x,-2.073,fall);elbow.y+=1.281*linger;
        elbow.z=mix(elbow.z,1.132,fall);
        this.wrist.set(mix(this.wrist.x,-3.045,fall),this.wrist.y+2.216*linger,mix(this.wrist.z,1.284,fall));
      }
      elbow.x-=.466*(1-fall);
      this.cloth(5,elbow,shoulder,1-.666*fall-.227*compression);
      this.cloth(6,this.wrist,elbow,1-.596*fall-.244*compression);
      this.potQ.setFromUnitVectors(this.up,v);
      this.localPot.compose(centre,this.potQ,this.one);
      this.bones[7].multiplyMatrices(this.bones[0],this.localPot);
      if(fall>0)this.bones[7].multiplyMatrices(this.baseM,this.flatM).multiply(this.localPot);
      m.fist.setFromMatrixPosition(this.bones[7]);
      m.elbow.copy(elbow).applyMatrix4(this.bones[0]);
      shoulder.set(1.405,1.678,.051).applyMatrix4(this.shirtM);
      elbow.set(2.187+side*.369+.107*echo+.036*sway,4.623+(rise-4.12)*.72+.191*echo,.361+fore);
      this.wrist.set(1.355+side,rise-.549,fore+.49);
      if(gatherIn)elbow.x=mix(elbow.x,1.372,gatherIn);
      if(pose==='hands'){
        const down=step(0,.28,u)*(1-step(.605,1,u));
        elbow.lerp(V3(2.131,1.619,1.77),down);
        this.wrist.lerp(V3(1.851,.223,2.614),down);
      }
      if(tied){elbow.set(1.705,3.926,.269);this.wrist.set(1.338,3.077,.613)}
      if(fall>0){
        const linger=fall-slack;
        elbow.applyMatrix4(this.flatM);this.wrist.applyMatrix4(this.flatM);
        elbow.set(mix(elbow.x,2.083,fall),elbow.y+1.216*linger,mix(elbow.z,1.141,fall));
        this.wrist.set(mix(this.wrist.x,3.061,fall),this.wrist.y+2.249*linger,mix(this.wrist.z,1.302,fall));
      }
      this.cloth(14,elbow,shoulder,1-.644*fall);
      this.cloth(15,this.wrist,elbow,1-.6*fall);
      if(fall>0){
        // Collapse the empty sleeve cross sections too. Merely putting
        // the wrists on the paving leaves half the cuff below the slab.
        const h=1-.591*fall;
        for(const id of sleeveBones){
          const e=this.bones[id].elements;
          e[1]*=h;e[5]*=h;e[9]*=h;
          e[13]=y+(e[13]-y)*h+.089*fall;
        }
      }
      if(fall>.54){
        this.off(2);this.off(3);this.off(4);this.off(7);
        m.top.set(0,1.84,0).applyMatrix4(this.bones[1]);m.mouth.copy(m.top);
      }
      for(let i=0;i<3;i++){
        const id=i+11,mark=m.cups[i],appear=pose==='vanish',up=pose==='rise';
        const g=state.ambush?0:appear?step(.086,.189,a):up?1-step(i===real?.501:0,.82,u):0;
        if(g<.003){this.off(id);mark.set(x,y,z);continue}
        const dst=pots&&pots[i];
        const lane=i-1;
        const dx=dst?dst.x-x:lane*1.6,dz=dst?dst.z-z:i===0?.68:i===1?1.39:.5;
        const progress=up?1:step(.091,.464,a);
        const roll=sin(progress*PI);
        const shake=i===real&&appear&&a>.3&&a<.68?sin((a-.3)*PI*17)*motion:0;
        const sx=lane*1.011,sz=.426,side=lane||1;
        const tilt=-side*TAU*progress+shake*.269;
        const height=Math.max(.361*Math.abs(sin(tilt))+.665*Math.max(0,-cos(tilt)),
          .501*Math.abs(sin(tilt))-.145*cos(tilt)+.037);
        const travel=Math.atan2((sz-dz)*side,(dx-sx)*side);
        const px=x+mix(sx,dx,progress)-lane*.137*roll;
        const pz=z+mix(sz,dz,progress);
        const py=y+.012+(height+.235*roll+.027*Math.abs(shake)+.292*(1-step(0,.561,progress)))*g;
        this.pose(id,-1,px,py,pz,travel,0,tilt,g);
        mark.set(0,.356,0).applyMatrix4(this.bones[id]);
      }
      if(!state.ambush&&pose==='rise'&&u>.01&&u<.864){
        const sx=real===0?-1:1;
        const cup=m.cups[real];
        const h=step(.01,.519,u),w=step(.01,.366,u)*(1-step(.51,.88,u));
        this.pose(21,-1,cup.x,Math.max(y+.014,cup.y+.217),cup.z,yaw,0,-.056*sx*h,sx*w,h,Math.max(.03,w));
        const c=this.centre.set(-2.125,5.139,.214).applyMatrix4(this.bones[21]);
        const k=step(.438,.849,u),size=.34+.77*h-.11*k;
        const q=this.wrist.set(.044,2.154+headLift,.718).applyMatrix4(this.bones[1]);
        c.lerp(q,k);
        this.pose(2,-1,c.x,c.y,c.z,yaw+.19*(1-k)*sx,.811+(.795-.811)*k,-.359*sx*(1-k)+.163*k,size);
        this.pose(3,2,0,lip,-hinge,0,0,0);
        this.rimTop();
        m.mouth.set(0,.64,0).applyMatrix4(this.bones[2]);
      }
      const active=pose==="vanish"?1-step(0,.061,a):pose==="rise"?step(.143,.199,a):1;
      this.cinch(tied?0:clamp(state.bind||0,0,.62)*active);
      // The old four driver joints remain the single source of all poses.
      // Never enlarge a previous frame. Scale every freshly sampled world mark with its mesh.
      const O=state.swap?KINDS[state.swap.from]:K;
      const fabric=state.swap?step(.75,1.10,state.swap.t):1;
      const tall=mix(O.tall||1,K.tall||1,fabric);
      if(tall!==1){
        for(let i=0;i<22;i++){
          const a=this.bones[i].elements;
          a[1]*=tall;a[5]*=tall;a[9]*=tall;a[13]=y+(a[13]-y)*tall;
        }
        const a=m.waistMatrix.elements;
        a[1]*=tall;a[5]*=tall;a[9]*=tall;a[13]=y+(a[13]-y)*tall;
        for(const mark of [m.top,m.mouth,m.waist,m.fist,m.elbow,m.footL,m.footR])mark.y=y+(mark.y-y)*tall;
      }
      if(ET<0){
        this.oldFlight=null;
        if(fall<.54)this.headNow.setFromMatrixPosition(this.bones[2]);
      }else if(this.oldFlight!==state.flight){
        this.oldFlight=state.flight;
        this.headFrom.copy(this.headNow);
        if(this.headFrom.y<1)this.headFrom.set(x,y+5.5,z);
      }
      for(let k=1;k<KINDS.length;k++)if(k!==this.kind)for(const i of KINDS[k].ids)this.off(i);
      if(this.kind){
        for(let i=0;i<4;i++){
          const id=KINDS[0].ids[i];this.bones[K.ids[i]].copy(this.bones[id]);this.off(id);
        }
        if(this.kind===1&&fall<=.54)this.pose(34,23,0,.27+this.hop+.12*this.clap,.98);
        else this.off(34);
        if(this.kind===3&&state.atk==='roll'&&pose==='dash'){
          const q=yaw-PI/2+u*TAU,s=u*TAU*4.6/1.58,h=1.86+.04*Math.abs(sin(s*4));
          const cx=x+4.6*sin(q),cz=z+4.6*cos(q);
          this.pose(30,-1,cx,y+h,cz,q,PI/2+.16,0);
          this.bones[30].multiply(this.rollMatrix.makeRotationY(-s)).multiply(this.rollMatrix.makeTranslation(0,-.62,0));
          this.pose(31,30,0,.42,0);this.off(32);
        }
        if(ET>=0){
          // The empty shirt drops onto the yard. Anchor the lens to the collar,
          // never to the flying canopy.
          const T=ET,c=this.headFrom,go=step(.10,.94,T),turn=step(.04,.78,T);
          const wx=cos(yaw),wz=-sin(yaw),ax2=-sin(yaw),az2=-cos(yaw);
          this.pose(30,-1,c.x+(ax2*5+wx*2)*go,c.y+25*go,c.z+(az2*5+wz*2)*go,yaw+TAU*1.6*go,.55*turn,-.5*turn);
          for(const q of [11,12,13,31])this.off(q);
          this.pose(32,30,0,K.lip-.05,0,0,0,0,1,step(0,.14,T)*.84+.16,1);
          const f=Math.max(.80,2.9-16*T*T),hit=Math.sqrt((2.9-.80)/16);
          this.pose(33,-1,x-2.2*wx+1.9*sin(yaw),y+f,z-2.2*wz+1.9*cos(yaw),yaw,.10,.18+.16*Math.sin((T-hit)*30)*Math.exp(-7*Math.max(0,T-hit))*(T>hit?1:0));
        }
        if(state.swap){
          // the old one comes apart into his own parts, the new one lands in the collar at .75
          const T=state.swap.t,oi=O.ids,b2=this.bones[K.ids[0]];
          const p=V3().setFromMatrixPosition(b2);
          const out=V3(x*.4+2.2,y+11,-16.4);
          const path=T<.28?0:clamp((T-.28)/.47,0,1);
          const yaw0=yaw+TAU*1.5*(1-path);
          if(T<.28){
            for(const id of K.ids)this.off(id);
            this.off(34);
          }else if(path<1){
            const c=out.clone().lerp(p,path);c.y+=3.2*4*path*(1-path)*.6;
            this.pose(K.ids[0],-1,c.x,c.y,c.z,yaw0,-1.2*(1-path),0,.78+.22*path);this.pose(K.ids[1],K.ids[0],0,K.lip,K.flip?0:-K.hinge,0,0,0);this.off(K.ids[2]);
            if(this.kind===1)this.pose(34,23,0,.27,.98);
          }
          if(T<.95)this.off(K.ids[3]);
          else if(T<1.08){
            const k=step(.95,1.08,T);
            const f=this.bones[K.ids[3]].elements;
            f[13]+=1.1*(1-k);
          }
          // to the right of the picture, never over Aman
          const side=V3(cos(yaw),0,-sin(yaw)),fw=V3(sin(yaw),0,cos(yaw)),G=T*T*12;
          const X=(u,w)=>x+side.x*u+fw.x*w,Z=(u,w)=>z+side.z*u+fw.z*w;
          this.off(oi[2]);
          if(state.swap.from===0){this.off(oi[0]);
            this.pose(oi[1],-1,X(-.6-2.2*T,.5),y+Math.max(.12,5.4+7*T-G*1.5),Z(-.6-2.2*T,.5),yaw,6*T,4*T);
          }else if(state.swap.from===1){
            const f=1-.62*step(0,.07,T),h=Math.max(1.06,4.9+1.5*T-G*1.3);
            const u=1.0+6.6*T;
            this.pose(oi[0],-1,X(u,1.2),y+h,Z(u,1.2),yaw,PI/2*step(.05,.30,T),0,1,f,1);
            this.bones[oi[0]].multiply(this.rollMatrix.makeRotationY(-u/1.04));
            const L=Math.max(.10,5.6+10*T-G*1.55),spin=L<.2?1:0,w=.5*Math.max(0,1-(T-.80)/.40);
            this.pose(oi[1],-1,X(-2.6-1.0*T,2.2),y+L,Z(-2.6-1.0*T,2.2),0,0,0);
            const m4=this.rollMatrix,tt=38*(1-(1-Math.min(T,1))**2);
            this.bones[oi[1]].multiply(m4.makeRotationY(tt)).multiply(m4.makeRotationX(spin?w:5*T)).multiply(m4.makeTranslation(0,0,-O.hinge));
            this.pose(34,oi[1],0,.27,.98);
          }else{
            const land=step(.0,.34,T),k=clamp((T-.34)/.5,0,1),r=.3+1.2*k,q=k*TAU*1.6,fall=step(.80,1.0,T);
            const u=mix(.6,2.9,land)+r*sin(q)+3.2*step(.86,1.2,T)*(T-.86)*3,w=mix(.6,1.6,land)+r*cos(q)*.6;
            const h=mix(mix(4.9,1.04,land)+1.3*sin(PI*land),1.06,fall);
            this.pose(oi[0],-1,X(u,w),y+h,Z(u,w),q,0,(.10+.30*k)+1.15*fall);
            this.bones[oi[0]].multiply(this.rollMatrix.makeRotationY(-TAU*3.4*T));
            this.pose(oi[1],oi[0],0,O.lip,-O.hinge);
          }
          this.pose(oi[3],-1,X(-3.2-1.6*T,.6),y+Math.max(.82,2.4-G),Z(-3.2-1.6*T,.6),yaw,0,2.6*T);
          const q=fabric,U=this.mesh.material.uniforms;
          U.weave.value=(q<.5?O:K).weave||0;
          for(const [id,key] of [['dye','dye'],['dyeLeg','leg'],['dyeShoe','shoe']]){
            const a=O[key]||[1,1,1],b=K[key]||[1,1,1];
            U[id].value.set(mix(a[0],b[0],q),mix(a[1],b[1],q),mix(a[2],b[2],q));
          }
        }
      }else this.off(34);
      return m;
    }
  };
})();

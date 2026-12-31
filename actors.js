
"use strict";
const SKIN=0xe48c58, REDSKIN=0xa44b36, CUFF=0xcd5c31, BURNT=0x8c3323;
const PANTS=0x382e37, DEEP=0x231e28;
function cutShirt(d){
  // The waist is the centre of the turn. Hang the cloth from the shoulders.
  d.on(1);
  d.loft([[-.048,.258,.168],[.04,.23,.16],[.136,.265,.187,-.004,.004,.012],
    [.269,.274,.178],[.39,.312,.171,0,.013],[.493,.343,.182],[.559,.289,.149],
    [.591,.171,.112],[.595,.108,.089]],0xc5582d,0x873321,1.27,22,
    (i,a)=>1+.017*Math.sin(a*7+i/2)+.025*Math.cos(a*4));
  // The cloth folds out over the shoulders. It never covers the nape.
  d.loft([[.556,.174,.136],[.571,.171,.139,0,0,.007,-.009],
    [.606,.115,.101,-.004,0,-.009,-.002],[.608,.096,.088]],0xb84c26,BURNT,.7,20);
  d.loft([[.574,.111,.092],[.622,.099,.089],[.685,.087,.085,0,-.003],[.72,.084,.082,0,-.006]],SKIN,REDSKIN,.54);
  d.loft([[.713,.085,.084,0,-.006,-.006,.008],[.738,.091,.091,0,-.008],[.839,.099,.088,0,-.02]],0xc76a45,REDSKIN,.31);
  for(const s of [-1,1]){
    d.patch([[s*.232,.382,.126],[s*.156,.249,.165],[s*.30,.459,.096]],0x99351f);
    d.patch([[s*.065,.046,.155],[s*.231,.198,.131],[s*.186,.109,.152]],0x89301e);
    d.patch([[s*.242,.545,.099],[s*.171,.58,.119],[s*.247,.536,.121]],0xea7442);
    d.patch([[s*.183,-.128,.2],[s*.1,.015,.16],[s*.225,-.063,.162]],0x993f27);
    d.tube([[s*.115,.57,.117,.004],[s*.24,.551,.122,.006],[s*.314,.504,.098,.003]],0x6e291e,0x6e291e,0,4);
  }
  d.tube([[-.155,.558,.087,.006],[-.086,.548,.137,.006],[.005,.543,.161,.007],[.085,.55,.149,.005],[.17,.563,.095,.002]],0x611e1a,0x611e1a,0,4);
  // Concentrate the folds at the elbows, shoulder blades and belt.
  for(const s of [-1,1]){
    const seam=(x,y,z)=>[x*s,y,z];
    d.patch([seam(.31,.48,.081),seam(.247,.346,.126),seam(.236,.289,.129),seam(.245,.383,.139)],0x87301a);
    d.tube([[s*.287,.555,.083,.002],[s*.242,.493,.139,.005],[s*.238,.408,.135,.003],[s*.192,.344,.145,.001]],0x64201a,0x64201a,0,5);
    d.patch([seam(.251,.154,.098),seam(.119,.118,.174),seam(.027,.060,.192)],0x933720);
    d.patch([seam(.213,.202,.132),seam(.171,.102,.163),seam(.251,.127,.111)],0x922f1c);
    d.patch([seam(.251,.511,.139),seam(.175,.472,.177),seam(.142,.483,.167)],0x9b3922);
  }
  // Delayed shirttail.
  d.on(4);
  d.loft([[-.178,.344,.241,0,.01,-.021,-.037],[-.156,.344,.235,0,.008,-.018,-.034],[-.053,.28,.187],[.035,.232,.166]],0xc75931,0x903523,1,22);
  d.on(5);
  // Three plies wind together. A few strands pull free from the frayed end.
  for(let j=0;j<3;j++){
    const knots=[];
    for(let i=0;i<=80;i++){
      const t=TAU*i/80,b=t*14+j*TAU/3;
      knots.push([Math.sin(t)*(.284+.017*Math.sin(b)),.045+Math.cos(b)*.017-.017*Math.cos(t),Math.cos(t)*(.202+.018*Math.sin(b)),.019]);
    }
    d.tube(knots,[0xc28a51,0xe3ac6b,0xb97a44][j],0x6f3925,.47,5);
  }
  for(let j=0;j<4;j++){
    const knots=[];
    for(let i=0;i<=10;i++){
      const t=i*TAU/10;
      knots.push([-.224+Math.sin(t)*.061+j*.009,.033+Math.cos(t)*.057,.144+j*.016-.025*Math.sin(t*2+j),.017]);
    }
    d.tube(knots,j%2?0xeeaf60:0xba713f,0x66301f,.6,6);
  }
  for(let j=0;j<4;j++){
    d.on(6+j);
    for(let k=0;k<3;k++){
      const knots=[];
      for(let i=0;i<=14;i++){
        const t=i/14, b=t*TAU*2+k*TAU/3;
        knots.push([t*.201,.014*Math.sin(b),.014*Math.cos(b),.014]);
      }
      d.tube(knots,[0xca8851,0xdca166,0xbe7543][k],0x754127,.38,5);
    }
  }
  for(let i=0;i<11;i++){
    const t=(i-5)/5;
    d.tube([[.166,0,0,.012],[.215,.025*t,.012*Math.sin(i),.016],[.273,.041*t+.008*Math.sin(i),.016,.011],[.38-.052*Math.abs(t)-.015*Math.sin(i*3),.05*t-.031*Math.cos(i*2),.03,.001]],
      i%2?0xcc864b:0xb87249,0x713a24,.38,5);
  }
}
function cutHead(d){
  // The face also exists on the back-facing model. The reverse shot uses
  // the same skin and outline colours as the separately painted close-up.
  d.on(2);
  d.loft([[-.135,.053,.056,0,-.077],[-.092,.107,.116,0,-.027],[-.029,.137,.124],
    [.051,.148,.142],[.123,.146,.128],[.162,.094,.109],[.182,.047,.062]],SKIN,0xb35939,1.04,18);
  for(const s of [-1,1]){
    d.egg(.14*s,-.007,.008,.034,.057,.032,SKIN,REDSKIN,.69,10,6);
    d.egg(.152*s,-.012,.032,.013,.025,.011,0x993d31,0x87382e);
    d.egg(.057*s,.017,-.125,.046,.018,.014,Paper,0xe9d2bf,.63);
    d.egg(.052*s,.017,-.138,.012,.015,.009,0x312129,0x2b1721);
    d.tube([[s*.012,.04,-.148,.004],[s*.081,.082,-.129,.013],[s*.117,.063,-.088,.001]],Black,Black,0,6);
  }
  d.patch([[-.013,.035,-.148],[0,-.041,-.178],[.023,-.048,-.139]],0xbb5b39);
  d.tube([[-.035,-.082,-.143,.002],[0,-.078,-.152,.005],[.041,-.079,-.14,.001]],0x722e22,0x6f2924,0,5);
  d.on(3);
  const hair=0x28232c,low=0x17151c;
  d.egg(0,.093,.032,.171,.152,.168,hair,low,1.06,18,12);
  // Deliberate, curved silhouettes rather than a radial fringe.
  const locks=[
    [[-.137,.074,.03,.047],[-.18,.132,.024,.052],[-.172,.202,.024,.028],[-.131,.239,.036,.003]],
    [[-.087,.144,.112,.045],[-.116,.207,.102,.044],[-.183,.244,.052,.021],[-.214,.233,.025,.002]],
    [[-.129,.142,.10,.058],[-.177,.116,.08,.045],[-.193,.078,.037,.02],[-.191,.041,.01,.001]],
    [[-.118,.088,.133,.067],[-.066,.198,.15,.064],[.011,.249,.115,.038],[.045,.293,.084,.021],[.033,.318,.076,.001]],
    [[-.082,.13,.115,.053],[-.021,.209,.151,.064],[.06,.236,.136,.038],[.108,.278,.096,.018],[.117,.313,.078,.002]],
    [[-.151,.119,.107,.042],[-.1,.186,.175,.048],[.033,.213,.178,.034],[.105,.236,.139,.002]],
    [[-.07,.14,.18,.039],[.025,.162,.205,.057],[.134,.205,.171,.044],[.195,.248,.141,.027],[.223,.296,.117,.002]],
    [[.005,.148,.159,.069],[.102,.183,.173,.069],[.21,.205,.114,.046],[.28,.259,.087,.005]],
    [[.065,.136,.09,.081],[.173,.167,.089,.058],[.245,.201,.078,.027],[.282,.225,.06,.001]],
    [[.083,.093,.106,.067],[.171,.116,.125,.064],[.25,.144,.091,.029],[.313,.186,.047,.001]],
    [[-.025,.09,.17,.036],[.106,.075,.179,.066],[.222,.106,.084,.031],[.283,.147,.054,.001]],
    [[.066,.063,.087,.058],[.154,.027,.128,.046],[.233,.048,.096,.022],[.26,.08,.047,.001]],
    [[-.034,.043,.14,.061],[.051,.015,.161,.042],[.135,-.004,.106,.036],[.199,.005,.074,.003]],
    [[-.058,.033,.129,.044],[-.011,-.009,.147,.037],[.084,-.03,.109,.029],[.136,-.054,.083,.003]],
    [[-.13,.033,.086,.018],[-.073,-.01,.113,.052],[.014,-.055,.089,.033],[.097,-.085,.063,.002]],
    [[-.125,.112,-.042,.051],[-.163,.085,-.098,.038],[-.174,.035,-.105,.02],[-.144,-.016,-.097,.002]],
    [[-.013,.176,-.089,.061],[-.068,.12,-.146,.056],[-.084,.064,-.165,.024],[-.06,.005,-.18,.001]],
    [[-.06,.189,-.061,.048],[.027,.178,-.111,.062],[.094,.145,-.141,.044],[.154,.078,-.117,.003]],
    [[.015,.155,-.117,.057],[.081,.111,-.161,.043],[.144,.095,-.114,.02],[.176,.036,-.075,.001]]
  ];
  for(let i=0;i<locks.length;i++){
    d.on([1,3,4].includes(i)?37:[6,7,8].includes(i)?38:[9,10,11].includes(i)?39:3);
    d.tube(locks[i],i%4===1?0x332b33:hair,low,i<12?.86:.64,8,.72);
    if([3,5,6,7,10].includes(i)){
      const strand=locks[i].map(([x,y,z,r],j)=>[x+.005,y+r*.34,z+r*.71,j===1?.007:.001]);
      d.tube(strand,0x51404a,0x352a35,0,4);
    }
  }
  // The wind moves small groups separately. Each curl is rooted under the
  // solid crown, so the outline can change without opening gaps in the scalp.
  const curl=(joint,points)=>{
    d.on(joint);
    d.tube(points,hair,low,.53,6,.69);
    d.tube(points.map(([x,y,z,r])=>[x,y+r*.52,z+r*.59,.19*r]),0x69504b,0x403543,0,4);
  };
  curl(37,[[-.046,.175,.03,.043],[-.086,.246,.031,.028],[-.083,.297,.035,.016],[-.048,.336,.031,.008],[.008,.344,.024,.001]]);
  curl(37,[[-.142,.137,.056,.034],[-.185,.21,.056,.024],[-.168,.265,.04,.011],[-.128,.288,.034,.002]]);
  curl(38,[[.017,.201,.109,.034],[.095,.254,.113,.023],[.152,.309,.102,.012],[.174,.349,.097,.006],[.154,.38,.087,.001]]);
  curl(38,[[.131,.154,.125,.036],[.225,.181,.12,.019],[.29,.222,.108,.012],[.311,.268,.073,.002]]);
  curl(39,[[.122,.062,.105,.031],[.221,.075,.105,.022],[.275,.106,.087,.01],[.291,.147,.071,.001]]);
  curl(39,[[-.103,.055,.131,.017],[-.139,.034,.126,.014],[-.166,-.013,.107,.01],[-.151,-.052,.084,.001]]);
  curl(39,[[-.043,.014,.133,.019],[-.001,-.043,.112,.013],[.058,-.078,.096,.006],[.073,-.101,.059,.001]]);
}


function cutLimbs(d,b,f){
  const fold=(x,y,z)=>[f*x,y,z];
  d.on(b); // fore-shortened thighs
  d.loft([[-.12,.14,.121],[.01,.164,.145],[.29,.149,.145],[.59,.126,.115],[.85,.109,.117],
    [.94,.119,.106],[1.07,.084,.098]],PANTS,DEEP,1.25,14,(i,a)=>1+.05*Math.sin(5*a+i*.71));
  d.patch([fold(-.108,.28,.091),fold(-.024,.69,.129),fold(.018,.61,.121)],0x241b26);
  d.on(b+1);
  d.loft([[-.113,.084,.094],[.039,.124,.116],[.15,.117,.125],[.39,.124,.111],[.65,.099,.096],
    [.73,.11,.107,.012],[.825,.102,.116,-.006,0,.023],[.89,.122,.113,0,0,.012],
    [.969,.104,.093],[1.032,.089,.092]],PANTS,DEEP,1.21,15,
    (i,a)=>1+.055*Math.cos(a*4-i*.88));
  d.patch([fold(.02,.021,.11),fold(-.102,.086,.075),fold(-.061,.19,.126)],0x231e28);
  for(const k of [-1,1]){
    const p=(x,y,z)=>[f*x,y,k*z];
    d.patch([p(.101,.068,.074),p(-.059,.133,.139),p(.017,.126,.135)],0x211923);
    d.patch([p(-.084,.114,.09),p(.039,.312,.111),p(-.036,.226,.121)],0x241b26);
    d.tube([p(.092,.805,.066).concat(.004),p(.023,.755,.118).concat(.006),p(-.075,.806,.103).concat(.003)],0x231b26,0x231b26,0,4);
    d.patch([p(.024,.695,.095),p(-.081,.735,.089),p(-.061,.76,.102)],0x201821);
    d.patch([p(.097,.87,.068),p(-.064,.892,.12),p(.015,.925,.125)],0x241b26);
  }
  d.on(b+2);
  d.loft([[.012,.115,.208,0,-.056],[.024,.123,.222,0,-.061],[.069,.121,.221,0,-.06],
    [.08,.113,.206,0,-.061]],0xeddac2,0x927c75,.91,18);
  d.loft([[.064,.114,.211,0,-.059],[.1,.118,.205,0,-.053],[.131,.114,.171,0,-.026],
    [.182,.105,.127,0,.021],[.209,.091,.089,0,.021]],0xa79994,0x544954,1.05,16);
  d.patch([fold(.101,.079,.06),fold(.12,.077,-.052),fold(.11,.145,-.018),fold(.088,.16,.075)],0xdbccbe);
  for(let i=0;i<3;i++)d.tube([[-.062,.125+.019*i,-.16+.033*i,.005],[.064,.126+.019*i,-.16+.033*i,.006]],Paper,Paper,.25,5);
  d.tube([[-.112,.076,.031,.004],[-.08,.075,.128,.005],[0,.076,.161,.006],[.078,.075,.129,.005],[.112,.076,.023,.004]],0x4b3c3c,0x4b3c3c,0,5);
  d.patch([[-.032,.083,.161],[.032,.083,.161],[.042,.174,.157],[-.033,.183,.154]],0x8a7370);
  d.loft([[.139,.098,.11,0,.003],[.175,.114,.125,0,.016],[.236,.109,.12,0,.01],[.255,.084,.084]],PANTS,DEEP,.89,14);
  // Upper arm and a rolled sleeve, with a second seam at the elbow.
  d.on(b+3);
  d.loft([[-.19,.073,.093],[-.055,.128,.13],[.13,.138,.137],[.44,.107,.111,.007],
    [.59,.11,.097,-f*.014],[.68,.12,.115,f*.013],[.78,.093,.091],[.83,.111,.113],
    [.94,.091,.098]],CUFF,BURNT,.92,15,(i,a)=>1+.04*Math.sin(4*a+i));
  d.loft([[.737,.094,.099],[.787,.13,.126,0,0,.021],[.848,.123,.126],[.867,.126,.142,0,0,.034],
    [.929,.12,.119],[.953,.092,.085]],0xd56333,0x8a331c,.8,16);
  d.patch([fold(-.069,.33,.108),fold(.09,.599,.076),fold(.07,.647,.092)],0x742714);
  d.patch([fold(-.087,.61,.084),fold(.063,.673,.101),fold(.044,.724,.112)],0x9e381e);
  for(const sign of [-1,1]){
    const point=(x,y,z)=>[x,y,sign*z];
    d.tube([point(-.094,.772,.084).concat(.003),point(-.008,.763,.139).concat(.006),point(.089,.824,.106).concat(.006),point(.114,.841,.023).concat(.002)],0x662119,0x662119,0,5);
    d.patch([point(-.09,.441,.084),point(.059,.682,.118),point(.044,.589,.123)],0x762616);
    d.patch([point(.087,.471,.081),point(-.008,.677,.129),point(.061,.594,.111)],0x8c321f);
    d.patch([point(.108,.816,.067),point(.018,.845,.136),point(.042,.89,.134)],0xea7841);
  }
  d.on(b+4);
  d.loft([[-.157,.076,.077],[-.06,.092,.093],[.05,.083,.081],[.236,.084,.085],
    [.45,.069,.067],[.86,.047,.051],[1.065,.042,.045]],SKIN,REDSKIN,.98,13);
  d.patch([fold(.016,.745,.052),fold(-.044,.996,.029),fold(.016,.962,.044)],0xb45c39);
  d.on(b+5);
  // Palms, four separately curled fingers, tapered phalanges and thumb.
  d.loft([[-.042,.04,.032],[.024,.059,.042],[.081,.076,.044,.009*f],[.117,.068,.036,.012*f],[.126,.052,.032,.012*f]],SKIN,REDSKIN,.82,12);
  for(let j=0;j<4;j++){
    const x=f*(j*.035-.042),h=[.165,.175,.153,.134][j];
    d.tube([[x,.095,.019,.019],[x+f*.011,h-.019,.024,.019],
      [x+.014*f,h,-.011,.018],[x+.011*f,h-.013,-.052,.016],[x+.006*f,h-.057,-.057,.012]],SKIN,REDSKIN,.52,7);
    if(j>0)d.tube([[x-.005*f,.072,.045,.001],[x-.011*f,.10,.046,.004],[x-.009*f,h-.004,.036,.002]],0x72331f,0x72331f,0,4);
  }
  d.tube([[-f*.031,.021,.007,.027],[-f*.087,.052,-.001,.026],[-f*.09,.111,-.015,.024],
    [-f*.066,.151,-.031,.018],[-f*.05,.149,-.025,.012]],0xef9d63,REDSKIN,.6,8);
  // Open grip used for the snack. Each fingertip follows its diameter.
  d.on(f<0?40:41);
  d.loft([[-.022,.045,.035],[.027,.061,.043],[.075,.076,.045,0,-.015],[.102,.062,.026,0,-.018]],SKIN,REDSKIN,.73,14);
  for(let j=0;j<4;j++){
    const x=f*(.036*j-.046),ht=[.216,.224,.207,.181][j],wrap=x*x*4.8;
    d.tube([[x,.071,-.004,.019],[x*1.17,.121,.036-wrap,.018],[x*1.16,ht-.026,.045-wrap,.017],[x*1.12,ht,.036-wrap,.013]],SKIN,REDSKIN,.48,7);
  }
  d.tube([[-.043*f,.015,0,.024],[-.087*f,.074,-.018,.026],[-.11*f,.108,-.048,.023],
    [-.114*f,.149,-.074,.018],[-.108*f,.167,-.099,.011]],0xef9d63,REDSKIN,.54,8);
}
function makeBrother(scene){
  const d=new Drawing();
  d.on(0);d.egg(0,.825,0,.278,.167,.181,PANTS,DEEP,.95);
  cutShirt(d);cutHead(d);cutLimbs(d,10,-1);cutLimbs(d,16,1);cutSteps(d);
  return new Puppet(scene,d.bake(),1.32);
}
// Position and lens are continuous. The silhouette is exposed on twos
// at 24 fps. Secondary joints follow the preceding exposure.
function actBrother(r,g,hero,yaw,clock){
  const p=g.p;
  const braced=g.cine?.kind==="catch"&&g.slow>0;
  const t=snap12(clock),stats=g.skills;
  const choice=g.choice,after=g.clock-(choice?.chosenAt??-9);
  const learning=g.phase==="choice"||after<.36;
  const spin=learning?smooth((choice.elapsed-.51)/.464):0;
  const chosen=after<.36?smooth(after/.312):0;
  const twins=g.roof?.beat==="twins";
  const flying=(stats.legs===5&&g.phase==="play"&&!twins) ? .147+.031*Math.sin(t*6):0;
  const stepAt=(part,n)=>stats[part]<n?0:
    g.up?.part===part&&g.up.level===n?smooth((g.clock-g.up.at)/.32):1;
  const gesture=g.phase==="cleared"&&g.floor.number===2?g.clock-g.wonAt:-1;
  const fingers=g.clock-g.blockAt<.65;
  const raising=fingers?1:gesture>=0?smooth((gesture-.201)/.25)*(1-smooth((gesture-1.17)/.286)):0;
  const showWay=g.clock-g.waiterAt;
  const palm=showWay<.997?smooth(showWay/.15)*(1-smooth((showWay-.64)/.34)):0;
  const newPose=braced!==r.braced||t!==r.exposure||r.gen!==g.generation;
  if(newPose){
    if(r.gen!==g.generation){r.lastHold=0;r.bend=0;r.guide=0;r.gen=g.generation}
    r.braced=braced;r.exposure=t;r.stride=p.travel*5.25;const stride=r.stride;
    const outro=g.phase==="cleared"&&g.floor.number===1?g.clock-g.wonAt:-1;
    const late=r.lastHold,h=outro>=.16&&outro<.73?1:p.hold?move01((p.heldFor+.06)/.45):0;
    r.lastHold=braced?1:h;
    r.lastBend=r.bend;
    const hear=outro>.13&&outro<.86?move01((outro-.13)/.12)*move01((.86-outro)/.14):0;
    const a=r.act={h:braced?1:h,late,hear,step:Math.sin(stride)*p.walking,walk:p.walking,
      dash:p.dashLeft>0?Math.sin(PI*move01(p.dashLeft/g.dash.duration)):0,
      send:outro>.71&&outro<.95?Math.sin((outro-.71)*PI/.24):p.recoil>0?Math.sin(PI*((p.recoil/.26)**1.75)):0,
      hurt:g.flash>.10?1:0,lean:clamp(p.vx/6,-1,1),slow:g.slow>0};
    r.bend=a.lean*.6+a.dash*(p.dx<0?-1:1);
    r.guide+=Math.atan2(Math.sin(yaw-r.guide),Math.cos(yaw-r.guide))*.78;
    if(g.phase==="ready"||learning)r.guide=0;
  }
  const {h,late,hear,walk,step,dash,send,hurt,lean}=r.act,stride=r.stride;
  const ear=hero.x>4.9?-1:1;
  const q=g.phase==="lost"?1:0;
  const bounce=.047*walk*Math.abs(step)+.013*Math.cos(t*3.2);
  const pick=twins&&g.roof.pick;
  const toy=pick?g.roof.live-pick.at:-2,kick=pick?.kick?Math.sin(PI*move01((toy-.566)/.374)):0;
  const nibble=pick?.eating?g.roof.live-pick.eating:-1;
  const raised=pick?smooth(toy/.184)*(1-smooth((nibble-.241)/.278)):0;
  const liftFood=pick?smooth((toy-.089)/.304):0,bite=nibble>0?smooth(nibble/.221):0;
  const hips=.97-.055*kick-.066*h-.155*dash+.065*walk-.10*send+bounce-q*.28;
  const tilt=-.028+.18*kick-.34*send-.23*dash-.22*walk+.16*hurt-q*.51,roll=-r.bend*.28+step*.053;
  const twist=.1*step+.068*Math.cos(t*2.15)*(1-h)-.18*send;
  const evade=learning&&choice.selection==="legs"?chosen:0;
  const swing=learning&&choice.selection==="shoulder"?Math.sin(chosen*PI):0;
  r.pose(0,-1,hero.x+.384*evade,flying,hero.z,r.guide);
  for(let i=22;i<=36;i++)r.off(i);
  r.pose(1,0,0,hips-.176*evade,0,twist-.124*spin+.561*swing,tilt-.191*swing,roll-.252*evade);
  r.pose(2,1,0,.816,-.028,-twist*.58-.391*h*(1-hear)-ear*.82*hear,-tilt*.5+.033-.18*send-.075*hear,-roll*.42+.158*ear*hear);
  r.pose(3,2,0,0,0,.14*r.lastBend,-.03+.012*Math.sin(t*7)+stepAt("shoulder",2)*.154,.02*Math.sin(t*6)-.12*r.lastBend,1,1+.047*stepAt("shoulder",2),1+.19*stepAt("shoulder",2));
  for(let i=0;i<3;i++){
    const sway=.062*Math.sin(t*5.4-i*.93)+.027*Math.sin(t*8.7-i*.41)-.05*r.lastBend;
    r.pose(37+i,3,0,0,0,.26*sway,-.35*sway,sway);
  }
  r.off(40);r.off(41);
  if(stats.shoulder>=1)r.pose(31,1,0,0,0,0,0,0,1,.982+.018*stepAt("shoulder",1),1);
  if(stats.shoulder===5)r.pose(30,1,0,.006*Math.sin(t*8.5),0,.088*Math.sin(t*6),-.033-.105*Math.sin(t*7),0,1,1,1+.17*Math.cos(t*14));
  r.pose(32,1,-.312,-.169,.142,-.184,-.09-.31*walk,.059*Math.cos(t*4)+.16*step);
  if(g.cup)r.pose(33,32,0,0,0);
  r.pose(4,1,0,.007,0,.02*late,.079*walk,.047*r.lastBend,1.058,1,1.086);
  r.pose(5,1,0,-.003,0,0,-tilt*.16);
  const resting=(twins||learning)?[[.204,.031,.159],[.232,-.085,.279],[.211,-.237,.336],
    [.182,-.395,.362],[.149+.035*Math.sin(t*4.7-1.86),-.554,.397]]:null;
  for(let i=0;i<4;i++){
    const swing=Math.sin(t*4.7-.62*i);
    if(resting){
      // At rest the loose end hangs down the back. It is outside the shirt
      // hem and clear of either shin, regardless of which child steps up.
      const o=resting[i],n=resting[i+1],dx=n[0]-o[0],dy=n[1]-o[1],dz=n[2]-o[2],len=Math.hypot(dx,dy,dz);
      r.pose(6+i,5,...o,Math.atan2(-dz,dx),0,Math.asin(dy/len),len/.2,1,1);
      continue;
    }
    const angle=i?.07+.074*swing+.067*h:-.731+.11*swing-.09*send+.12*r.lastBend;
    const yaw=i?-.068*swing:-.66-.086*swing-.3*walk;
    r.pose(6+i,i?5+i:5,i?.2:.218,i?0:.024,i?0:.161,yaw,0,angle);
  }
  for(const side of [-1,1]){
    const b=side<0?10:16;
    const phase=step*side,wide=.526+.167*h-.305*walk+.13*dash;
    const lift=Math.max(0,Math.cos(stride)*side)*walk;
    const toe=[side*wide,.013+.24*lift,phase*.445+.024];
    const knee=[side*(wide*.795+.03),.521+.059*phase-.058*h-.11*dash+.101*lift-.24*q,
      -.205+.23*phase+.086*h-.091*lift+(pick&&pick.side===side?.22*kick:0)];
    r.limb(b,0,[.134*side,hips-.079,0],knee);
    const j=side>0?0:1,ankle=[toe[0],toe[1]+.139,toe[2]];
    const trouser=stepAt("legs",j+1),sleeve=stepAt("arms",j+1);
    const blendJoint=(a,b,u)=>[mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u)];
    r.limb(b+1,0,knee,trouser?blendJoint(knee,ankle,1-.56*trouser):ankle);
    if(trouser)r.limb(24+j,0,knee,ankle);
    r.pose(b+2,0,...toe,-side*(.61+.315*h-.58*walk),-.18*lift,-side*.022);
    const shoulder=[side*.27,.472,.002];
    const span=(.467+.191*h-.127*send-.169*dash-.101*walk)*side;
    const elbow=[span,.158+.179*h+.117*send+.152*dash+.133*walk,.045+phase*.27-.274*send];
    const wrist=[(.617+.279*h-.541*send-.257*walk)*side,
      -.114+.637*h+.527*send+.216*walk+.088*phase+.191*dash,-.11-.121*h-.43*send+phase*.411-.19*walk];
    // Tuck the near elbow and turn to listen. The hand comes up under
    // the plate, then snaps forward on the next pose to launch it.
    if(hear&&side===ear){
      const hand=[side*.736,.134,-.369];
      const tuck=[side*.429,.072,.068];
      for(let axis=0;axis<3;axis++){
        elbow[axis]=mix(elbow[axis],tuck[axis],hear);
        wrist[axis]=mix(wrist[axis],hand[axis],hear);
      }
    }
    if(braced){
      if(side<0){
        elbow.splice(0,3,-.49,.39,-.241);
        wrist.splice(0,3,-.13,.623,-.581);
      }else{
        elbow.splice(0,3,.493,.197,.223);
        wrist.splice(0,3,.409,.096,-.073);
      }
    }

    const bend=(a,b,f)=>{
      for(let k=0;k<3;k++){
        elbow[k]=mix(elbow[k],a[k],f);wrist[k]=mix(wrist[k],b[k],f);
      }
    };
    if(spin){
      if(side<0)bend([-.471,.339,-.242],[-.133,.594+.035*chosen,-.567],spin);
      else bend([.487,.166,.091],[.36,.126,-.122],spin);
      if(side>0&&swing)bend([.418,.431,-.302],[.29,.731,-.703],swing);
    }
    if(raised){
      if(side===pick.side){
        // The hand lifts the snack, folds back to the mouth, then lowers.
        const a=liftFood;
        bend([mix(.488,.398,bite)*side,mix(mix(.205,.81,a),.334,bite),mix(mix(-.368,-.18,a),-.261,bite)],
             [mix(mix(.735,.564,a),.057,bite)*side,mix(mix(-.174,1.185,a),.566,bite),mix(mix(-.672,-.096,a),-.174,bite)],raised);
      }
      else bend([.449*side,.134,.066],[.466*side,.017,.056],raised);
    }
    if(raising&&side>0)bend([.506,.249,-.215],[.466,.591,-.379],raising);
    if(palm&&side<0)bend([-.629,.262,.064],[-.998,.395,.132],palm);
    if(sleeve)r.limb(22+j,1,shoulder,elbow);
    r.limb(b+3,1,shoulder,sleeve?blendJoint(shoulder,elbow,1-.59*sleeve):elbow);
    if(stats.arms>=3+j)r.limb(26+j,1,shoulder,elbow);
    if(stats.shoulder>=3+j)r.pose(28+j,1,0,0,0);
    r.limb(b+4,1,elbow,wrist);
    if(raised>.005&&side===pick.side){
      r.off(b+5);r.pose(side<0?40:41,1,...wrist,side*(bite*.416-.17),-.085+.084*bite,-side*.075);
    }else if(raising>.29&&side>0){
      r.off(b+5);r.pose(fingers?35:34,1,...wrist,-.27,-.018,.032,1.04);
    }else if(side<0&&(palm>.155||braced||spin>.1)){
      r.off(b+5);
      if(palm)r.pose(36,1,...wrist,.04,.62,1.03,1.04);
      else r.pose(36,1,...wrist,-.04,-.66,-.36,1.06);
    }else r.pose(b+5,1,...wrist,-side*(.17+.56*h),
       -2.81+2.71*h-.81*send+walk*.69-(side===ear?1.06*hear:0)+1.22*spin,
       -side*(.26+.024*h),.969,1.04,.976);
  }
}


function stanceShade(model,s,root){
  const dark=0x281e2b,y=.009;
  for(const i of [12,18]){
    const m=model.bones[i].elements;
    const x=m[12],z=m[14],turn=Math.atan2(m[8],m[10]);
    s.form("_turf",x,y,z,.246,.006,.42,dark,0,turn);
    const dx=x-root.x,dz=z-root.z;
    for(let k=0;k<=7;k++){
      const a=k/8,xx=root.x+dx*a,zz=root.z+dz*a-.097+.175*a*a;
      s.form("_turf",xx,y,zz,.251,.006,.206-.05*a,dark,0,-Math.atan2(dz+.32*a,dx));
    }
  }
}


// Keep the same shirt, knots and seams at every level. A rolled cuff exposes
// the limb beneath it. All the extra parts live in the same skinned draw.
function cutSteps(d){
  const frost=0x73bada;
  for(const j of [0,1]){
    const side=j===0?1:-1;
    d.on(22+j);
    d.loft([[.19,.079,.083],[.34,.097,.094],[.52,.099,.09],[.78,.092,.084],[.95,.08,.082],[1.04,.072,.078]],
      SKIN,REDSKIN,.88,10);
    d.patch([[.038*side,.42,.089],[.059*side,.72,.063],[.089*side,.67,.046]],0xa14a31);
    d.on(24+j);
    d.loft([[.25,.075,.075],[.43,.092,.088],[.76,.07,.076],[1.09,.065,.069]],SKIN,REDSKIN,1,11);
    d.loft([[.36,.129,.125],[.407,.135,.135],[.545,.123,.123,0,.002,.018],[.56,.084,.089]],0x584859,0x302534,.86,13);
    d.on(26+j);
    const thread=[];
    for(let i=0;i<=29;i++){
      const a=side*(i*TAU/15+.38);
      thread.push([Math.sin(a)*.117,.501+i*.015,Math.cos(a)*.115,.008+.011*Math.sin(i*PI/29)]);
    }
    d.tube(thread,Steam,frost,.37,5);
    d.on(28+j);
    d.tube([[.227*side,.347,.174,.009],[.29*side,.455,.172,.021],[.295*side,.595,.103,.026],
       [.276*side,.619,-.045,.023],[.264*side,.551,-.148,.02],[.23*side,.427,-.157,.005]],Steam,frost,.33,6);
  }
  // Folds of wind point away from the runner. Short gaps leave the shirt visible.
  d.on(30);
  for(const side of [-1,1]){
    const A=(x,y,z)=>[side*x,y,z];
    d.patch([A(.109,.62,.112),A(.319,.533,.17),A(.412,.182,.227),
      A(.658,-.237,.56),A(.343,-.073,.431),A(.208,.046,.244),A(.157,.351,.174)],0x6294b4);
    d.patch([A(.293,.542,.167),A(.333,.517,.142),A(.416,.18,.238),A(.669,-.238,.565),
      A(.399,.04,.316)],Steam);
    d.patch([A(.162,.432,.174),A(.209,.09,.227),A(.331,-.119,.418),A(.19,.225,.201)],0xd8f3ff);
    d.tube([[side*.095,.622,.119,.017],[side*.316,.524,.17,.018],[side*.396,.275,.198,.021],
      [side*.467,.093,.319,.018],[side*.68,-.237,.579,.005]],Steam,frost,.55,5);
  }
  d.on(31);
  d.loft([[.541,.188,.159],[.563,.184,.155,0,.003,.009,-.01],
    [.61,.12,.11,-.003,0,-.008],[.618,.094,.094,-.003]],CUFF,BURNT,.78,20);
  d.tube([[-.167,.562,.076,.004],[-.089,.564,.135,.007],[.017,.564,.149,.007],[.117,.58,.09,.004]],0xef7e38,0x91461f,.21,5);
  // Little cup of golgappa water hanging from the rope.
  d.on(32);
  d.tube([[.062,.151,-.012,.012],[.032,.198,0,.014],[-.038,.191,.007,.013],[-.057,.091,.002,.011]],
    0xf0c68a,0x945624,.57,7);
  d.loft([[-.029,.063,.063],[.008,.07,.07],[.123,.087,.087],[.132,.091,.091],[.149,.087,.087],[.145,.072,.072]],
    0xeacbac,0x8b6270,.84,12);
  d.loft([[.149,.07,.07],[.15,.079,.079]],0x583736,0x483335,.23,10);
  d.patch([[-.017,-.009,.067],[.002,-.009,.069],[.004,.115,.094],[-.033,.124,.087]],0xfff0d9);
  d.on(33);
  d.loft([[.151,.074,.074],[.157,.072,.072]],0xe77839,0xb44923,0,12);
  d.egg(.013,.159,.041,.029,.003,.01,0xffcf9e);
  // The pointing hand replaces the fist so there can never be six fingers.
  for(let i=0;i<3;i++){
    const side=i===2?-1:1;
    d.on(34+i);
    d.loft([[-.036,.046,.038],[.045,.068,.044],[.117,.072,.043],[.139,.06,.034]],SKIN,REDSKIN,.78,11);
    for(let f=0;f<4;f++){
      const x=(f-1.5)*.036*side;
      if(f===0||i===1&&f===1||i===2){
        const tip=.266-(i===2?.034+.013*f:0);
        d.tube([[x,.111,.012,.021],[1.06*x,.181,.019,.02],[x*1.19,tip-.018,.015,.017],
          [x*1.23,tip,.009,.012]],0xf19b60,REDSKIN,.59,7);
      }else{
        d.tube([[x,.107,.016,.02],[x,.163,.021,.019],[x,.159,-.025,.018],[x,.117,-.047,.014]],SKIN,REDSKIN,.61,7);
      }
    }
    d.tube([[-.03*side,.028,.012,.023],[-.085*side,.066,.001,.026],[-.083*side,.098,-.031,.021],
        [-.039*side,.123,-.051,.016]],0xf19b60,REDSKIN,.54,7);
  }
}
function shoeWind(r,s,g,t){
  if(!g.skills.legs&&!g.focusPart)return;
  const age=g.clock-(g.choice?.chosenAt??-99);
  if(age<.628){
    const key={legs:18,arms:20,shoulder:19}[g.focusPart],end=r.bones[key].elements;
    const u=move01(age/.628),height=g.focusPart==="shoulder"?.074:.33;
    for(let j=0;j<3;j++){
      const a=j*TAU/3-u*7,dist=.26+.075*(1-u);
      s.rod(end[12]+dist*Math.sin(a),end[13]+height-u*.41,end[14]+dist*Math.cos(a),
        end[12]+dist*Math.sin(a-.61),end[13]+height-.239-u*.18,end[14]+dist*Math.cos(a-.61),
        .043*(1-u),Steam,"_peg");
    }
  }
  for(let n=0;n<2&&g.skills.legs>=3+n;n++){
    const pos=r.bones[n?12:18].elements;
    const speed=g.p.dashLeft>0?1:.3;
    for(let i=0;i<7;i++){
      const u=(t*2+i*.146)%1,a=t*2.3+6.43*i;
      const size=(1-u)*.066;
      s.form("_prize",pos[12]+.136*Math.cos(a)-g.p.dx*speed*u,
        pos[13]+.14+.212*u,pos[14]+.118*Math.sin(a)+u*.26-g.p.dz*speed*u,size,size*1.3,size,Steam,a,0,a+.7);
    }
  }
}


// Same exposure as the last-moment nose shot. The uneven edge below
// the turned-up collar disappears into the orange shirt, behind the arm.
function choicePortrait(scene,art){
  const obj=imagePlane(scene,art.texture("hero-profile"),1,1,0,0,0,true);
  const uv=obj.geometry.getAttribute("uv");
  for(let i=0;i<uv.count;i++)uv.setY(i,1-(1-uv.getY(i))*.783);
  uv.needsUpdate=true;obj.visible=false;return obj;
}
function placePortrait(obj,rig,cam,g){
  const q=rig.bones[2].elements;
  obj.visible=true;
  const w=.754,h=w*.783;
  obj.scale.set(w,h,1);
  obj.quaternion.copy(cam.quaternion);
  obj.position.set(q[12]+.121,q[13]+.012,q[14]+.024);
  const nod=(g.clock-(g.choice?.chosenAt??-9))/.36;
  obj.rotateZ(.016+.026*Math.sin(snap12(g.clock)*5)-(nod<1?.14*Math.sin(PI*nod):0));
  rig.off(2);rig.off(3);rig.off(37);rig.off(38);rig.off(39);
}

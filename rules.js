
"use strict";
// Set this to false to remove the entire browser test interface.
const TEST_DOOR = typeof location!=='undefined' && ['localhost','127.0.0.1',''].includes(location.hostname);
const RULES = {
  tick:.005, street:{width:14,length:22},
  player:{hearts:3,radius:.38,speed:5.5,carrySpeed:3.12,hurtGrace:.78},
  warning:.60,lock:.15,maxAttackers:2,retry:1.72,
  powers:{
    hold:{range:6,perSecond:8,limit:12,full:1.5,orbit:1.19,speed:35,
      damage:1,strongDamage:2,volley:.15,hitStop:.08,push:1.45,pulseRange:5.2,pulseDuration:.40,
      hitLoss:3,hitTime:.50,grace:1,dropEvery:.20},
    dodge:{metres:3,duration:.22,cooldown:.60,window:.20,readWind:.41,readWindow:.65,cost:3,slowSeconds:.50,scale:.25}
  },
  // Strength is counted in twelfths so twelve pots add exactly five points.
  growth:{
    max:77,start:2,step:5,parts:["arms","shoulder","legs"],
    capacity:[12,14,16,18,20,24],damage:[2,2.5,3,3.5,4,5],push:[1.45,1.7,1.9,2.1,2.3,3],
    metres:[3,3.3,3.6,3.9,4.2,5],safe:[.22,.24,.26,.28,.3,.32],cooldown:[.6,.58,.56,.54,.52,.50],
    reveal:1,choose:2,tap:.30,climb:3,
    // The extra blue trail comes from a loss, and only follows an action.
    recovery:{cap:3,missTurn:.118,grip:.049,returnTime:.089}
  },
  roof:{wall:5.6,pull:6,grip:1.48,shots:3,interval:1.60,wind:1,speed:16,lock:.135,yawn:3.6,blind:2,lip:.35,cue:[.61,.61,.583],quick:.294,quickChance:.519,returnRadius:6,rest:1.98},
  monsters:{
    lucky:{life:6,radius:.58,attack:"flick",contact:1.04,shotSpeed:16,heavy:true},
    jar:{life:96,radius:1.16,attack:"row",shotSpeed:14,heavy:true,contact:.58,phaseRest:1.48,walk:2.1},
    pot:{life:8,radius:.57,walk:1.66,attack:"lid",shotSpeed:17,recovery:.747,heavy:false,contact:.78,waitSpread:.38,pressure:.23},
    sack:{life:66,radius:.94,walk:2.45,attack:"rush",shotSpeed:19.5,recovery:3,phaseRest:1.31,heavy:true,contact:1.36,turn:.479,leadTurn:1.14}
  },
  floors:[
    {number:1,wind:5,starter:"spoon",title:"Jo hansa, woh gaya.",start:[0,4.25],pullPower:"hold",dodgePower:"dodge",supply:"fruit",flankAt:4.2,
      waves:[
        {type:"pot",spots:[[-3.6,-2.63],[0,-4.43],[3.6,-2.63]],first:.69,spacing:.57,gap:.60,life:9},
        {type:"pot",spots:[[-4.1,-1.85],[-1.55,-4.45],[1.6,-4.45],[4.1,-1.85]],first:.15,spacing:.43,gap:.60,life:12},
        {type:"pot",spots:[[-5.11,-1.4],[-2.22,-4.30],[0,-5.33],[2.22,-4.30],[5.11,-1.4]],
          first:.08,spacing:.34,gap:.60,shotSpeed:24,life:12,closed:[0,4]}
      ]},
    {number:2,wind:5,starter:"onion",title:"Pehle main!",start:[0,3.55],pullPower:"hold",dodgePower:"dodge",supply:"burst",
      waves:[{type:"sack",spots:[[0,-6.25]],spread:5.6,first:1.04,spacing:1}],
      stages:[
        {pattern:"single",hp:20,pace:1,label:"Single charge"},
        {pattern:"double",contact:1.25,hp:22,pace:1.11,label:"Double charge"},
        {pattern:"bounce",contact:1.12,hp:24,pace:1.31,label:"Rebound"}
      ]},
    {number:3,wind:10,starter:"toffee",title:"Wapas nahi hoga.",start:[0,4],supply:"return",
      waves:[{type:"jar",spots:[[0,-4]],first:2.38,spacing:1}],
      stages:[
        {pattern:"eight",hp:32,kind:"toffee",reach:8,count:8,span:.5,knock:.40,slots:1,power:2,grip:.06},
        {pattern:"fill",hp:32,kind:"toffee",reach:6,count:"capacity",span:1,knock:.60,slots:1,power:2,grip:.06,reply:.46},
        {pattern:"change",hp:32,kind:"coin",reach:4,count:6,span:.5,knock:1.20,slots:2,power:3,grip:.01}
      ]},
    {number:5,wind:10,starter:"lid",title:"Haath dikha.",start:[0,1.14],supply:"carrom",
      waves:[{type:"lucky",spots:[[0,-5]],first:1,spacing:1}]}
  ]
};
const LINES={
  first:["Hold kar. Ruk.","Hold. Wait."],throw:["Tukka.","Lucky shot."],
  clear:["Sorry, Paanch Minute. Dekha nahi.","Sorry, Five Minutes. Wasn't looking."],
  second:["Statue hai kya? Hat ja.","Statue? Move."],
  third:["Catch kar. Wapas kar.","Catch. Return it."],
  copy:["Copy mat kar.","Don't copy me."],bored:["So gaya? Ab phenk.","Asleep? Now throw."],
  change:["Bhaiya! Chhutta hai!","He has change!"],noChange:["Chhutta nahi hai.","No change."],
  air:["Iski toh hawa nikal gayi!","He's out of hot air!"],
  power:["Itni power teri.","This much power for you."],
  loss:["Ready nahi tha na?","You weren't ready, right?"], lag:["Lag tha na?","Lag, right?"],
  skill:["Skill issue. Try next time, bro.",""],
  buddy:{dodge:["Haan! Hato, bhaiya!","Yes! Move, bhaiya!"],early:["Haan! Ruko, bhaiya!","Yes! Wait, bhaiya!"],late:["Haan! Phenko, bhaiya!","Yes! Throw, bhaiya!"]},
  excuses:[
    ["Haath slip ho gaya na?","Your hand slipped, right?"],["Hawa tez thi na?","Too windy, right?"],
    ["Neend aa rahi thi na?","You were sleepy, right?"],["Team bekaar thi na?","Bad team, right?"],
    ["Sab dekh rahe the na?","Everyone was watching, right?"],["Kal paper hai na?","Exam tomorrow, right?"],
    ["Jaan bujhke haara na?","You lost on purpose, right?"],
    ["Warm-up tha na?","Just a warm-up, right?"],["Bug tha na?","A bug, right?"]
  ],
  early:["Rukna mana hai kya?","Is waiting illegal?"],
  late:["Phenkna mana hai kya?","Is throwing illegal?"],

  dodge:["Hatna mana hai kya?","Is moving illegal?"]
};


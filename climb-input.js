"use strict";
function climbInput(canvas,g,unlock){
  const held=new Map(),keys=new Set(),panel=document.getElementById('buttons'),stick=document.getElementById('joystick');
  let last=null,thumb=null,mask=0,asked=false;
  const wake=()=>{g.manual=false;unlock()};
  const cap=(el,e)=>{try{el.setPointerCapture(e.pointerId)}catch{}};
  function press(token,id){
    if(held.has(token))return;
    const el=panel.querySelector('[data-act="'+id+'"]');
    held.set(token,id);el?.classList.add('down');g.control(id);
  }
  function up(token){
    const id=held.get(token);if(!id)return;
    held.delete(token);
    if([...held.values()].includes(id))return;
    panel.querySelector('[data-act="'+id+'"]')?.classList.remove('down');
    g.control(id,false);
  }
  const drive=()=>{
    const k=(a,b)=>+(keys.has(a)||keys.has(b));
    g.move(k('KeyD','ArrowRight')-k('KeyA','ArrowLeft'),k('KeyS','ArrowDown')-k('KeyW','ArrowUp'));
  };
  const map={KeyJ:'attack',Enter:'attack',NumpadEnter:'attack',Space:'jump',ShiftLeft:'boost',ShiftRight:'boost',KeyE:'skill',KeyQ:'storm'};
  const number=code=>/^(Digit|Numpad)[123]$/.test(code)?+code.at(-1):0;
  addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey)return;
    if((g.phase==='lost'||g.phase==='won')&&!e.repeat){e.preventDefault();wake();cancel();g.retry();return}
    const c=e.code,k=number(c),id=map[c];
    if(!['play','roof'].includes(g.phase)||!id&&!k&&!/^(Key[WASD]|Arrow(Left|Up|Right|Down))$/.test(c))return;
    e.preventDefault();if(e.repeat)return;wake();keys.add(c);
    if(k)g.power(k);else if(id)press(c,id);else drive();
  });
  addEventListener('keyup',e=>{
    const c=e.code;if(!keys.delete(c))return;
    if(number(c)===3)g.releasePower();else if(map[c])up(c);else drive();
  });
  function mouse(e){
    const bits=e.buttons&3,changed=bits^mask;mask=bits;
    if(changed&2){if(bits&2)press('right','boost');else up('right')}
    if(changed&1){if(bits&1)press('left',e.target.closest?.('[data-act]')?.dataset.act||'attack');else up('left')}
  }
  function point(e){
    if(e.button!==0&&e.button!==2)return;
    e.preventDefault();wake();
    if(g.phase==='roof'){if(!e.button)g.finalHit();return}
    if(g.phase!=='play'){cancel();if(!e.button)g.retry();return}
    const btn=e.target.closest('[data-act]');
    if(e.pointerType==='mouse'){
      g.mouseUsed=true;g.phone=false;last={x:e.clientX,y:e.clientY};mouse(e);
      if(btn){cap(btn,e);return}
      if(canvas.requestPointerLock&&!asked&&!document.pointerLockElement){
        asked=true;try{canvas.requestPointerLock()?.catch(()=>asked=false)}catch{asked=false}
      }
      return;
    }
    g.mouseUsed=false;g.phone=true;g.faceEnemy();document.body.classList.add('touch');
    const t=e.pointerId;
    if(btn){cap(btn,e);press(t,btn.dataset.act)}
    else if(e.clientX<innerWidth*.6&&!thumb){
      const r=stick?.getBoundingClientRect(),near=r&&Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)<r.width*.66;
      thumb={t,x:near?r.left+r.width/2:e.clientX,y:near?r.top+r.height/2:e.clientY};g.thumbDown=true;cap(canvas,e);drag(e);
    }else if(e.clientX>=innerWidth*.6){cap(canvas,e);press(t,'attack')}
  }
  function drag(e){
    if(e.pointerType==='mouse'){
      if(g.phase!=='play'||!g.mouseUsed)return;
      if(mask||document.pointerLockElement===canvas)mouse(e);
      if(e.target.closest?.('[data-act]')){last=null;return}
      const lock=document.pointerLockElement===canvas;
      const x=lock?e.movementX:last?e.clientX-last.x:0,y=lock?e.movementY:last?e.clientY-last.y:0;
      last={x:e.clientX,y:e.clientY};
      if((x||y)&&Math.abs(x)+Math.abs(y)<600)g.cameraBy(-x*.0035,y*.00235);
    }else if(thumb?.t===e.pointerId){
      const x=e.clientX-thumb.x,z=e.clientY-thumb.y,d=Math.hypot(x,z),k=d<5?0:Math.min(1,(d-5)/30)/d;
      g.move(k*x,k*z);if(stick)stick.firstElementChild.style.transform='translate('+x*k*17+'px,'+z*k*17+'px)';
    }
  }
  function end(e){
    if(e.pointerType==='mouse'){if(e.type==='pointerup'||e.type==='pointercancel'){mask=0;up('left');up('right')}return}
    if(thumb?.t===e.pointerId){thumb=null;g.thumbDown=false;g.move(0,0);if(stick)stick.firstElementChild.style.transform=''}
    up(e.pointerId);
  }
  function cancel(){
    g.releasePower();held.clear();keys.clear();mask=0;thumb=last=null;
    for(const b of panel.querySelectorAll('.down'))b.classList.remove('down');
    if(stick)stick.firstElementChild.style.transform='';g.clean();
  }
  for(const name of ['pointerlockchange','pointerlockerror'])document.addEventListener(name,()=>{last=null;asked=false});
  addEventListener('pointerdown',point,{passive:false});addEventListener('pointermove',drag);
  addEventListener('pointerup',unlock);for(const k of ['pointerup','pointercancel','lostpointercapture'])addEventListener(k,end);
  for(const k of ['contextmenu','dragstart','selectstart','gesturestart','gesturechange','touchmove','wheel'])addEventListener(k,e=>e.preventDefault(),{passive:false});
  addEventListener('blur',cancel);document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
}


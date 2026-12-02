export const STREET_HEIGHT=900;
export const STREET_WIDTH=STREET_HEIGHT*2164/727;
const WALK_Y=790;
const SPEED=440;
const arrows={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1};
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

export function createStreet({stage,actor,popa,controls,enterNearest,onManualMove}){
 const keys=new Set(),touches=new Map();
 let active=false,editing=false,x=505,y=WALK_Y,scale=1,top=0,camera=0;
 let target=null,frame=0,last=null;

 function paint(){
  const width=stage.clientWidth;
  camera=clamp(x*scale-width*.36,0,Math.max(0,STREET_WIDTH*scale-width));
  stage.style.setProperty('--street-x',`${-camera}px`);
  actor.style.left=`${x*scale-camera}px`;
  actor.style.top=`${top+y*scale}px`;
 }

 function measure(){
  const width=stage.clientWidth,height=stage.clientHeight;
  scale=Math.max(width*1.12/STREET_WIDTH,height*.74/STREET_HEIGHT);
  top=height-STREET_HEIGHT*scale;
  stage.style.setProperty('--street-width',`${STREET_WIDTH*scale}px`);
  stage.style.setProperty('--street-height',`${STREET_HEIGHT*scale}px`);
  stage.style.setProperty('--street-top',`${top}px`);
  // Extend the sky above the village while keeping the sidewalk at world scale.
  const skyFraction=.46;
  const artHeight=STREET_HEIGHT*scale;
  const horizon=top>0?top+artHeight*skyFraction:0;
  stage.style.setProperty('--street-horizon',`${horizon}px`);
  stage.style.setProperty('--street-sky-height',`${horizon/skyFraction}px`);
  popa.setScale(scale*.41);
  paint();
  return {width:STREET_WIDTH,height:STREET_HEIGHT,scale,left:0,top};
 }

 function play(action){if(popa.action!==action)popa.play(action);}
 function stop(){
  keys.clear();
  touches.clear();
  target=null;
  cancelAnimationFrame(frame);
  frame=0;
  last=null;
  if(active)play('idle');
 }
 function queue(){if(active&&!editing&&!frame)frame=requestAnimationFrame(tick);}
 function tick(now){
  frame=0;
  const distance=SPEED*(last===null?1/60:Math.min(.05,(now-last)/1000));
  last=now;
  const direction=Math.sign([...keys].reduce((sum,key)=>sum+arrows[key],0)+[...touches.values()].reduce((sum,value)=>sum+value,0));
  let dx=0,dy=0;
  if(direction){
   target=null;
   dx=clamp(x+direction*distance,88,STREET_WIDTH-88)-x;
   dy=clamp(WALK_Y-y,-distance,distance);
  }else if(target){
   const goalX=target.x,goalY=target.y;
   dx=clamp(goalX-x,-distance,distance);
   if(Math.abs(goalX-x)<.1)dy=clamp(goalY-y,-distance*.72,distance*.72);
  }
  x+=dx;
  y+=dy;
  if(dx)actor.dataset.facing=dx<0?'left':'right';
  if(dx||dy){play('walk');paint();}
  if(target&&Math.abs(target.x-x)<.1&&Math.abs(target.y-y)<.1){
   const arrive=target.arrive;
   target=null;
   play('idle');
   arrive();
  }
  if(direction||target){queue();return;}
  last=null;
  play('idle');
 }

 function walkTo(destinationX,destinationY,arrive){
  if(!active||editing)return;
  keys.clear();
  touches.clear();
  target={x:clamp(destinationX,88,STREET_WIDTH-88),y:clamp(destinationY,605,WALK_Y),arrive};
  queue();
 }

 function keydown(event){
  if(!active||editing||event.target?.closest?.('input,select,textarea')||event.altKey||event.ctrlKey||event.metaKey)return;
  if(event.key==='Enter'&&event.target===document.body&&!event.repeat){enterNearest(x);return;}
  if(!(event.key in arrows))return;
  event.preventDefault();
  if(!event.repeat)onManualMove();
  keys.add(event.key);
  queue();
 }
 function keyup(event){keys.delete(event.key);}
 function onEdit(event){if(!active)return;editing=event.detail.active;if(editing)stop();}
 window.addEventListener('keydown',keydown);
 window.addEventListener('keyup',keyup);
 window.addEventListener('blur',stop);
 document.addEventListener('popa:scene-edit',onEdit);
 for(const button of controls.querySelectorAll('[data-direction]')){
  const direction=Number(button.dataset.direction);
  button.addEventListener('pointerdown',event=>{
   if(!active||editing||event.button!==0)return;
   onManualMove();
   button.setPointerCapture(event.pointerId);
   touches.set(event.pointerId,direction);
   queue();
  });
  const release=event=>touches.delete(event.pointerId);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,release);
  button.addEventListener('click',event=>{
   if(event.detail!==0||!active||editing)return;
   onManualMove();
   walkTo(x+direction*150,WALK_Y,()=>{});
  });
 }

 return {
  measure,
  walkTo,
  setActive(value){
   if(active===value)return;
   stop();
   active=value;
   editing=!!window.popaSceneAnimations?.active;
   if(active){x=505;y=WALK_Y;actor.dataset.facing='right';paint();}
   else{actor.style.removeProperty('left');actor.style.removeProperty('top');delete actor.dataset.facing;}
  },
  destroy(){
   stop();
   window.removeEventListener('keydown',keydown);
   window.removeEventListener('keyup',keyup);
   window.removeEventListener('blur',stop);
   document.removeEventListener('popa:scene-edit',onEdit);
  }
 };
}

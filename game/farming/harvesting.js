const art=id=>new URL(`../../assets/scenes/garden/props/10-strawberry-garden/images/${id}.png`,import.meta.url).href;
export function mountHarvesting({scene,garden,plot,onHarvested,onMessage}){
 const basket=scene.querySelector('.farm-collection');
 basket.innerHTML='<img class="harvest-handle" alt=""><img id="farm-basket" class="harvest-back" alt=""><span class="harvest-filled"></span><img class="harvest-front" alt=""><span id="farm-inventory" class="farm-sr"></span>';
 basket.classList.add('harvest-basket');basket.tabIndex=0;basket.setAttribute('role','button');
 for(const [selector,id]of [['.harvest-handle','basket-handle'],['.harvest-back','basket'],['.harvest-front','basket-front']])basket.querySelector(selector).src=art(id);
 const fruit=document.createElement('button');fruit.type='button';fruit.className='harvest-pick';fruit.setAttribute('aria-label','תות בשל — גררי לסל. במקלדת לחצי Enter להרמה, ואז Enter נוסף להנחה בסל.');fruit.innerHTML='<img alt="" draggable="false">';fruit.querySelector('img').src=art('strawberry');fruit.hidden=true;
 const flying=new Image();flying.src=art('strawberry');flying.className='harvest-flying';flying.alt='';flying.draggable=false;flying.hidden=true;scene.append(fruit,flying);
 let visible=false,phase='idle',drag=null,position={x:0,y:0},home=null,animation=null,finishTimer=0,generation=0,suppressClick=false;
 const ready=()=>visible&&!scene.classList.contains('editing-garden-signs')&&scene.dataset.practice!=='true'&&garden.snapshot().enabled&&garden.snapshot().plots[0].stage==='ready'&&!plot.button.hidden;
 const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
 function filled(){
  const total=garden.snapshot().strawberries,count=Math.min(3,total),holder=basket.querySelector('.harvest-filled');
  holder.replaceChildren();
  for(let i=0;i<count;i++){
   const img=new Image();img.src=art('strawberry');img.alt='';
   if(phase==='depositing'&&i===count-1)img.dataset.landing='';
   holder.append(img);
  }
  basket.querySelector('#farm-inventory').textContent=String(total);
  basket.setAttribute('aria-label',`סל תותים, ${total} תותים${phase==='held'?' — לחצי Enter להנחת התות':''}`);
 }
 function refresh(){fruit.hidden=!ready()||phase==='depositing';fruit.style.opacity=phase==='idle'?'1':'0';plot.fruit.style.opacity=ready()?'0':'';filled();}
 function layout(){
  if(visible){const bounds=scene.getBoundingClientRect(),plant=plot.plant.getBoundingClientRect(),size=basket.getBoundingClientRect();Object.assign(basket.style,{left:Math.max(15,Math.min(bounds.width-size.width-20,plant.right-bounds.left+20))+'px',top:Math.max(0,Math.min(bounds.height-size.height-85,plant.bottom-bounds.top+45))+'px',right:'auto',bottom:'auto'});}
  if(phase==='held'||phase==='returning')cancel();
  if(!ready()){refresh();return;}
  const rect=plot.fruit.getBoundingClientRect(),bounds=scene.getBoundingClientRect();home={x:rect.left-bounds.left,y:rect.top-bounds.top,width:rect.width,height:rect.height};
  Object.assign(fruit.style,{left:home.x+'px',top:home.y+'px',width:home.width+'px',height:home.height+'px'});refresh();
 }
 function point(x,y){position={x,y};flying.style.left=x+'px';flying.style.top=y+'px';}
 function overBasket(x,y){const r=basket.getBoundingClientRect(),s=scene.getBoundingClientRect();return x>=r.left-s.left+r.width*.08&&x<=r.right-s.left-r.width*.08&&y>=r.top-s.top+r.height*.25&&y<=r.bottom-s.top;}
 function target(){basket.dataset.accept=String(phase==='held'&&overBasket(position.x+home.width/2,position.y+home.height/2));}
 function pick(){if(!ready()||phase!=='idle'||!home)return false;if(window.popaSceneAnimations?.hasPlacement(fruit)){const r=fruit.getBoundingClientRect(),s=scene.getBoundingClientRect();home={x:r.left-s.left,y:r.top-s.top,width:r.width,height:r.height};}phase='held';generation++;flying.hidden=false;scene.append(flying);flying.classList.remove('in-basket');Object.assign(flying.style,{width:home.width+'px',height:home.height+'px'});point(home.x,home.y);fruit.setAttribute('aria-pressed','true');refresh();if(!reduced())plot.plant.animate([{rotate:'0deg'},{rotate:'-3deg'},{rotate:'2deg'},{rotate:'0deg'}],{duration:300});onMessage('גררי את התות לסל. במקלדת: Enter נוסף להנחה בסל.');return true;}
 function cancel(){generation++;clearTimeout(finishTimer);finishTimer=0;animation?.cancel();animation=null;drag=null;phase='idle';flying.hidden=true;basket.dataset.accept='false';fruit.removeAttribute('aria-pressed');suppressClick=false;refresh();}
 function returnHome(){if(phase!=='held')return;phase='returning';drag=null;basket.dataset.accept='false';const current=generation;const finish=()=>{if(current!==generation)return;cancel();onMessage('התות חזר לשיח. גררי אותו אל הסל.');};if(reduced()){finish();return;}animation=flying.animate([{transform:'translate(0,0)'},{transform:`translate(${home.x-position.x}px,${home.y-position.y}px)`}],{duration:240,easing:'ease-out'});animation.onfinish=finish;if(!window.popaSceneAnimations?.active)finishTimer=setTimeout(finish,Number(animation.effect.getTiming().duration));}
 function deposit(){
  if(phase!=='held'||!ready())returnHome();else{
   phase='depositing';drag=null;basket.dataset.accept='false';const current=++generation;
   try{const result=garden.act(garden.snapshot().plots[0].id);if(result.applied===false){cancel();return;}onHarvested(result);}catch(error){cancel();onMessage(error.message);return;}
   const finish=()=>{if(current!==generation)return;cancel();onMessage('התות בסל! אפשר לטפל בערוגה הבאה.');};
   const slot=basket.querySelector('[data-landing]');
   if(reduced()||!slot){finish();return;}

   const s=scene.getBoundingClientRect(),r=basket.getBoundingClientRect();
   const startX=position.x-(r.left-s.left),startY=position.y-(r.top-s.top);
   const scale=slot.offsetWidth/home.width;
   const x=slot.offsetLeft+(slot.offsetWidth-home.width)/2;
   const y=slot.offsetTop+(slot.offsetHeight-home.height)/2;
   const tilt=getComputedStyle(slot).getPropertyValue('--fruit-tilt').trim()||'0deg';
   // The moving berry and its final slot share the same illustrated rim.
   basket.append(flying);flying.classList.add('in-basket');point(startX,startY);
   animation=flying.animate([
    {transform:'translate(0,0) rotate(0deg) scale(1)'},
    {transform:`translate(${x-startX}px,${y-startY}px) rotate(${tilt}) scale(${scale})`}
   ],{duration:300,easing:'ease-out',fill:'forwards'});
   animation.onfinish=finish;if(!window.popaSceneAnimations?.active)finishTimer=setTimeout(finish,Number(animation.effect.getTiming().duration));
  }
 }
 fruit.onpointerdown=event=>{if(event.button!==0||!pick())return;event.preventDefault();suppressClick=true;drag={id:event.pointerId,offsetX:event.clientX-fruit.getBoundingClientRect().left,offsetY:event.clientY-fruit.getBoundingClientRect().top};fruit.setPointerCapture(event.pointerId);};
 fruit.onpointermove=event=>{if(drag?.id!==event.pointerId)return;const s=scene.getBoundingClientRect();point(event.clientX-s.left-drag.offsetX,event.clientY-s.top-drag.offsetY);target();};
 fruit.onpointerup=event=>{if(drag?.id!==event.pointerId)return;const s=scene.getBoundingClientRect(),inside=overBasket(event.clientX-s.left,event.clientY-s.top);drag=null;if(fruit.hasPointerCapture(event.pointerId))fruit.releasePointerCapture(event.pointerId);if(inside)deposit();else returnHome();};
 fruit.onpointercancel=()=>cancel();fruit.onlostpointercapture=()=>{if(drag)cancel();};
 fruit.onclick=()=>{if(suppressClick){suppressClick=false;return;}if(phase==='held'){if(overBasket(position.x+home.width/2,position.y+home.height/2))deposit();else returnHome();}else if(pick())basket.focus();};
 basket.onclick=()=>{if(phase==='held')deposit();};
 function keydown(event){if(phase!=='held')return;const delta={ArrowLeft:[-18,0],ArrowRight:[18,0],ArrowUp:[0,-18],ArrowDown:[0,18]}[event.key];if(delta){event.preventDefault();event.stopPropagation();point(position.x+delta[0],position.y+delta[1]);target();}else if(event.key==='Escape'){event.preventDefault();event.stopPropagation();returnHome();}else if(['Enter',' '].includes(event.key)&&event.target===basket){event.preventDefault();deposit();}}
 scene.addEventListener('keydown',keydown,true);
 const resize=()=>{cancel();layout();},blur=()=>{if(phase==='held'||phase==='returning')cancel();};window.addEventListener('resize',resize);window.addEventListener('blur',blur);const visibility=()=>{if(document.hidden)blur();};document.addEventListener('visibilitychange',visibility);
 return {refresh,preview(action){cancel();layout();if(!pick())return;if(action==='return'){point(home.x+100,home.y+90);returnHome();}else{const r=basket.getBoundingClientRect(),s=scene.getBoundingClientRect();point(r.left-s.left+r.width*.5,r.top-s.top-45);deposit();}},layout(){if(phase==='idle')layout();},cancel,setVisible(value){visible=value;if(!value)cancel();else layout();},destroy(){cancel();window.removeEventListener('resize',resize);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',visibility);scene.removeEventListener('keydown',keydown,true);fruit.remove();flying.remove();}};
}

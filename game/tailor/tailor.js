import {createPopa} from '../../popa-browser.js?v=scene1';
import {createWardrobe} from '../wardrobe.js?v=world-art10';
import {readProfile} from '../progress/store.js?v=3';

const $=id=>document.getElementById(id),shop=$('tailor-shop'),machine=$('sewing-machine');
const swatches=[...shop.querySelectorAll('[data-fabric]')];
const editor=window.popaSceneAnimations;
const initial=()=>({tone:null,stitches:0,fitted:false});
let state=initial(),preview=null,popa,wardrobe,fittedBow,flowerLayer,flowerImage,baseDepth,observer;
let busy=false,operation=0,drag=null,suppressClick=false;
const motions=new Map();

function render(){
 const {tone,stitches,fitted}=preview??state;
 const complete=stitches===3;
 for(const button of swatches){
  button.setAttribute('aria-pressed',String(button.dataset.fabric===tone));
  button.disabled=busy||complete;
 }
 if(tone)$('machine-fabric').src=swatches.find(button=>button.dataset.fabric===tone).firstElementChild.src;
 $('machine-fabric').hidden=!tone||complete;
 $('machine-seam').hidden=!stitches||complete;
 $('machine-seam').style.setProperty('--stitched',stitches);
 machine.disabled=!tone||complete;
 machine.setAttribute('aria-busy',String(busy));
 $('try-bow').hidden=!complete||fitted;
 $('finished-bow').dataset.fabricTone=tone??'lilac';
 fittedBow.hidden=!fitted;
 fittedBow.dataset.fabricTone=tone??'lilac';
 flowerImage.hidden=fitted;
 flowerLayer.style.zIndex=fitted?'100000':baseDepth;
 $('restart-tailor').hidden=!complete;
 $('tailor-instruction').textContent=fitted?'פופה מודדת את הסרט שתפרת':complete?'הסרט מוכן! לחצי עליו כדי למדוד אותו על פופה':tone?
  `לחצי על מכונת התפירה · ${stitches} מתוך 3`:'בחרי בד או גררי אותו אל מכונת התפירה';
}

function animate(id,frames,duration,previewing=false){
 if(!previewing&&matchMedia('(prefers-reduced-motion: reduce)').matches)return null;
 const node=$(id);
 motions.get(id)?.cancel();
 const animation=node.animate(frames,{duration});
 motions.set(id,animation);
 return animation;
}
function stop(){
 operation++;
 busy=false;
 for(const motion of motions.values())motion.cancel();
 motions.clear();
}
function transfer(source,previewing=false){
 const fabric=$('machine-fabric').getBoundingClientRect();
 const dx=source.left+source.width/2-fabric.left-fabric.width/2;
 const dy=source.top+source.height/2-fabric.top-fabric.height/2;
 return animate('machine-fabric',[
  {transform:`translate(${dx}px,${dy}px) rotate(-8deg)`},
  {transform:'translate(0, 0) rotate(0deg)'}
 ],390,previewing);
}
function selectFabric(button,source=button.getBoundingClientRect()){
 if(editor?.active||button.disabled||state.tone===button.dataset.fabric)return;
 state={...initial(),tone:button.dataset.fabric};
 render();
 transfer(source);
}
function stitch(previewing=false){
 const needle=$('machine-needle').offsetHeight;
 const fabric=$('machine-fabric').offsetWidth;
 const fall=`0px ${needle*.29}px`;
 return [
  animate('machine-needle',[{translate:'0px 0px'},{translate:fall},{translate:'0px 0px'},{translate:fall},{translate:'0px 0px'}],440,previewing),
  animate('machine-wheel',[{rotate:'0deg'},{rotate:'156deg'}],440,previewing),
  animate('machine-fabric',[{translate:'0px 0px'},{translate:`${-fabric*.13}px 0px`},{translate:'0px 0px'}],440,previewing)
 ];
}
function reveal(id,previewing=false){
 return animate(id,[{scale:'.75',opacity:.2},{scale:'1.08',opacity:1},{scale:'1',opacity:1}],400,previewing);
}

async function sew(){
 if(editor?.active||machine.disabled||busy)return;
 busy=true;
 machine.setAttribute('aria-busy','true');
 for(const button of swatches)button.disabled=true;
 const token=++operation;
 await Promise.allSettled(stitch().filter(Boolean).map(motion=>motion.finished));
 if(token!==operation)return;
 state.stitches++;
 busy=false;
 render();
 if(state.stitches===3){reveal('finished-bow');$('try-bow').focus({preventScroll:true});}
}

let lastTouch=-Infinity;
machine.addEventListener('pointerup',event=>{
 if(event.pointerType!=='touch'||!event.isPrimary)return;
 lastTouch=performance.now();
 sew();
});
machine.addEventListener('click',event=>{
 if(event.detail!==0&&(event.pointerType==='touch'||performance.now()-lastTouch<450))return;
 sew();
});
$('try-bow').addEventListener('click',()=>{
 if(editor?.active||state.stitches!==3)return;
 state.fitted=true;
 render();
 reveal('fitted-bow');
 popa.play('happy');
 $('restart-tailor').focus({preventScroll:true});
});
$('restart-tailor').addEventListener('click',()=>{
 if(editor?.active)return;
 stop();
 state=initial();
 render();
 swatches[0].focus({preventScroll:true});
});

for(const button of swatches){
 button.disabled=true;
 button.addEventListener('click',event=>{
  if(!suppressClick||event.detail===0)selectFabric(button);
  suppressClick=false;
 });
 button.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||event.button!==0||button.disabled||editor?.active)return;
  suppressClick=false;
  drag={button,id:event.pointerId,x:event.clientX,y:event.clientY,active:false};
 });
}
shop.addEventListener('pointermove',event=>{
 if(!drag||event.pointerId!==drag.id)return;
 const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
 if(!drag.active){
  if(Math.hypot(dx,dy)<6)return;
  drag.active=true;
  suppressClick=true;
  drag.button.setPointerCapture(event.pointerId);
 }
 drag.button.dataset.held='';
 drag.button.style.transform=`translate(${dx}px,${dy}px)`;
 machine.classList.toggle('drop-target',overMachine(event));
});
function overMachine(event){
 const target=machine.getBoundingClientRect();
 return event.clientX>=target.left&&event.clientX<=target.right&&event.clientY>=target.top&&event.clientY<=target.bottom;
}
function endDrag(event,accept=false){
 if(!drag||drag.id!==event.pointerId)return;
 const {button,active}=drag;
 const source=button.getBoundingClientRect();
 const dropped=accept&&active&&overMachine(event);
 drag=null;
 if(button.hasPointerCapture(event.pointerId))button.releasePointerCapture(event.pointerId);
 button.style.transform='';
 delete button.dataset.held;
 machine.classList.remove('drop-target');
 if(dropped){selectFabric(button,source);machine.focus({preventScroll:true});}
}
shop.addEventListener('pointerup',event=>endDrag(event,true));
shop.addEventListener('pointercancel',endDrag);
shop.addEventListener('lostpointercapture',event=>{if(event.target===drag?.button)endDrag(event);});

function fitActor(){
 const room=$('tailor-room');
 const portrait=room.clientWidth<room.clientHeight;
 const size=Math.min(room.clientWidth*(portrait?.36:.24),room.clientHeight*.39,300);
 popa.setScale(size/440);
}

try{
 const images=[...shop.querySelectorAll('img')];
 await Promise.all(images.map(image=>image.decode()));
 popa=await createPopa($('fitting-popa'),{scale:.35,autoplay:'idle'});
 wardrobe=await createWardrobe(popa);
 const outfit=readProfile().outfit;
 if(wardrobe.looks.includes(outfit))await wardrobe.wear(outfit);
 flowerImage=popa.element.querySelector('[data-sprite="flower"]');
 flowerLayer=flowerImage.closest('.cat-layer');
 baseDepth=flowerLayer.style.zIndex;
 fittedBow=new Image();
 fittedBow.id='fitted-bow';
 fittedBow.src=$('finished-bow').src;
 fittedBow.alt='';
 fittedBow.hidden=true;
 flowerImage.closest('.cat-head-motion').append(fittedBow);
 observer=new ResizeObserver(fitActor);
 observer.observe($('tailor-room'));
 fitActor();
 const review=(view,action)=>()=>{
  stop();
  preview={tone:'lilac',stitches:0,fitted:false,...view};
  render();
  action();
 };
 editor?.registerAction('tailor:fabric','העברת בד למכונה',review({},()=>transfer(swatches[2].getBoundingClientRect(),true)));
 editor?.registerAction('tailor:sew','תפירה במכונה',review({stitches:1},()=>stitch(true)));
 editor?.registerAction('tailor:finish','חשיפת הסרט',review({stitches:3},()=>reveal('finished-bow',true)));
 editor?.registerAction('tailor:fit','מדידת הסרט על פופה',review({stitches:3,fitted:true},()=>reveal('fitted-bow',true)));
 document.addEventListener('popa:scene-edit',()=>{
  if(drag)endDrag({pointerId:drag.id});
  stop();
  preview=null;
  render();
 });
 render();
 document.body.dataset.ready='true';
}catch(error){
 $('tailor-instruction').textContent='חנות התפירה לא נטענה. נסי לרענן.';
 console.error(error);
}
window.addEventListener('pagehide',event=>{
 if(event.persisted)return;
 stop();
 observer?.disconnect();
 wardrobe?.destroy();
 popa?.destroy();
});

import {createPopa} from '../../popa-browser.js?v=scene1';
import {createWardrobe} from '../wardrobe.js?v=tailor-design';
import {readProfile} from '../progress/store.js?v=3';

const $=id=>document.getElementById(id),shop=$('tailor-shop'),machine=$('sewing-machine');
const swatches=[...shop.querySelectorAll('[data-fabric]')],tryBow=$('try-bow'),fitting=$('fitting-popa');
const cuts=$('tailor-cuts'),cutButtons=[...cuts.querySelectorAll('button')];
const garments={
 bow:{label:'פפיון',asset:null,pieces:['קשר מרכזי','כנפיים']},
 peach:{label:'שמלה',asset:'assets/characters/popa/outfits/peach/parts/dress_body.png',pieces:['מחוך','חצאית']},
 lotus:{label:'חולצה',asset:'assets/characters/popa/outfits/lotus/parts/shirt_body.png',pieces:['חזית החולצה','שרוול']},
 sakura:{label:'חצאית',asset:'assets/characters/popa/outfits/sakura/parts/skirt_body.png',pieces:['פאנל שמאל','פאנל מרכז','פאנל ימין']}
};
const bowAsset=$('finished-bow').getAttribute('src');
const skirtPartArt=['assets/sewing/garments/polka-skirt/panel-left.png','assets/sewing/garments/polka-skirt/panel-center.png','assets/sewing/garments/polka-skirt/panel-right.png'];
const skirtArtUrl=index=>new URL(skirtPartArt[index],window.location.href).href;
const editor=window.popaSceneAnimations;
const requests=[
 {tone:'coral',label:'סרט ורוד משובץ'},
 {tone:'mint',label:'סרט ירוק מנוקד'},
 {tone:'lilac',label:'סרט בצבע לילך'}
];
let deliveries=0,cut="sakura";
const initial=()=>({tone:'lilac',cutProgress:0,cutDone:false,separated:false,stitches:0,activePiece:null,placed:[],seamProgress:0,print:'dots',fitted:false});
let state=initial(),preview=null,popa,wardrobe,fittedBow,flowerLayer,flowerImage,baseDepth,observer;
let busy=false,operation=0,drag=null,seamTrace=null,suppressClick=false;
let cutTrace=null;
const motions=new Map();

function render(){
 const {tone,cutProgress=0,cutDone=false,separated=false,stitches,activePiece,placed=[],seamProgress=0,print,fitted}=preview??state;
 const garment=garments[cut],complete=stitches===garment.pieces.length;
 const product=$('finished-bow');
 // The first playable recipe begins directly on the work table. The lookbook is
 // deliberately out of the way here: it is not a row of game-menu buttons.
 cuts.hidden=true;
 for(const button of cutButtons){
  button.disabled=busy||Boolean(drag);
  button.setAttribute('aria-pressed',String(button.dataset.cut===cut));
 }
 product.src=garment.asset??bowAsset;
 tryBow.dataset.garment=cut==='bow'?'':garment.label;
 tryBow.setAttribute('aria-label',`למדוד את ה${garment.label} על פופה`);
 const request=requests[deliveries%requests.length];
 $('tailor-order').hidden=Boolean(preview)||Boolean(editor?.active)||cut!=='bow';
 $('tailor-order').textContent=deliveries
  ? `נמסרו ${deliveries} · פופה מבקשת ${request.label}`
  : `פופה מבקשת ${request.label}`;
 for(const button of swatches){
  button.setAttribute('aria-pressed',String(button.dataset.fabric===tone));
  button.disabled=busy||complete;
  button.hidden=cut==='sakura';
 }
 let fabric='';
 if(tone){
  fabric=swatches.find(button=>button.dataset.fabric===tone).firstElementChild.src;
  $('machine-fabric').src=fabric;
  tryBow.style.setProperty('--garment-fabric',`url("${fabric}")`);
  tryBow.style.setProperty('--garment-shape',`url("${product.src}")`);
 }
 tryBow.style.setProperty('--garment-print',printLayer(print));
 const cuttingStage=$('tailor-cutting-stage'),cutPiece=$('cut-piece'),fabricHole=$('fabric-hole');
 const cutFlow=cut==='sakura'&&!preview;
 const prototype=cutFlow&&!separated;
 cuttingStage.hidden=!prototype;
 cuttingStage.style.setProperty('--cut-progress',cutProgress);
 $('cut-path').style.setProperty('--cut-progress',cutProgress);
 fabricHole.hidden=!cutDone;
 cutPiece.hidden=!cutDone||separated;
 const pieces=$('tailor-pieces'),cuttingMat=$('tailor-cutting-mat');
 pieces.hidden=!cutFlow||!separated||Boolean(editor?.active)||!tone||complete;
 cuttingMat.hidden=pieces.hidden;
 pieces.replaceChildren(...garment.pieces.map((label,index)=>{
  const done=cut==='sakura'?placed.includes(index):index<stitches;
  const button=document.createElement('button');button.type='button';button.className='tailor-piece';button.dataset.piece=String(index);button.disabled=busy||done;
  button.style.setProperty('--piece-fabric',`url("${fabric}")`);button.setAttribute('aria-label',done?`${label} מונח בתבנית`: `גררי את ${label} אל תבנית החצאית`);
  if(cut==='sakura'){button.dataset.art='true';button.style.setProperty('--piece-art',`url("${skirtArtUrl(index)}")`);}
 button.setAttribute('aria-pressed',String(index===activePiece));button.textContent=done?'✓ '+label:label;
  button.onclick=()=>cut==='sakura'?placeSkirtPiece(index):selectPiece(index);button.addEventListener('pointerdown',event=>startDrag(event,button,'piece'));return button;
 }));
 const assembly=$('tailor-assembly'),needsAssembly=cut==='sakura'&&Boolean(tone)&&!complete;
 assembly.hidden=!cutFlow||!separated||!needsAssembly;
 assembly.dataset.ready=String(needsAssembly&&placed.length===garment.pieces.length&&!busy);
 assembly.dataset.progress=String(seamProgress);
 assembly.style.setProperty('--seam-progress',seamProgress);
 assembly.replaceChildren(...(needsAssembly?[0,1,2].map(index=>{const part=document.createElement('span');part.className='assembly-piece';part.dataset.piece=String(index);part.dataset.placed=String(placed.includes(index));part.dataset.art='true';part.style.setProperty('--piece-art',`url("${skirtArtUrl(index)}")`);return part;}):[]),...(needsAssembly&&placed.length===garment.pieces.length?[Object.assign(document.createElement('span'),{className:'seam-guide','ariaHidden':'true'})]:[]));
 const prints=$('tailor-prints');prints.hidden=true;
 for(const button of prints.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.print===print));
 $('machine-fabric').hidden=!tone||complete;
 $('machine-seam').hidden=!stitches||complete;
 $('machine-seam').style.setProperty('--stitched',stitches/garment.pieces.length);
 machine.hidden=cutFlow;
 machine.disabled=!tone||complete||(cut==='sakura'?true:activePiece===null);
 machine.setAttribute('aria-busy',String(busy));
 $('try-bow').hidden=!complete||fitted;
 $('finished-bow').dataset.fabricTone=tone??'lilac';
 fittedBow.hidden=!fitted||Boolean(garment);
 fittedBow.dataset.fabricTone=tone??'lilac';
 flowerImage.hidden=fitted&&!garment;
 flowerLayer.style.zIndex=fitted&&!garment?'100000':baseDepth;
 $('restart-tailor').hidden=!complete;
 $('restart-tailor').disabled=busy;
 $('tailor-instruction').textContent=cutFlow?(!separated?(cutDone?'הגזירה הושלמה — גררי את החתיכה הגזורה הצידה.':'החזיקי על הבד ועקבי עם המספריים לאורך הקו המקווקו. אפשר לעצור ולהמשיך בכל רגע.'):(placed.length<garment.pieces.length?'סדרי את שלושת הפאנלים על תבנית החצאית; כל חלק ננעל ומוצמד בסיכה.':'הפאנלים מיושרים ומוצמדים. שלב התפירה הבא יחבר אותם לאורך קווי התפר.')):fitted?(preview?`פופה מודדת את ה${garment.label} שתפרת`:state.feedback):complete?`גררי את ה${garment.label} המוכנה אל פופה או לחצי עליה`:tone?
  (cut==='sakura'?(placed.length<garment.pieces.length?'גררי את שלושת הפאנלים אל תבנית החצאית והצמידי אותם בסיכות':`עקבי עם העכבר או האצבע לאורך הקו המקווקו · תפר ${stitches+1} מתוך ${garment.pieces.length}`):(activePiece===null?`בחרי חלק גזרה לתפירה · ${stitches} מתוך ${garment.pieces.length}`:`תופרים: ${garment.pieces[activePiece]} · ${stitches} מתוך ${garment.pieces.length}`)):'בחרי בד או גררי אותו אל מכונת התפירה';
}
function updateCutting(event){
 if(!cutTrace||event.pointerId!==cutTrace.id||state.cutDone)return;
 const stage=$('tailor-cutting-stage').getBoundingClientRect();
 const dx=event.clientX-cutTrace.x,dy=event.clientY-cutTrace.y;
 const travelled=Math.hypot(dx,dy);
 if(travelled<3)return;
 cutTrace.x=event.clientX;cutTrace.y=event.clientY;
 const next=Math.min(1,state.cutProgress+travelled/(stage.width*2.15));
 state={...state,cutProgress:next,cutDone:next>=1};
 $('cutting-scissors').style.left=`${((event.clientX-stage.left)/stage.width)*100}%`;
 $('cutting-scissors').style.top=`${((event.clientY-stage.top)/stage.height)*100}%`;
 $('cutting-scissors').style.rotate=`${Math.atan2(dy,dx)*180/Math.PI}deg`;
 render();
}
function beginCutting(event){
 if(event.button!==0||state.cutDone||editor?.active)return;
 cutTrace={id:event.pointerId,x:event.clientX,y:event.clientY};
 $('tailor-cutting-stage').setPointerCapture(event.pointerId);
 updateCutting(event);
}
function endCutting(event){if(!cutTrace||cutTrace.id!==event.pointerId)return;cutTrace=null;}
$('tailor-cutting-stage').addEventListener('pointerdown',beginCutting);
$('tailor-cutting-stage').addEventListener('pointermove',updateCutting);
$('tailor-cutting-stage').addEventListener('pointerup',endCutting);
$('tailor-cutting-stage').addEventListener('pointercancel',endCutting);
$('cut-piece').addEventListener('pointerdown',event=>{
 if(event.button!==0||!state.cutDone)return;const piece=event.currentTarget;piece.setPointerCapture(event.pointerId);piece.dataset.held='';
 piece.addEventListener('pointerup',()=>{delete piece.dataset.held;state={...state,separated:true};render();},{once:true});
});
function printLayer(print){return {dots:'radial-gradient(circle at 20% 20%, #fff7e0 0 8%, transparent 9%)',stripes:'repeating-linear-gradient(135deg, #ffffff88 0 10%, transparent 10% 22%)',hearts:'radial-gradient(circle at 30% 35%, #ffebf3 0 7%, transparent 8%)'}[print]??'none';}
function selectPiece(index){if(editor?.active||busy||index<state.stitches)return;state={...state,activePiece:index};render();machine.focus({preventScroll:true});}
function placeSkirtPiece(index){
 if(editor?.active||busy||cut!=='sakura'||state.placed.includes(index))return;
 const placed=[...state.placed,index].sort();
 state={...state,placed};
 render();
 if(placed.length===garments.sakura.pieces.length){
  const assembly=$('tailor-assembly');
  animate('tailor-assembly',[{transform:'scale(.94)',filter:'brightness(1.25)'},{transform:'scale(1)',filter:'brightness(1)'}],340);
 }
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
 fitting.classList.remove('fitting-in-motion');
}
function transfer(source,previewing=false){
 const fabric=$('machine-fabric').getBoundingClientRect();
 const dx=source.left+source.width/2-fabric.left-fabric.width/2;
 const dy=source.top+source.height/2-fabric.top-fabric.height/2;
 return animate('machine-fabric',[
  {transform:`translate(${dx}px,${dy}px) rotate(-8deg)`},
  {transform:'translate(0, 0) rotate(0deg) scaleY(.46)'}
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
 const fall=`0px ${needle*.29}px`,feed=`${-fabric*.13}px 0px`;
 const total=garments[cut].pieces.length,from=(preview??state).stitches/total,to=from+1/total;
 const seam=$('machine-seam');
 const duration=520;
 const seamMotion=animate('machine-seam',[
  {scale:`${from} 1`,translate:'0px 0px',opacity:.45,offset:0},
  {scale:`${from} 1`,translate:'0px 0px',opacity:1,offset:.2},
  {scale:`${(from+to)/2} 1`,translate:feed,opacity:1,offset:.56},
  {scale:`${to} 1`,translate:'0px 0px',opacity:.72,offset:1}
 ],duration,previewing);
 if(seamMotion)seam.hidden=false;
 return [
  animate('machine-needle',[
   {translate:'0px 0px',offset:0},{translate:fall,offset:.19},{translate:'0px 0px',offset:.36},
   {translate:fall,offset:.58},{translate:'0px 0px',offset:.76},{translate:`0px ${needle*.12}px`,offset:1}
  ],duration,previewing),
  animate('machine-wheel',[{rotate:'0deg',offset:0},{rotate:'216deg',offset:.72},{rotate:'252deg',offset:1}],duration,previewing),
  animate('machine-spool',[
   {rotate:'0deg',offset:0},{rotate:'-145deg',offset:.3},{rotate:'-290deg',offset:.7},{rotate:'-360deg',offset:1}
  ],duration,previewing),
  animate('machine-fabric',[
   {translate:'0px 0px',rotate:'0deg',offset:0},{translate:'0px 0px',rotate:'-.6deg',offset:.2},
   {translate:feed,rotate:'.4deg',offset:.57},{translate:'0px 0px',rotate:'0deg',offset:1}
  ],duration,previewing),
  animate('machine-body',[
   {translate:'0px 0px',offset:0},{translate:'0px 1px',offset:.2},
   {translate:'0px -2px',offset:.57},{translate:'0px 0px',offset:1}
  ],duration,previewing),
  seamMotion
 ];
}
function reveal(previewing=false){
 const bed=$('sewing-machine').getBoundingClientRect();
 const bow=tryBow.getBoundingClientRect();
 const fromX=bed.left+bed.width*.33-bow.left-bow.width/2;
 const fromY=bed.top+bed.height*.74-bow.top-bow.height/2;
 return animate('finished-bow',[
  {translate:`${fromX}px ${fromY}px`,scale:'.38 .62',opacity:.65},
  {translate:`${fromX}px ${fromY-bow.height*.3}px`,scale:'.65 1',opacity:1,offset:.3},
  {translate:'0px 0px',scale:'1',opacity:1}
 ],480,previewing);
}

async function sew(){
 if(editor?.active||busy||(!state.tone)||(cut==='sakura'&&state.placed.length<garments.sakura.pieces.length)||(cut!=='sakura'&&machine.disabled))return;
 busy=true;
 machine.setAttribute('aria-busy','true');
 render();
 const token=++operation;
 await Promise.allSettled(stitch().filter(Boolean).map(motion=>motion.finished));
 if(token!==operation)return;
 state.stitches++;
 state.activePiece=null;
 state.seamProgress=0;
 busy=false;
 render();
 if(state.stitches===garments[cut].pieces.length){reveal();$('try-bow').focus({preventScroll:true});}
}

function beginSeamTrace(event){
 const assembly=$('tailor-assembly');
 if(event.button!==0||editor?.active||busy||cut!=='sakura'||assembly.dataset.ready!=='true')return;
 const bounds=assembly.getBoundingClientRect();
 const start=bounds.left+bounds.width*.2,end=bounds.left+bounds.width*.8;
 if(event.clientX<start-bounds.width*.1||event.clientX>end+bounds.width*.1)return;
 seamTrace={id:event.pointerId,start,end,last:Math.max(0,Math.min(1,(event.clientX-start)/(end-start)))};
 assembly.setPointerCapture(event.pointerId);
 event.preventDefault();
 updateSeamTrace(event);
}
function updateSeamTrace(event){
 if(!seamTrace||event.pointerId!==seamTrace.id)return;
 const next=Math.max(0,Math.min(1,(event.clientX-seamTrace.start)/(seamTrace.end-seamTrace.start)));
 if(next<seamTrace.last-.12)return;
 seamTrace.last=Math.max(seamTrace.last,next);
 state={...state,seamProgress:Math.max(state.seamProgress,seamTrace.last)};
 $('tailor-assembly').style.setProperty('--seam-progress',state.seamProgress);
 if(state.seamProgress>=.96){
  seamTrace=null;
  sew();
 }
}
function endSeamTrace(event){
 if(!seamTrace||event.pointerId!==seamTrace.id)return;
 const assembly=$('tailor-assembly');
 if(assembly.hasPointerCapture(event.pointerId))assembly.releasePointerCapture(event.pointerId);
 seamTrace=null;
}
$('tailor-assembly').addEventListener('pointerdown',beginSeamTrace);
$('tailor-assembly').addEventListener('pointermove',updateSeamTrace);
$('tailor-assembly').addEventListener('pointerup',endSeamTrace);
$('tailor-assembly').addEventListener('pointercancel',endSeamTrace);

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
async function fitBow(source=tryBow.getBoundingClientRect()){
 if(editor?.active||busy||state.stitches!==garments[cut].pieces.length||state.fitted)return;
 const garment=garments[cut];
 if(cut!=='bow'){
  const token=++operation;
  busy=true;
  render();
  try{
   await wardrobe.wear(cut,{fabric:$('machine-fabric').src,print:printLayer(state.print)});
   if(token!==operation)return;
   state.fitted=true;
   state.feedback=`פופה מודדת את ה${garment.label} שעיצבת עם הדפס ${$('tailor-prints').querySelector('[aria-pressed=true]').textContent}`;
   popa.play('happy');
  }catch(error){
   console.error(error);
  }finally{
   if(token===operation){busy=false;render();}
  }
  return;
 }
 state.fitted=true;
 if(state.tone===requests[deliveries%requests.length].tone){
  deliveries++;
  state.feedback='זה הסרט שפופה ביקשה! ההזמנה הבאה מחכה לך';
 }else{
  state.feedback='הסרט מתאים לפופה! אפשר לתפור גם את הדגם שהיא ביקשה';
 }
 render();
 animateFitting(source);
 popa.play('happy');
 $('restart-tailor').focus({preventScroll:true});
}
function animateFitting(source,previewing=false){
 const destination=fittedBow.getBoundingClientRect();
 const scale=destination.width/fittedBow.offsetWidth;
 const dx=(source.left+source.width/2-destination.left-destination.width/2)/scale;
 const dy=(source.top+source.height/2-destination.top-destination.height/2)/scale;
 const size=source.width/destination.width;
 const motion=animate('fitted-bow',[
  {transform:`translate(${dx}px,${dy}px) scale(${size})`},
  {transform:`translate(${dx*.25}px, ${Math.min(0,dy*.25)-destination.height/scale*.85}px) scale(${1+(size-1)*.25})`,offset:.72},
  {transform:'translate(0px, 0px) scale(1)'}
 ],390,previewing);
 if(!motion)return;
 fitting.classList.add('fitting-in-motion');
 const settle=()=>{if(motions.get('fitted-bow')===motion)fitting.classList.remove('fitting-in-motion');};
 motion.finished.then(settle,settle);
}
$('restart-tailor').addEventListener('click',()=>{
 if(editor?.active||busy)return;
 stop();
 state=initial();
 render();
 swatches[0].focus({preventScroll:true});
});

for(const button of cutButtons)button.addEventListener('click',()=>{
 if(!wardrobe||busy||drag||editor?.active||button.dataset.cut===cut)return;
 stop();
 cut=button.dataset.cut;
 state=initial();
 render();
});
for(const button of $('tailor-prints').querySelectorAll('button'))button.addEventListener('click',()=>{
 if(editor?.active||busy||state.fitted)return;state={...state,print:button.dataset.print};render();
});
for(const button of swatches)button.disabled=true;
function startDrag(event,button,kind){
 if(drag||!event.isPrimary||event.button!==0||button.disabled||editor?.active)return;
 suppressClick=false;
 drag={button,target:kind==='product'?fitting:kind==='piece'&&cut==='sakura'?$('tailor-assembly'):machine,kind,id:event.pointerId,x:event.clientX,y:event.clientY,active:false};
}
for(const button of [...swatches,tryBow]){
 button.addEventListener('click',event=>{
  if(!suppressClick||event.detail===0){
   if(button===tryBow)fitBow();
   else selectFabric(button);
  }
  suppressClick=false;
 });
 button.addEventListener('pointerdown',event=>{
  startDrag(event,button,button===tryBow?'product':'fabric');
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
 drag.button.style.translate=`${dx}px ${dy}px`;
 drag.target.classList.toggle('drop-target',overTarget(drag.target,event));
});
function overTarget(node,event){
 const target=node.getBoundingClientRect();
 return event.clientX>=target.left&&event.clientX<=target.right&&event.clientY>=target.top&&event.clientY<=target.bottom;
}
function endDrag(event,accept=false){
 if(!drag||drag.id!==event.pointerId)return;
 const {button,target,active,kind}=drag;
 const source=button.getBoundingClientRect();
 const dropped=accept&&active&&overTarget(target,event);
 drag=null;
 if(button.hasPointerCapture(event.pointerId))button.releasePointerCapture(event.pointerId);
 button.style.translate='';
 delete button.dataset.held;
 target.classList.remove('drop-target');
 if(!dropped)return;
 if(kind==='product'||button===tryBow)fitBow(source);
 else if(kind==='piece'){cut==='sakura'?placeSkirtPiece(Number(button.dataset.piece)):selectPiece(Number(button.dataset.piece));machine.focus({preventScroll:true});}
 else{selectFabric(button,source);machine.focus({preventScroll:true});}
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
  preview={tone:'lilac',stitches:0,activePiece:0,print:'dots',fitted:false,...view};
  render();
  action();
 };
 editor?.registerAction('tailor:fabric','העברת בד למכונה',review({},()=>transfer(swatches[2].getBoundingClientRect(),true)));
 editor?.registerAction('tailor:assemble','הצמדת חלקי החצאית לתבנית',review({placed:[0,1,2]},()=>animate('tailor-assembly',[{transform:'scale(.94)',filter:'brightness(1.25)'},{transform:'scale(1)',filter:'brightness(1)'}],340,true)));
 editor?.registerAction('tailor:sew','תפירת חלק גזרה במכונה',review({placed:[0,1,2],stitches:1,activePiece:1},()=>stitch(true)));
 editor?.registerAction('tailor:finish','חשיפת הבגד המוגמר',review({placed:[0,1,2],stitches:2},()=>reveal(true)));
 editor?.registerAction('tailor:fit','מדידת הסרט על פופה',()=>{
  stop();
  preview={tone:'lilac',stitches:2,activePiece:null,print:'dots',fitted:false};
  render();
  const source=tryBow.getBoundingClientRect();
  preview.fitted=true;
  render();
  animateFitting(source,true);
 });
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

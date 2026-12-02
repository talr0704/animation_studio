import {progressStore,readProfile} from '../progress/store.js?v=3';
import {createBakery} from './recipe.js';
import {createPopa} from '../../popa-browser.js?v=scene1';
import {createWardrobe} from '../wardrobe.js?v=uploaded-world7';
import {mountLayeredCharacter} from '../../shared/layered-character.js?v=momo-motion1';
import {mountMomoExpressions} from '../../shared/momo-expressions.js?v=larger-eyes2';
import {createMomoPlayer} from '../../shared/momo-motion.js?v=timeline2';
const $=id=>document.getElementById(id),root=new URL('../../',import.meta.url),recipe=createBakery({store:progressStore});
const kitchen=$('kitchen');
const actorScale=()=>kitchen.clientWidth*.20/440;
const transientIds=['flying-berry','oven-steam'];
const motions=new Map();
let popa,wardrobe,momo,view,timer,unsubscribe,resize,dragging=false,editorPreview=null;
const groups={garden:'10-strawberry-garden',ingredients:'07-baking-ingredients',oven:'08-oven-and-counter',pack:'09-cakes-and-packaging'};
let catalog;
const asset=key=>{const [g,id]=key.split(':');return new URL(catalog.groups.find(group=>group.id===groups[g]).parts.find(p=>p.id===id).asset,root).href;};
const guide={prep:'נעביר שלושה תותים מהסל לקערה',mixed:'הבלילה מוכנה! נכניס אותה לתנור',baked:'העוגה מוכנה! נקשט אותה בתות',decorated:'איזו עוגה יפה! נכניס אותה לקופסה',packed:'העוגה הארוזה במלאי'};
function berries(container,count){const visible=Math.min(3,count);if(container.childElementCount===visible)return;container.replaceChildren();for(let i=0;i<visible;i++){const img=new Image();img.src=asset('ingredients:strawberry');img.alt='';container.append(img);}}
function render(){
 const b=editorPreview??recipe.snapshot(),usable=b.enabled;
 $('instruction').textContent=b.complete?guide.packed:!usable?'קודם נגדל ונקטוף שלושה תותים בגינה':b.stage==='prep'&&b.strawberries===3&&!Object.values(b.ingredients).every(Boolean)?'נוסיף קמח, ביצה וחלב מהמזווה':b.stage==='prep'&&b.strawberries===3?`נערבב עם המטרפה · ${b.mixes} מתוך 3`:b.stage==='baking'?(b.ready?'העוגה מוכנה! אפשר להוציא מהתנור':`העוגה בתנור · עוד ${b.seconds} שניות`):guide[b.stage];
 $('inventory').textContent=`בסל: ${b.inventory} תותים · ${b.stage==='prep'?'בקערה':'בעוגה'}: ${b.strawberries} מתוך 3 · עוגות במלאי: ${b.cakes}`;
 $('basket').disabled=!usable||b.stage!=='prep'||b.strawberries>=3||b.inventory<1;
 $('basket').draggable=!$('basket').disabled;
 $('basket').querySelector('.label').textContent=b.strawberries<3?'להעביר תות לקערה':b.stage==='prep'?'שלושת התותים בקערה':'הסל התרוקן';
 $('bowl').disabled=!usable||b.stage!=='prep'||b.strawberries<3&&b.inventory<1||b.strawberries===3&&!Object.values(b.ingredients).every(Boolean);
 $('bowl').querySelector('.label').textContent=b.stage==='prep'?(b.strawberries<3?`לקערה · ${b.strawberries}/3`:`ערבוב · ${b.mixes}/3`):'הבלילה מוכנה';
 $('oven').disabled=!usable||!(b.stage==='mixed'||b.stage==='baking'&&b.ready);
 $('oven').querySelector('.label').textContent=b.stage==='baking'?b.ready?'להוציא את העוגה':`נאפה עוד ${b.seconds} שניות`:'להכניס לתנור';
 $('finish').disabled=!usable||!['baked','decorated'].includes(b.stage);
 $('finish').querySelector('.label').textContent=b.stage==='decorated'?'לארוז את העוגה':b.complete?'העוגה במלאי':'לקשט בתות';
 $('batter').hidden=b.strawberries!==3||['baked','decorated','packed'].includes(b.stage);
 $('whisk').hidden=!['prep','mixed'].includes(b.stage);
 $('oven-cake').hidden=b.stage!=='baking';
 $('oven-glow').hidden=b.stage!=='baking';
 $('oven-door').hidden=false;
 $('plate').hidden=b.complete;$('cake').hidden=!['baked','decorated'].includes(b.stage);$('icing').hidden=b.stage!=='decorated';$('topping').hidden=$('icing').hidden;$('box').hidden=b.stage!=='packed';$('ribbon').hidden=$('box').hidden;
 berries($('basket-berries'),b.inventory);berries($('bowl-berries'),b.stage==='prep'?b.strawberries:0);
 $('hint').textContent=b.complete?'הצעד הבא הוא למסור את העוגה למומו. אפשר לחזור הביתה עם העוגה שבמלאי.':'אפשר ללחוץ על הסל או לגרור אותו אל הקערה. התותים שבקערה נשמרים גם ברענון.';
 for(const [id,name]of [['flour','קמח'],['egg','ביצה'],['milk','חלב']]){$(id).disabled=!usable||b.stage!=='prep'||b.ingredients[id];$(id).querySelector('span').textContent=(b.ingredients[id]?'נוסף: ':'להוסיף ')+name;}
 document.body.dataset.stage=b.stage;
}
function motion(id,frames,duration,{preview=false}={}){
 if(!preview&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const node=$(id);
 motions.get(id)?.cancel();
 node.hidden=false;
 const animation=node.animate(frames,{duration});
 motions.set(id,animation);
 animation.onfinish=()=>{
  if(motions.get(id)!==animation)return;
  motions.delete(id);
  if(transientIds.includes(id))node.hidden=true;
 };
}
function playAction(action,preview=false){
 const options={preview};
 if(action==='berry'){
  const berry=$('flying-berry');
  if(!preview&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  motions.get(berry.id)?.cancel();
  berry.hidden=false;
  const start=$('basket').getBoundingClientRect(),end=berry.getBoundingClientRect();
  const x=start.left+start.width*.5-end.left-end.width*.5;
  const y=start.top+start.height*.55-end.top-end.height*.5;
  const arc=kitchen.clientHeight*.13;
  motion(berry.id,[
   {transform:`translate(${x}px,${y}px) rotate(-24deg)`},
   {transform:`translate(${x*.47}px,${y*.47-arc}px) rotate(22deg)`},
   {transform:'translate(0,0) rotate(57deg)',opacity:0}
  ],460,options);
 }
 if(action==='mix')motion('whisk',[{rotate:'-15deg'},{rotate:'20deg'},{rotate:'-15deg'}],500,options);
 if(action==='bake'||action==='take'){
  motion('oven-door',[{scale:'1 1'},{scale:'1 .24'},{scale:'1 1'}],680,options);
  motion('oven-steam',[{translate:'0 30%',opacity:0},{translate:'3% -18%',opacity:.9},{translate:'26% -62%',opacity:0}],1050,options);
 }
 if(action==='take')motion('cake',[{translate:'-45% 9%',opacity:0},{translate:'0 -10%',opacity:1},{translate:'0 0',opacity:1}],520,options);
 if(action==='decorate')motion('topping',[{translate:'0 -85%',opacity:0},{translate:'0 5%',opacity:1},{translate:'0 0',opacity:1}],350,options);
 if(action==='pack')motion('ribbon',[{scale:'.7',opacity:0},{scale:'1.13',opacity:1},{scale:'1',opacity:1}],420,options);
}
function act(action){
 if(window.popaSceneAnimations?.active)return;
 const status=$('saved');
 try{
  const result=recipe.act(action);
  status.dataset.persisted=String(result.persisted);
  status.textContent=result.persisted?'ההתקדמות נשמרה':'השמירה אינה זמינה — ההתקדמות כרגע זמנית';
  render();
  momo.play(['decorate','pack','take'].includes(action)?'happy':'curious',{next:'idle'});
  popa.play(action==='mix'?'happy':'interact');
  playAction(action);
 }catch(error){
  status.dataset.persisted='false';
  status.textContent=error.message;
  render();
 }
}
for(const id of ['flour','egg','milk'])$(id).onclick=()=>act(id);
$('basket').onclick=()=>{if(!dragging)act('berry');};$('bowl').onclick=()=>act(recipe.snapshot().strawberries<3?'berry':'mix');$('oven').onclick=()=>act(recipe.snapshot().stage==='mixed'?'bake':'take');$('finish').onclick=()=>act(recipe.snapshot().stage==='baked'?'decorate':'pack');
$('basket').ondragstart=e=>{if($('basket').disabled){e.preventDefault();return;}dragging=true;e.dataTransfer.setData('application/x-popa-berry','1');e.dataTransfer.effectAllowed='move';};$('basket').ondragend=()=>{dragging=false;$('bowl').classList.remove('drop-target');};
// The bowl receives drops even while its mix button is disabled during ingredient transfer.
function overBowl(event){
 const rect=$('bowl').getBoundingClientRect();
 return event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom;
}
kitchen.ondragover=event=>{
 if(!event.dataTransfer.types.includes('application/x-popa-berry'))return;
 const target=overBowl(event);
 if(target)event.preventDefault();
 $('bowl').classList.toggle('drop-target',target);
};
kitchen.ondragleave=()=> $('bowl').classList.remove('drop-target');
kitchen.ondrop=event=>{
 event.preventDefault();
 $('bowl').classList.remove('drop-target');
 if(event.dataTransfer.getData('application/x-popa-berry')==='1'&&overBowl(event))act('berry');
 dragging=false;
};
for(const button of document.querySelectorAll('#stations button,.pantry button'))button.disabled=true;
try{
 const response=await fetch(new URL('assets/world/catalog.json',root));if(!response.ok)throw Error('לא ניתן לטעון את איורי המטבח');catalog=await response.json();
 await Promise.all([...document.querySelectorAll('[data-art]')].map(async img=>{img.src=asset(img.dataset.art);await img.decode();}));
 popa=await createPopa($('popa'),{scale:actorScale(),autoplay:'idle'});wardrobe=await createWardrobe(popa);const look=readProfile().outfit;if(wardrobe.looks.includes(look))await wardrobe.wear(look);
 const review=await (await fetch(new URL('assets/characters/momo/animations/review.json',root))).json();
 view=await mountLayeredCharacter($('momo'),{assemblyUrl:new URL('assets/characters/momo/assembly.json',root),expectedId:'momo',motionRig:true,headFollowers:review.headFollowers});
 const face=await mountMomoExpressions({images:new Map([...view.nodes].map(([id,n])=>[id,n.img])),groups:new Map([...view.nodes].map(([id,n])=>[id,n.group])),getScaleY:id=>momo?.poses[id]?.scaleY??1});
 const clips=await (await fetch(new URL('assets/characters/momo/animations/approved.json',root))).json();momo=createMomoPlayer(view,{clips,face});momo.play('wave',{next:'idle'});momo.setVisible(true);
 const editor=window.popaSceneAnimations;
 if(editor){
  const previews=[
   ['berry','העברת תות לקערה','prep'],['prep','ערבוב עם המטרפה','prep'],
   ['bake','הכנסה לתנור','baking'],['take','הוצאת עוגה','baked'],
   ['decorate','קישוט','decorated'],['pack','אריזה','packed']
  ];
  const clearMotions=()=>{
   for(const animation of motions.values())animation.cancel();
   motions.clear();
   for(const id of transientIds)$(id).hidden=true;
  };
  for(const [action,label,stage] of previews)editor.registerAction('bakery:'+action,'מטבח — '+label,()=>{
   clearMotions();
   editorPreview={...recipe.snapshot(),enabled:true,complete:stage==='packed',stage,
    strawberries:action==='berry'?1:3,inventory:3,ingredients:{flour:true,egg:true,milk:true},mixes:1,ready:true,seconds:0};
   render();
   playAction(action==='prep'?'mix':action,true);
  });
  document.addEventListener('popa:scene-edit',event=>{
   if(event.detail.active)return;
   clearMotions();
   editorPreview=null;
   render();
  });
 }
 unsubscribe=progressStore.subscribe(render);window.addEventListener('storage',render);render();timer=setInterval(render,500);document.body.dataset.ready='true';
 resize=new ResizeObserver(()=>popa.setScale(actorScale()));
 resize.observe(kitchen);
}catch(error){$('instruction').textContent='לא הצלחנו לטעון את המטבח. נסי לרענן.';console.error(error);}
window.addEventListener('pagehide',event=>{if(event.persisted)return;clearInterval(timer);resize?.disconnect();unsubscribe?.();window.removeEventListener('storage',render);momo?.destroy();view?.destroy();wardrobe?.destroy();popa?.destroy();});

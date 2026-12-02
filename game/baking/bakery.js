import {progressStore} from '../progress/store.js?v=3';
import {createProgressStore} from '../progress/state.js';
import {createBakery} from './recipe.js';
import {mountLayeredCharacter} from '../../shared/layered-character.js?v=momo-motion1';
import {mountMomoExpressions} from '../../shared/momo-expressions.js?v=larger-eyes2';
import {createMomoPlayer} from '../../shared/momo-motion.js?v=timeline2';
const $=id=>document.getElementById(id),root=new URL('../../',import.meta.url);
const storyRecipe=createBakery({store:progressStore});
let recipe=storyRecipe;
const ingredients=[['flour','קמח'],['egg','ביצה'],['milk','חלב']];
function startPractice(){
 const data=new Map();
 const storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
 const store=createProgressStore({storage});
 store.commit('practice-invite',{npc:{id:'milli',dialogue:'first-meeting'},quest:{action:'accept-invitation'}});
 store.commit('practice-harvest',{grant:{strawberry:3},quest:{action:'complete-step',expectedStep:'grow-strawberries'}});
 recipe=createBakery({store});
}
if(new URLSearchParams(location.search).get('practice')==='1')startPractice();
const kitchen=$('kitchen');
const transientIds=['flying-berry','oven-steam','player-paw'];
const motions=new Map();
let momo,view,timer,unsubscribe,dragging=false,editorPreview=null;
const groups={garden:'10-strawberry-garden',ingredients:'07-baking-ingredients',oven:'08-oven-and-counter',pack:'09-cakes-and-packaging'};
let catalog;
const asset=key=>{const [g,id]=key.split(':');return new URL(catalog.groups.find(group=>group.id===groups[g]).parts.find(p=>p.id===id).asset,root).href;};
const guide={prep:'נעביר שלושה תותים מהסל לקערה',mixed:'הבלילה מוכנה! נכניס אותה לתנור',baked:'העוגה מוכנה! נקשט אותה בתות',decorated:'איזו עוגה יפה! נכניס אותה לקופסה',packed:'העוגה הארוזה במלאי'};
function berries(container,count){const visible=Math.min(3,count);if(container.childElementCount===visible)return;container.replaceChildren();for(let i=0;i<visible;i++){const img=new Image();img.src=asset('ingredients:strawberry');img.alt='';container.append(img);}}
function render(){
 const b=editorPreview??recipe.snapshot(),usable=b.enabled,practice=recipe!==storyRecipe;
 $('instruction').textContent=b.complete?(practice?'העוגה לתרגול מוכנה!':guide.packed):!usable?'קודם נגדל ונקטוף שלושה תותים בגינה':b.stage==='prep'&&b.strawberries===3&&!Object.values(b.ingredients).every(Boolean)?'נוסיף קמח, ביצה וחלב מהמזווה':b.stage==='prep'&&b.strawberries===3?`נערבב עם המטרפה · ${b.mixes} מתוך 3`:b.stage==='baking'?(b.ready?'העוגה מוכנה! אפשר להוציא מהתנור':`העוגה בתנור · עוד ${b.seconds} שניות`):guide[b.stage];
 $('inventory').textContent=`בסל: ${b.inventory} תותים · ${b.stage==='prep'?'בקערה':'בעוגה'}: ${b.strawberries} מתוך 3${practice?' · תרגול':` · עוגות במלאי: ${b.cakes}`}`;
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
 $('hint').textContent=!practice&&b.complete?'העוגה מוכנה למסירה למומו.':'';
 $('practice').hidden=!(practice||b.complete||!usable);
 $('practice').textContent=practice?'להתחיל תרגול מחדש':'לתרגל שוב';
 $('exit-practice').hidden=!practice;
 for(const [id,name]of ingredients){$(id).disabled=!usable||b.stage!=='prep'||b.ingredients[id];$(id).querySelector('span').textContent=(b.ingredients[id]?'נוסף: ':'להוסיף ')+name;}
 document.body.dataset.stage=b.stage;
}
function clearMotions(){
 for(const animation of motions.values())animation.cancel();
 motions.clear();
 for(const id of transientIds)$(id).hidden=true;
 delete $('bowl-berries').dataset.inFlight;
}
$('practice').onclick=()=>{
 if(window.popaSceneAnimations?.active)return;
 clearMotions();
 startPractice();
 const url=new URL(location.href);
 url.searchParams.set('practice','1');
 history.replaceState(null,'',url);
 $('saved').textContent='';
 render();
 $('basket').focus({preventScroll:true});
};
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
  if(id==='flying-berry')delete $('bowl-berries').dataset.inFlight;
 };
}
const reachTargets={
 berry:['basket',.54,.44,530],mix:['whisk',.81,.15,500],
 flour:['ingredient-flour',.65,.55,530],egg:['ingredient-egg',.57,.5,530],milk:['ingredient-milk',.72,.55,530],
 bake:['oven-door',.52,.23,680],take:['oven-door',.52,.23,680],
 decorate:['topping',.56,.42,420],pack:['ribbon',.6,.48,460]
};
function playAction(action,preview=false,berrySource){
 if(!preview&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const options={preview};
 if(action==='berry'){
  const berry=$('flying-berry');
  motions.get(berry.id)?.cancel();
  berry.hidden=false;
  const bowlBerries=$('bowl-berries');
  const source=berrySource??$('basket-berries').lastElementChild?.getBoundingClientRect();
  const destination=bowlBerries.lastElementChild?.getBoundingClientRect();
  if(source&&destination){
   const base=berry.getBoundingClientRect();
   const center=(rect,axis)=>axis==='x'?rect.left+rect.width/2:rect.top+rect.height/2;
   const startX=center(source,'x')-center(base,'x'),startY=center(source,'y')-center(base,'y');
   const endX=center(destination,'x')-center(base,'x'),endY=center(destination,'y')-center(base,'y');
   const arc=Math.min(kitchen.clientHeight*.09,Math.abs(endX-startX)*.35);
   const startScale=source.width/base.width,endScale=destination.width/base.width;
   bowlBerries.dataset.inFlight='';
   motion(berry.id,[
    {transform:`translate(${startX}px,${startY}px) scale(${startScale})`,offset:0},
    {transform:`translate(${startX}px,${startY}px) scale(${startScale})`,offset:.52},
    {transform:`translate(${(startX+endX)/2}px,${(startY+endY)/2-arc}px) rotate(24deg) scale(${(startScale+endScale)/2})`,offset:.72},
    {transform:`translate(${endX}px,${endY}px) scale(${endScale})`,offset:1}
   ],460,options);
  }else{
   berry.hidden=true;
  }
 }
 if(action==='mix')motion('whisk',[{rotate:'-15deg'},{rotate:'20deg'},{rotate:'-15deg'}],500,options);
 if(action==='bake'||action==='take'){
  motion('oven-door',[{scale:'1 1'},{scale:'1 .24'},{scale:'1 1'}],680,options);
  motion('oven-steam',[{translate:'0 30%',opacity:0},{translate:'3% -18%',opacity:.9},{translate:'26% -62%',opacity:0}],1050,options);
 }
 if(action==='take')motion('cake',[{translate:'-45% 9%',opacity:0},{translate:'0 -10%',opacity:1},{translate:'0 0',opacity:1}],520,options);
 if(action==='decorate')motion('topping',[{translate:'0 -85%',opacity:0},{translate:'0 5%',opacity:1},{translate:'0 0',opacity:1}],350,options);
 if(action==='pack')motion('ribbon',[{scale:'.7',opacity:0},{scale:'1.13',opacity:1},{scale:'1',opacity:1}],420,options);
 if(ingredients.some(([id])=>id===action)){
  motion('ingredient-'+action,[{rotate:'0deg'},{rotate:'-28deg',translate:'-25% -14%'},{rotate:'0deg',translate:'0 0'}],530,options);
 }
 reach(action,options);
}
function reach(action,options){
 const [target,u,v,duration]=reachTargets[action];
 const paw=$('player-paw');
 motions.get(paw.id)?.cancel();
 paw.hidden=false;
 const start=paw.getBoundingClientRect(),node=$(target);
 // Use the unanimated target geometry so replaying a motion does not shift its reach.
 const anchor=(target==='basket'?node:node.offsetParent).getBoundingClientRect();
 const left=anchor.left+(target==='basket'?0:node.offsetLeft);
 const top=anchor.top+(target==='basket'?0:node.offsetTop);
 const x=left+node.offsetWidth*u-start.left-start.width*.5;
 const distance=start.top-top-node.offsetHeight*v;
 const stretch=Math.max(1,distance/(start.height*.89));
 const y=-distance-start.height*stretch*.04;
 const frames=[
  {transform:`translate(${x}px,0)`,offset:0},
  {transform:`translate(${x}px,${y}px) scaleY(${stretch})`,offset:.45},
  {transform:`translate(${x}px,${y}px) scaleY(${stretch})`,offset:.66},
  {transform:`translate(${x}px,0)`,offset:1}
 ];
 frames.sceneMotionName='הושטת כף · '+action;
 motion(paw.id,frames,duration,options);
}
function act(action){
 if(window.popaSceneAnimations?.active)return;
 const status=$('saved');
 const berrySource=action==='berry'?$('basket-berries').lastElementChild?.getBoundingClientRect():null;
 try{
  const result=recipe.act(action);
  status.dataset.persisted=String(result.persisted);
  status.textContent=recipe!==storyRecipe?'':result.persisted?'ההתקדמות נשמרה':'השמירה אינה זמינה — ההתקדמות כרגע זמנית';
  render();
  momo.play(['decorate','pack','take'].includes(action)?'happy':'curious',{next:'idle'});
  playAction(action,false,berrySource);
 }catch(error){
  status.dataset.persisted='false';
  status.textContent=error.message;
  render();
 }
}
for(const [id] of ingredients)$(id).onclick=()=>act(id);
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
 await $('player-paw').decode();
 const review=await (await fetch(new URL('assets/characters/momo/animations/review.json',root))).json();
 view=await mountLayeredCharacter($('momo'),{assemblyUrl:new URL('assets/characters/momo/assembly.json',root),expectedId:'momo',motionRig:true,headFollowers:review.headFollowers});
 const face=await mountMomoExpressions({images:new Map([...view.nodes].map(([id,n])=>[id,n.img])),groups:new Map([...view.nodes].map(([id,n])=>[id,n.group])),getScaleY:id=>momo?.poses[id]?.scaleY??1});
 const clips=await (await fetch(new URL('assets/characters/momo/animations/approved.json',root))).json();momo=createMomoPlayer(view,{clips,face});momo.play('wave',{next:'idle'});momo.setVisible(true);
 const editor=window.popaSceneAnimations;
 if(editor){
  const previews=[
   ['berry','העברת תות לקערה','prep'],...ingredients.map(([id,label])=>[id,'הוספת '+label,'prep']),
   ['prep','ערבוב עם המטרפה','prep'],
   ['bake','הכנסה לתנור','baking'],['take','הוצאת עוגה','baked'],
   ['decorate','קישוט','decorated'],['pack','אריזה','packed']
  ];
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

}catch(error){$('instruction').textContent='לא הצלחנו לטעון את המטבח. נסי לרענן.';console.error(error);}
window.addEventListener('pagehide',event=>{if(event.persisted)return;clearInterval(timer);unsubscribe?.();window.removeEventListener('storage',render);momo?.destroy();view?.destroy();});

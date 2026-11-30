const key='popa.garden-signs.v1';
const limits={x:[-100,150],y:[-100,150],width:[10,150],height:[10,150],rotation:[-180,180],skew:[-60,60],scaleX:[.2,2]};
export function validateGardenSigns(data){
 if(data?.version!==1||data.scene!=='garden-signs')throw Error('נדרש קובץ מיקומי שלטים של הגינה');
 const result={version:1,scene:'garden-signs',home:{},door:{}};
 for(const id of ['closed','open','kitchen','door-closed','door-open']){
  const isDoor=id.startsWith('door-'),state=id.slice(5);
  const source=isDoor?(data.door===undefined?{x:0,y:0,width:100,height:100,rotation:0,skew:0,scaleX:1}:data.door?.[state]):id==='kitchen'?data.kitchen:data.home?.[id],item={};
  for(const [field,[min,max]] of Object.entries(limits)){
   if(field==='height'&&!isDoor)continue;
   const value=source?.[field];if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)throw Error('ערך לא תקין: '+id+' / '+field);item[field]=value;
  }
  if(isDoor)result.door[state]=item;else if(id==='kitchen')result.kitchen=item;else result.home[id]=item;
 }
 return result;
}
export function mountGardenSignEditor({scene,setFocus,onEditing}){
 let data,defaults,revision,active=false,selected='home',state='closed',drag=null,panelDrag=null;
 const home=scene.querySelector('#farm-home'),kitchen=scene.querySelector('#farm-kitchen');
 const toggle=document.createElement('button');toggle.type='button';toggle.className='garden-edit-toggle';toggle.textContent='סידור הדלת והשלטים';toggle.disabled=true;toggle.setAttribute('aria-expanded','false');
 const panel=document.createElement('aside');panel.className='garden-sign-editor';panel.dir='rtl';panel.hidden=true;panel.setAttribute('aria-label','סידור הדלת ושלטי הגינה');
 panel.innerHTML=`<header><button type="button" data-move aria-label="הזזת התפריט בגרירה או בחיצים">⠿ הזזת התפריט</button><button type="button" data-done>סיום</button></header><label>אלמנט<select data-item><option value="door">הדלת הירוקה</option><option value="home">חזרה לבית</option><option value="kitchen">למטבח</option></select></label><label data-state-label>מצב הדלת<select data-state><option value="closed">סגורה</option><option value="open">חצי פתוחה</option></select></label><p>גררי את האלמנט או הזיני ערכים. הדלת נמדדת באחוזים ביחס למקומה המקורי; השלט ביחס לדלת.</p><div class="garden-sign-fields">${Object.entries({x:'מיקום X',y:'מיקום Y',width:'רוחב (%)',height:'גובה (%)',rotation:'סיבוב (°)',skew:'הטיה (°)',scaleX:'כיווץ לרוחב'}).map(([id,label])=>`<label>${label}<input data-field="${id}" type="number" min="${limits[id][0]}" max="${limits[id][1]}" step="${id==='scaleX'?'.01':'.1'}"></label>`).join('')}</div><div class="garden-sign-actions"><button type="button" data-preview>בדיקת האנימציה</button><button type="button" data-reset>איפוס המצב הנבחר</button><button type="button" data-restore hidden>שחזור טיוטה מהגרסה הקודמת</button><button type="button" data-save>שמירה בדפדפן</button><button type="button" data-export>הורדת קובץ לשליחה</button></div><p>להעלאה לכולם: החליפי את הקובץ בנתיב <code dir="ltr">assets/scenes/garden/layout/signs.json</code></p><label>טעינת קובץ מיקומים<input data-import type="file" accept=".json,application/json"></label><p data-status role="status" aria-live="polite"></p>`;
 scene.append(toggle,panel);const $=s=>panel.querySelector(s),status=text=>$('[data-status]').textContent=text;
 const item=()=>selected==='door'?data.door[state]:selected==='home'?data.home[state]:data.kitchen;
 const original=()=>selected==='door'?defaults.door[state]:selected==='home'?defaults.home[state]:defaults.kitchen;
 function apply(){
  if(!data)return;
  for(const [id,value]of Object.entries(data.door))for(const [field,n]of Object.entries(value))home.style.setProperty(`--door-${id}-${field}`,String(n));
  for(const [id,value] of Object.entries(data.home))for(const [field,n]of Object.entries(value))home.style.setProperty(`--sign-${id}-${field}`,String(n));
  const sign=kitchen.querySelector('.garden-gate-sign');for(const [field,n]of Object.entries(data.kitchen))sign.style.setProperty(`--sign-${field}`,String(n));
 }
 function fields(){for(const input of panel.querySelectorAll('[data-field]')){input.closest('label').hidden=input.dataset.field==='height'&&selected!=='door';input.value=item()[input.dataset.field]??'';}$('[data-state-label]').hidden=selected==='kitchen';}
 function preview(){$('[data-preview]').textContent='בדיקת האנימציה';scene.dataset.signPreview=active?(selected!=='kitchen'?state:'closed'):'';}
 function save(){try{localStorage.setItem(key,JSON.stringify({revision,layout:data}));status('נשמר בדפדפן הזה. כדי לעדכן לכולם הורידי קובץ ושלחי אותו.');return true;}catch{status('השמירה בדפדפן לא זמינה. הורידי קובץ כדי לשמור את העריכה.');return false;}}
 function choose(){selected=$('[data-item]').value;state=$('[data-state]').value;setFocus(selected==='kitchen'?0:2);preview();fields();}
 function close(){if(!active)return;active=false;drag=null;panel.hidden=true;scene.classList.remove('editing-garden-signs');preview();toggle.setAttribute('aria-expanded','false');onEditing(false);save();toggle.focus();}
 toggle.onclick=()=>{if(active){close();return;}active=true;scene.classList.add('editing-garden-signs');panel.hidden=false;toggle.setAttribute('aria-expanded','true');onEditing(true);choose();$('[data-item]').focus();};
 $('[data-done]').onclick=close;$('[data-item]').onchange=choose;$('[data-state]').onchange=choose;
 for(const input of panel.querySelectorAll('[data-field]'))input.oninput=()=>{if(!input.checkValidity()||input.value==='')return;item()[input.dataset.field]=Number(input.value);apply();status('שינויים טרם נשמרו');};
 $('[data-save]').onclick=save;
 $('[data-restore]').onclick=()=>{try{const saved=JSON.parse(localStorage.getItem(key+'.previous'));data=validateGardenSigns(saved.layout??saved);apply();fields();status('שוחזרה הטיוטה הקודמת. בדקי אותה לפני שמירה.');}catch(error){status(error.message);}};
 $('[data-reset]').onclick=()=>{Object.assign(item(),original());apply();fields();status('המצב הנבחר אופס. לחצי שמירה כדי לשמור.');};
 $('[data-export]').onclick=()=>{save();const blob=new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='signs.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 $('[data-import]').onchange=async event=>{const file=event.target.files[0];if(!file)return;try{data=validateGardenSigns(JSON.parse(await file.text()));apply();fields();status('הקובץ נטען. לחצי שמירה כדי לשמור בדפדפן.');}catch(error){status(error.message);}event.target.value='';};
 $('[data-preview]').onclick=()=>{const testing=scene.dataset.signPreview==='animate';scene.dataset.signPreview=testing?(selected!=='kitchen'?state:'closed'):'animate';$('[data-preview]').textContent=testing?'בדיקת האנימציה':'חזרה לעריכה';};
 function click(event){if(!active||event.target.closest('.garden-sign-editor,.garden-edit-toggle,.farm-pan'))return;event.preventDefault();event.stopImmediatePropagation();const sign=event.target.closest('.garden-door-sign,.garden-gate-sign,.garden-door-placement');if(sign){$('[data-item]').value=sign.classList.contains('garden-door-sign')?'home':sign.classList.contains('garden-gate-sign')?'kitchen':'door';choose();}}
 function down(event){
  if(!active||scene.dataset.signPreview==='animate'||event.target.closest('.garden-sign-editor,.garden-edit-toggle,.farm-pan'))return;
  event.preventDefault();event.stopImmediatePropagation();const sign=event.target.closest('.garden-door-sign,.garden-gate-sign,.garden-door-placement');if(!sign||event.button!==0)return;
  selected=sign.classList.contains('garden-door-sign')?'home':sign.classList.contains('garden-gate-sign')?'kitchen':'door';$('[data-item]').value=selected;preview();fields();
  const bounds=(selected==='door'?home:selected==='home'?home.querySelector('.garden-door-placement'):kitchen).getBoundingClientRect();drag={id:event.pointerId,x:event.clientX,y:event.clientY,start:structuredClone(item()),bounds};scene.setPointerCapture(event.pointerId);
 }
 function move(event){if(!drag||event.pointerId!==drag.id)return;for(const [field,delta,size] of [['x',event.clientX-drag.x,drag.bounds.width],['y',event.clientY-drag.y,drag.bounds.height]])item()[field]=Math.max(limits[field][0],Math.min(limits[field][1],Math.round((drag.start[field]+delta/size*100)*10)/10));apply();fields();status('שינויים טרם נשמרו');}
 function up(event){if(drag?.id===event.pointerId){drag=null;if(scene.hasPointerCapture(event.pointerId))scene.releasePointerCapture(event.pointerId);}}
 scene.addEventListener('click',click,true);scene.addEventListener('pointerdown',down,true);scene.addEventListener('pointermove',move);scene.addEventListener('pointerup',up);scene.addEventListener('pointercancel',up);
 function keydown(event){if(active&&event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();close();}}
 scene.addEventListener('keydown',keydown,true);
 const handle=$('[data-move]');handle.onpointerdown=event=>{if(event.button!==0)return;const r=panel.getBoundingClientRect(),s=scene.getBoundingClientRect();panelDrag={id:event.pointerId,x:event.clientX,y:event.clientY,left:r.left-s.left,top:r.top-s.top};handle.setPointerCapture(event.pointerId);event.preventDefault();};
 function placePanel(left,top){panel.style.left=Math.max(0,Math.min(scene.clientWidth-panel.offsetWidth,left))+'px';panel.style.top=Math.max(0,Math.min(scene.clientHeight-panel.offsetHeight,top))+'px';panel.style.right='auto';panel.style.bottom='auto';}
 handle.onpointermove=event=>{if(panelDrag?.id===event.pointerId)placePanel(panelDrag.left+event.clientX-panelDrag.x,panelDrag.top+event.clientY-panelDrag.y);};handle.onpointerup=handle.onpointercancel=()=>panelDrag=null;
 handle.onkeydown=event=>{const delta={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,-15],ArrowDown:[0,15]}[event.key];if(!delta)return;event.preventDefault();const p=panel.getBoundingClientRect(),s=scene.getBoundingClientRect();placePanel(p.left-s.left+delta[0],p.top-s.top+delta[1]);};
 let destroyed=false;
 fetch(new URL('../../assets/scenes/garden/layout/signs.json',import.meta.url),{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('לא ניתן לטעון מיקומי שלטים');return r.json();}).then(value=>{if(destroyed)return;defaults=validateGardenSigns(value);revision=JSON.stringify(defaults);data=structuredClone(defaults);
  try{const raw=localStorage.getItem(key);if(raw){const saved=JSON.parse(raw),layout=validateGardenSigns(saved.layout??saved);if(saved.revision===revision||!saved.revision&&JSON.stringify(layout)===revision)data=layout;else{localStorage.setItem(key+'.previous',raw);status('נטענה גרסת הפרויקט המעודכנת. הטיוטה הקודמת זמינה לשחזור.');}}$('[data-restore]').hidden=!localStorage.getItem(key+'.previous');}catch{status('לא ניתן לטעון שמירה קודמת. מוצג סידור הפרויקט.');}
  apply();toggle.disabled=false;if(new URLSearchParams(location.search).get('gardenEditor')==='1'&&new URLSearchParams(location.search).get('animationEdit')!=='1')toggle.click();}).catch(error=>{if(!destroyed){toggle.textContent='סידור השלטים לא נטען';toggle.title=error.message;}});
 return {close,layout(){if(active&&panel.style.left)placePanel(parseFloat(panel.style.left),parseFloat(panel.style.top));},destroy(){destroyed=true;close();scene.removeEventListener('click',click,true);scene.removeEventListener('pointerdown',down,true);scene.removeEventListener('pointermove',move);scene.removeEventListener('pointerup',up);scene.removeEventListener('pointercancel',up);scene.removeEventListener('keydown',keydown,true);toggle.remove();panel.remove();}};
}

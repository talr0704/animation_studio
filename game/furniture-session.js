import { furniturePose, createFurnitureActor, mountFurnitureForeground } from '../shared/furniture-interaction.js?v=2';
export function startFurnitureSession({popa,scene,rig,data,startPlacement,onFinish}){
 const animation=structuredClone(data);animation.phases.enter.keys[0].placement={...startPlacement};animation.phases.exit.keys.at(-1).placement={...startPlacement};
 const parent=popa.root.parentElement,previousScale=parseFloat(popa.root.style.width)/440;
 popa.stop();popa.root.getAnimations({subtree:true}).forEach(a=>a.cancel());popa.setScale(1);
 const actor=document.createElement('div');actor.className='furniture-game-actor';Object.assign(actor.style,{position:'absolute',left:'0',top:'0',width:'440px',height:'475px',transformOrigin:'0 0',zIndex:'20',pointerEvents:'none'});actor.append(popa.root);scene.append(actor);
 const renderer=createFurnitureActor(actor,popa.element),clearForeground=mountFurnitureForeground(scene,rig,animation);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let phase='enter',start=performance.now(),raf=0,finished=false,exitPromise=null,resolveExit;
 const sceneFrames=new Map(),groups=new Map([...popa.element.querySelectorAll('.cat-part')].map(img=>[img.dataset.sprite,img.parentElement]));
 const identity={x:0,y:0,rotation:0,rotationY:0,scaleX:1,scaleY:1,opacity:1};
 function partPose(frame,part){if(part==='placement'){const p=frame.placement;return {...identity,x:p.x-220*p.scale*p.facing,y:p.y-440*p.scale,scaleX:p.scale*p.facing,scaleY:p.scale};}return {...identity,...frame.pose[part]};}
 function renderAt(phase,time){const frame=furniturePose(animation,phase,time);renderer.render(frame);const api=window.popaSceneAnimations;if(!api)return;
 for(const [part,node]of [['placement',actor],...groups]){if(part!=='placement'&&!animation.phases[phase].keys.some(k=>k.pose[part]))continue;const key=phase+':'+part;let frames=sceneFrames.get(key);if(!frames){const clip=animation.phases[phase],times=[...new Set([0,clip.duration,...clip.keys.map(k=>k.time),...Array.from({length:Math.ceil(clip.duration*30)},(_,i)=>i/30)])].filter(t=>t<=clip.duration).sort((a,b)=>a-b);frames=times.map(t=>({time:t,...partPose(furniturePose(animation,phase,t),part)}));sceneFrames.set(key,frames);}const edited=api.drive(node,{name:'furniture.sit.'+phase,duration:animation.phases[phase].duration,loop:animation.phases[phase].loop,frames,keyTimes:animation.phases[phase].keys.map(k=>k.time),time,preview:t=>renderAt(phase,t)});if(edited){node.style.transform=`translate(${edited.x}px,${edited.y}px) rotate(${edited.rotation}deg) rotateY(${edited.rotationY??0}deg) skewX(${edited.skew??0}deg) scale(${edited.scaleX},${edited.scaleY})`;node.style.opacity=edited.opacity;if(part==='head')for(const [name,el]of groups)if(/^(ear_|eye_|mouth_|whiskers_|nose$|flower$)/.test(name))el.closest('.cat-head-motion').style.transform=node.style.transform;}}
 }
 function render(now){if(finished)return;if(window.popaSceneAnimations?.active){raf=requestAnimationFrame(render);return;}const clip=animation.phases[phase],duration=window.popaSceneAnimations?.duration('furniture.sit.'+phase,clip.duration)??clip.duration,elapsed=reduced&&phase!=='hold'?duration:(now-start)/1000;const time=reduced&&phase==='hold'?0:clip.loop?elapsed%duration:Math.min(elapsed,duration);renderAt(phase,time);popa.element.dataset.furniturePhase=phase;
  if(elapsed>=duration&&!clip.loop){if(phase==='enter'){phase='hold';start=now;}else{finish();return;}}
  raf=requestAnimationFrame(render);
 }
 if(window.popaSceneAnimations?.active)renderAt('enter',0);
 function finish(){if(finished)return;let destination=animation.phases.exit.keys.at(-1).placement;const frames=sceneFrames.get('exit:placement');if(phase==='exit'&&frames&&window.popaSceneAnimations){const duration=window.popaSceneAnimations.duration('furniture.sit.exit',animation.phases.exit.duration),pose=window.popaSceneAnimations.drive(actor,{name:'furniture.sit.exit',duration:animation.phases.exit.duration,frames,time:duration});if(pose)destination={x:pose.x+220*pose.scaleX,y:pose.y+440*pose.scaleY,scale:Math.abs(pose.scaleY),facing:pose.scaleX>=0?1:-1};}finished=true;cancelAnimationFrame(raf);renderer.reset();clearForeground();parent.append(popa.root);actor.remove();popa.setScale(previousScale);delete popa.element.dataset.furniturePhase;onFinish(destination);resolveExit?.();}
 if(window.popaSceneAnimations)for(const name of ['enter','hold','exit'])window.popaSceneAnimations.registerAction('sofa:'+name,({enter:'ספה — התיישבות',hold:'ספה — ישיבה',exit:'ספה — קימה'})[name],()=>renderAt(name,0));
 raf=requestAnimationFrame(render);
 return {leave(destination){if(finished)return Promise.resolve();if(exitPromise)return exitPromise;
   const current=furniturePose(animation,phase,Math.min((performance.now()-start)/1000,animation.phases[phase].duration));animation.phases.exit.keys[0]={...current,time:0};if(destination)animation.phases.exit.keys.at(-1).placement=destination;
   phase='exit';start=performance.now();exitPromise=new Promise(resolve=>resolveExit=resolve);return exitPromise;
  },dispose:finish,get phase(){return phase;}};
}

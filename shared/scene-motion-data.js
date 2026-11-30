export const identity=()=>({x:0,y:0,rotation:0,rotationY:0,skew:0,scaleX:1,scaleY:1,opacity:1});
export function validateSceneMotion(value,scene){
 if(value?.version!==1||value.scene!==scene||!value.placements||!value.motions)throw Error('קובץ האנימציות אינו שייך למסך הזה');
 const result={version:1,scene,placements:{},motions:{}};
 const selector=s=>typeof s==='string'&&!['__proto__','constructor','prototype'].includes(s)&&s.length>0&&s.length<1200&&!/[{}<>]/.test(s);
 const pose=p=>{const out={};for(const [k,min,max]of [['x',-10000,10000],['y',-10000,10000],['rotation',-3600,3600],['rotationY',-3600,3600],['skew',-89,89],['scaleX',-10,10],['scaleY',-10,10],['opacity',0,1]]){const n=['rotationY','skew'].includes(k)?(p?.[k]??0):p?.[k];if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max)throw Error('מיקום או גודל לא תקינים');out[k]=n;}return out;};
 if(Object.keys(value.placements).length>1000||Object.keys(value.motions).length>1000)throw Error('קובץ גדול מדי');
 for(const [s,p]of Object.entries(value.placements)){if(!selector(s))throw Error('חלק לא תקין');result.placements[s]=pose(p);if(p.referenceSize){const {width,height}=p.referenceSize;if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||width>20000||height>20000)throw Error('מידות מקור לא תקינות');result.placements[s].referenceSize={width,height};}}
 for(const [id,m]of Object.entries(value.motions)){
  if(!selector(id)||!selector(m.selector)||!['native','css','driven'].includes(m.source)||typeof m.name!=='string'||typeof m.loop!=='boolean'||m.name.length>200||!Number.isFinite(m.duration)||m.duration<.05||m.duration>60||!Array.isArray(m.frames)||m.frames.length<1||m.frames.length>500)throw Error('תנועה לא תקינה');
  let last=-1;const frames=m.frames.map(f=>{if(!Number.isFinite(f.time)||f.time<0||f.time>m.duration||f.time<=last)throw Error('זמני הפריימים אינם תקינים');last=f.time;return {time:f.time,...pose(f)};});result.motions[id]={selector:m.selector,source:m.source,name:m.name,duration:m.duration,loop:!!m.loop,frames,...(typeof m.corrections==='boolean'?{corrections:m.corrections}:{})};if(m.reference){const ref=m.reference;if(!Number.isFinite(ref.duration)||ref.duration<.05||ref.duration>60||!Array.isArray(ref.frames)||!ref.frames.length||ref.frames.length>500)throw Error('מסלול מקור לא תקין');let previous=-1;result.motions[id].reference={duration:ref.duration,frames:ref.frames.map(f=>{if(!Number.isFinite(f.time)||f.time<0||f.time>ref.duration||f.time<=previous)throw Error('זמני מקור לא תקינים');previous=f.time;return {time:f.time,...pose(f)};})};}
 }
 return result;
}
export function sampleFrames(frames,time){if(time<=frames[0].time)return {...frames[0]};if(time>=frames.at(-1).time)return {...frames.at(-1)};const i=frames.findIndex(f=>f.time>time),a=frames[i-1],b=frames[i],t=(time-a.time)/(b.time-a.time);return Object.fromEntries(Object.keys(identity()).map(k=>[k,(a[k]??identity()[k])+((b[k]??identity()[k])-(a[k]??identity()[k]))*t]));}
export const poseTransform=p=>`translate(${p.x}px,${p.y}px) rotate(${p.rotation}deg) rotateY(${p.rotationY??0}deg) skewX(${p.skew??0}deg) scale(${p.scaleX},${p.scaleY})`;

const cleanPose=p=>Object.fromEntries(Object.keys(identity()).map(k=>[k,p[k]??identity()[k]]));
export function responsivePose(clip,source,time){
 const target=sampleFrames(clip.frames,time);if(!clip.reference)return cleanPose(target);
 const ratio=clip.duration?time/clip.duration:0,now=sampleFrames(source.frames,ratio*source.duration);
 if(clip.corrections){const deltas=clip.frames.map(frame=>{const base=sampleFrames(clip.reference.frames,frame.time/clip.duration*clip.reference.duration),delta={time:frame.time};for(const k of ['x','y','rotation','rotationY','skew','opacity'])delta[k]=(frame[k]??identity()[k])-(base[k]??identity()[k]);for(const k of ['scaleX','scaleY'])delta[k]=Math.abs(base[k])>.0001?frame[k]/base[k]:1;return delta;}),offset=sampleFrames(deltas,time),result={...now};for(const k of ['x','y','rotation','rotationY','skew'])result[k]=(now[k]??0)+(offset[k]??0);for(const k of ['scaleX','scaleY'])result[k]=(now[k]??1)*(offset[k]??1);result.opacity=Math.max(0,Math.min(1,(now.opacity??1)+(offset.opacity??0)));return cleanPose(result);}
 const old=sampleFrames(clip.reference.frames,ratio*clip.reference.duration),result={...target};for(const k of ['x','y','rotation','rotationY','skew'])result[k]=(now[k]??0)+(target[k]??0)-(old[k]??0);for(const k of ['scaleX','scaleY'])result[k]=Math.abs(old[k])>.0001?(now[k]??1)*(target[k]??1)/old[k]:target[k];return cleanPose(result);
}
export function authoredTimes(offsets,duration,easing='linear'){
 return [...new Set(offsets.map(offset=>{if(offset<=0)return 0;if(offset>=1)return duration;if(easing==='linear')return offset*duration;let lo=0,hi=1;for(let i=0;i<30;i++){const mid=(lo+hi)/2;if(easeProgress(mid,easing)<offset)lo=mid;else hi=mid;}return (lo+hi)/2*duration;}))].sort((a,b)=>a-b);
}
export function editableFrames(clip,source,keyTimes){
 if(typeof clip?.corrections==='boolean'||clip&&!clip.reference)return clip.frames;
 const duration=clip?.duration??source.duration,times=new Set((keyTimes??source.frames.map(f=>f.time)).map(t=>t/source.duration*duration));
 if(clip?.reference)for(const frame of clip.frames){const base=sampleFrames(clip.reference.frames,frame.time/duration*clip.reference.duration);if(Object.keys(identity()).some(k=>Math.abs((frame[k]??identity()[k])-(base[k]??identity()[k]))>.0001))times.add(frame.time);}
 const frames=clip?.frames??source.frames;return [...times].sort((a,b)=>a-b).map(time=>({...sampleFrames(frames,time),time}));
}

export function easeProgress(t,name='linear'){
 t=Math.max(0,Math.min(1,t));if(name==='linear'||!name||(t===0||t===1)&&!name.startsWith('steps('))return t;
 const known={ease:[.25,.1,.25,1],'ease-in':[.42,0,1,1],'ease-out':[0,0,.58,1],'ease-in-out':[.42,0,.58,1]},match=/^cubic-bezier\(([^)]+)\)$/.exec(name),curve=known[name]??(match?match[1].split(',').map(Number):null);
 if(curve?.length===4&&curve.every(Number.isFinite)){const [x1,y1,x2,y2]=curve,bezier=(u,a,b)=>3*(1-u)*(1-u)*u*a+3*(1-u)*u*u*b+u*u*u;let lo=0,hi=1;for(let i=0;i<25;i++){const mid=(lo+hi)/2;if(bezier(mid,x1,x2)<t)lo=mid;else hi=mid;}return bezier((lo+hi)/2,y1,y2);}
 const steps=/^steps\((\d+)(?:,\s*([^)]*))?\)$/.exec(name);if(steps){const count=Math.max(1,Number(steps[1]));return /start/.test(steps[2]??'')?Math.min(1,(Math.floor(t*count)+1)/count):Math.floor(t*count)/count;}return t;
}
export function sampleEasedMotion(frames,keyEasings,duration,easing='linear'){
 if(easing==='linear'&&keyEasings.every(e=>!e||e==='linear'))return frames;
 const points=new Set([0,duration]),count=Math.max(0,Math.min(240,500-frames.length,Math.ceil(duration*60)));
 for(let i=0;i<=count;i++)if(count)points.add(i*duration/count);
 for(const frame of frames){if(frame.time===0||frame.time===duration||easing==='linear')points.add(frame.time);else{let lo=0,hi=1;for(let i=0;i<30;i++){const mid=(lo+hi)/2;if(easeProgress(mid,easing)<frame.time/duration)lo=mid;else hi=mid;}points.add(Math.min(duration,(lo+hi)/2*duration));}}
 return [...points].sort((a,b)=>a-b).map(time=>{const warped=easeProgress(time/duration,easing)*duration;if(warped<=frames[0].time)return {...frames[0],time};if(warped>=frames.at(-1).time)return {...frames.at(-1),time};const index=frames.findIndex(f=>f.time>warped),a=frames[index-1],b=frames[index],local=easeProgress((warped-a.time)/(b.time-a.time),keyEasings[index-1]);return {time,...Object.fromEntries(Object.keys(identity()).map(k=>[k,(a[k]??identity()[k])+((b[k]??identity()[k])-(a[k]??identity()[k]))*local]))};});
}

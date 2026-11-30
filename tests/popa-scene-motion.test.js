import test from 'node:test';
import assert from 'node:assert/strict';
import {identity,sampleFrames,validateSceneMotion,responsivePose,sampleEasedMotion,easeProgress} from '../shared/scene-motion-data.js';
test('scene animation import rejects another scene, malformed poses and unsorted keys',()=>{
 const base={version:1,scene:'garden',placements:{'#basket':identity()},motions:{drop:{selector:'#berry',source:'native',name:'drop',duration:1,loop:false,frames:[{time:0,...identity()},{time:1,...identity(),x:50}]}}};
 assert.equal(validateSceneMotion(base,'garden').motions.drop.frames.length,2);
 assert.throws(()=>validateSceneMotion(base,'home'));
 const wrong=structuredClone(base);wrong.motions.drop.frames.reverse();assert.throws(()=>validateSceneMotion(wrong,'garden'));
 const invalid=structuredClone(base);invalid.placements['#basket'].x=Infinity;assert.throws(()=>validateSceneMotion(invalid,'garden'));
 const other=structuredClone(base);other.motions.drop.selector='<script>';assert.throws(()=>validateSceneMotion(other,'garden'));
});
test('timeline samples intermediate position, scale and depth and keeps old 2D motion compatible',()=>{
 const a={time:0,...identity()},b={time:2,...identity(),x:100,scaleX:2,rotationY:90};
 assert.equal(sampleFrames([a,b],1).x,50);assert.equal(sampleFrames([a,b],1).scaleX,1.5);assert.equal(sampleFrames([a,b],1).rotationY,45);
 delete a.rotationY;delete b.rotationY;assert.equal(sampleFrames([a,b],1).rotationY,0);
});

test('authored motion corrections stay relative to responsive game endpoints',()=>{
 const old={duration:1,frames:[{time:0,...identity()},{time:1,...identity(),x:100}]};
 const edited={...structuredClone(old),reference:structuredClone(old)};edited.frames[1].x=120;
 const mobile={duration:1,frames:[{time:0,...identity()},{time:1,...identity(),x:300}]};
 assert.equal(responsivePose(edited,mobile,1).x,320);
 assert.equal(responsivePose(edited,mobile,.5).x,160);
});

test('native easing is sampled into editable poses without losing the source curve',()=>{
 const source=[{time:0,...identity()},{time:1,...identity(),x:100}],frames=sampleEasedMotion(source,['ease-in-out','linear'],1);
 const expected=easeProgress(.25,'ease-in-out')*100;assert.ok(Math.abs(sampleFrames(frames,.25).x-expected)<.01);assert.ok(expected<25);
 assert.equal(frames[0].time,0);assert.equal(frames.at(-1).time,1);assert.ok(frames.length<=500);
});

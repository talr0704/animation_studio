const grid=document.querySelector('#asset-grid'),recipe=document.querySelector('#recipe');
const manifest=await fetch('assets/sewing/manifest.json').then(response=>response.json());
const garment=manifest.garments[0],image=new Image();
image.src=manifest.sourceSheets[garment.sourceSheet];
await image.decode();
recipe.innerHTML=`<h2>${garment.label}</h2><ol>${garment.recipe.map((step,index)=>`<li><b>${index+1}</b>${step}</li>`).join('')}</ol>`;
for(const sprite of garment.sprites){
 const [x,y,width,height]=sprite.crop,card=document.createElement('article'),canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;const context=canvas.getContext('2d');context.drawImage(image,x,y,width,height,0,0,width,height);
 context.strokeStyle='#ec7da6';context.lineWidth=Math.max(3,width*.012);context.setLineDash([context.lineWidth*2,context.lineWidth*1.4]);
 for(const path of sprite.seams){context.beginPath();path.forEach(([px,py],index)=>index?context.lineTo(px*width,py*height):context.moveTo(px*width,py*height));context.stroke();}
 context.setLineDash([]);for(const [name,[px,py]] of Object.entries(sprite.attachments)){context.fillStyle='#ffd44f';context.beginPath();context.arc(px*width,py*height,Math.max(5,width*.025),0,Math.PI*2);context.fill();context.fillStyle='#74445b';context.font=`${Math.max(11,width*.055)}px system-ui`;context.fillText(name,px*width+6,py*height-6);}
 card.innerHTML=`<h3>${sprite.label}</h3><p><code>${sprite.id}</code> · ${width}×${height}px</p><p>ציר: ${(sprite.pivot[0]*100).toFixed(0)}%, ${(sprite.pivot[1]*100).toFixed(0)}%</p>`;card.prepend(canvas);grid.append(card);
}

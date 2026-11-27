// Positions are in plan metres for illustration. All faces use the same axonometric projection.
const villageCache = new WeakMap();
function villageFor(item) {
 if (item.osm || (!item.census && item.t !== 0)) return null;
 if (villageCache.has(item)) return villageCache.get(item);
 const buildings=item.census?.[2];
 const typical={hamlet:4,village:12,neighbourhood:16};
 const count=buildings>0 ? Math.min(64,Math.ceil(Math.sqrt(buildings))) : (typical[item.place] || 3);
 const city=count>=28, borough=count>=9;
 let seed=1;
 for(const c of item.n) seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const sprite=document.createElement('canvas');sprite.width=272;sprite.height=188;
 const g=sprite.getContext('2d');
 const cols=Math.ceil(Math.sqrt(count)), rows=Math.ceil(count/cols);
 const pitch=12,spanX=cols*pitch+6,spanY=rows*pitch+5;
 const scale=Math.min(3.4,242/(spanX+spanY),146/(.52*(spanX+spanY)+20));
 g.translate(136,101);g.scale(scale,scale);
 function point([x,y,z=0]){return [x-y,(x+y)*.52-z]}
 function face(color,...points){
  g.beginPath();points.forEach((p,i)=>{const [x,y]=point(p);if(i)g.lineTo(x,y);else g.moveTo(x,y)});
  g.closePath();g.fillStyle=color;g.fill()
 }
 function floor(x,y,w,d,z,color){face(color,[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z])}
 function block(x,y,w,d,z,h,top,left,right){
  face(left,[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]);
  face(right,[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]);
  floor(x,y,w,d,z+h,top);
 }
 function tree(x,y,h){
  block(x-.32,y-.32,.64,.64,0,h*.45,'#674a32','#805d3c','#59422d');
  for(const [z,r] of [[h*.24,h*.27],[h*.49,h*.2]]){
   face('#435b3e',[x-r,y,z],[x,y+r,z],[x,y,h]);
   face('#294e40',[x,y+r,z],[x+r,y,z],[x,y,h]);
   face('#719059',[x-r,y,z],[x,y-r,z],[x,y,h])
  }
 }
 const x0=-spanX/2,y0=-spanY/2;
 block(x0,y0,spanX,spanY,-2.3,2.3,'#87915f','#8a795b','#645c49');
 floor(x0+1,y0+1,spanX-2,spanY-2,.02,city?'#baa78a':'#adb18a');
 const lots=[];
 const roofs=[['#c88459','#965036'],['#af6951','#834635'],['#7e8b8e','#516372'],['#c59b72','#946f50']];
 for(let i=0;i<count;i++){
  const col=i%cols,row=Math.floor(i/cols);
  const x=x0+3+col*pitch,y=y0+2.5+row*pitch;
  const civic=borough && col===Math.floor(cols/2) && row===Math.floor(rows/2);
  const apartment=city && !civic && Math.abs(col-cols/2)+Math.abs(row-rows/2)<cols*.62;
  floor(x+.5,y+.5,10,10,.03,civic?'#d2c2a2':apartment?'#a5a194':'#7e965f');
  const w=apartment?7.8:5+random()*2,d=apartment?7:4.5+random()*2;
  const h=apartment?8+random()*7:3.5+random()*2.5;
  lots.push({x:x+1.5,y:y+1.5,w,d,h,civic,apartment,roof:roofs[Math.floor(random()*roofs.length)],treeHeight:4+random()*3});
 }
 lots.sort((a,b)=>a.x+a.y-b.x-b.y);
 for(const {x,y,w,d,h,civic,apartment,roof,treeHeight} of lots){
  if(civic){
   block(x,y,6,8,0,5,'#bd8b61','#edd7ad','#b89b77');
   block(x+3,y+3,3.1,3.1,5,8,'#b2ad90','#e6d9ba','#b3ac8e');
   face('#667985',[x+2.6,y+6.5,13],[x+6.5,y+6.5,13],[x+4.55,y+4.55,20]);
   face('#3c5261',[x+6.5,y+6.5,13],[x+6.5,y+2.6,13],[x+4.55,y+4.55,20]);
   face('#605b48',[x+3.8,y+6.12,10],[x+5.2,y+6.12,10],[x+5.2,y+6.12,12],[x+3.8,y+6.12,12]);continue
  }
  floor(x+1,y+1,w+.8,d+.8,.06,'#6e7555');
  block(x,y,w,d,0,h,'#d4c7b3','#eee0c4',apartment?'#a7aaa1':'#bba78c');
  if(apartment){
   block(x-.2,y-.2,w+.4,d+.4,h,.6,'#a3a49b','#d2c9b0','#737970');
   block(x+1,y+1,2,2,h+.6,1.2,'#c1bfaf','#b1af9e','#787f79')
  }else{
   const ridge=h+2.9;
   face('#edddc0',[x,y+d,h],[x+w,y+d,h],[x+w/2,y+d,ridge]);
   face(roof[0],[x-.45,y-.4,h],[x+w/2,y-.4,ridge],[x+w/2,y+d+.4,ridge],[x-.45,y+d+.4,h]);
   face(roof[1],[x+w/2,y-.4,ridge],[x+w+.45,y-.4,h],[x+w+.45,y+d+.4,h],[x+w/2,y+d+.4,ridge]);
   block(x+w*.65,y+1,.8,.9,h+1.7,1.7,'#cba183','#976e57','#785443')
  }
  for(let z=1.6;z<h-1;z+=2.8){
   for(let dx=1;dx<w-1;dx+=2.4)face('#535d59',[x+dx,y+d,z],[x+dx+.9,y+d,z],[x+dx+.9,y+d,z+1.25],[x+dx,y+d,z+1.25]);
   for(let dy=1;dy<d-1;dy+=2.6)face('#636b61',[x+w,y+dy,z],[x+w,y+dy+.85,z],[x+w,y+dy+.85,z+1.2],[x+w,y+dy,z+1.2])
  }
  if(!apartment)tree(x+8.2,y+7.5,treeHeight);
 }
 villageCache.set(item,sprite);return sprite
}
const populationFormat=new Intl.NumberFormat('it',{notation:'compact',maximumFractionDigits:1});
function drawStandard(b){
 const {x,y,w,h,e,isTown,active}=b;
 const edge=active?'#ffdf89':isTown?'#bfaa71':'#878c77';
 ctx.save();
 const lacquer=ctx.createLinearGradient(0,y,0,y+h);
 lacquer.addColorStop(0,active?'#736044':'#455047');lacquer.addColorStop(.4,'#213239');lacquer.addColorStop(1,'#111c25');
 ctx.beginPath();ctx.roundRect(x,y,w,h,4);ctx.fillStyle=lacquer;ctx.shadowColor='#0e172bc0';ctx.shadowBlur=3;ctx.shadowOffsetY=1.5;ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.strokeStyle=edge;ctx.lineWidth=1;ctx.stroke();
 let left=x+6;
 if(isTown){
  const badge=ctx.createLinearGradient(0,y,0,y+h);badge.addColorStop(0,'#84a588');badge.addColorStop(1,'#325d51');
  ctx.fillStyle=badge;ctx.beginPath();ctx.roundRect(x+2,y+2,32,14,2);ctx.fill();ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff8df';ctx.fillText(populationFormat.format(e.town.p).replace('mila','k'),x+18,y+13);
  left=x+39;
 }
 ctx.textAlign='left';ctx.font=b.font;ctx.fillStyle=active?'#ffe29c':'#fff1d4';ctx.fillText(e.item.n,left,y+13);
 if(b.summary){
  ctx.fillStyle='#ba995f';ctx.fillRect(x+3,y+17,w-6,.6);
  ctx.font='10px system-ui';ctx.textAlign='center';ctx.fillStyle='#dcd7bb';
  ctx.fillText(b.summary,x+w/2,y+28);
 }
 ctx.restore()
}

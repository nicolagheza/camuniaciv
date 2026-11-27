'use strict';
const $ = s => document.querySelector(s);
const canvas = $('canvas'), ctx = canvas.getContext('2d');
const fmt = n => n.toLocaleString('it-IT');
const municipalities = Object.values(atlas.towns).sort((a,b)=>a.n.localeCompare(b.n,'it'));
const categories = ['Toponimo OSM','Centro abitato','Nucleo abitato','Località produttiva','Sito archeologico','Museo','Castello','Centrale idroelettrica'];
// Archaeology, museum, castle and hydropower seals, centred on the map point.
const siteSeals=[
 ['#815338','M-4 3L-2 0L-3-3L0-5L2-2L4-3L3 0L5 3L1 2L-1 5Z'],
 ['#57577a','M-5-2L0-5L5-2ZM-4-1H-2V3H-4ZM-1-1H1V3H-1ZM2-1H4V3H2ZM-5 4H5V5H-5Z'],
 ['#7c503d','M-5 4V-4H-3V-2H-1V-4H1V-2H3V-4H5V4H1V1H-1V4Z'],
 ['#39696c','M1-6L-4 1H-1L-2 6L5-2H1Z']
].map(([color,d])=>({color,path:new Path2D(d)}));
let showSites=true;
const entries = municipalities.flatMap(t => [{town:t, item:t}, ...[...t.places,...(t.sites||[])].map(p=>({town:t,item:p}))]);
const allPoints = municipalities.flatMap(t=>t.rings.flat());
const extent = [0,1].map(k=>[Math.min(...allPoints.map(p=>p[k])),Math.max(...allPoints.map(p=>p[k]))]);
const center = extent.map(([a,b])=>(a+b)/2);
let width,height,unit,zoom=1,camera=[...center],mode='terrain',selection=null,hits=[],frame=0;
const {radius:hexRadius,rowOffset,colOffset}=atlas.gridSpec;
const  root3=Math.sqrt(3), palette=['#a8a054','#89934e','#6b804d','#86845c','#9a8c76','#b4ab92','#c9c4ab','#eee8d2'];
const elevations=[350,750,1250,1700,2100,2500,2900];
const densityColors=['#d9d8ae','#b8c392','#88a983','#598878','#326c68'];
const housingColors=['#756249','#9b7141','#bc893f','#d4a453','#f2cf80'],housingBreaks=[20,50,100,200];
const densityThresholds=[25,75,150,300];
function band(value,breaks){return breaks.filter(n=>value>=n).length}
function ring(path,pts,close=true){pts.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));if(close)path.closePath()}
const polygons=new Map(municipalities.map(t=>{let p=new Path2D();t.rings.forEach(r=>ring(p,r));return [t,p]}));
const territories=buildTerritories(municipalities,polygons,ctx,atlas.grid,hexRadius,rowOffset,colOffset);
const valley=territories.valley;
const rivers=new Path2D(),oglio=new Path2D(),lakes=new Path2D();
atlas.rivers.forEach(([name,pts])=>ring(name.includes('Oglio')?oglio:rivers,pts,false));
atlas.lakes.forEach(pts=>ring(lakes,pts));
const cells=palette.map(()=>new Path2D()), grid=new Path2D(),light=new Path2D(),shade=new Path2D();
atlas.grid.forEach((line,j)=>line.forEach((z,i)=>{
 if(z===null)return;
 const row=j-rowOffset,x=(i-colOffset+Math.abs(row%2)/2)*hexRadius*root3,y=row*1.5*hexRadius;
 const corners=Array.from({length:6},(_,k)=>{let a=(60*k-90)*Math.PI/180;return [x+hexRadius*Math.cos(a),y+hexRadius*Math.sin(a)]});
 const tone=band(z,elevations);ring(cells[tone],corners);ring(grid,corners);
 const slope=z-(atlas.grid[j-1]?.[i-1]??z);
 if(Math.abs(slope)>45){const side=slope>0?0:3;ring(slope>0?light:shade,[corners[side],corners[(side+1)%6],corners[(side+2)%6],[x,y]])}
}));
// The nearest centre of this staggered lattice owns the pointer, including at sloping edges.
function tileAt(x, y) {
 const pitch = hexRadius * root3;
 const middle = Math.round(y / (1.5 * hexRadius));
 let best, distance = Infinity;
 for (let row = middle - 1; row <= middle + 1; row++) {
  const offset = Math.abs(row % 2) / 2;
  const col = Math.round(x / pitch - offset);
  const cx = (col + offset) * pitch, cy = row * 1.5 * hexRadius;
  const squared = (cx - x) ** 2 + (cy - y) ** 2;
  if (squared < distance) {
   best = {cx, cy, key:row+','+col, height: atlas.grid[row + rowOffset]?.[col + colOffset]};
   distance = squared;
  }
 }
 return best.height == null ? null : best;
}
// The map symbols use grid positions; the source coordinates stay in the atlas.
const settlementTiles = new Map();
const occupiedCells = new Set();
const seats = new Map();
// Reserve clearance for the widest part of the isometric base at any zoom.
const buildable = new Map();
function hasDryFootprint(cell) {
 if (buildable.has(cell.key)) return buildable.get(cell.key);
 const {cx,cy} = cell;
 ctx.save();
 ctx.lineJoin = ctx.lineCap = 'round';
 const clearance = hexRadius * .82;
 ctx.lineWidth = clearance * 2 + .17;
 const dry = ctx.isPointInPath(valley,cx,cy)
  && !ctx.isPointInPath(lakes,cx,cy)
  && !ctx.isPointInStroke(lakes,cx,cy)
  && !ctx.isPointInStroke(oglio,cx,cy)
  && !ctx.isPointInStroke(rivers,cx,cy);
 ctx.restore();
 buildable.set(cell.key,dry);
 return dry;
}
for (const e of [...entries].sort((a,b) =>
 Number(b.item===b.town)-Number(a.item===a.town) || (b.item.p||0)-(a.item.p||0))) {
 if (e.item.osm) continue;
 const [x,y] = e.item.xy;
 const seatKey = e.town.n + '|' + e.item.xy.join(',');
 if (e.item !== e.town && seats.has(seatKey)) {
  settlementTiles.set(e.item,seats.get(seatKey));
  continue;
 }
 const candidates = [];
 const row0 = Math.round(y/(1.5*hexRadius));
 for (let row=row0-8;row<=row0+8;row++) {
  const offset = Math.abs(row%2)/2;
  const col0 = Math.round(x/(hexRadius*root3)-offset);
  for (let col=col0-8;col<=col0+8;col++) {
   const key=row+','+col, height=atlas.grid[row+rowOffset]?.[col+colOffset];
   if (height==null || occupiedCells.has(key)) continue;
   const cx=(col+offset)*hexRadius*root3, cy=row*1.5*hexRadius;
   candidates.push({cx,cy,height,key,distance:(cx-x)**2+(cy-y)**2});
  }
 }
 candidates.sort((a,b)=>a.distance-b.distance);
 const tile=candidates.find(c=>ctx.isPointInPath(polygons.get(e.town),c.cx,c.cy) && hasDryFootprint(c))
  || candidates.find(hasDryFootprint);
 if (!tile) continue;
 occupiedCells.add(tile.key);
 settlementTiles.set(e.item,tile);
 if (e.item===e.town) seats.set(seatKey,tile);
}
const tileLight = $('#tile-light');
const tilePath = tileLight.querySelector('path');
const vertices = Array.from({length: 6}, (_, i) => {
 const angle = (60 * i - 90) * Math.PI / 180;
 return [Math.cos(angle), Math.sin(angle)];
});
tilePath.setAttribute('d', 'M' + vertices.map(p => p.join(' ')).join(' L') + ' Z');
let pointer = null;
function hideHover() {
 pointer = null;
 tileLight.style.display = 'none';
 $('#tip').hidden = true;
}
function drawBoundary(path) {
 ctx.save();
 ctx.lineJoin = 'round';
 ctx.strokeStyle = '#25312de6';
 ctx.lineWidth = 4.5 / unit;
 ctx.stroke(path);
 ctx.save();
 ctx.clip(path);
 ctx.fillStyle = '#f4ca6312';
 ctx.fill(path);
 ctx.strokeStyle = '#e3b86466';
 ctx.lineWidth = 8 / unit;
 ctx.stroke(path);
 ctx.restore();
 ctx.strokeStyle = '#f6d99c';
 ctx.lineWidth = 1.65 / unit;
 ctx.stroke(path);
 if(zoom>=2){ctx.setLineDash([2/unit,5/unit]);ctx.strokeStyle='#fff4c8';ctx.lineWidth=.9/unit;ctx.stroke(path)}
 ctx.restore();
}
function project([x,y]){return [(x-camera[0])*unit+width/2,(y-camera[1])*unit+height/2]}
function world(x,y){return [(x-width/2)/unit+camera[0],(y-height/2)/unit+camera[1]]}
function fit(){return Math.min(width/(extent[0][1]-extent[0][0]+8),height/(extent[1][1]-extent[1][0]+11))}
function redraw(){if(!frame)frame=requestAnimationFrame(draw)}
function draw(){
 frame=0;width=canvas.clientWidth;height=canvas.clientHeight;unit=fit()*zoom;
 const d=Math.min(devicePixelRatio||1,2);
 if(canvas.width!==Math.round(width*d)||canvas.height!==Math.round(height*d)){canvas.width=Math.round(width*d);canvas.height=Math.round(height*d)}
 ctx.setTransform(d,0,0,d,0,0);ctx.fillStyle='#152638';ctx.fillRect(0,0,width,height);
 ctx.save();ctx.translate(width/2-camera[0]*unit,height/2-camera[1]*unit);ctx.scale(unit,unit);
 cells.forEach((path,i)=>{ctx.fillStyle=palette[i];ctx.fill(path)});
 ctx.fillStyle='#faf5d23b';ctx.fill(light);ctx.fillStyle='#283e412c';ctx.fill(shade);
 ctx.lineWidth=.035;ctx.strokeStyle='#383f343e';ctx.stroke(grid);
 const outside=new Path2D();outside.rect(-250,-250,500,500);outside.addPath(valley);ctx.fillStyle='#112133e5';ctx.fill(outside,'evenodd');
 for(const [town,path] of territories.paths){
  if(mode!=='terrain'){ctx.globalAlpha=.74;ctx.fillStyle=mode==='housing'?housingColors[band(town.census[1]/town.a,housingBreaks)]:mode==='density'?densityColors[band(town.p/town.a,densityThresholds)]:['#e2ba85','#acb997','#bfa0a2','#d3c78b','#92b7b0'][Number(Object.keys(atlas.towns).find(k=>atlas.towns[k]===town))%5];ctx.fill(path);ctx.globalAlpha=1}
  ctx.lineJoin='round';ctx.strokeStyle='#37392e85';ctx.lineWidth=(mode==='towns'?1.5:1)/unit;ctx.stroke(path);
 }
 ctx.fillStyle='#6c9eac';ctx.fill(lakes);
 ctx.strokeStyle='#6895a0';ctx.lineWidth=.09+.34/unit;ctx.stroke(rivers);
 ctx.strokeStyle='#407f91';ctx.lineWidth=.13+.62/unit;ctx.stroke(oglio);
 if(selection)drawBoundary(territories.paths.get(selection.town));
 ctx.restore();hits=[];
 flashPath.setAttribute('transform','translate('+(width/2-camera[0]*unit)+' '+(height/2-camera[1]*unit)+') scale('+unit+')');
 const visible=entries.filter(e=>!e.item.osm||selection?.item===e.item).filter(e=>e.item===e.town || zoom>=3 || e.item===selection?.item);
 visible.sort((a,b)=>Number(b.item===selection?.item)-Number(a.item===selection?.item)||Number(b.town===b.item)-Number(a.town===a.item)||(b.item.p||0)-(a.item.p||0));
 if(showSites){
 const occupied=[];
 for(const e of entries.filter(e=>e.item.osm)){
  const [x,y]=project(e.item.xy);
  if(x<0||y<0||x>width||y>height||occupied.some(p=>Math.hypot(x-p[0],y-p[1])<15))continue;
  occupied.push([x,y]);
  const seal=siteSeals[e.item.t-4];
  ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.arc(0,0,7,0,2*Math.PI);
  ctx.fillStyle=seal.color;ctx.fill();ctx.strokeStyle='#eed295';ctx.lineWidth=1;ctx.stroke();
  ctx.fillStyle='#ffedbf';ctx.fill(seal.path);ctx.restore();
  hits.push({x:x-7,y:y-7,w:14,h:14,e});
 }
 }
 const labels=[];
 const settlements=[];
 for(const e of visible){
  const tile=settlementTiles.get(e.item);
  const [x,y]=project(tile?[tile.cx,tile.cy]:e.item.xy);if(x<0||y<0||x>width||y>height)continue;
  const isTown=e.town===e.item,active=e.item===selection?.item;
  // A commune and its census seat share a location. Render the selected one first.
  if(settlements.some(s=>Math.abs(s.x-x)<2 && Math.abs(s.y-y)<2))continue;
  const sprite = villageFor(e.item);
  const scale = Math.min(1.45,unit*hexRadius/153);
  settlements.push({x,y,e,sprite,scale,tile});
  const radius=sprite?Math.max(3,scale*58):3;
  hits.push({x:x-radius,y:y-radius,w:2*radius,h:2*radius,e});
  const font=(isTown?'bold small-caps 14px':'12px')+' Georgia';
  ctx.font=font;
  let w=Math.ceil(ctx.measureText(e.item.n).width)+(isTown?46:12);
  let summary='';
  if(isTown && zoom>=3){
   const balance=e.town.balance2024,delta=balance.end-balance.start;
   summary='2024  ·  '+fmt(balance.end)+' ab.  ·  '+(delta>=0?'+':'')+fmt(delta);
   ctx.font='10px system-ui';w=Math.max(w,Math.ceil(ctx.measureText(summary).width)+12);
  }
  const h=summary?32:18;
  const l=Math.min(Math.max(2,x-w/2),width-w-2),top=y-(sprite?Math.min(83*scale,unit*hexRadius*.74)+2:4)-h;
  if(labels.some(b=>l<b.x+b.w+2&&l+w>b.x-2&&top<b.y+b.h+2&&top+h>b.y-2))continue;
  labels.push({x:l,y:top,w,h,e,active,isTown,font,summary});
 }
 for(const {x,y,tile} of settlements){
  if(!tile)continue;
  const cell=new Path2D();
  ring(cell,vertices.map(([vx,vy])=>[x+vx*hexRadius*unit,y+vy*hexRadius*unit]));
  ctx.fillStyle='#c4ac6236';ctx.fill(cell);ctx.lineWidth=.9;ctx.strokeStyle='#d4c08baf';ctx.stroke(cell);
 }
 for(const {x,y,sprite,scale} of settlements.sort((a,b)=>a.y-b.y)){
  if(sprite)ctx.drawImage(sprite,x-sprite.width*scale/2,y-101*scale,sprite.width*scale,sprite.height*scale);
  else {ctx.beginPath();ctx.arc(x,y,2.5,0,2*Math.PI);ctx.fillStyle='#384337';ctx.fill();ctx.strokeStyle='#ecdbb0';ctx.stroke()}
 }
 for(const b of labels.reverse()){drawStandard(b);hits.unshift(b)}
 drawMini();
 if(pointer)updateHover();
}
const query=$('#query'),list=$('#list'),detail=$('#detail');
function element(tag,text){const el=document.createElement(tag);el.textContent=text;return el}
const flashPath = $('#selection-flash path');
function flashSelection(town){
 flashPath.getAnimations().forEach(a=>a.cancel());
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 flashPath.setAttribute('d',territories.outlines.get(town));
 flashPath.animate([{opacity:0,strokeWidth:'2px'},{opacity:.95,strokeWidth:'4px',offset:.24},{opacity:0,strokeWidth:'1px'}],{duration:760,easing:'ease-out'});
}
function pick(e){
 selection=e;flashSelection(e.town);query.value='';showDetail();renderList();redraw()
}
function clear(){flashPath.getAnimations().forEach(a=>a.cancel());selection=null;detail.hidden=true;ranking();renderPlot();renderList();redraw()}
function showDetail(){
 detail.hidden=false;detail.replaceChildren();const {town,item}=selection,municipal=town===item;
 const kind=element('div',municipal?'TERRITORIO COMUNALE · '+territories.sizes.get(town)+' CASELLE':categories[item.t].toUpperCase());kind.className='overline';detail.append(kind,element('h3',item.n));
 const close=element('button','×');close.className='clear';close.ariaLabel='Torna a tutti i comuni';close.onclick=clear;detail.append(close);
 if(municipal){detail.append(element('p',fmt(town.p)+' residenti · 1° gennaio 2022'),element('p',fmt(town.a)+' km² · '+fmt(Math.round(town.p/town.a))+' ab./km²'))}
 else {const back=element('button','Comune di '+town.n);back.className='back';back.onclick=()=>pick({town,item:town});detail.append(back);
 if(item.osm){const a=element('a','Scheda OpenStreetMap ↗');a.href='https://www.openstreetmap.org/'+item.osm;a.target='_blank';detail.append(element('p',categories[item.t]),a)}else if(item.t!==0){detail.append(element('p',[item.p!=null?fmt(item.p)+' residenti':null,item.h!=null?fmt(item.h)+' m s.l.m.':null,'ISTAT 2021'].filter(Boolean).join(' · ')))}
 else detail.append(element('p','Toponimo · OpenStreetMap'))}
 const sprite=villageFor(item);
 if(sprite){
  const figure=element('figure','');figure.className='village-preview';
  const scene=document.createElement('canvas');scene.width=sprite.width;scene.height=sprite.height;
  scene.getContext('2d').drawImage(sprite,(scene.width-sprite.width)/2,(scene.height-sprite.height)/2);scene.setAttribute('aria-hidden','true');
  figure.append(scene,element('figcaption',item.census ? fmt(item.census[2])+' edifici residenziali · ISTAT 2021' : 'Miniatura indicativa · edifici non censiti separatamente nella scheda'));
  detail.append(figure)
 }
 if(municipal)dossier(town);ranking();renderPlot();
}
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ');
function renderList(){
 let q=norm(query.value.trim()),items;
 list.classList.toggle('searching',Boolean(q));
 if(q){items=entries.filter(e=>norm(e.item.n).includes(q));$('#list-title').textContent='RISULTATI'}
 else if(selection){items=entries.filter(e=>e.town===selection.town&&e.item!==e.town);$('#list-title').textContent='LUOGHI DI '+selection.town.n.toUpperCase()}
 else {items=entries.filter(e=>e.town===e.item);$('#list-title').textContent='COMUNI'}
 items.sort((a,b)=>a.item.n.localeCompare(b.item.n,'it')||Number(b.town===b.item)-Number(a.town===a.item));
 $('#count').textContent=items.length;list.replaceChildren();list.scrollTop=0;
 for(const e of items){const btn=element('button',e.item.n);btn.append(element('small',e.town===e.item?(q?'Comune':fmt(e.town.p)+' ab.'):q?e.town.n:categories[e.item.t]));btn.onclick=()=>pick(e);list.append(btn)}
 if(!items.length)list.append(element('p','Nessun luogo trovato.'));
}
function setMode(value){mode=value;document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 const legend=$('#legend');legend.replaceChildren();const keys=mode==='terrain'?[['#aab67b','Fondovalle'],['#738774','Versanti'],['#efeedc','Alta quota']]:mode==='density'?densityColors.map((c,i)=>[c,['<25','25–74','75–149','150–299','≥300'][i]]):mode==='housing'?housingColors.map((c,i)=>[c,['<20','20–49','50–99','100–199','≥200'][i]]):[];
 if(mode==='housing')legend.append('Abitazioni/km² · 2021 ');if(mode==='density')legend.append('ab./km² ');if(mode==='towns')legend.append('Territori a caselle · confini ISTAT 2026');
 keys.forEach(([color,name])=>{const k=element('i','');k.className='key';k.style.background=color;legend.append(k,name)});redraw()
}
function magnify(f,x=width/2,y=height/2){const p=world(x,y);zoom=Math.max(1,Math.min(32,zoom*f));unit=fit()*zoom;camera=[p[0]-(x-width/2)/unit,p[1]-(y-height/2)/unit];if(zoom===1)camera=[...center];redraw()}
$('#plus').onclick=()=>magnify(1.5);$('#minus').onclick=()=>magnify(1/1.5);$('#reset').onclick=()=>{zoom=1;camera=[...center];query.value='';clear()};
canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(-Math.sign(e.deltaY)*.2),e.offsetX,e.offsetY)};
let drag=null;
canvas.onpointerdown=e=>{hideHover();drag={x:e.clientX,y:e.clientY,c:[...camera]};canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(!drag)return;camera=[drag.c[0]-(e.clientX-drag.x)/unit,drag.c[1]-(e.clientY-drag.y)/unit];redraw()};
canvas.onpointercancel=()=>drag=null;
canvas.onpointerup=e=>{if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4){
 const x=e.offsetX,y=e.offsetY,hit=hits.find(h=>x>=h.x&&x<=h.x+h.w&&y>=h.y&&y<=h.y+h.h);
 if(hit)pick(hit.e);else {const p=world(x,y);const town=territories.owners.get(tileAt(...p)?.key);if(town)pick({town,item:town})}
 }drag=null};
canvas.onkeydown=e=>{const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(dir){e.preventDefault();camera=camera.map((v,k)=>v+dir[k]*55/unit);redraw()}else if(['+','=','-'].includes(e.key))magnify(e.key==='-'?1/1.4:1.4)};
query.oninput=renderList;query.onkeydown=e=>{if(e.key==='Enter')list.querySelector('button')?.click()};
document.onkeydown=e=>{if(e.key==='/'&&document.activeElement!==query&&!$('dialog').open){e.preventDefault();query.focus()}};
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
$('#sources').onclick=()=>$('dialog').showModal();$('#close').onclick=()=>$('dialog').close();


function updateHover() {
 const [x, y] = pointer;
 const p = world(x, y);
 const hit = hits.find(b=>x>=b.x && x<=b.x+b.w && y>=b.y && y<=b.y+b.h);
 const tile = settlementTiles.get(hit?.e.item) || tileAt(...p);
 if (!tile) { hideHover(); return; }
 const [cx, cy] = project([tile.cx, tile.cy]);
 tileLight.style.display = 'block';
 tilePath.setAttribute('transform', 'translate(' + cx + ' ' + cy + ') scale(' + unit * hexRadius + ')');
 const town = hit?.e.town || territories.owners.get(tile.key);
 if (!town) { tileLight.style.display='none'; $('#tip').hidden=true; return; }
 const tip = $('#tip');
 tip.hidden = false;
 const poi = hit?.e.item.osm ? hit : null;
 tip.textContent = poi ? poi.e.item.n + ' · ' + categories[poi.e.item.t] :
  (hit?.e.item.n || town.n) + ' · ' + fmt(tile.height) + ' m (tessera) · ' + fmt(Math.round(town.p / town.a)) + ' ab./km²';
 tip.style.left = Math.max(0, Math.min(width - tip.offsetWidth, x + 14)) + 'px';
 tip.style.top = Math.max(0, Math.min(height - tip.offsetHeight, y + 16)) + 'px';
}
canvas.addEventListener('pointermove', e => {
 if (drag || e.pointerType === 'touch') { hideHover(); return; }
 pointer = [e.offsetX, e.offsetY];
 updateHover();
});
canvas.onpointerleave = hideHover;

$('#sites').onclick=()=>{showSites=!showSites;$('#sites').setAttribute('aria-pressed',String(showSites));redraw()};

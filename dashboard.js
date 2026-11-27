const measures = [
 {name:'Residenti',value:t=>t.p,icon:'♟'},
 {name:'Superficie',value:t=>t.a,icon:'◇'},
 {name:'Densità',value:t=>Math.round(t.p/t.a),icon:'▦'},
 {name:'Famiglie',value:t=>t.census[0],icon:'♧'},
 {name:'Abitazioni',value:t=>t.census[1],icon:'⌂'},
 {name:'Edifici',value:t=>t.census[2],icon:'▥'}
];
const sortedBy=m=>[...municipalities].sort((a,b)=>m.value(b)-m.value(a));
function chooseTown(t){pick({town:t,item:t})}
function ranking(){
 const m=measures[$('#metric').selectedIndex],box=$('#ranking');box.replaceChildren();
 $('#metric-name').textContent=m.name;
 sortedBy(m).forEach((t,i)=>{const b=element('button','');b.append(element('small',i+1),element('span',t.n),element('strong',fmt(m.value(t))));b.classList.toggle('chosen',selection?.town===t);b.onclick=()=>chooseTown(t);box.append(b)})
}
function dossier(t){
 const wrapper=element('section','');wrapper.className='dossier';
 wrapper.append(element('h4','Posizione tra i 41 comuni'));
 const cards=element('div','');cards.className='cards';
 for(const m of measures.slice(0,3)){const card=element('div','');card.append(element('i',m.icon),element('strong',fmt(m.value(t))),element('small',m.name),element('em','#'+(sortedBy(m).findIndex(x=>m.value(x)===m.value(t))+1)+' in valle'));cards.append(card)}
 wrapper.append(cards,element('h4','Patrimonio abitativo · 2021'));
 for(const m of measures.slice(3)){const line=element('div','');line.className='stat';line.append(element('span',m.icon+'  '+m.name),element('strong',fmt(m.value(t))));wrapper.append(line)}
 const balance=t.balance2024,delta=balance.end-balance.start;
 wrapper.append(element('h4','Bilancio demografico · 2024'));
 for(const [label,value] of [['Residenti al 31 dicembre',fmt(balance.end)],['Variazione annua',(delta>0?'+':'')+fmt(delta)],['Nati vivi',fmt(balance.born)],['Decessi',fmt(balance.died)]]){
  const row=element('div','');row.className='stat';row.append(element('span',label),element('strong',value));wrapper.append(row);
 }
 wrapper.append(element('h4','Località per residenti · 2021'));
 const places=t.places.filter(p=>p.p>0).sort((a,b)=>b.p-a.p).slice(0,4);
 for(const p of places){const b=element('button','');b.className='bar';b.style.setProperty('--pct',p.p/places[0].p*100+'%');b.append(element('span',p.n),element('strong',fmt(p.p)));b.onclick=()=>pick({town:t,item:p});wrapper.append(b)}
 detail.append(wrapper)
}
function renderPlot(){
 const plot=$('#plot');plot.replaceChildren();
 for(const t of municipalities){const dot=element('button','');dot.className='dot';dot.style.left=(t.a/105*94+3)+'%';dot.style.bottom=(t.p/16000*90+3)+'%';dot.title=t.n+' · '+fmt(t.a)+' km² · '+fmt(t.p)+' residenti';dot.ariaLabel=dot.title;dot.classList.toggle('chosen',selection?.town===t);dot.onclick=()=>chooseTown(t);plot.append(dot)}
}
function drawMini(){
 const mini=$('#mini'),g=mini.getContext('2d');mini.width=180;mini.height=124;
 const k=Math.min(165/(extent[0][1]-extent[0][0]),115/(extent[1][1]-extent[1][0]));
 g.translate(90,62);g.scale(k,k);g.translate(-center[0],-center[1]);
 g.fillStyle='#667b69';g.fill(valley);g.save();g.clip(valley);cells.forEach((p,i)=>{g.fillStyle=palette[i];g.fill(p)});g.restore();
 const viewport=world(0,0);g.strokeStyle='#ffda77';g.lineWidth=1/k;g.strokeRect(viewport[0],viewport[1],width/unit,height/unit);
 $('#overview').onclick=e=>{const r=mini.getBoundingClientRect();camera=[center[0]+((e.clientX-r.left)/r.width*180-90)/k,center[1]+((e.clientY-r.top)/r.height*124-62)/k];zoom=Math.max(zoom,2);redraw()}
}
measures.forEach(m=>$('#metric').append(element('option',m.name)));
$('#metric').onchange=()=>{ranking();$('#ranking').scrollTop=0};
const sums=[['♟','residenti',97936],['♧','famiglie',municipalities.reduce((s,t)=>s+t.census[0],0)],['⌂','abitazioni',municipalities.reduce((s,t)=>s+t.census[1],0)]];
for(const [icon,label,n] of sums){const el=element('span','');el.title=label+' · '+(label==='residenti'?'01.01.2022':'ISTAT 2021');el.ariaLabel=fmt(n)+' '+el.title;el.append(element('i',icon),element('b',fmt(n)),element('small',label));$('#totals').append(el)}
const initial=municipalities.find(t=>t.n==='Breno');selection={town:initial,item:initial};showDetail();renderList();redraw();

new ResizeObserver(redraw).observe(canvas);setMode('terrain');

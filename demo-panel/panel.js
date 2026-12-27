(() => {
'use strict';
const months=['Jul','Ago','Sep','Oct','Nov','Dic'];
const names=['Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const categories=[{key:'Hogar',price:42,cost:24},{key:'Cuidado personal',price:28,cost:15},{key:'Accesorios',price:22,cost:10}];
const channels=['Tienda','Online','WhatsApp'];
const channelNames={Tienda:'Tienda física',Online:'Online',WhatsApp:'WhatsApp'};
const seasonal=[0.89,0.82,1.04,1.12,1.31,1.46];
const baseOrders=[[88,62,28],[72,48,22],[51,38,19]];
const data=months.flatMap((month,m)=>categories.flatMap((category,c)=>channels.map((channel,k)=>{
 const orders=Math.round(baseOrders[c][k]*seasonal[m]+m*(k+1)+(c===2?m*2:0));
 const price=category.price+(k===1?2:0);
 const cost=category.cost+(k===1?1:0);
 return {month,m,category:category.key,channel,orders,sales:orders*price,cost:orders*cost};
})));
const euros=new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR',maximumFractionDigits:0});
const money=new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:2});
const integer=new Intl.NumberFormat('es-ES');
const pct=new Intl.NumberFormat('es-ES',{style:'percent',minimumFractionDigits:1,maximumFractionDigits:1});
function sum(rows){
 const totals=rows.reduce((s,r)=>({sales:s.sales+r.sales,cost:s.cost+r.cost,orders:s.orders+r.orders}),{sales:0,cost:0,orders:0});
 totals.gross=totals.sales-totals.cost; totals.margin=totals.sales?totals.gross/totals.sales:0;
 totals.ticket=totals.orders?totals.sales/totals.orders:0; return totals;
}
function filter(period,channel,category){
 const start=months.length-period;
 return data.filter(r=>r.m>=start&&(channel==='all'||r.channel===channel)&&(category==='all'||r.category===category));
}
function series(rows,key,keys){return keys.map(name=>({name,...sum(rows.filter(r=>r[key]===name))}));}
function maxAxis(values){
 const max=Math.max(1,...values); const unit=10**Math.floor(Math.log10(max/4));
 return Math.ceil(max/(unit*4))*unit*4;
}
function csv(rows){
 const head='mes;categoria;canal;pedidos;ventas_eur;coste_directo_eur;margen_bruto_eur';
 return [head,...rows.map(r=>['2026-'+String(r.m+7).padStart(2,'0'),r.category,channelNames[r.channel],r.orders,r.sales,r.cost,r.sales-r.cost].join(';'))].join('\r\n');
}
if(typeof module!=='undefined'&&module.exports){module.exports={data,sum,filter,series,maxAxis,csv};return;}
const $=id=>document.getElementById(id);
const cards=$('kpis');
const period=$('period'),channel=$('channel'),category=$('category');
function el(tag,attrs={},text){
 const node=document.createElement(tag);
 for(const [key,value] of Object.entries(attrs)){if(key==='class')node.className=value;else node.setAttribute(key,value);}
 if(text!==undefined)node.textContent=text; return node;
}
function row(values,heading=false){
 const tr=el('tr');values.forEach((v,i)=>tr.appendChild(el(i===0?'th':'td',i===0?{scope:'row'}:{},v)));return tr;
}
function render(){
 const n=Number(period.value);
 const rows=filter(n,channel.value,category.value);
 const totals=sum(rows);
 $('sales').textContent=euros.format(totals.sales);
 $('gross').textContent=euros.format(totals.gross);
 $('margin').textContent=pct.format(totals.margin)+' sobre ventas';
 $('orders').textContent=integer.format(totals.orders);
 $('ticket').textContent=money.format(totals.ticket);
 $('period-label').textContent=(n===1?'Diciembre':names[6-n]+'–diciembre')+' 2026 · '+(channel.value==='all'?'Todos los canales':channelNames[channel.value])+' · '+(category.value==='all'?'Todas las categorías':category.value);
 const monthly=series(rows,'month',months.slice(6-n));
 const max=maxAxis(monthly.map(r=>r.sales));
 const axis=$('axis');axis.replaceChildren(...[1,.75,.5,.25,0].map(p=>el('span',{},new Intl.NumberFormat('es-ES',{notation:'compact',maximumFractionDigits:1}).format(max*p)+' €')));
 const trend=$('trend'); const mt=$('month-table');trend.replaceChildren();mt.replaceChildren();
 monthly.forEach(r=>{
   const group=el('div',{class:'bar-group','aria-label':r.name+': ventas '+euros.format(r.sales)+', coste '+euros.format(r.cost),role:'img'});
   const pair=el('div',{class:'bars','aria-hidden':'true'});
   for(const [kind,value] of [['sales',r.sales],['cost',r.cost]]){const bar=el('div',{class:'bar '+kind,title:(kind==='sales'?'Ventas: ':'Coste: ')+euros.format(value)});bar.style.height=(100*value/max)+'%';pair.append(bar);}
   group.append(pair,el('div',{class:'bar-label'},r.name));trend.append(group);
   mt.append(row([r.name,euros.format(r.sales),euros.format(r.cost)]));
 });
 const byChannel=series(rows,'channel',channels);
 const container=$('channels-chart');container.replaceChildren();
 byChannel.forEach(r=>{
   const share=totals.sales?r.sales/totals.sales:0;
   const box=el('div',{class:'channel-row'});
   const label=el('div',{class:'channel-label'});label.append(el('span',{},channelNames[r.name]),el('strong',{},euros.format(r.sales)+' · '+pct.format(share)));
   const track=el('div',{class:'track','aria-hidden':'true'});const fill=el('span');fill.style.width=(100*share)+'%';track.append(fill);box.append(label,track);container.append(box);
 });
 const byCat=series(rows,'category',categories.map(c=>c.key)).filter(r=>r.orders>0);
 const tbody=$('category-table');tbody.replaceChildren();
 byCat.sort((a,b)=>b.sales-a.sales).forEach(r=>tbody.append(row([r.name,euros.format(r.sales),integer.format(r.orders),euros.format(r.gross),pct.format(r.margin)])));
 $('total-table').replaceChildren(row(['Total',euros.format(totals.sales),integer.format(totals.orders),euros.format(totals.gross),pct.format(totals.margin)]));
 const top=byChannel.slice().sort((a,b)=>b.sales-a.sales)[0];
 const bestMargin=byCat.slice().sort((a,b)=>b.margin-a.margin)[0];
 const insight=$('insight');
 insight.replaceChildren(el('strong',{},'Lectura rápida'),el('span',{},'Con estos filtros, '+channelNames[top.name]+' concentra el '+pct.format(top.sales/totals.sales)+' de las ventas'+(bestMargin?' y '+bestMargin.name+' tiene '+(byCat.length>1?'el mayor margen bruto: ':'un margen bruto del ')+pct.format(bestMargin.margin)+'.':'.')));
}
[period,channel,category].forEach(select=>select.addEventListener('change',render));
$('reset').addEventListener('click',()=>{period.value='6';channel.value='all';category.value='all';render();});
$('download').addEventListener('click',()=>{
 const rows=filter(Number(period.value),channel.value,category.value);
 const url=URL.createObjectURL(new Blob(['\ufeff',csv(rows)],{type:'text/csv;charset=utf-8'}));
 const a=el('a',{href:url,download:'ernestolab-demo-ventas.csv'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
render();
})();
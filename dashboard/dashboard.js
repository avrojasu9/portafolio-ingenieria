'use strict';
/* Aplicación demostrativa original; datos sintéticos, cartografía pública de referencia. */
const FIELDS=['id','fecha','municipio','latitud','longitud','equipo','estado','calidad','documentos','incidencias','categoria'];
const STATUSES=['Completado','En revisión','Pendiente'];
const DOCS=['Completa','Parcial','Pendiente'];
const COLORS={'Completado':'#83d9c6','En revisión':'#f4c985','Pendiente':'#a6afea'};
const CITYREF=window.CIUDADES_REF||[];
const $=id=>document.getElementById(id);
const clone=obj=>JSON.parse(JSON.stringify(obj));
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const app={rows:clone(window.DATOS_DEMO||[]),page:0,limit:10,source:'Datos sintéticos integrados',remoteURL:'',timer:null,map:null,markers:[],geoLayer:null};
const count=(rows,pred)=>rows.filter(pred).length;
const avg=xs=>xs.length?xs.reduce((a,v)=>a+v,0)/xs.length:0;
const pct=(num,den)=>den?Math.round(100*num/den):0;
const uniq=(rows,key)=>[...new Set(rows.map(x=>x[key]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
const val=row=>Math.max(0,Math.min(100,Number(row.calidad)||0));
const fmt=n=>Number(n).toLocaleString('es-CO');
function choices(field){return uniq(app.rows,field)}
function setSource(label,detail='Datos cargados'){
  app.source=label;$('sourceLabel').textContent=label;$('sourceStatus').textContent=detail;
  $('lastUpdate').textContent='Actualización: '+new Date().toLocaleString('es-CO');
  $('auditInfo').textContent=`Origen: ${label}. ${detail} Los indicadores se calculan sobre los registros del navegador. Las ciudades son reales; sus valores son inventados.`;
}
function rebuildFilters(){for(const [id,key] of [['municipioFilter','municipio'],['statusFilter','estado'],['teamFilter','equipo'],['categoryFilter','categoria']]){
  const el=$(id),prev=el.value;
  el.innerHTML='<option value="">Todos</option>'+choices(key).map(k=>`<option value="${h(k)}">${h(k)}</option>`).join('');
  if([...el.options].some(o=>o.value===prev))el.value=prev;
}}
function current(){return app.rows.filter(r=>(!$('municipioFilter').value||r.municipio===$('municipioFilter').value)&&(!$('statusFilter').value||r.estado===$('statusFilter').value)&&(!$('teamFilter').value||r.equipo===$('teamFilter').value)&&(!$('categoryFilter').value||r.categoria===$('categoryFilter').value));}
function chooseCity(city){const sel=$('municipioFilter');sel.value=(sel.value===city?'':city);app.page=0;renderAll();}
function chartMsg(id,msg='Sin registros para la selección actual'){$(id).innerHTML=`<p style="color:#b9d7d9;text-align:center;padding:40px 8px">${h(msg)}</p>`;}
function renderKpis(rows){const n=rows.length,done=count(rows,r=>r.estado==='Completado'),docs=count(rows,r=>r.documentos==='Completa');
 $('kTotal').textContent=fmt(n);$('kDone').textContent=fmt(done);$('donePct').textContent=`${pct(done,n)}% de los registros`;$('kQuality').textContent=(n?avg(rows.map(val)):0).toFixed(1)+'%';$('kDocs').textContent=pct(docs,n)+'%';$('kIssues').textContent=fmt(rows.reduce((sum,r)=>sum+(+r.incidencias||0),0));}
function donut(rows){const n=rows.length, data=STATUSES.map(s=>({name:s,value:count(rows,r=>r.estado===s),color:COLORS[s]}));
 let offset=0;const pieces=data.map(d=>{const length=n?(d.value/n*502.65):0;const item=`<circle cx="130" cy="130" r="80" fill="none" stroke="${d.color}" stroke-width="27" stroke-dasharray="${length} ${502.65-length}" stroke-dashoffset="${-offset}" transform="rotate(-90 130 130)"><title>${h(d.name)}: ${d.value}</title></circle>`;offset+=length;return item;}).join('');
 $('donutChart').innerHTML=`<svg viewBox="0 0 260 260" aria-hidden="true"><circle cx="130" cy="130" r="80" stroke="#426879" stroke-width="27" fill="none"/>${pieces}<text x="130" y="126" fill="#f2f9f8" text-anchor="middle" font-size="34" font-weight="800">${fmt(n)}</text><text x="130" y="147" fill="#bfd9dc" text-anchor="middle" font-size="12">registros</text></svg>`;
 $('donutLegend').innerHTML=data.map(d=>`<button type="button" data-status="${h(d.name)}"><span><i class="legend-dot" style="background:${d.color}"></i>${h(d.name)}</span><strong>${d.value} <small>(${pct(d.value,n)}%)</small></strong></button>`).join('');}
function axSvg(body,width=560,height=240){return `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;}
function gridLines(width=560,height=240){let out='';for(let i=0;i<5;i++){const y=20+i*45;out+=`<line x1="39" y1="${y}" x2="${width-16}" y2="${y}" stroke="#62818b" stroke-opacity=".36" stroke-dasharray="4 5"/>`;}return out;}
function cityCounts(rows){return uniq(rows,'municipio').map(city=>({city,rows:rows.filter(r=>r.municipio===city)}));}
function bars(rows){const items=cityCounts(rows),el=$('cityChart');if(!items.length){chartMsg('cityChart');return;}
 const max=Math.max(1,...items.map(t=>t.rows.length));let out=gridLines();const barW=42,spacing=498/items.length;
 items.forEach((x,i)=>{const ht=x.rows.length/max*160;const xx=40+i*spacing+(spacing-barW)/2;const yy=200-ht;out+=`<g class="bar-hit" data-city="${h(x.city)}" tabindex="0" role="button" aria-label="Filtrar ${h(x.city)}"><rect x="${xx}" y="${yy}" width="${barW}" height="${ht}" rx="6" fill="#8cdcd0"/><text x="${xx+barW/2}" y="${yy-9}" fill="#e7f8f5" text-anchor="middle" font-size="12" font-weight="700">${x.rows.length}</text><title>Filtrar ${h(x.city)}</title><text x="${xx+barW/2}" y="224" fill="#c9e4e4" font-size="11" text-anchor="middle">${h(x.city.length>11?x.city.slice(0,10)+'…':x.city)}</text></g>`;});el.innerHTML=axSvg(out);}
function stack(rows){const items=cityCounts(rows);if(!items.length){chartMsg('stackChart');return;}const max=Math.max(1,...items.map(t=>t.rows.length));const w=520,left=110,barWidth=350;let out='';
 items.forEach((x,i)=>{const y=15+i*32;out+=`<text x="0" y="${y+13}" fill="#d0e5e6" font-size="11">${h(x.city)}</text>`;let cursor=left;STATUSES.forEach(s=>{const cnt=count(x.rows,r=>r.estado===s),len=cnt/max*barWidth;if(!len)return;out+=`<rect x="${cursor}" y="${y}" width="${len}" height="19" rx="3" fill="${COLORS[s]}"><title>${h(x.city)} · ${h(s)}: ${cnt}</title></rect>`;cursor+=len;});out+=`<text x="${left+barWidth+8}" y="${y+14}" fill="#f5fbfa" font-size="11">${x.rows.length}</text>`;});
 out+=`<text x="${left}" y="${Math.max(262,items.length*32+22)}" fill="#b6d6db" font-size="10">${STATUSES.map(s=>s).join('  ·  ')}</text>`;
 $('stackChart').innerHTML=axSvg(out,520,Math.max(270,items.length*32+42));}
function trend(rows){const months=uniq(rows,'fecha').map(d=>d.slice(0,7));const values=[...new Set(months)].sort().map(m=>({m,n:count(rows,r=>r.fecha.startsWith(m))}));if(!values.length){chartMsg('lineChart');return;}
 const W=560,H=238,LEFT=42,RIGHT=24,TOP=24,BOTTOM=40,chartW=W-LEFT-RIGHT,chartH=H-TOP-BOTTOM,max=Math.max(1,...values.map(x=>x.n));let path='',circles='';
 values.forEach((v,i)=>{const x=LEFT+i*(chartW/Math.max(1,values.length-1)),y=H-BOTTOM-(v.n/max*chartH);path+=`${i?'L':'M'} ${x} ${y} `;circles+=`<circle cx="${x}" cy="${y}" r="5" fill="#94e8d7" stroke="#1f4454" stroke-width="2"><title>${v.m}: ${v.n} registros</title></circle><text x="${x}" y="${H-13}" text-anchor="middle" fill="#c0d9dc" font-size="10">${v.m.slice(5)}</text>`;});
 $('lineChart').innerHTML=axSvg(gridLines()+`<path d="${path}" fill="none" stroke="#91e5d9" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${circles}<text x="8" y="22" fill="#bddadd" font-size="10">N.º registros</text><text x="505" y="232" fill="#bddadd" font-size="10">Mes</text>`);}
function scatter(rows){if(!rows.length){chartMsg('scatterChart');return;}const w=560,hg=245,low=35,high=505,top=25,bottom=205,incMax=Math.max(3,...rows.map(r=>+r.incidencias||0)),r=rows.slice(0,240);const body=r.map(item=>{const x=low+(val(item)/100)*(high-low),y=bottom-(Math.max(0,+item.incidencias||0)/incMax)*(bottom-top);return `<circle cx="${x}" cy="${y}" r="4.5" fill="${COLORS[item.estado]||'#9adaca'}" opacity=".82"><title>${h(item.municipio)} · calidad ${val(item)}% · incidencias ${h(item.incidencias)}</title></circle>`;}).join('');
 $('scatterChart').innerHTML=axSvg(gridLines()+`<line x1="${low}" y1="${bottom}" x2="${high}" y2="${bottom}" stroke="#a6c5c8"/><line x1="${low}" y1="${top}" x2="${low}" y2="${bottom}" stroke="#a6c5c8"/>${body}<text x="245" y="236" fill="#c9e0e2" font-size="11">Calidad (0–100)</text><text x="7" y="18" fill="#c9e0e2" font-size="11">Incidencias</text>`);}
function mapCities(rows){const per=new Map();for(const r of rows){if(!per.has(r.municipio))per.set(r.municipio,[]);per.get(r.municipio).push(r);}return [...per].map(([name,records])=>({name,count:records.length,avg:avg(records.map(val)),lat:Number(records.find(x=>Number.isFinite(+x.latitud))?.latitud),lon:Number(records.find(x=>Number.isFinite(+x.longitud))?.longitud)})).filter(x=>Number.isFinite(x.lat)&&Number.isFinite(x.lon));}
function renderMap(rows){const a=mapCities(rows);if(app.map&&window.L){app.markers.forEach(m=>app.map.removeLayer(m));app.markers=[];
   a.forEach(x=>{const marker=L.circleMarker([x.lat,x.lon],{radius:Math.min(20,7+Math.sqrt(x.count)*1.6),fillColor:'#57b7a5',color:'#f4fffd',weight:2,opacity:.9,fillOpacity:.85});marker.bindTooltip(`${h(x.name)}: ${x.count} registros sintéticos`,{direction:'top'});marker.bindPopup(`<strong>${h(x.name)}</strong><p>${x.count} registros ficticios<br>Calidad media: ${x.avg.toFixed(1)}%</p><button id="popup-${x.name.replace(/[^a-z]/gi,'')}" type="button" class="map-popup-button">Filtrar este municipio</button>`);marker.on('click',()=>chooseCity(x.name));marker.addTo(app.map);app.markers.push(marker)});
   if(app.markers.length&&app.geoLayer&&app.geoLayer.getBounds().isValid()) app.map.fitBounds(app.geoLayer.getBounds(),{padding:[12,12]});
 } else drawOfflineMap(a);
 $('mapHint').textContent=`${a.length} municipios visibles en el mapa · selecciona uno para aplicar el filtro · cifras completamente sintéticas.`;
}
function drawOfflineMap(points){$('map').hidden=true;const d=$('mapFallback');d.hidden=false;const features=window.COLOMBIA_CONTORNO?.features||[];
 const xmin=-79.6,xmax=-66.5,ymin=-4.5,ymax=13.5,W=530,H=345;
 const project=(lon,lat)=>[(lon-xmin)/(xmax-xmin)*W,(ymax-lat)/(ymax-ymin)*H];
 let geo='';for(const f of features){const g=f.geometry,polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
 for(const rings of polys)for(const ring of rings.slice(0,1)){geo+=`<path d="${ring.map((p,i)=>{const [x,y]=project(p[0],p[1]);return (i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)}).join(' ')} Z" fill="#a8c5bd" stroke="#668f8b" stroke-width="1.2"/>`;}}
 const markers=points.map(p=>{const [x,y]=project(p.lon,p.lat);return `<g class="fallback-pin" role="button" tabindex="0" data-city="${h(p.name)}" aria-label="Filtrar ${h(p.name)}"><circle cx="${x}" cy="${y}" r="${Math.min(15,5+Math.sqrt(p.count))}" fill="#2b938b" stroke="#f2fdfb" stroke-width="2"/><text x="${x+12}" y="${y-8}" fill="#163e4a" font-size="10" font-weight="700">${h(p.name)}</text><title>${h(p.name)}: ${p.count} registros ficticios</title></g>`;}).join('');
 d.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Mapa de contorno de Colombia con marcadores de municipios reales"><rect width="100%" height="100%" fill="#dce9e9"/>${geo}${markers}</svg>`;
}
function initMap(){
if(!window.L){drawOfflineMap(mapCities(app.rows));return;}
try{app.map=L.map('map',{scrollWheelZoom:false,zoomControl:true,attributionControl:false,preferCanvas:true}).setView([4.3,-73.9],5);
const pane=app.map.getPane('mapPane');if(pane)pane.style.background='linear-gradient(180deg,#dfeeed 0%, #cfe4e0 100%)';
app.geoLayer=L.geoJSON(window.COLOMBIA_CONTORNO,{style:{color:'#44968c',weight:1.8,fillColor:'#87c3b1',fillOpacity:.16}}).addTo(app.map);
if(app.geoLayer&&app.geoLayer.getBounds().isValid())app.map.fitBounds(app.geoLayer.getBounds(),{padding:[12,12]});
const badge=L.control({position:'bottomright'});badge.onAdd=function(){const div=L.DomUtil.create('div','map-credit');div.innerHTML='<strong>Base local</strong><span>Contorno de Colombia · mapa sin teselas externas</span>';return div;};badge.addTo(app.map);
setTimeout(()=>app.map.invalidateSize(),180);}catch(err){console.warn('Mapa vectorial no disponible, mostrando alternativa local:',err);app.map=null;drawOfflineMap(mapCities(app.rows));}}
function renderTable(rows){const totalPages=Math.max(1,Math.ceil(rows.length/app.limit));app.page=Math.min(app.page,totalPages-1);const pageRows=rows.slice(app.page*app.limit,(app.page+1)*app.limit);
 $('dataBody').innerHTML=pageRows.map(r=>{const idx=app.rows.indexOf(r);return `<tr data-index="${idx}"><td>${h(r.id)}</td><td><input type="date" data-field="fecha" value="${h(r.fecha)}"></td><td><select data-field="municipio">${choices('municipio').map(m=>`<option ${m===r.municipio?'selected':''} value="${h(m)}">${h(m)}</option>`).join('')}</select></td><td><select data-field="equipo">${choices('equipo').map(m=>`<option ${m===r.equipo?'selected':''} value="${h(m)}">${h(m)}</option>`).join('')}</select></td><td><select data-field="categoria">${choices('categoria').map(m=>`<option ${m===r.categoria?'selected':''} value="${h(m)}">${h(m)}</option>`).join('')}</select></td><td><select data-field="estado">${STATUSES.map(m=>`<option ${m===r.estado?'selected':''}>${h(m)}</option>`).join('')}</select></td><td><input type="number" min="0" max="100" data-field="calidad" value="${h(r.calidad)}"></td><td><select data-field="documentos">${DOCS.map(m=>`<option ${m===r.documentos?'selected':''}>${h(m)}</option>`).join('')}</select></td><td><input type="number" min="0" data-field="incidencias" value="${h(r.incidencias)}"></td></tr>`;}).join('');
 $('pageInfo').textContent=`${app.page+1} / ${totalPages}`;$('tableInfo').textContent=`${rows.length} registros ficticios · ${pageRows.length} visibles`;$('prevPage').disabled=app.page===0;$('nextPage').disabled=app.page===totalPages-1;
}
function renderAll(){const rows=current();renderKpis(rows);donut(rows);bars(rows);stack(rows);trend(rows);scatter(rows);renderMap(rows);renderTable(rows);}
function ingest(rows,label){app.rows=rows;app.page=0;for(const id of ['municipioFilter','statusFilter','teamFilter','categoryFilter'])$(id).value='';rebuildFilters();renderAll();setSource(label,`${rows.length} registros sintéticos cargados y visualizaciones recalculadas.`);}
$('dataBody').addEventListener('change',e=>{const field=e.target.dataset.field;if(!field)return;const row=app.rows[Number(e.target.closest('tr').dataset.index)];if(!row)return;
 let v=e.target.value;if(field==='calidad')v=String(Math.max(0,Math.min(100,Number(v)||0)));if(field==='incidencias')v=String(Math.max(0,Math.round(Number(v)||0)));row[field]=v;
 if(field==='municipio'){const ref=CITYREF.find(c=>c.nombre===v);if(ref){row.latitud=String(ref.lat);row.longitud=String(ref.lon);}}
 rebuildFilters();renderAll();setSource('Tabla sintética editada','Modificación aplicada localmente a todos los indicadores, gráficas y mapa.');});
$('applyChanges').addEventListener('click',()=>{rebuildFilters();renderAll();setSource('Datos locales modificados','Tabla y gráficos recalculados. Las modificaciones no se escriben en Google Sheets.');});
$('addRow').addEventListener('click',()=>{const city=CITYREF[0],idx=app.rows.length+1;const r={id:`DEM-NUEVO-${String(idx).padStart(3,'0')}`,fecha:'2026-11-08',municipio:city.nombre,latitud:String(city.lat),longitud:String(city.lon),equipo:'Equipo Aurora',estado:'Pendiente',calidad:'65',documentos:'Pendiente',incidencias:'0',categoria:'Seguimiento'};app.rows.push(r);
 for(const id of ['municipioFilter','statusFilter','teamFilter','categoryFilter'])$(id).value='';app.page=Math.floor((app.rows.length-1)/app.limit);rebuildFilters();renderAll();setSource('Hoja ficticia editada','Registro ficticio agregado; mapa y gráficas actualizados.');});
$('prevPage').addEventListener('click',()=>{app.page=Math.max(0,app.page-1);renderTable(current())});$('nextPage').addEventListener('click',()=>{app.page++;renderTable(current())});
for(const id of ['municipioFilter','statusFilter','teamFilter','categoryFilter'])$(id).addEventListener('change',()=>{app.page=0;renderAll();});
$('clearFilters').addEventListener('click',()=>{for(const id of ['municipioFilter','statusFilter','teamFilter','categoryFilter'])$(id).value='';app.page=0;renderAll();});
$('donutLegend').addEventListener('click',e=>{const b=e.target.closest('[data-status]');if(!b)return;const s=$('statusFilter');s.value=s.value===b.dataset.status?'':b.dataset.status;app.page=0;renderAll();});
function chartCityHandler(e){const g=e.target.closest('[data-city]');if(g)chooseCity(g.dataset.city)}
$('cityChart').addEventListener('click',chartCityHandler);$('mapFallback').addEventListener('click',chartCityHandler);
for(const id of ['cityChart','mapFallback'])$(id).addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();chartCityHandler(e)}});
function csvCell(v){const s=String(v??'');return /[,;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}
function toCSV(rows){return '\uFEFF'+FIELDS.join(',')+'\r\n'+rows.map(r=>FIELDS.map(f=>csvCell(r[f])).join(',')).join('\r\n')}
$('export').addEventListener('click',()=>{const blob=new Blob([toCSV(app.rows)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='dataflow_geo_sintetico.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
function parseCSV(src){src=src.replace(/^\uFEFF/,'');const records=[];let row=[],cell='',quoted=false;
 for(let i=0;i<src.length;i++){const c=src[i];if(c==='"'){if(quoted&&src[i+1]==='"'){cell+='"';i++}else quoted=!quoted;}else if(c===','&&!quoted){row.push(cell);cell='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&src[i+1]==='\n')i++;row.push(cell);cell='';if(row.some(v=>v.trim()))records.push(row);row=[];}else cell+=c;}
 if(quoted)throw Error('CSV con comillas sin cerrar');if(cell||row.length){row.push(cell);if(row.some(v=>v.trim()))records.push(row);}
 if(records.length<2)throw Error('El archivo necesita encabezados y al menos un registro');const head=records.shift().map(x=>x.trim().toLowerCase());const missing=FIELDS.filter(f=>!head.includes(f));if(missing.length)throw Error('Faltan columnas: '+missing.join(', '));
 const result=records.map(cols=>{const r={};FIELDS.forEach(f=>r[f]=String(cols[head.indexOf(f)]??'').trim());return r});if(result.length>10000)throw Error('Máximo 10.000 registros de demostración');
 result.forEach((r,i)=>{if(!r.id)r.id='FICT-'+i;if(!STATUSES.includes(r.estado))r.estado='Pendiente';if(!DOCS.includes(r.documentos))r.documentos='Pendiente';r.calidad=String(val(r));r.incidencias=String(Math.max(0,Math.floor(+r.incidencias||0)));if(!r.municipio)r.municipio='Ubicación ficticia';let lat=Number(r.latitud),lon=Number(r.longitud);if(!Number.isFinite(lat)||lat < -90||lat>90||!Number.isFinite(lon)||lon < -180||lon>180){const known=CITYREF.find(x=>x.nombre===r.municipio);if(!known)throw Error('Coordenadas inválidas en '+r.id);r.latitud=String(known.lat);r.longitud=String(known.lon);}});return result;
}
$('csvFile').addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;try{ingest(parseCSV(await file.text()),'CSV local importado');app.remoteURL='';disableSync()}catch(err){alert('Error al importar CSV: '+err.message)}});
function disableSync(){if(app.timer)clearInterval(app.timer);app.timer=null;$('refreshSheets').disabled=true;$('autoSync').disabled=true;$('autoSync').checked=false}
async function refreshSheet(){if(!app.remoteURL)throw Error('No hay dirección de Google Sheets');const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);try{const response=await fetch(app.remoteURL,{cache:'no-store',redirect:'follow',signal:ctrl.signal});if(!response.ok)throw Error(`HTTP ${response.status}`);const text=await response.text();ingest(parseCSV(text),'Google Sheets público (CSV)');$('refreshSheets').disabled=false;$('autoSync').disabled=false;}finally{clearTimeout(timer)}}
$('loadSheets').addEventListener('click',async()=>{const url=$('sheetUrl').value.trim();if(!/^https:\/\/docs\.google\.com\/spreadsheets\//i.test(url)){alert('Utiliza una URL HTTPS pública de Google Sheets en formato CSV.');return;}app.remoteURL=url;try{await refreshSheet()}catch(err){app.remoteURL='';disableSync();$('sourceStatus').textContent=`No se pudo cargar la hoja: ${err.message}`;alert('No se pudo consultar la hoja; revisa su publicación y permisos. Puedes importar el CSV localmente.');}});
$('refreshSheets').addEventListener('click',async()=>{try{await refreshSheet()}catch(err){$('sourceStatus').textContent='Error en actualización: '+err.message}});
$('autoSync').addEventListener('change',e=>{if(app.timer)clearInterval(app.timer);app.timer=null;if(e.target.checked&&app.remoteURL)app.timer=setInterval(async()=>{try{await refreshSheet()}catch(err){$('sourceStatus').textContent='Error al consultar Sheets: '+err.message}},60000)});
$('reset').addEventListener('click',()=>{app.remoteURL='';disableSync();ingest(clone(window.DATOS_DEMO),'Datos sintéticos integrados');});
initMap();rebuildFilters();renderAll();setSource('Datos sintéticos integrados',`${app.rows.length} registros ficticios sobre municipios reales de referencia.`);

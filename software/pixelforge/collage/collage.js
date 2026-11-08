/* PixelForge Collage v2.0 · funciona localmente y sin bibliotecas externas */
(() => {
  'use strict';
  const MAX_PHOTOS = 20;
  const root = document.getElementById('pfc-root');
  if (!root) return;
  const defaults = () => ({layout:'grid',format:'square',gap:12,padding:22,radius:5,border:0,borderColor:'#ffffff',background:'#f6f4fa',quality:0.92,exportSize:2048,caption:'',captionSize:36,captionColor:'#ffffff',captionPos:'bottom'});
  const state = {photos:[],settings:defaults(),selected:0,busy:false,dirty:false,request:0,drag:null};
  let elements = {}, raf = 0, toastTimer = 0;
  const layouts = [ ['grid','Cuadrícula','▦'],['mosaic','Mosaico','▤'],['spotlight','Destacada','◧'],['rows','Filas','☰'],['columns','Columnas','▥'],['polaroid','Polaroid','▧'],['free','Libre','✣'] ];
  const formats = {square:[1,1],portrait:[4,5],story:[9,16],landscape:[16,9],wide:[3,2]};
  const $ = (id) => root.querySelector('#'+id);
  const clamp = (n,min,max) => Math.min(max,Math.max(min,n));
  const safe = (fn) => Promise.resolve().then(fn).catch(err => {console.error('PixelForge Collage:', err); toast(err?.message || 'Ocurrió un error',true);});
  const markDirty = () => {state.dirty=true; $('pfc-save').textContent='Guardar borrador';};
  const drawSoon = () => {markDirty(); if(!raf) raf=requestAnimationFrame(()=>{raf=0;drawPreview();});};
  function toast(message, error=false) {let el=$('pfc-toast'); if(!el)return; el.textContent=message;el.hidden=false;el.style.borderColor=error?'#f87171':'#6a5b90'; clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,4200);}

  root.innerHTML=`<div class="pfc-app" role="dialog" aria-modal="true" aria-label="Creador de collages">
    <header class="pfc-top"><button type="button" class="pfc-btn pfc-btn-ghost" id="pfc-close" title="Volver al editor">← <span class="pfc-desktop">Editor</span></button>
     <div class="pfc-logo"><strong>✦ PixelForge · Collage</strong><small>Hasta 20 fotos · privado y local</small></div><div class="pfc-flex"></div>
     <button type="button" class="pfc-btn" id="pfc-add-top">＋ <span class="pfc-desktop">Añadir fotos</span></button>
     <button type="button" class="pfc-btn pfc-desktop" id="pfc-to-editor">Editar en PixelForge</button>
     <button type="button" class="pfc-btn pfc-btn-primary" id="pfc-export">⇩ <span class="pfc-desktop">Exportar</span><span class="pfc-head-mobile">Guardar</span></button>
    </header>
    <div class="pfc-body"><div class="pfc-stage"><div class="pfc-stagehead"><span id="pfc-info" class="pfc-muted">Selecciona tus fotografías para comenzar</span><span id="pfc-hint" class="pfc-muted">Toca una foto para ajustarla</span></div>
      <div id="pfc-stageviewport" class="pfc-stageviewport"><div class="pfc-empty" id="pfc-empty"><span class="pfc-emoji">▦</span><strong>Diseña tu collage</strong><p>Selecciona entre 2 y 20 fotos y cambia la plantilla, bordes, colores y posición de cada imagen.</p><button type="button" class="pfc-btn pfc-btn-primary" id="pfc-start">＋ Elegir fotografías</button><span class="pfc-small">Las fotos se procesan en tu dispositivo. No se suben a ningún servidor.</span></div><canvas id="pfc-preview" width="1000" height="1000" aria-label="Vista previa de collage" hidden></canvas></div>
      <div id="pfc-strip" class="pfc-strip"><span class="pfc-muted">Puedes añadir varias fotografías a la vez desde tu galería.</span></div><div id="pfc-toast" class="pfc-toast" role="status" hidden></div></div>
      <aside class="pfc-side"><section><h2>1 · Plantilla</h2><div id="pfc-templates" class="pfc-tmpls"></div></section>
      <section><h2>2 · Lienzo y estilo</h2><div class="pfc-grid-2"><label>Formato<select id="pfc-format"><option value="square">Cuadrado 1:1</option><option value="portrait">Retrato 4:5</option><option value="story">Historia 9:16</option><option value="landscape">Horizontal 16:9</option><option value="wide">Horizontal 3:2</option></select></label>
      <label>Fondo<input type="color" id="pfc-background" value="#f6f4fa"></label></div>
      <div id="pfc-sliders"></div><div class="pfc-grid-2"><label>Color del borde<input type="color" id="pfc-borderColor" value="#ffffff"></label><label>Calidad JPEG<select id="pfc-quality"><option value="0.8">80 %</option><option value="0.92" selected>92 %</option><option value="1">100 %</option></select></label></div></section>
      <section><h2>3 · Fotografía seleccionada</h2><div id="pfc-selected-name" class="pfc-small">Selecciona una imagen del collage</div>
       <div class="pfc-control"><div class="pfc-controlhead">Zoom <span id="pfc-zoom-value">100 %</span></div><input type="range" id="pfc-zoom" min="100" max="350" step="5" value="100" aria-label="Zoom de la fotografía"></div>
       <div class="pfc-actions"><button class="pfc-btn" type="button" id="pfc-rot">↻ Girar</button><button class="pfc-btn" type="button" id="pfc-flip">⇋ Voltear</button><button class="pfc-btn" type="button" id="pfc-reset">Restablecer</button></div>
       <div class="pfc-actions" style="margin-top:8px"><button class="pfc-btn" type="button" id="pfc-left">← Orden</button><button class="pfc-btn" type="button" id="pfc-right">Orden →</button><button class="pfc-btn pfc-btn-warning" type="button" id="pfc-remove">Quitar foto</button></div><p class="pfc-small">Arrastra la foto con el dedo para ajustar el encuadre. En «Libre» y «Polaroid» puedes mover la tarjeta.</p></section>
      <section><h2>4 · Texto opcional</h2><label>Escribe un título<input id="pfc-caption" type="text" maxlength="120" placeholder="Mi collage" style="width:100%;background:#262638;color:white;border:1px solid #4a475e;border-radius:9px;padding:10px"></label>
      <div class="pfc-grid-2" style="margin-top:8px"><label>Posición<select id="pfc-captionPos"><option value="bottom">Abajo</option><option value="top">Arriba</option><option value="center">Centro</option></select></label><label>Color<input type="color" id="pfc-captionColor" value="#ffffff"></label></div>
      <div class="pfc-control"><div class="pfc-controlhead">Tamaño <span id="pfc-captionSize-value">36</span></div><input id="pfc-captionSize" type="range" min="16" max="80" step="2" value="36"></div></section>
      <section><h2>5 · Exportar y proyectos</h2><label>Resolución<select id="pfc-exportSize"><option value="1080">1080 px</option><option value="2048" selected>2048 px · alta</option><option value="3000">3000 px · máxima</option></select></label>
      <div class="pfc-actions" style="margin-top:10px"><button class="pfc-btn pfc-btn-primary" id="pfc-export2">Exportar imagen</button><button class="pfc-btn" id="pfc-share">Compartir / Fotos</button></div>
      <div class="pfc-actions" style="margin-top:9px"><button class="pfc-btn" id="pfc-save">Guardar borrador</button><button class="pfc-btn" id="pfc-restore">Recuperar</button></div>
      <div class="pfc-actions" style="margin-top:9px"><button class="pfc-btn" id="pfc-to-editor2">Enviar al editor completo</button><button class="pfc-btn pfc-btn-warning" id="pfc-new">Nuevo collage</button></div>
      <p class="pfc-small">El borrador se guarda únicamente en el almacenamiento local de este navegador. Para conservar una copia permanente, exporta la imagen.</p></section>
      </aside></div><input id="pfc-file" type="file" accept="image/*,.heic,.heif" multiple></div>`;
  elements = {preview:$('pfc-preview'),empty:$('pfc-empty'),strip:$('pfc-strip'),file:$('pfc-file')};
  $('pfc-templates').innerHTML=layouts.map(([id,label,symbol])=>`<button type="button" class="pfc-tmpl" data-template="${id}" aria-pressed="false"><span class="pfc-tmpl-symbol">${symbol}</span>${label}</button>`).join('');
  const sliders=[['gap','Separación',0,50,1,'px'],['padding','Márgenes',0,80,1,'px'],['radius','Esquinas',0,40,1,'px'],['border','Bordes',0,22,1,'px']];
  $('pfc-sliders').innerHTML=sliders.map(([id,title,min,max,step,unit])=>`<div class="pfc-control"><div class="pfc-controlhead">${title} <span id="pfc-${id}-value">0 ${unit}</span></div><input id="pfc-${id}" aria-label="${title}" type="range" min="${min}" max="${max}" step="${step}"></div>`).join('');
  function refreshControls(){
    const s=state.settings;
    $('pfc-templates').querySelectorAll('[data-template]').forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.template===s.layout)));
    for(const key of ['format','background','borderColor','quality','caption','captionPos','captionColor','captionSize','exportSize','gap','padding','radius','border']) {
      $('pfc-'+key).value=s[key];
      const label=$('pfc-'+key+'-value'); if(label) label.textContent=String(s[key])+(key==='captionSize'?' px':' px');
    }
    updateSelectionUI();
  }
  function updateSelectionUI(){
    const p=state.photos[state.selected];
    $('pfc-selected-name').textContent=p?`${state.selected+1} de ${state.photos.length}: ${p.name}`:'Añade y selecciona una foto';
    $('pfc-zoom').value=p?Math.round(p.zoom*100):100;
    $('pfc-zoom-value').textContent=p?Math.round(p.zoom*100)+' %':'100 %';
    for(const id of ['pfc-zoom','pfc-rot','pfc-flip','pfc-reset','pfc-left','pfc-right','pfc-remove'])$(id).disabled=!p;
    $('pfc-left').disabled=!p||state.selected===0;$('pfc-right').disabled=!p||state.selected>=state.photos.length-1;
  }
  function newPhoto(name, blob, image, url){return {name,blob,img:image,url,zoom:1,offsetX:0,offsetY:0,rotate:0,flip:false,dx:0,dy:0};}
  function decode(url){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('No se pudo abrir esta foto. Prueba con JPG o PNG.'));img.src=url;});}
  function canvasBlob(canvas,type,quality){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('No fue posible generar la imagen')),type,quality));}
  async function prepareBlob(blob,name){
    let url=URL.createObjectURL(blob), img;
    try{
      img=await decode(url);
      const biggest=Math.max(img.naturalWidth,img.naturalHeight);
      if(!biggest)throw new Error('Imagen dañada: '+name);
      // Evitar mantener 20 fotos originales de 12-48 MP en memoria en iOS.
      if(biggest>2400){
        const scale=2400/biggest, canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
        const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Memoria insuficiente');
        ctx.drawImage(img,0,0,canvas.width,canvas.height);
        const resized=await canvasBlob(canvas,'image/jpeg',0.89);
        img.src='';URL.revokeObjectURL(url);blob=resized;url=URL.createObjectURL(blob);img=await decode(url);
        canvas.width=canvas.height=0;
      }
      return newPhoto(name,blob,img,url);
    } catch(err){URL.revokeObjectURL(url);throw err;}
  }
  function release(photo){if(photo){photo.img.src='';URL.revokeObjectURL(photo.url);}}
  async function addFiles(files){
    if(state.busy)return;const list=Array.from(files).filter(f=>f.type.startsWith('image/')||/\.(heic|heif|jpe?g|png|webp|gif|avif|bmp)$/i.test(f.name));
    const remaining=MAX_PHOTOS-state.photos.length;
    if(!remaining){toast(`Límite de ${MAX_PHOTOS} fotografías`,true);return;}
    if(!list.length){toast('Selecciona fotografías JPG, PNG, HEIC o WebP.',true);return;}
    state.busy=true;let added=0,failed=0;
    for(const f of list.slice(0,remaining)){
      $('pfc-info').textContent=`Procesando ${added+failed+1} de ${Math.min(list.length,remaining)}…`;
      try{const photo=await prepareBlob(f,f.name);state.photos.push(photo);added++;}
      catch(err){console.warn(err);failed++;}
    }
    state.busy=false;
    if(added){state.selected=state.photos.length-added;renderStrip();drawSoon();updateSelectionUI();}
    if(list.length>remaining)toast(`Solo se admiten ${MAX_PHOTOS} fotografías; se omitieron ${list.length-remaining}.`,true);
    else toast(added?`${added} foto(s) añadida(s)${failed?`; ${failed} no se pudieron abrir`:''}`:'No se pudieron abrir las fotografías',!added);
  }
  function renderStrip(){
    const strip=elements.strip;strip.replaceChildren();
    for(const [index,p] of state.photos.entries()){
      const btn=document.createElement('button');btn.type='button';btn.className='pfc-mini';btn.dataset.index=index;btn.title=`Seleccionar foto ${index+1}: ${p.name}`;btn.setAttribute('aria-label',btn.title);btn.setAttribute('aria-pressed',String(index===state.selected));
      const img=document.createElement('img');img.src=p.url;img.alt='';img.style.cssText='width:100%;height:100%;object-fit:cover;border-radius:5px;';btn.append(img);strip.append(btn);
    }
    if(state.photos.length<MAX_PHOTOS){const btn=document.createElement('button');btn.className='pfc-add-mini';btn.type='button';btn.textContent='＋';btn.setAttribute('aria-label','Añadir fotos');btn.onclick=chooseFiles;strip.append(btn);}
    $('pfc-info').textContent=state.photos.length?`${state.photos.length} foto(s) · ${layouts.find(x=>x[0]===state.settings.layout)?.[1]}`:'Selecciona tus fotografías para comenzar';
    elements.empty.hidden=state.photos.length>0;elements.preview.hidden=state.photos.length===0;
  }
  function chooseFiles(){if(state.busy)return;elements.file.value='';elements.file.click();}
  function rect(x,y,w,h,angle=0){return{x,y,w:Math.max(1,w),h:Math.max(1,h),angle};}
  function layoutRectangles(W,H){
    const n=state.photos.length; if(!n)return [];
    const s=state.settings,k=Math.min(W,H)/1000,g=s.gap*k,p=s.padding*k;
    const A={x:p,y:p,w:Math.max(1,W-p*2),h:Math.max(1,H-p*2)};
    const r=[];
    const grid=(indices,area,cols,rows)=>{for(let t=0;t<indices.length;t++){
      const col=t%cols,row=Math.floor(t/cols),cw=(area.w-(cols-1)*g)/cols,ch=(area.h-(rows-1)*g)/rows;
      r[indices[t]]=rect(area.x+col*(cw+g),area.y+row*(ch+g),cw,ch);
    }};
    const idx=Array.from({length:n},(_,i)=>i);
    if(s.layout==='grid'||s.layout==='polaroid'||s.layout==='free'){
      const cols=n===2?2:Math.min(n,Math.max(1,Math.ceil(Math.sqrt(n*(W/H))))),rows=Math.ceil(n/cols);
      grid(idx,A,cols,rows);
      if(s.layout==='polaroid') for(let i=0;i<n;i++)r[i].angle=([-.065,.042,-.032,.08,-.04,.055][i%6]);
      if(s.layout==='free'||s.layout==='polaroid') for(let i=0;i<n;i++){
        const card=r[i]; const sc=s.layout==='free'?(n<5?.92:.82):1;card.w*=sc;card.h*=sc;
        card.x=clamp(card.x+(i%3-1)*.025*W,A.x,A.x+A.w-card.w);
        card.y=clamp(card.y+(i%2?1:-1)*.025*H,A.y,A.y+A.h-card.h);
        card.x+=state.photos[i].dx*W;card.y+=state.photos[i].dy*H;
        if(s.layout==='free')card.angle=([-.09,.06,.035,-.06,.1,-.045][i%6]);
      }
    }else if(s.layout==='rows'||s.layout==='columns'){
      const horizontal=s.layout==='rows';const groups=n<=6?n:Math.ceil(n/3),chunk=Math.ceil(n/groups);
      const sections=horizontal?Math.ceil(n/chunk):Math.ceil(n/chunk);
      let i=0;
      for(let sect=0;sect<sections;sect++){
        const take=Math.min(chunk,n-i),minor=((horizontal?A.h:A.w)-(sections-1)*g)/sections;
        const inside=horizontal?A.w:A.h,slot=(inside-(take-1)*g)/take;
        for(let j=0;j<take;j++){
          r[i++]=horizontal?rect(A.x+j*(slot+g),A.y+sect*(minor+g),slot,minor):rect(A.x+sect*(minor+g),A.y+j*(slot+g),minor,slot);
        }
      }
    }else if(s.layout==='spotlight'){
      if(n===1)return [rect(A.x,A.y,A.w,A.h)];
      const hero=.60*A.w,left=Math.max(1,hero-g/2),rest=A.w-left-g;
      r[0]=rect(A.x,A.y,left,A.h);const other=n-1,cols=other>6?2:1,rows=Math.ceil(other/cols);
      grid(idx.slice(1),{x:A.x+left+g,y:A.y,w:rest,h:A.h},cols,rows);
    }else if(s.layout==='mosaic'){
      const lengths=[];let left=n,j=0;
      while(left){let take=Math.min(left,[2,3,2,1,3][j%5]);if(left-take===1&&take>1)take--;lengths.push(take);left-=take;j++;}
      let id=0,cy=A.y;const rh=(A.h-(lengths.length-1)*g)/lengths.length;
      lengths.forEach((len,row)=>{const w=(A.w-(len-1)*g)/len;
        for(let col=0;col<len;col++)r[id++]=rect(A.x+col*(w+g),cy,w,rh);cy+=rh+g;});
    }
    return r;
  }
  function roundPath(ctx,x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();}
  function drawCard(ctx,p,card,selected,W,H,exporting){
    const s=state.settings,k=Math.min(W,H)/1000;
    ctx.save();
    ctx.translate(card.x+card.w/2,card.y+card.h/2);ctx.rotate(card.angle||0);
    const outer={x:-card.w/2,y:-card.h/2,w:card.w,h:card.h};
    const polaroid=s.layout==='polaroid';
    if(polaroid||s.layout==='free'){
      ctx.shadowColor='rgba(0,0,0,.46)';ctx.shadowBlur=14*k;ctx.shadowOffsetY=6*k;
      ctx.fillStyle=polaroid?'#f8f7f4':s.borderColor;
      roundPath(ctx,outer.x,outer.y,outer.w,outer.h,Math.min(10*k,s.radius*k));ctx.fill();
      ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    }
    let frm=polaroid?Math.min(card.w,card.h)*.065:0;
    const inner=polaroid?{x:outer.x+frm,y:outer.y+frm,w:outer.w-frm*2,h:outer.h-frm*3.25}:outer;
    const border=polaroid?0:s.border*k;
    const x=inner.x+border,y=inner.y+border,w=Math.max(1,inner.w-2*border),h=Math.max(1,inner.h-2*border);
    if(!polaroid&&border){ctx.fillStyle=s.borderColor;roundPath(ctx,inner.x,inner.y,inner.w,inner.h,s.radius*k);ctx.fill();}
    ctx.save();roundPath(ctx,x,y,w,h,s.radius*k);ctx.clip();
    ctx.fillStyle=s.background;ctx.fillRect(x,y,w,h);
    const rotated=p.rotate%180!==0,iw=p.img.naturalWidth,ih=p.img.naturalHeight;
    const rw=rotated?ih:iw,rh=rotated?iw:ih;
    const scale=Math.max(w/rw,h/rh)*p.zoom;
    const limx=Math.max(0,(rw*scale-w)/2),limy=Math.max(0,(rh*scale-h)/2);
    const dx=clamp(p.offsetX*w,-limx,limx),dy=clamp(p.offsetY*h,-limy,limy);
    ctx.translate(x+w/2+dx,y+h/2+dy);
    ctx.rotate(p.rotate*Math.PI/180);ctx.scale(p.flip?-scale:scale,scale);
    ctx.drawImage(p.img,-iw/2,-ih/2,iw,ih);ctx.restore();
    if(selected&&!exporting){ctx.strokeStyle='#b09aff';ctx.lineWidth=5*k;roundPath(ctx,outer.x,outer.y,outer.w,outer.h,6*k);ctx.stroke();}
    ctx.restore();
  }
  function draw(canvas,exporting){
    const W=canvas.width,H=canvas.height,ctx=canvas.getContext('2d');if(!ctx)return;
    const s=state.settings;ctx.save();ctx.fillStyle=s.background;ctx.fillRect(0,0,W,H);
    const rects=layoutRectangles(W,H);
    state.photos.forEach((p,i)=>drawCard(ctx,p,rects[i],i===state.selected,W,H,exporting));
    if(s.caption.trim()){
      const k=Math.min(W,H)/1000,size=s.captionSize*k;
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`700 ${size}px -apple-system,BlinkMacSystemFont,sans-serif`;
      const text=s.caption.trim().slice(0,120),max=W*.86,words=text.split(/\s+/),lines=[];let line='';
      for(const word of words){const attempt=line?line+' '+word:word;if(ctx.measureText(attempt).width>max&&line){lines.push(line);line=word;}else line=attempt;}if(line)lines.push(line);
      const visible=lines.slice(0,3),block=visible.length*size*1.25,y=s.captionPos==='top'?size*1.5:s.captionPos==='center'?(H-block)/2:H-block-size*.5;
      visible.forEach((txt,i)=>{const yy=y+i*size*1.25;ctx.lineWidth=5*k;ctx.strokeStyle='#0009';ctx.strokeText(txt,W/2,yy,max);ctx.fillStyle=s.captionColor;ctx.fillText(txt,W/2,yy,max);});
    }
    ctx.restore();return rects;
  }
  function previewDimensions(){const [a,b]=formats[state.settings.format],sc=950/Math.max(a,b);return [Math.round(a*sc),Math.round(b*sc)];}
  function drawPreview(){
    if(!state.photos.length)return;
    const [w,h]=previewDimensions(),canvas=elements.preview;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    draw(canvas,false);
    $('pfc-info').textContent=`${state.photos.length} foto(s) · ${layouts.find(x=>x[0]===state.settings.layout)?.[1]}`;
    $('pfc-hint').textContent=state.settings.layout==='free'||state.settings.layout==='polaroid'?'Arrastra las tarjetas para moverlas':'Arrastra para ajustar el recorte';
  }
  function dimensionForExport(){const [a,b]=formats[state.settings.format],max=Number(state.settings.exportSize),sc=max/Math.max(a,b);return [Math.round(a*sc),Math.round(b*sc)];}
  async function makeFile(){
    if(!state.photos.length)throw Error('Primero añade alguna fotografía');
    const [w,h]=dimensionForExport(),cv=document.createElement('canvas');cv.width=w;cv.height=h;
    draw(cv,true);
    const blob=await canvasBlob(cv,'image/jpeg',state.settings.quality);
    cv.width=cv.height=0;
    const stamp=new Date().toISOString().slice(0,16).replace(/[:T]/g,'-');
    return new File([blob],`PixelForge-Collage-${stamp}.jpg`,{type:'image/jpeg'});
  }
  async function performExport(mode){
    if(state.busy)return;state.busy=true;
    $('pfc-export').disabled=true;$('pfc-export2').disabled=true;$('pfc-share').disabled=true;
    try{
      const file=await makeFile();
      if(mode==='editor'){
        window.dispatchEvent(new CustomEvent('pixelforge:collage:to-editor',{detail:file}));
        close();toast('Collage enviado al editor');return;
      }
      if(mode==='share'&&navigator.share&&(!navigator.canShare||navigator.canShare({files:[file]}))){
        try{await navigator.share({files:[file],title:'Collage de PixelForge'});toast('Listo: elige «Guardar imagen» para guardarla en Fotos.');return;}
        catch(err){if(err?.name==='AbortError')return;}
      }
      const url=URL.createObjectURL(file),link=document.createElement('a');link.href=url;link.download=file.name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
      toast('Collage descargado. En iPhone puedes usar Compartir para guardarlo en Fotos.');
    }finally{state.busy=false;$('pfc-export').disabled=false;$('pfc-export2').disabled=false;$('pfc-share').disabled=false;}
  }
  function select(index){state.selected=clamp(index,0,state.photos.length-1);renderStrip();updateSelectionUI();renderPreviewOnly();}
  function renderPreviewOnly(){if(raf)cancelAnimationFrame(raf);raf=0;drawPreview();}
  function mutateSelected(fn){const p=state.photos[state.selected];if(!p)return;fn(p);updateSelectionUI();drawSoon();}
  function clearPhotos(){state.photos.forEach(release);state.photos=[];state.selected=0;renderStrip();drawSoon();updateSelectionUI();}
  function swap(direction){const from=state.selected,to=from+direction;if(to<0||to>=state.photos.length)return;[state.photos[to],state.photos[from]]=[state.photos[from],state.photos[to]];state.selected=to;updateSelectionUI();renderStrip();drawSoon();}
  function coordinates(event){const cv=elements.preview,r=cv.getBoundingClientRect(),sx=cv.width/r.width,sy=cv.height/r.height;return {x:(event.clientX-r.left)*sx,y:(event.clientY-r.top)*sy};}
  function pick(point){const arr=layoutRectangles(elements.preview.width,elements.preview.height);for(let i=arr.length-1;i>=0;i--){const r=arr[i],cx=r.x+r.w/2,cy=r.y+r.h/2,ang=-(r.angle||0),cos=Math.cos(ang),sin=Math.sin(ang),dx=point.x-cx,dy=point.y-cy;const xx=dx*cos-dy*sin,yy=dx*sin+dy*cos;if(Math.abs(xx)<=r.w/2&&Math.abs(yy)<=r.h/2)return i;}return -1;}
  function dragStart(event){if(!state.photos.length)return;if(event.button!==undefined&&event.button!==0)return;
    const pos=coordinates(event),index=pick(pos);if(index===-1)return;
    select(index);const p=state.photos[index];state.drag={id:event.pointerId,index,start:pos,offsetX:p.offsetX,offsetY:p.offsetY,dx:p.dx,dy:p.dy};
    try{elements.preview.setPointerCapture(event.pointerId);}catch{}event.preventDefault();
  }
  function dragMove(event){const d=state.drag;if(!d||d.id!==event.pointerId)return;const pos=coordinates(event),p=state.photos[d.index];if(!p)return;
    if(['free','polaroid'].includes(state.settings.layout)){
      // En polaroid, permitir mover las tarjetas mediante desplazamientos propios.
      p.dx=clamp(d.dx+(pos.x-d.start.x)/elements.preview.width,-.85,.85);
      p.dy=clamp(d.dy+(pos.y-d.start.y)/elements.preview.height,-.85,.85);
    }else{
      const bounds=layoutRectangles(elements.preview.width,elements.preview.height)[d.index];
      p.offsetX=d.offsetX+(pos.x-d.start.x)/bounds.w;p.offsetY=d.offsetY+(pos.y-d.start.y)/bounds.h;
    }
    drawSoon();event.preventDefault();
  }
  function dragEnd(event){if(state.drag?.id===event.pointerId){state.drag=null;event.preventDefault();}}
  async function withDb(mode,action){
    if(!('indexedDB' in window))throw Error('El navegador no permite almacenar borradores');
    const db=await new Promise((resolve,reject)=>{const req=indexedDB.open('pixelforge-collage',1);req.onupgradeneeded=()=>req.result.createObjectStore('drafts');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
    try{return await new Promise((resolve,reject)=>{const tx=db.transaction('drafts',mode),store=tx.objectStore('drafts');let result;const rq=action(store);rq.onsuccess=()=>result=rq.result;rq.onerror=()=>reject(rq.error);tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error||new Error('No se pudo guardar el borrador'));});}finally{db.close();}
  }
  async function saveDraft(){if(!state.photos.length)throw Error('No tienes fotografías para guardar');
    const data={version:1,date:new Date().toISOString(),settings:{...state.settings},photos:state.photos.map(p=>({name:p.name,blob:p.blob,zoom:p.zoom,offsetX:p.offsetX,offsetY:p.offsetY,rotate:p.rotate,flip:p.flip,dx:p.dx,dy:p.dy}))};
    await withDb('readwrite',store=>store.put(data,'current'));state.dirty=false;$('pfc-save').textContent='✓ Borrador guardado';toast('Borrador guardado en este iPhone o navegador');
  }
  async function restoreDraft(){const data=await withDb('readonly',store=>store.get('current'));
    if(!data?.photos?.length)throw Error('No hay un borrador guardado');
    if(state.photos.length&&!confirm('¿Reemplazar el collage actual con tu último borrador?'))return;
    const decoded=[];try{for(const entry of data.photos.slice(0,MAX_PHOTOS)){
      const url=URL.createObjectURL(entry.blob);
      try{const img=await decode(url);decoded.push({...newPhoto(entry.name,entry.blob,img,url),zoom:entry.zoom??1,offsetX:entry.offsetX??0,offsetY:entry.offsetY??0,rotate:entry.rotate??0,flip:entry.flip??false,dx:entry.dx??0,dy:entry.dy??0});}
      catch(err){URL.revokeObjectURL(url);throw err;}
    }}catch(err){decoded.forEach(release);throw err;}
    clearPhotos();state.photos=decoded;state.settings={...defaults(),...data.settings};state.selected=0;state.dirty=false;refreshControls();renderStrip();renderPreviewOnly();$('pfc-save').textContent='✓ Borrador recuperado';toast('Borrador recuperado');
  }
  function close(){root.hidden=true;root.setAttribute('aria-hidden','true');document.body.style.removeProperty('overflow');}
  function open(){root.hidden=false;root.removeAttribute('aria-hidden');document.body.style.overflow='hidden';refreshControls();drawPreview();$('pfc-close').focus();}
  for(const [id,fn] of [['pfc-start',chooseFiles],['pfc-add-top',chooseFiles],['pfc-close',close],['pfc-export',()=>safe(()=>performExport('download'))],['pfc-export2',()=>safe(()=>performExport('download'))],['pfc-share',()=>safe(()=>performExport('share'))],['pfc-to-editor',()=>safe(()=>performExport('editor'))],['pfc-to-editor2',()=>safe(()=>performExport('editor'))],['pfc-save',()=>safe(saveDraft)],['pfc-restore',()=>safe(restoreDraft)]])$(id).addEventListener('click',fn);
  $('pfc-new').onclick=()=>{if(state.photos.length&&!confirm('¿Empezar otro collage? El collage actual se perderá si no guardas un borrador.'))return;clearPhotos();state.settings=defaults();refreshControls();};
  elements.file.addEventListener('change',event=>safe(()=>addFiles(event.target.files)));
  elements.strip.addEventListener('click',event=>{const b=event.target.closest('[data-index]');if(b)select(Number(b.dataset.index));});
  $('pfc-templates').addEventListener('click',event=>{const b=event.target.closest('[data-template]');if(!b)return;state.settings.layout=b.dataset.template;refreshControls();drawSoon();});
  for(const key of ['format','background','borderColor','quality','caption','captionPos','captionColor','captionSize','exportSize','gap','padding','radius','border']){
    $('pfc-'+key).addEventListener(['gap','padding','radius','border','captionSize'].includes(key)?'input':'change',event=>{
      state.settings[key]=['gap','padding','radius','border','quality','captionSize','exportSize'].includes(key)?Number(event.target.value):event.target.value;
      const label=$('pfc-'+key+'-value');if(label)label.textContent=String(state.settings[key])+' px';drawSoon();
    });
  }
  $('pfc-caption').addEventListener('input',event=>{state.settings.caption=event.target.value;drawSoon();});
  $('pfc-zoom').oninput=event=>mutateSelected(p=>p.zoom=Number(event.target.value)/100);
  $('pfc-rot').onclick=()=>mutateSelected(p=>p.rotate=(p.rotate+90)%360);
  $('pfc-flip').onclick=()=>mutateSelected(p=>p.flip=!p.flip);
  $('pfc-reset').onclick=()=>mutateSelected(p=>{p.zoom=1;p.rotate=0;p.flip=false;p.offsetX=p.offsetY=p.dx=p.dy=0;});
  $('pfc-left').onclick=()=>swap(-1);$('pfc-right').onclick=()=>swap(1);
  $('pfc-remove').onclick=()=>{const removed=state.photos.splice(state.selected,1)[0];release(removed);state.selected=clamp(state.selected,0,Math.max(0,state.photos.length-1));updateSelectionUI();renderStrip();drawSoon();};
  elements.preview.addEventListener('pointerdown',dragStart);elements.preview.addEventListener('pointermove',dragMove);elements.preview.addEventListener('pointerup',dragEnd);elements.preview.addEventListener('pointercancel',dragEnd);
  root.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();close();}event.stopPropagation();});
  const viewport=$('pfc-stageviewport');
  viewport.addEventListener('dragover',event=>{event.preventDefault();event.dataTransfer.dropEffect='copy';});
  viewport.addEventListener('drop',event=>{event.preventDefault();safe(()=>addFiles(event.dataTransfer.files));});
  window.addEventListener('pixelforge:collage:open',open);
  // Entrada alternativa directa: /?collage=1 o /#collage
  if(new URLSearchParams(location.search).has('collage')||location.hash==='#collage')setTimeout(open,200);
  refreshControls();renderStrip();
})();

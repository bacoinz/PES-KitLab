import { step, OPEN, LAYERS } from './common.mjs'

// Every scenario returns the KC_SCRIPT steps. Each js step returns a string that ends up in the .log (one line per step).
export const scenarios = {
  // the 7 tabs: length of the page text (a hash would change with the version shown in the header)
  tabs: () => [
    step(`${OPEN}\nreturn window.__kc.getState().teams.length+' teams'`, 1500),
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => step(`const b=document.querySelectorAll('.icon-tab'); b[${i}]&&b[${i}].click(); await W(2500); const w=document.querySelector('.warn-box'); return 'tab ${i} '+(document.querySelector('.panel-scroll').innerText.length-(w?w.innerText.length:0))`, 500)),
    { quit: true }
  ],
  // opens the layer rows of the shirt, shorts and socks tabs (fixed rows + the panel layers of the template with most layers)
  rows: () => [
    step(`${OPEN}\nconst st=window.__kc.getState(); st.updateKit(st.activeSlot,(k)=>{let best=null,bn=-1;for(const T of window.__kcTest.TEMPLATES){const n=window.__kcTest.applyTemplate(k,T.id,'#c8102e','#ffffff','#111111');const c=n.layers.length;if(c>bn){bn=c;best=n}}return best}); await W(1500); return 'ok'`, 1500),
    ...[1, 2, 3].map((ti) => step(`document.querySelectorAll('.icon-tab')[${ti}].click(); await W(1200)
const n=document.querySelectorAll('.lrow').length; const out=['tab${ti} rows '+n]
for(let r=0;r<Math.min(n,10);r++){ const rows=document.querySelectorAll('.lrow'); if(!rows[r]) break; const nm=(rows[r].innerText||'').slice(0,16); rows[r].click(); await W(350); const b=document.querySelector('.lrow-body'); out.push(r+' '+nm+' => '+(b?H(b.innerText)+' ctl '+b.querySelectorAll('input,select,button').length:'none')); const op=document.querySelector('.lrow.open'); if(op) op.click(); await W(150) }
return out.join(' | ')`, 500)),
    { quit: true }
  ],
  // every layer kind opens, the right-click menu duplicates, a row dragged onto another changes the order
  layers: () => [
    step(`${OPEN}\n${LAYERS}\nreturn 'layers '+L().length`, 1500),
    step(`document.querySelectorAll('.icon-tab')[1].click(); await W(1200)
const out=[]; const n=document.querySelectorAll('.lrow').length; out.push('rows '+n)
for(let r=0;r<n;r++){const rows=document.querySelectorAll('.lrow'); if(!rows[r]) break; const nm=(rows[r].innerText||'').slice(0,14); rows[r].click(); await W(500); const b=document.querySelector('.lrow-body'); out.push(r+' '+nm+' => '+(b?H(b.innerText)+' ctl '+b.querySelectorAll('input,select,button').length:'none')); const op=document.querySelector('.lrow.open'); if(op) op.click(); await W(200)}
return out.join(' | ')`),
    step(`const n0=L().length; const row=document.querySelector('.lrow-wrap:not(.locked) .lrow:not(.fixed)'); row.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:300,clientY:300})); await W(400)
const m=document.querySelector('.ctx-menu'); const labels=m?Array.from(m.querySelectorAll('button')).map(b=>b.innerText).join(','):'NOMENU'
const dup=m&&Array.from(m.querySelectorAll('button')).find(b=>/Duplicar/.test(b.innerText)); if(dup) dup.click(); await W(500)
return labels+' | layers '+n0+' -> '+L().length+' | menu closed '+!document.querySelector('.ctx-menu')`),
    step(`const ids0=L().map(l=>l.id).join(','); const rows=Array.from(document.querySelectorAll('.lrow:not(.fixed)')); const dt=new DataTransfer();
rows[0].dispatchEvent(new DragEvent('dragstart',{bubbles:true,cancelable:true,dataTransfer:dt})); await W(100)
rows[2].dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true,dataTransfer:dt})); rows[2].dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:dt})); rows[0].dispatchEvent(new DragEvent('dragend',{bubbles:true,dataTransfer:dt})); await W(500)
return 'order changed '+(ids0!==L().map(l=>l.id).join(','))`),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // right-click menus (layer: copy/paste/delete, logo: copy/paste) and the keyboard shortcuts (move, hide, duplicate, tabs, 2D/3D)
  menus: () => [
    step(`${OPEN}\n${LAYERS}\nreturn 'layers '+L().length`, 1500),
    step(`document.querySelectorAll('.icon-tab')[1].click(); await W(1000); const out=[]
const ctxOn=async(el)=>{el.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:300,clientY:300})); await W(300)}
const clickBtn=async(re)=>{const b=Array.from(document.querySelectorAll('.ctx-menu button')).find(x=>re.test(x.innerText)); if(b) b.click(); await W(500); return !!b}
const n0=L().length; const row=()=>document.querySelector('.lrow-wrap:not(.locked) .lrow:not(.fixed):not(.group)')
await ctxOn(row()); out.push('copy '+await clickBtn(/Copiar camada/))
await ctxOn(row()); out.push('paste '+await clickBtn(/^Colar/)+' '+n0+'->'+L().length)
const n1=L().length; await ctxOn(row()); out.push('delete '+await clickBtn(/Apagar camada/)+' '+n1+'->'+L().length)
return out.join(' | ')`),
    step(`document.querySelectorAll('.icon-tab')[5].click(); await W(1000); const out=[]
const byText=(re)=>Array.from(document.querySelectorAll('*')).filter(x=>x.children.length===0&&re.test(x.textContent)).pop()
const blocks=[byText(/^Emblema . Camisola/),byText(/^Marca . Camisola/)].filter(Boolean)
const ctxOn=async(el)=>{el.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:300,clientY:300})); await W(300)}
const clickBtn=async(re)=>{const b=Array.from(document.querySelectorAll('.ctx-menu button')).find(x=>re.test(x.innerText)); if(b) b.click(); await W(400); return !!b}
out.push('logo blocks '+blocks.length)
if(blocks[0]){ await ctxOn(blocks[0]); out.push('menu '+Array.from(document.querySelectorAll('.ctx-menu button')).map(b=>b.innerText).join(',')); out.push('copy '+await clickBtn(/Copiar logo/)); if(blocks[1]){ await ctxOn(blocks[1]); out.push('paste '+await clickBtn(/Colar aqui/)) } }
return out.join(' | ')`),
    step(`document.querySelectorAll('.icon-tab')[1].click(); await W(800); const out=[]
const key=async(k,o={})=>{document.body.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true,...o})); await W(300)}
const row=document.querySelector('.lrow-wrap:not(.locked) .lrow:not(.fixed):not(.group)'); row.click(); await W(500)
const cur=()=>{const id=document.querySelector('.lrow.open'); return L().find(l=>l.kind!=='group'&&document.querySelector('.lrow.open')&&true)}
const sum=(f)=>L().reduce((a,l)=>a+(f(l)||0),0); const vis=()=>L().filter(l=>l.visible).length
const d0=sum(l=>l.dx); await key('ArrowRight'); out.push('right dx '+d0+'->'+sum(l=>l.dx))
await key('ArrowRight',{shiftKey:true}); out.push('shift-right dx '+sum(l=>l.dx))
const v0=vis(); await key('h'); out.push('hide visible '+v0+'->'+vis()); await key('h')
const n0=L().length; await key('d',{ctrlKey:true}); out.push('duplicate '+n0+'->'+L().length)
const m0=document.querySelector('.seg .active').innerText; await key('Tab',{ctrlKey:true}); out.push('2D/3D '+m0+'->'+document.querySelector('.seg .active').innerText); await key('Tab',{ctrlKey:true})
const t0=document.querySelector('.icon-tab.active').title; await key('ArrowRight',{ctrlKey:true,shiftKey:true}); out.push('tab '+t0+'->'+document.querySelector('.icon-tab.active').title)
return out.join(' | ')`),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // pen (vector editor): add a Caneta layer, click four points, apply; legacy brush layer (the brush tool has no button any more): a freeform layer with strokes opens and renders
  draw: () => [
    step(`${OPEN}\n${LAYERS}\nreturn 'layers '+L().length`, 1500),
    step(`document.querySelectorAll('.icon-tab')[1].click(); await W(1000); const out=[]
const btn=(re,root=document)=>Array.from(root.querySelectorAll('button')).find(x=>re.test(x.innerText))
const n0=L().filter(l=>l.kind==='vector').length
btn(/Adicionar/).click(); await W(300); const pen=btn(/^Caneta/); out.push('pen item '+!!pen); pen.click(); await W(800)
const ve=document.querySelector('.modal.ve'); out.push('editor open '+!!ve)
const svg=ve&&ve.querySelector('svg.ve-canvas'); const r=svg.getBoundingClientRect()
const ptr=(t,x,y)=>svg.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:1,button:0,clientX:r.left+x*r.width,clientY:r.top+y*r.height}))
for(const [x,y] of [[0.3,0.3],[0.7,0.3],[0.7,0.7],[0.3,0.7]]){ ptr('pointerdown',x,y); ptr('pointerup',x,y); await W(150) }
out.push('foot '+ve.querySelector('.ve-foot').innerText.slice(0,60))
btn(/^Aplicar/,ve).click(); await W(800)
const vs=L().filter(l=>l.kind==='vector'); const last=vs[vs.length-1]
out.push('editor closed '+!document.querySelector('.modal.ve')+' | vectors '+n0+'->'+vs.length+' | points '+((last.vpaths||[]).reduce((a,p)=>a+p.pts.length,0)))
return out.join(' | ')`),
    step(`const st=window.__kc.getState(); const out=[]
st.updateKit(st.activeSlot,(k)=>({...k,layers:[...k.layers,{id:'tbrush',kind:'freeform',part:'torso',visible:true,opacity:1,color:'#00aaff',size:24,strokes:[{pts:[600,900,800,950,1000,900],w:24},{pts:[600,1000,1000,1000],w:30,erase:true}]}]})); await W(1200)
document.querySelectorAll('.icon-tab')[1].click(); await W(800)
const row=Array.from(document.querySelectorAll('.lrow')).find(r=>/Pincel/.test(r.innerText)); out.push('brush row '+!!row)
if(row){row.click(); await W(600); const b=document.querySelector('.lrow-body'); out.push('body '+(b?H(b.innerText)+' ctl '+b.querySelectorAll('input,select,button').length:'none'))}
return out.join(' | ')`),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // drag and drop: the mask handle onto another row (mask + source hidden), a layer onto a group row (joins it), a group onto a layer, a locked layer cannot be dragged
  drag: () => [
    step(`${OPEN}\n${LAYERS}\nreturn 'layers '+L().length`, 1500),
    step(`document.querySelectorAll('.icon-tab')[1].click(); await W(1000); const out=[]
const dnd=async(from,to)=>{const dt=new DataTransfer(); from.dispatchEvent(new DragEvent('dragstart',{bubbles:true,cancelable:true,dataTransfer:dt})); await W(100); to.dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true,dataTransfer:dt})); to.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:dt})); from.dispatchEvent(new DragEvent('dragend',{bubbles:true,dataTransfer:dt})); await W(500)}
const rowOf=(id)=>{const name={ttext:/TEXTO/,tshape:/Faixa/,tpattern:/Design: Riscas/,tgroup:/Grupo 1/}[id]; return Array.from(document.querySelectorAll('.lrow')).find(r=>name.test(r.innerText))}
const get=(id)=>L().find(l=>l.id===id)
const h=rowOf('tshape').querySelector('.mask-handle'); await dnd(h,rowOf('ttext'))
out.push('mask: text.maskLayer='+get('ttext').maskLayer+' shape.visible='+get('tshape').visible)
const mb=rowOf('ttext').querySelector('.lr-mask'); out.push('mask button '+!!mb); if(mb){mb.click(); await W(400)} out.push('mask removed '+(get('ttext').maskLayer===undefined))
await dnd(rowOf('tpattern'),rowOf('tgroup')); out.push('group: pattern.group='+get('tpattern').group+' members '+L().filter(l=>l.group==='tgroup').length)
const ids0=L().map(l=>l.id).join(','); await dnd(rowOf('tgroup'),rowOf('ttext')); out.push('group moved '+(ids0!==L().map(l=>l.id).join(','))+' members kept '+L().filter(l=>l.group==='tgroup').length)
const st=window.__kc.getState(); st.updateKit(st.activeSlot,(k)=>({...k,layers:k.layers.map(l=>l.id==='ttext'?{...l,locked:true}:l)})); await W(500)
out.push('locked draggable '+rowOf('ttext').draggable)
return out.join(' | ')`),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // .kitlab without the file dialogs (the ZIP itself is covered by the Rust tests): build from the open kit, import it through the import modal
  kitlab: () => [
    step(`${OPEN}\n${LAYERS}\nreturn 'layers '+L().length`, 1500),
    step(`const K=window.__kcKitlab; const out=[]; const st=window.__kc.getState(); const p=st.project; const kit=p.kits.find(k=>k.slot===st.activeSlot)
const b=K.buildKitlab(p,kit,'test'); const m=JSON.parse(b.manifest); out.push('built '+b.fileName+' assets '+b.assets.length+' layers '+m.kit.layers.length+' format '+m.format)
const assets={}; for(const a of b.assets) assets[a.id]={id:a.id,name:a.id,dataUrl:a.dataUrl}
const lg=m.kit.logos; const parsed={name:m.name||kit.slot,team:'',slot:m.kit.slot,kit:m.kit,assets,crestId:lg.crest&&lg.crest.assetId,brandId:lg.brand&&lg.brand.assetId,sponsors:(lg.sponsors||[]).length,missingFonts:[],missingAssets:0}
K.usePendingKitlab.getState().set(parsed); await W(1500)
const modal=document.querySelector('.modal.kitlab-import'); out.push('modal '+!!modal)
const imp=modal&&Array.from(modal.querySelectorAll('button')).find(x=>x.classList.contains('primary')); out.push('import button '+(imp?imp.innerText:'none'))
const before=window.__kc.getState().project.kits.map(k=>k.slot+':'+k.layers.length).join(',')
if(imp){imp.click(); await W(1200)}
out.push('kits '+before+' -> '+window.__kc.getState().project.kits.map(k=>k.slot+':'+k.layers.length).join(',')+' | modal closed '+!document.querySelector('.modal.kitlab-import'))
return out.join(' | ')`),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // 2D view: wheel zoom, fit button, hand-tool pan, select tool (pick, move, locked layers can't be picked, Escape), all through real pointer events on the canvas
  view2d: () => [
    step(`${OPEN}\n${LAYERS}\nreturn 'layers '+L().length`, 1500),
    step(`const out=[]; const btnT=(re)=>Array.from(document.querySelectorAll('button')).find(x=>re.test(x.innerText)||re.test(x.title))
Array.from(document.querySelectorAll('.seg button')).find(b=>/Textura/.test(b.innerText)).click(); await W(1500)
const tv=document.querySelector('.texview'); const cv=tv.querySelector('canvas'); out.push('2d view '+!!cv)
const hashC=()=>H(cv.toDataURL())
const r=()=>cv.getBoundingClientRect()
const fit=Math.min(r().width,r().height)/2048*0.96, ox=(r().width-2048*fit)/2, oy=(r().height-2048*fit)/2
const px=(x,y)=>({clientX:r().left+ox+x*fit,clientY:r().top+oy+y*fit})
const ptr=(t,x,y,o={})=>cv.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:1,button:0,...px(x,y),...o}))
const snap=()=>JSON.stringify(L()); const diff=(a,b)=>{const A=JSON.parse(a),B=JSON.parse(b);return B.filter((l,i)=>JSON.stringify(l)!==JSON.stringify(A.find(x=>x.id===l.id))).map(l=>l.id)}
const h0=hashC(); out.push('hash0 '+h0)
// zoom with the wheel, then back with the fit button
tv.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:-300,clientX:r().left+r().width/2,clientY:r().top+r().height/2})); await W(600)
const h1=hashC(); out.push('zoomed changed '+(h1!==h0))
btnT(/Ajustar à janela/).click(); await W(600); out.push('fit back same '+(hashC()===h0))
// hand tool pan (default tool)
btnT(/Mão/).click(); await W(200); ptr('pointerdown',1000,1000); ptr('pointermove',1000,1000,{clientX:r().left+ox+1000*fit+60,clientY:r().top+oy+1000*fit+40}); ptr('pointerup',1000,1000,{clientX:r().left+ox+1000*fit+60,clientY:r().top+oy+1000*fit+40}); await W(500)
out.push('pan changed '+(hashC()!==h0)); btnT(/Ajustar à janela/).click(); await W(500)
// select tool: pick the text layer (texture px 1024,1350) and drag it
btnT(/Selecionar/).click(); await W(300)
const a=snap(); ptr('pointerdown',1024,1350); await W(200)
out.push('picked open row: '+(document.querySelector('.lrow.open')?document.querySelector('.lrow.open').innerText.slice(0,16):'none'))
ptr('pointermove',1024,1350,{clientX:r().left+ox+1024*fit+50,clientY:r().top+oy+1350*fit+30}); await W(200)
ptr('pointerup',1024,1350,{clientX:r().left+ox+1024*fit+50,clientY:r().top+oy+1350*fit+30}); await W(500)
out.push('moved layers '+diff(a,snap()).join(','))
// Escape clears the selection (the box leaves the canvas)
const hSel=hashC(); window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); await W(400); out.push('escape redraw '+(hashC()!==hSel))
// a locked layer can't be picked
const st=window.__kc.getState(); const mv=diff(a,snap())[0]; st.updateKit(st.activeSlot,(k)=>({...k,layers:k.layers.map(l=>l.id===mv?{...l,locked:true}:l)})); await W(500)
const b=snap(); ptr('pointerdown',1024,1350); ptr('pointermove',1024,1350,{clientX:r().left+ox+1024*fit+80,clientY:r().top+oy+1350*fit}); ptr('pointerup',1024,1350,{clientX:r().left+ox+1024*fit+80,clientY:r().top+oy+1350*fit}); await W(500)
out.push('locked '+mv+' moved? '+JSON.stringify(diff(b,snap())))
return out.join(' | ')`),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // view preferences kept between sessions: change them in the View menu, read localStorage, reload the page, check they came back
  prefs: () => [
    step(`${OPEN}
for(const k of ['kc.showStitch','kc.sampleName','kc.showNames','kc.v3.hs','kc.tucked']) localStorage.removeItem(k); return 'reset'`, 1500),
    step(`const out=[]; const popBtn=()=>Array.from(document.querySelectorAll('.stage-bar button')).find(b=>/Vista/.test(b.innerText))
const item=(re)=>Array.from(document.querySelectorAll('[role=menuitem]')).find(x=>re.test(x.innerText))
popBtn().click(); await W(500)
item(/Esconder calções/).click(); await W(300); item(/Camisola por dentro/).click(); await W(300)
const name=document.querySelector('.np-name'); out.push('name input '+!!name)
if(name){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(name,'teste'); name.dispatchEvent(new Event('input',{bubbles:true})); await W(400)}
document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); await W(300)
Array.from(document.querySelectorAll('.seg button')).find(b=>/Textura/.test(b.innerText)).click(); await W(1000); popBtn().click(); await W(500)
item(/Mostrar costuras/).click(); await W(300)
out.push('stored stitch='+localStorage.getItem('kc.showStitch')+' name='+localStorage.getItem('kc.sampleName')+' hideShorts='+localStorage.getItem('kc.v3.hs')+' tucked='+localStorage.getItem('kc.tucked'))
return out.join(' | ')`),
    { wait: 500, js: `(async()=>{setTimeout(()=>location.reload(),200); return 'reloading'})()` },
    step(`${OPEN}
const out=[]; const popBtn=()=>Array.from(document.querySelectorAll('.stage-bar button')).find(b=>/Vista/.test(b.innerText))
const item=(re)=>Array.from(document.querySelectorAll('[role=menuitem]')).find(x=>re.test(x.innerText)); const tick=(re)=>{const i=item(re); return i?!!i.querySelector('.pi-tick svg'):'none'}
popBtn().click(); await W(600)
out.push('name after reload '+(document.querySelector('.np-name')||{}).value+' | hideShorts '+tick(/Esconder calções/)+' tucked '+tick(/Camisola por dentro/))
document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); await W(300)
Array.from(document.querySelectorAll('.seg button')).find(b=>/Textura/.test(b.innerText)).click(); await W(1000); popBtn().click(); await W(500)
out.push('costuras '+tick(/Mostrar costuras/))
for(const k of ['kc.showStitch','kc.sampleName','kc.v3.hs','kc.tucked']) localStorage.removeItem(k)
return out.join(' | ')`, 3000),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // side panel width (drag the handle) and the 3D light menu (light, intensity, environment, background): saved, and back after a reload
  prefs3d: () => [
    step(`${OPEN}\nfor(const k of ['kc.v3.preset','kc.v3.env','kc.v3.bg','kc.light2','kc.sidebar']) localStorage.removeItem(k); return 'reset'`, 1500),
    step(`const out=[]; const css=()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sidebar-w'))
const w0=css(); const h=document.querySelector('.resize-handle'); out.push('handle '+!!h+' width '+w0)
h.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,cancelable:true,clientX:500,clientY:300})); window.dispatchEvent(new MouseEvent('mousemove',{clientX:580,clientY:300})); await W(200); window.dispatchEvent(new MouseEvent('mouseup',{clientX:580,clientY:300})); await W(400)
out.push('dragged +80 -> '+css()+' stored '+localStorage.getItem('kc.sidebar'))
const sun=Array.from(document.querySelectorAll('button')).find(b=>/Luz, ambiente/.test(b.title)); out.push('light button '+!!sun); sun.click(); await W(600)
const selects=Array.from(document.querySelectorAll('.pop-body select, .pop select, select')).filter(s=>s.offsetParent); out.push('selects '+selects.length+' ranges '+document.querySelectorAll('input[type=range]').length)
const setSel=async(s,i)=>{const o=Array.from(s.options)[i]; Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(s,o.value); s.dispatchEvent(new Event('change',{bubbles:true})); await W(300); return o.value}
const vals=[]; for(const s of selects){ vals.push(await setSel(s, Math.min(2,s.options.length-1))) } out.push('set '+vals.join(','))
const rg=Array.from(document.querySelectorAll('input[type=range]')).find(r=>r.offsetParent); if(rg){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(rg,'33'); rg.dispatchEvent(new Event('input',{bubbles:true})); await W(300)}
out.push('stored preset='+localStorage.getItem('kc.v3.preset')+' env='+localStorage.getItem('kc.v3.env')+' bg='+localStorage.getItem('kc.v3.bg')+' light='+localStorage.getItem('kc.light2'))
return out.join(' | ')`),
    { wait: 500, js: `(async()=>{setTimeout(()=>location.reload(),200); return 'reloading'})()` },
    step(`${OPEN}\nconst out=[]; out.push('width after reload '+parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sidebar-w')))
const sun=Array.from(document.querySelectorAll('button')).find(b=>/Luz, ambiente/.test(b.title)); sun.click(); await W(600)
const selects=Array.from(document.querySelectorAll('select')).filter(s=>s.offsetParent); out.push("selects "+selects.map(s=>s.value).join(","))
const rg=Array.from(document.querySelectorAll('input[type=range]')).find(r=>r.offsetParent); out.push('intensity '+(rg&&rg.value))
for(const k of ['kc.v3.preset','kc.v3.env','kc.v3.bg','kc.light2','kc.sidebar']) localStorage.removeItem(k)
return out.join(' | ')`, 3000),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // the stage bar and the panel head: undo / redo / history, export and more menus (opened, nothing saved), slot tabs, add a kit, camera buttons, tab buttons, close
  stage: () => [
    step(`${OPEN}\n${LAYERS}\nreturn 'layers '+L().length`, 1500),
    step(`const out=[]; const bar=()=>document.querySelector('.stage-bar'); const btn=(re,root=document)=>Array.from(root.querySelectorAll('button')).find(b=>re.test(b.title||'')||re.test(b.getAttribute('aria-label')||'')||re.test(b.innerText))
const n0=L().length; out.push('undo disabled before edit '+btn(/Desfazer/,bar()).disabled)
const st=window.__kc.getState(); st.updateKit(st.activeSlot,(k)=>({...k,layers:k.layers.slice(0,-1)})); await W(500)
out.push('layers '+n0+'->'+L().length+' | undo enabled '+!btn(/Desfazer/,bar()).disabled)
btn(/Desfazer/,bar()).click(); await W(500); out.push('after undo '+L().length+' | redo enabled '+!btn(/Refazer/,bar()).disabled)
btn(/Refazer/,bar()).click(); await W(500); out.push('after redo '+L().length)
btn(/Hist/,bar()).click(); await W(400); const items=document.querySelectorAll('.hist-item'); out.push('history items '+items.length+' first '+(items[0]?items[0].innerText.slice(0,24):'-'))
if(items.length>1){items[items.length-1].click(); await W(500)} out.push('after jump '+L().length)
document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); await W(300); out.push('history closed '+!document.querySelector('.hist-pop'))
return out.join(' | ')`),
    step(`const out=[]; const bar=document.querySelector('.stage-bar'); const labels=()=>Array.from(document.querySelectorAll('[role=menuitem]')).map(x=>x.innerText.trim().replace(/\\n/g,' ')+(x.disabled?'(off)':'')).join(' / ')
const pop=(re)=>Array.from(bar.querySelectorAll('button')).find(b=>re.test(b.innerText)||re.test(b.title))
pop(/Exportar/).click(); await W(400); out.push('export: '+labels()); document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); await W(300)
pop(/Mais ações/).click(); await W(400); out.push('more: '+labels()); document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); await W(300)
out.push('save button '+(bar.querySelector('.save-btn').disabled?'disabled':'enabled'))
return out.join(' | ')`),
    step(`const out=[]; const slots=()=>window.__kc.getState().project.kits.map(k=>k.slot).join(','); const act=()=>window.__kc.getState().activeSlot
const tabs=Array.from(document.querySelectorAll('.slot-tab')); out.push('slot tabs '+tabs.length+' active '+act())
const other=tabs.find(t=>!t.classList.contains('active')); if(other){other.click(); await W(600); out.push('switched to '+act())}
const sel=document.querySelector('.slot-add'); const opt=Array.from(sel.options).find(o=>o.value); out.push('add option '+(opt&&opt.value))
if(opt){const before=slots(); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(sel,opt.value); sel.dispatchEvent(new Event('change',{bubbles:true})); await W(800); out.push('kits '+before+' -> '+slots()+' active '+act())}
return out.join(' | ')`),
    step(`const out=[]; const tabs=document.querySelectorAll('.icon-tab'); const names=[]
for(let i=0;i<tabs.length;i++){tabs[i].click(); await W(500); names.push(i+':'+(document.querySelector('.icon-tab.active')||{}).title)} out.push(names.join(' '))
const cams=Array.from(document.querySelectorAll('.cam-buttons .icon-cam')); out.push('cam buttons '+cams.length)
for(const c of cams.slice(0,7)){c.click(); await W(200)}
const more=cams[cams.length-1]; more.click(); await W(400); out.push('extra cam row '+!!document.querySelector('.cam-buttons-2')+' buttons '+document.querySelectorAll('.cam-buttons-2 .icon-cam').length)
const spin=Array.from(document.querySelectorAll('.cam-buttons-2 .icon-cam')).find(b=>/Rodar/.test(b.title)); if(spin){spin.click(); await W(500); out.push('spin on '+spin.classList.contains('active')); spin.click(); await W(300)}
const ref=Array.from(document.querySelectorAll('.view-tools button')).find(b=>/referência/.test(b.title)); if(ref){ref.click(); await W(400); out.push('ref menu '+!!document.querySelector('[role=menu], .pop-menu, .pop-body')); document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); await W(300)}
return out.join(' | ')`),
    step(`const out=[]; const bar=document.querySelector('.stage-bar'); const close=Array.from(bar.querySelectorAll('button')).find(b=>/Fechar|Voltar/.test(b.getAttribute('aria-label')||'')||/Voltar/.test(b.title)); out.push('close button '+!!close)
close.click(); await W(1200); out.push('view '+window.__kc.getState().view)
return out.join(' | ')`),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // saving and the file menus on a copy of the data (the runner sets KC_SAVE_DIR / KC_PICK_FILE, so no dialogs): Guardar, PNG of the texture and of the 3D view,
  // a real .kitlab ZIP written by the app core and read back by the Importar .kitlab… button (parseKitlab -> import dialog -> kit added)
  files: () => [
    step(`${OPEN}\n${LAYERS}\nlocalStorage.setItem('kc.kitlabWarned','1'); return 'layers '+L().length`, 1500),
    step(`const out=[]; const st=window.__kc.getState(); const btn=document.querySelector('.save-btn'); out.push('save enabled '+!btn.disabled)
btn.click(); let toast=null; for(let i=0;i<40&&!toast;i++){ await W(250); toast=window.__kc.getState().toast }
out.push('toast '+(toast&&toast.kind+': '+toast.text)); await W(500)
const s2=window.__kc.getState(); out.push('saved==project '+(s2.savedProject===s2.project)+' | save disabled '+document.querySelector('.save-btn').disabled)
const drafts=await window.kc.listDrafts(); out.push('drafts of teams '+drafts.map(d=>d.teamId).join(','))
return out.join(' | ')`, 500),
    step(`const out=[]; const bar=document.querySelector('.stage-bar'); const exp=()=>Array.from(bar.querySelectorAll('button')).find(b=>/Exportar/.test(b.innerText))
const item=(re)=>Array.from(document.querySelectorAll('[role=menuitem]')).find(x=>re.test(x.innerText))
const toastOf=async()=>{let t=null; for(let i=0;i<60&&!t;i++){await W(250); t=window.__kc.getState().toast} return t?t.kind+': '+t.text.replace(/.*[\\\\/]/,'…/'):'none'}
Array.from(document.querySelectorAll('.seg button')).find(b=>/3D/.test(b.innerText)).click(); await W(2500)
const pick=async(re)=>{for(let i=0;i<8;i++){ if(!document.querySelector('[role=menuitem]')){exp().click(); await W(600)} const it=item(re); if(it&&!it.disabled){it.click(); return true} document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); await W(600)} return false}
out.push('texture item '+await pick(/PNG da textura/)); out.push('texture png -> '+await toastOf()); await W(4500)
out.push('3d item '+await pick(/PNG da vista 3D/)); out.push('3d png -> '+await toastOf()); await W(4500)
out.push('kitlab item '+await pick(/\\.kitlab/)); out.push('kitlab -> '+await toastOf())
return out.join(' | ')`, 500),
    step(`const out=[]; const K=window.__kcKitlab; const st=window.__kc.getState()
document.querySelectorAll('.icon-tab')[0].click(); await W(1000)
const sec=Array.from(document.querySelectorAll('*')).find(x=>x.children.length===0&&/^Partilhar/.test(x.textContent)); out.push('section '+!!sec); if(sec){sec.click(); await W(600)}
const findImp=()=>Array.from(document.querySelectorAll('button')).find(b=>/Importar \\.kitlab/.test(b.innerText))
let imp=findImp(); for(let i=0;i<6&&!imp;i++){ await W(500); imp=findImp(); if(!imp&&i===2&&sec){sec.click()} }
out.push('import button '+!!imp)
const before=st.project.kits.map(k=>k.slot+':'+k.layers.length).join(',')
if(imp){imp.click(); await W(2500)}
const modal=document.querySelector('.modal.kitlab-import'); out.push('modal '+!!modal+' '+(modal?modal.innerText.slice(0,40).replace(/\\n/g,' '):''))
const ok=modal&&Array.from(modal.querySelectorAll('button')).find(x=>x.classList.contains('primary')); if(ok){ok.click(); await W(1500)}
out.push('kits '+before+' -> '+window.__kc.getState().project.kits.map(k=>k.slot+':'+k.layers.length).join(','))
return out.join(' | ')`, 500),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // 2D view handles of a selected layer (resize by the corner, rotate by the round handle) and the eyedropper, with real pointer events on the canvas
  handles2d: () => [
    step(`${OPEN}\n${LAYERS}\nreturn 'layers '+L().length`, 1500),
    step(`const out=[]; const btnT=(re)=>Array.from(document.querySelectorAll('button')).find(x=>re.test(x.title)||re.test(x.innerText))
Array.from(document.querySelectorAll('.seg button')).find(b=>/Textura/.test(b.innerText)).click(); await W(1500)
const tv=document.querySelector('.texview'); const cv=tv.querySelector('canvas'); const r=()=>cv.getBoundingClientRect()
const fit=Math.min(r().width,r().height)/2048*0.96, ox=(r().width-2048*fit)/2, oy=(r().height-2048*fit)/2
const cl=(x,y)=>({clientX:r().left+ox+x*fit,clientY:r().top+oy+y*fit})
const ptr=(t,x,y)=>cv.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:1,button:0,...cl(x,y)}))
const get=(id)=>L().find(l=>l.id===id); const S=window.__kcSelect
// only the text layer stays visible and on top of the others, so the click picks it
const st=window.__kc.getState(); st.updateKit(st.activeSlot,(k)=>({...k,layers:k.layers.filter(l=>l.id==='ttext')})); await W(800)
btnT(/Selecionar/).click(); await W(300)
ptr('pointerdown',1024,1350); ptr('pointerup',1024,1350); await W(500)
out.push('picked '+(document.querySelector('.lrow.open')?document.querySelector('.lrow.open').innerText.slice(0,14):'none'))
const T0=get('ttext'); const b=S.layerBox(T0,()=>undefined); out.push('box '+(b?'ok':'none'))
const o=S.boxOutline(b,'front',T0); out.push('corners '+o.pts.length+' rot '+Math.round(o.rot[0])+','+Math.round(o.rot[1]))
// resize: drag the bottom-right corner outwards
const c=o.pts[2]; const before=JSON.stringify({s:T0.size,sx:T0.sx,sy:T0.sy,w:T0.width})
ptr('pointerdown',c[0],c[1]); cv.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:1,clientX:r().left+ox+c[0]*fit+70,clientY:r().top+oy+c[1]*fit+50})); await W(200)
cv.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1,clientX:r().left+ox+c[0]*fit+70,clientY:r().top+oy+c[1]*fit+50})); await W(600)
const T1=get('ttext'); out.push('resize '+before+' -> '+JSON.stringify({s:T1.size,sx:T1.sx,sy:T1.sy,w:T1.width}))
// rotate: drag the round handle sideways
const b1=S.layerBox(T1,()=>undefined); const o1=S.boxOutline(b1,'front',T1); const rot=o1.rot; const rot0=T1.rotation||0
ptr('pointerdown',rot[0],rot[1]); cv.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:1,clientX:r().left+ox+rot[0]*fit+120,clientY:r().top+oy+rot[1]*fit+10})); await W(200)
cv.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1,clientX:r().left+ox+rot[0]*fit+120,clientY:r().top+oy+rot[1]*fit+10})); await W(600)
out.push('rotate '+rot0+' -> '+(get('ttext').rotation||0))
return out.join(' | ')`, 500),
    step(`const out=[]; const btnT=(re)=>Array.from(document.querySelectorAll('button')).find(x=>re.test(x.title))
const tv=document.querySelector('.texview'); const cv=tv.querySelector('canvas'); const r=cv.getBoundingClientRect()
const fit=Math.min(r.width,r.height)/2048*0.96, ox=(r.width-2048*fit)/2, oy=(r.height-2048*fit)/2
btnT(/Conta-gotas/).click(); await W(300)
for(const [x,y] of [[1024,900],[1024,1500]]){ cv.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerId:1,button:0,clientX:r.left+ox+x*fit,clientY:r.top+oy+y*fit})); cv.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1,clientX:r.left+ox+x*fit,clientY:r.top+oy+y*fit}));
 let t=null; for(let i=0;i<30&&!t;i++){await W(200); t=window.__kc.getState().toast} out.push('picker '+x+','+y+' -> '+(t?t.text.replace(/#[0-9a-f]{6}/i,'#RRGGBB'):'no toast')); await W(4500) }
return out.join(' | ')`, 500),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // the other screens (Equipas, Gerador em massa, Analisador, Biblioteca, Definições): open each, look for its main controls, a few harmless interactions (nothing is generated or exported)
  screens: () => [
    step(`${OPEN}\nwindow.__kc.getState().setView('teams'); await W(1500); return 'start '+window.__kc.getState().view`, 1500),
    step(`const out=[]; const nav=(re)=>Array.from(document.querySelectorAll('nav button')).find(b=>re.test(b.innerText))
const all=Array.from(document.querySelectorAll('button')).find(x=>/^Todas/.test(x.innerText.trim())); out.push('Todas button '+!!all); all&&all.click(); await W(1500)
const cards=()=>document.querySelectorAll('.team-card').length; out.push('teams cards '+cards())
const q=document.querySelector('input.search')||document.querySelector('.search input'); const setV=(el,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,v); el.dispatchEvent(new Event('input',{bubbles:true}))}
setV(q,'benfica'); await W(800); out.push('search benfica -> '+cards()); setV(q,'zzzzqqq'); await W(600); out.push('no match -> '+cards()); setV(q,''); await W(600); out.push('cleared -> '+cards())
const sels=document.querySelectorAll('.filters select, select'); out.push('filter selects '+sels.length)
return out.join(' | ')`),
    step(`const out=[]; const nav=(re)=>Array.from(document.querySelectorAll('nav button')).find(b=>re.test(b.innerText))
for(const [re,name] of [[/Gerador/,'bulk'],[/Analisador/,'analyzer'],[/Biblioteca/,'library'],[/Definições/,'settings'],[/Equipas/,'teams']]){ nav(re).click(); await W(1500)
 const main=document.querySelector('main, .content, #root'); const txt=(main||document.body).innerText
 out.push(name+' view='+window.__kc.getState().view+' text '+txt.length+' buttons '+document.querySelectorAll('main button, .content button').length+' inputs '+document.querySelectorAll('main input, main select, .content input, .content select').length) }
return out.join(' | ')`),
    step(`const out=[]; const nav=(re)=>Array.from(document.querySelectorAll('nav button')).find(b=>re.test(b.innerText))
nav(/Gerador/).click(); await W(1200); const bulk=document.body.innerText; out.push('bulk has generate '+/Gerar/.test(bulk)+' selection note '+/selecion/i.test(bulk))
window.__kc.getState().setBulk([191,192]); await W(800); out.push('after selecting 2 teams: '+(document.body.innerText.match(/\\d+ equipas?[^\\n]*/i)||['-'])[0].slice(0,60))
window.__kc.getState().setBulk([])
nav(/Biblioteca/).click(); await W(1200); const lib=Array.from(document.querySelectorAll('button')).map(b=>b.innerText.trim()).filter(Boolean).slice(0,14); out.push('library buttons '+lib.join(' / '))
nav(/Definições/).click(); await W(1200); const sets=Array.from(document.querySelectorAll('h2, h3, .set-title, .set-head')).map(b=>b.innerText.trim()).filter(Boolean).slice(0,14); out.push('settings sections '+sets.join(' / '))
return out.join(' | ')`),
    step(`const out=[]; const nav=(re)=>Array.from(document.querySelectorAll('nav button')).find(b=>re.test(b.innerText))
nav(/Definições/).click(); await W(1200); const lang=Array.from(document.querySelectorAll('select')).find(s=>Array.from(s.options).some(o=>/English|EN/.test(o.text)))
out.push('language select '+!!lang)
if(lang){const set=(v)=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(lang,v); lang.dispatchEvent(new Event('change',{bubbles:true}))}
 const en=Array.from(lang.options).find(o=>/English/.test(o.text)); set(en.value); await W(1500); out.push('nav in EN: '+Array.from(document.querySelectorAll('nav button')).map(b=>b.innerText).join('/'))
 const pt=Array.from(lang.options).find(o=>/Portugu/.test(o.text)); set(pt.value); await W(1500); out.push('nav back: '+Array.from(document.querySelectorAll('nav button')).map(b=>b.innerText).join('/')) }
return out.join(' | ')`),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // the sock settings of the 3D view have no control in the editor (they are read from localStorage): set them, reload, check the 3D view still loads and draws without errors
  socks3d: () => [
    step(`${OPEN}\nlocalStorage.setItem('kc.v3.sk','0'); localStorage.setItem('kc.v3.ss','50'); localStorage.setItem('kc.v3.sg','40'); localStorage.setItem('kc.v3.sm','20'); return 'set'`, 1500),
    { wait: 500, js: `(async()=>{setTimeout(()=>location.reload(),200); return 'reloading'})()` },
    step(`${OPEN}\nconst out=[]; document.querySelectorAll('.icon-tab')[3].click(); await W(800)
const c=document.querySelector('.viewport canvas'); out.push('3d canvas '+!!c+' '+(c?c.width+'x'+c.height:''))
const bigger=Array.from(document.querySelectorAll('.cam-buttons .icon-cam')).find(b=>/Meias/.test(b.title)); if(bigger){bigger.click(); await W(1500)} out.push('socks camera '+!!bigger)
for(const k of ['kc.v3.sk','kc.v3.ss','kc.v3.sg','kc.v3.sm']) localStorage.removeItem(k)
return out.join(' | ')`, 3000),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // flyouts and side panels: template, pattern/design pickers, collar, shirt model, add-layer menu, saved templates, number sets (search + favourites), fabric
  flyouts: () => [
    step(`${OPEN}\n${LAYERS}\nreturn 'layers '+L().length`, 1500),
    step(`const out=[]; const closeF=async()=>{document.querySelectorAll('.flyout').forEach(f=>{const b=f.querySelector('.flyout-head button'); if(b) b.click()}); await W(250)}
const rep=async(label)=>{await W(900); const f=document.querySelectorAll('.flyout'); out.push(label+' => '+f.length+' fly: '+Array.from(f).map(x=>(x.querySelector('.flyout-head')||{innerText:'?'}).innerText.slice(0,34)+' imgs '+x.querySelectorAll('img').length).join(' ; ')); await closeF()}
const btn=(re)=>Array.from(document.querySelectorAll('button')).find(x=>re.test(x.innerText))
for(const ti of [0,1,2,3]){document.querySelectorAll('.icon-tab')[ti].click(); await W(900)
 let i=0; for(const b of Array.from(document.querySelectorAll('.thumb-btn'))){ b.click(); await rep('tab'+ti+' thumb'+(i++)) }
 const n=document.querySelectorAll('.lrow').length
 for(let r=0;r<n;r++){const rows=document.querySelectorAll('.lrow'); if(!rows[r]) break; rows[r].click(); await W(450); let j=0; for(const b of Array.from(document.querySelectorAll('.lrow-body .thumb-btn'))){ b.click(); await rep('tab'+ti+' row'+r+' thumb'+(j++)) } const op=document.querySelector('.lrow.open'); if(op) op.click(); await W(150)}}
document.querySelectorAll('.icon-tab')[1].click(); await W(800)
for(const t of ['Padrão','Designs']){ const a=btn(/Adicionar/); a&&a.click(); await W(300); const m=btn(new RegExp('^'+t)); out.push('item '+t+': '+(m?'found':'none')); if(m){m.click(); await rep('add '+t)} }
document.querySelectorAll('.icon-tab')[0].click(); await W(800)
const lt=btn(/Carregar template/); if(lt){lt.click(); await rep('userTpl')} else out.push('no userTpl button')
return out.join(' | ')`),
    step(`const st=window.__kc.getState(); st.updateKit(st.activeSlot,(k)=>({...k,numbers:{...k.numbers,mode:'file'}})); await W(800)
document.querySelectorAll('.icon-tab')[6].click(); await W(900); const out=[]
const p=Array.from(document.querySelectorAll('button')).find(x=>/Escolher do jogo/.test(x.innerText)); out.push('pop '+(p?'found':'none'))
if(p){p.click(); await W(400); const m=Array.from(document.querySelectorAll('*')).find(x=>x.children.length===0&&/Números . letras/.test(x.textContent)); out.push('item '+(m?'found':'none'))
 if(m){m.click(); await W(2500); const f=document.querySelector('.flyout'); out.push('fly '+(f?f.querySelector('.flyout-head').innerText.slice(0,50)+' imgs '+f.querySelectorAll('img').length:'none'))
  const q=f&&f.querySelector('.fly-search'); if(q){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(q,'ben'); q.dispatchEvent(new Event('input',{bubbles:true})); await W(600); out.push('after search imgs '+f.querySelectorAll('img').length)}
  const star=f&&Array.from(f.querySelectorAll('button')).find(x=>x.innerText.trim()==='★'); out.push('favbtn '+(star?'found':'none')); if(star){star.click(); await W(400)} }}
return out.join(' | ')`),
    step(`const fab=()=>JSON.stringify(window.__kc.getState().project.kits.find(k=>k.slot===window.__kc.getState().activeSlot).fabrics.map(f=>f.id+':'+f.source+':'+f.visible)); const out=[]
const st=window.__kc.getState(); st.updateKit(st.activeSlot,(k)=>({...k,fabrics:k.fabrics.map((f,i)=>i===1?{...f,visible:true}:f)})); await W(600); out.push('before '+fab())
document.querySelectorAll('.icon-tab')[1].click(); await W(900)
const row=Array.from(document.querySelectorAll('.lrow')).find(r=>/Tecido/.test(r.innerText)); row.click(); await W(700)
const tb=Array.from(document.querySelectorAll('.lrow-body button')).find(b=>/Trocar/.test(b.innerText)); out.push('trocar '+(tb?'found':'none'))
if(tb){tb.click(); await W(1500); const f=document.querySelector('.flyout'); out.push('fly '+(f?f.querySelector('.flyout-head').innerText.slice(0,40)+' imgs '+f.querySelectorAll('img').length:'none'))
 const items=f?Array.from(f.querySelectorAll('img')):[]; const t=items[items.length-1]; if(t){(t.closest('button')||t).click(); await W(800); out.push('after pick '+fab())}
 const c=document.querySelector('.flyout-head button'); c&&c.click(); await W(300)}
return out.join(' | ')`),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ]
}

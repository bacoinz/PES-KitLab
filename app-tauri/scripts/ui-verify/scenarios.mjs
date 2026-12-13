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
  // .kitlab without the file dialogs (the ZIP itself is covered by the Rust tests): several kits in one manifest, read back,
  // the export dialog (kits to tick), and the import dialog (team, kits) that stores a new version of the team without touching the game
  kitlab: () => [
    step(`${OPEN}\n${LAYERS}\nreturn 'layers '+L().length`, 1500),
    step(`const K=window.__kcKitlab; const out=[]; const st=window.__kc.getState(); const p=st.project
const slots=p.kits.map(k=>k.slot); const b=K.buildKitlab(p,slots,'test'); const m=JSON.parse(b.manifest)
out.push('built '+b.fileName+' format '+m.formatVersion+' kits '+m.kits.length+'/'+slots.length+' assets '+b.assets.length)
const raw={kit:m,assets:Object.fromEntries(b.assets.map(a=>[a.id,{name:a.id,dataUrl:a.dataUrl,w:1,h:1}]))}
const aid=Object.keys(p.assets)[0]; const k0=JSON.parse(JSON.stringify(p.kits[0])); k0.logos.brand.assetId=aid; k0.logos.sponsors=[{...k0.logos.brand}]; k0.logos.sleeveBadges=[{...k0.logos.brand,brand:true},{...k0.logos.brand}]
const tm=JSON.parse(K.buildKitlabFrom(K.teamSource({...p,kits:[k0]}),[k0.slot],'test',true).manifest); out.push('template badges '+tm.kits[0].kit.logos.sleeveBadges.length); out.push('template crest '+tm.kits.some(k=>k.contains.crest||k.kit.logos.crest.assetId)+' sponsors '+tm.kits.reduce((n,k)=>n+k.contains.sponsors,0)+' brand '+tm.kits.filter(k=>k.contains.brand).length)
const f=K.checkKitlab(raw); out.push('parsed kits '+f.kits.map(k=>k.slot).join(',')+' missing '+f.missingAssets)
const v1=K.checkKitlab({kit:{format:'kitlab',formatVersion:1,kit:m.kits[0].kit},assets:raw.assets}); out.push('format 1 kits '+v1.kits.length)
let newer='no error'; try{K.checkKitlab({kit:{...m,formatVersion:99},assets:{}})}catch(e){newer=e.message.slice(0,30)} out.push('newer: '+newer)
const ap=K.applyKitlab(p,f,[{kit:0,slot:'p5'}],{crest:true,brand:true,sponsors:false}); out.push('apply p5 '+ap.kits.map(k=>k.slot).join(','))
K.useKitlabUi.setState({exp:{source:K.teamSource(p),keys:[st.activeSlot]}}); await W(1500)
const em=document.querySelector('.modal.kitlab-import'); out.push('export dialog '+!!em+' kits '+(em?em.querySelectorAll('.kitlab-kit').length:0)+' ticked '+(em?em.querySelectorAll('.kitlab-kit input:checked').length:0))
K.useKitlabUi.setState({exp:null}); await W(300)
window.__kitlabFile=f; return out.join(' | ')`),
    step(`const K=window.__kcKitlab; const out=[]; const st=window.__kc.getState(); const id=st.project.teamId
const before=(await window.kc.listSnapshots(id)).length
K.useKitlabUi.setState({imp:{file:window.__kitlabFile,teamId:id}}); await W(1500)
const modal=document.querySelector('.modal.kitlab-import'); out.push('import dialog '+!!modal+' kits '+(modal?modal.querySelectorAll('.kitlab-kit').length:0)+' team '+(modal&&modal.querySelector('.kitlab-team select').value))
const imp=modal&&Array.from(modal.querySelectorAll('button')).find(x=>x.classList.contains('primary')); out.push('import enabled '+(imp&&!imp.disabled))
if(imp){imp.click(); for(let i=0;i<120&&!document.querySelector('.snap-grid');i++) await W(500)}
const snaps=await window.kc.listSnapshots(id); out.push('versions '+before+' -> '+snaps.length+' newest '+(snaps[1]&&snaps[1].name)+' active '+(snaps[1]&&!!snaps[1].active))
out.push('versions dialog '+!!document.querySelector('.snap-grid')+' | toast '+(window.__kc.getState().toast||{}).text)
const pj=JSON.parse(await window.kc.loadSnapshotProject(id,snaps[1].id)); out.push('version kits '+pj.kits.map(k=>k.slot).join(','))
await window.kc.deleteSnapshot(id,snaps[1].id); K.useKitlabUi.setState({imp:null})
return out.join(' | ')`, 500),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // Kits → Templates: rows by brand (a template tagged "adidas" gets its row and sidebar entry), .kitlab of a brand's templates
  // read back and imported as templates, and Criar novo template (brand logo on the new kit in the editor)
  // editor Geral tab: fixed sections, the Origem menu, the "Copiar de outro kit da app" and "Guardar como template" pop-ups (shots only, nothing saved)
  origin: ({ out }) => [
    step(`${OPEN}\ndocument.querySelectorAll('.icon-tab')[0].click(); await W(1200); const t=document.querySelector('.side-panel, .panel')||document.body; return 'sections '+Array.from(document.querySelectorAll('.section.fixed .section-title')).map(x=>x.innerText).join(' / ')`, 1000),
    { wait: 300, shot: `${out}/shots/origin-tab.png` },
    step(`const b=Array.from(document.querySelectorAll('.section button')).find(x=>/^(Criado na app|Kit do jogo|Importar ficheiro externo)/.test(x.innerText.trim())); b.click(); await W(500); return 'menu '+Array.from(document.querySelectorAll('[role=menuitem]')).map(x=>x.innerText.trim()).join(' / ')`, 300),
    { wait: 300, shot: `${out}/shots/origin-menu.png` },
    step(`Array.from(document.querySelectorAll('[role=menuitem]')).find(x=>/Copiar de outro kit da app/.test(x.innerText)).click(); await W(600)
const inp=document.querySelector('.origin-modal input.search'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(inp,'Porto'); inp.dispatchEvent(new Event('input',{bubbles:true})); await W(400)
const row=document.querySelector('.origin-modal .copy-kit-row'); row&&row.click(); await until(()=>document.querySelectorAll('.origin-modal .origin-pick img').length>1,20000); return 'picks '+document.querySelectorAll('.origin-modal .origin-pick').length`, 500),
    { wait: 300, shot: `${out}/shots/origin-copyapp.png` },
    step(`document.querySelector('.origin-modal .modal-head .btn').click(); await W(300); Array.from(document.querySelectorAll('.section button')).find(x=>/Guardar como template/.test(x.innerText)).click(); await W(600); const m=document.querySelector('.origin-modal'); return 'save modal '+!!m+' brand '+(m&&m.querySelector('select').value)`, 300),
    { wait: 300, shot: `${out}/shots/origin-save.png` },
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  templates: ({ root, out }) => [
    step(`${OPEN}\nawait window.kc.saveSettings({logoFolders:[${JSON.stringify(root + '/dist-portable/KitCreatorData/library').replace(/`/g, '')}]}); await window.__kc.getState().refreshLibrary()
return 'open '+window.__kc.getState().project.teamName+' brands '+window.__kc.getState().library.filter(l=>/[\\\\/]brands[\\\\/]/i.test(l.path)).length`, 1500),
    step(`const out=[]; const st=window.__kc.getState(); const kit={...st.project.kits[0],slot:'p1'}; const used=new Set(); const id='uitest'+Date.now()
await window.kc.saveUserTemplate(id,JSON.stringify({id,name:'UI teste',date:new Date().toISOString(),kit,assets:st.project.assets,brand:'adidas'})); window.__tplId=id
window.__kc.setState({view:'teams',teamsFilter:{...st.teamsFilter,recent:false,tpl:''}}); await W(2500)
out.push('rows '+document.querySelectorAll('.tpl-row').length+' preset row '+!!document.querySelector('.tpl-row[data-row="~preset"]'))
const row=document.querySelector('.tpl-row[data-row="adidas"]'); out.push('adidas row '+!!row+' cards '+(row?row.querySelectorAll('.tpl-card').length:0)+' logo '+!!(row&&row.querySelector('.tpl-row-logo img')))
out.push('sidebar '+Array.from(document.querySelectorAll('.leagues .league')).map(b=>b.innerText.replace(/\\n/g,' ')).filter(t=>/template|Predef|Adidas/i.test(t)).join(' / '))
await W(3000); out.push('3d thumb '+!!(row&&row.querySelector('.tpl-img img')))
return out.join(' | ')`),
    { wait: 500, shot: `${out}/shots/templates.png` },
    step(`const out=[]; const K=window.__kcKitlab; localStorage.setItem('kc.kitlabWarned','1')
const row=document.querySelector('.tpl-row[data-row="adidas"]'); const ex=Array.from(row.querySelectorAll('button')).find(b=>/Exportar/.test(b.innerText)); ex.click(); await W(1500)
const m=document.querySelector('.modal.kitlab-import'); out.push('export dialog kits '+(m?m.querySelectorAll('.kitlab-kit').length:0))
window.__kc.setState({toast:null}); Array.from(m.querySelectorAll('button')).find(x=>x.classList.contains('primary')).click()
let t=null; for(let i=0;i<40&&!t;i++){await W(250); t=window.__kc.getState().toast} out.push('toast '+(t&&t.kind))
const path=t.text.replace(/^.*?: /,''); const f=K.checkKitlab(await window.kc.readKitlab(path)); out.push('file kind '+f.kind+' kits '+f.kits.map(k=>k.name+'/'+k.brand).join(','))
const before=(await window.kc.listUserTemplates()).length; await K.importKitlabTemplates(f,[0]); const all=(await window.kc.listUserTemplates()).map(j=>JSON.parse(j)); out.push('templates '+before+' -> '+all.length)
for(const x of all) if(x.name==='UI teste'&&x.id!==window.__tplId) await window.kc.deleteUserTemplate(x.id)
return out.join(' | ')`, 500),
    step(`const out=[]; const tb=Array.from(document.querySelectorAll('.tpl-page .toolbar button')).find(b=>/Criar novo template/.test(b.innerText)); tb.click(); await W(800)
const m=document.querySelector('.modal'); const sel=m&&m.querySelectorAll('select')[0]; out.push('new dialog '+!!m)
if(sel){ sel.value='adidas'; sel.dispatchEvent(new Event('change',{bubbles:true})); await W(200) }
const inp=m.querySelector('input[autofocus],.set-grid > input'); Array.from(m.querySelectorAll('button')).find(x=>x.classList.contains('primary')).click(); await W(1000)
const ok=Array.from(document.querySelectorAll('.dialog button,.modal button')).find(b=>/Continuar sem guardar/.test(b.innerText)); out.push('unsaved asked '+!!ok); if(ok) ok.click(); await W(3500)
const st=window.__kc.getState(); const k=st.project&&st.project.kits[0]; out.push('view '+st.view+' project '+(st.project&&st.project.teamName)+' brand logo '+!!(k&&k.logos.brand.assetId&&st.project.assets[k.logos.brand.assetId]))
const t=st.editingTemplate; out.push('template brand '+(t&&t.brand)); if(t) await window.kc.deleteUserTemplate(t.id); await window.kc.deleteUserTemplate(window.__tplId)
return out.join(' | ')`, 500),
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
out.push('kitlab item '+await pick(/\\.kitlab/)); await W(1200)
const ex=document.querySelector('.modal.kitlab-import'); const go=ex&&Array.from(ex.querySelectorAll('button')).find(x=>x.classList.contains('primary')); out.push('export dialog '+!!ex)
window.__kc.setState({toast:null}); if(go) go.click(); out.push('kitlab -> '+await toastOf()); window.__kitlabPath=((window.__kc.getState().toast||{}).text||'').replace(/^.*?: /,'')
return out.join(' | ')`, 500),
    step(`const out=[]; const K=window.__kcKitlab; const st=window.__kc.getState()
document.querySelectorAll('.icon-tab')[0].click(); await W(1000)
// Geral → Origem → Importar ficheiro externo… with the .kitlab (one kit: it replaces the open kit)
const org=Array.from(document.querySelectorAll('.section button')).find(b=>/^(Criado na app|Kit do jogo|Importar ficheiro externo)/.test(b.innerText.trim())); out.push('origin '+(org&&org.innerText.trim())); if(org){org.click(); await W(500)}
const it=Array.from(document.querySelectorAll('[role=menuitem]')).find(x=>/Importar ficheiro externo/.test(x.innerText)); out.push('menu item '+!!it); if(it){it.click(); await W(800)}
const om=document.querySelector('.origin-modal'); out.push('modal '+!!om); window.__kc.setState({toast:null})
const ch=om&&Array.from(om.querySelectorAll('button')).find(b=>/Escolher ficheiro/.test(b.innerText)); if(ch){ch.click(); for(let i=0;i<20&&document.querySelector('.origin-modal');i++) await W(250)}
out.push('modal closed '+!document.querySelector('.origin-modal')+' toast '+((window.__kc.getState().toast||{}).text||'none'))
// the top bar button: kits into a new version of the team
const before=(await window.kc.listSnapshots(st.project.teamId)).length
const top0=Array.from(document.querySelectorAll('.topbar button')).find(b=>/Importar \\.kitlab/.test(b.innerText)); if(top0){top0.click(); await W(2500)}
const modal=document.querySelector('.modal.kitlab-import:not(.origin-modal)'); out.push('version modal '+!!modal)
const ok=modal&&Array.from(modal.querySelectorAll('button')).find(x=>x.classList.contains('primary')); if(ok){ok.click(); for(let i=0;i<120&&!document.querySelector('.snap-grid');i++) await W(500)}
out.push('versions '+before+' -> '+(await window.kc.listSnapshots(st.project.teamId)).length+' | dialog '+!!document.querySelector('.snap-grid'))
window.__kcKitlab.useKitlabUi.setState({imp:null}); await W(500)
// the top bar button (file from KC_PICK_FILE): the team comes from the file's team name
const top=Array.from(document.querySelectorAll('.topbar button')).find(b=>/Importar \\.kitlab/.test(b.innerText)); out.push('top button '+!!top); if(top){top.click(); await W(2000)}
let m2=document.querySelector('.modal.kitlab-import:not(.origin-modal)'); const ts=m2&&m2.querySelector('.kitlab-team select'); out.push('top dialog '+!!m2+' team '+(ts&&ts.value)+' origin modal open '+!!document.querySelector('.origin-modal')); window.__kcKitlab.useKitlabUi.setState({imp:null}); await W(500)
// a .kitlab dropped on the window
const bytes=await window.kc.readFile(window.__kitlabPath); const dt=new DataTransfer(); dt.items.add(new File([bytes],'x.kitlab'))
document.querySelector('.topbar').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:dt})); await W(2000)
m2=document.querySelector('.modal.kitlab-import'); out.push('drop dialog '+!!m2+' kits '+(m2?m2.querySelectorAll('.kitlab-kit').length:0)); window.__kcKitlab.useKitlabUi.setState({imp:null})
return out.join(' | ')`, 500),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // 2D view handles of a selected layer (resize by the corner, rotate by the round handle) and the eyedropper, with real pointer events on the canvas
  // texture view: tools in the top bar, per-tab selection, Shift lock, names on the texture, ruler guides, camera keys
  texguides: () => [
    step(`${OPEN}\n${LAYERS}\nreturn 'layers '+L().length`, 1500),
    step(`const out=[]; window.__out=out; const key=(k)=>window.dispatchEvent(new KeyboardEvent('keydown',{key:k,code:'Digit'+k,bubbles:true}))
key('6'); await W(600); out.push('cam key 6: '+document.querySelector('.cam-buttons .icon-cam.active')?.title)
Array.from(document.querySelectorAll('.seg button')).find(b=>/Textura/.test(b.innerText)).click(); await W(1500)
out.push('tools in bar '+!!document.querySelector('.stage-bar .tex-tools')+' buttons '+Array.from(document.querySelectorAll('.tex-tools button')).map(b=>b.dataset.tool||b.title.slice(0,8)).join(','))
Array.from(document.querySelectorAll('.icon-tab')).find(x=>/Logos/.test(x.title)).click(); await W(1500)
const cv=document.querySelector('.texview canvas'); const r=()=>cv.getBoundingClientRect()
const fit=()=>Math.min(r().width,r().height)/2048*0.96, ox=()=>(r().width-2048*fit())/2, oy=()=>(r().height-2048*fit())/2
const at=(x,y)=>({clientX:r().left+ox()+x*fit(),clientY:r().top+oy()+y*fit()})
const ptr=(t,p,more)=>cv.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:1,button:0,...p,...more}))
const kit=()=>window.__kc.getState().project.kits.find(k=>k.slot===window.__kc.getState().activeSlot)
document.querySelector('.tex-tools [data-tool=select]').click(); await W(400)
const layers0=JSON.stringify(kit().layers), c0=kit().logos.crest
ptr('pointerdown',at(1151,1126)); await W(100); ptr('pointermove',at(1171,1186),{shiftKey:true}); await W(300); ptr('pointerup',at(1171,1186)); await W(600)
const c1=kit().logos.crest
out.push('crest '+c0.dx+','+c0.dy+' -> '+c1.dx+','+c1.dy+' layers same '+(layers0===JSON.stringify(kit().layers)))
Array.from(document.querySelectorAll('.icon-tab')).find(x=>/Números/.test(x.title)).click(); await W(1500)
const n0=kit().config.BackNumberY??'def'
ptr('pointerdown',at(1024,700)); ptr('pointerup',at(1024,700))
const cfg=(k,d)=>Number(kit().config[k]??d)
const y=cfg('BackNumberY',17), h=108+cfg('BackNumberSize',17)*9.33, cy=960-(455-y*13.35+h/2)
await W(300); ptr('pointerdown',at(1024,cy)); await W(100); ptr('pointermove',at(1024,cy+80)); await W(300); ptr('pointerup',at(1024,cy+80)); await W(600)
out.push('BackNumberY '+n0+' -> '+kit().config.BackNumberY)
// ruler: View menu, then drag a horizontal guide out of the top ruler
Array.from(document.querySelectorAll('.stage-bar button')).find(b=>/Vista/.test(b.innerText)).click(); await W(400)
Array.from(document.querySelectorAll('button')).find(b=>/Régua/.test(b.innerText)).click(); await W(400)
document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); await W(300)
const top={clientX:r().left+300,clientY:r().top+8}
ptr('pointerdown',top); await W(100); ptr('pointermove',at(1024,1300)); await W(200); ptr('pointerup',at(1024,1300)); await W(500)
const left={clientX:r().left+8,clientY:r().top+300}
ptr('pointerdown',left); await W(100); ptr('pointermove',at(900,1300)); await W(200); ptr('pointerup',at(900,1300)); await W(500)
out.push('guides '+localStorage.getItem('kc.guides').replace(/"id":"[^"]+",/g,''))
const L2=window.__kcSelect.lockAngle(0,0,100,10,45), L3=window.__kcSelect.lockAngle(0,0,60,50,45)
out.push('lock '+L2.map(Math.round)+' / '+L3.map(Math.round))
const G=window.__kcGuides, glist=()=>G.useGuides.getState().list, desc=()=>glist().map(g=>g.axis+g.pos+':'+g.label+':'+(g.parts||'all')).join(' ')
cv.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2,...at(500,1300)})); await W(400)
const pop=document.querySelector('.guide-pop'); out.push('popup '+!!pop+' boxes '+pop?.querySelectorAll('input[type=checkbox]').length)
pop.querySelectorAll('input[type=checkbox]')[0].click(); await W(500); out.push('no shirt: '+desc()+' segs '+JSON.stringify(G.guideLines(glist()[0])[0].segs.map(x=>x.map(Math.round))))
const show=(g)=>JSON.stringify(G.guideLines({id:'x',label:'',...g}).map(l=>[Math.round(l.pos),l.segs.map(x=>x.map(Math.round))]))
for(const g of [{axis:'v',pos:200,parts:['socks']},{axis:'v',pos:100,parts:['shorts']},{axis:'v',pos:578,parts:['sleeves']},{axis:'h',pos:900,parts:['sleeves']},{axis:'v',pos:200,parts:['sleeves']},{axis:'h',pos:1300,parts:['shirt']},{axis:'v',pos:704,parts:['shirt']},{axis:'v',pos:1343,parts:['shirt']},{axis:'v',pos:200}]) out.push(g.axis+g.pos+' '+(g.parts||'all')+' => '+show(g))
const ctl=(k)=>window.dispatchEvent(new KeyboardEvent('keydown',{key:k,code:'Key'+k.toUpperCase(),ctrlKey:true,bubbles:true}))
document.activeElement.blur(); ctl('z'); await W(500); out.push('undo: '+desc()); ctl('z'); await W(500); out.push('undo 2: '+desc()); ctl('y'); await W(300); ctl('y'); await W(500); out.push('redo: '+desc())
Array.from(document.querySelectorAll('.stage-bar button')).find(b=>b.title.startsWith('Histórico')).click(); await W(400)
out.push('history '+Array.from(document.querySelectorAll('.hist-item span:first-child')).slice(0,4).map(x=>x.textContent).join(', ')); document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))
out.push('bar rows '+new Set(Array.from(document.querySelector('.stage-bar').children).map(c=>Math.round((c.getBoundingClientRect().top+c.getBoundingClientRect().height/2)/20))).size+' height '+document.querySelector('.stage-bar').offsetHeight+' width '+document.querySelector('.stage-bar').offsetWidth)
return out.join(' | ')`, 500),
    step(`Array.from(document.querySelectorAll('.stage-bar button')).find(b=>/Vista/.test(b.innerText)).click(); await W(600); return 'menu'`, 300),
    step(`document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); await W(300)
Array.from(document.querySelectorAll('.seg button')).find(b=>b.innerText.trim()==='3D').click(); await W(500)
window.dispatchEvent(new KeyboardEvent('keydown',{key:'2',code:'Digit2',bubbles:true})); await W(3000)
let out3; const btn=(re)=>Array.from(document.querySelectorAll('button')).find(b=>re.test(b.innerText))
Array.from(document.querySelectorAll('.stage-bar button')).find(b=>/Exportar/.test(b.innerText)).click(); await W(800); out3=btn(/PNG da vista/); if(!out3) return 'no item: '+Array.from(document.querySelectorAll('button')).slice(-8).map(b=>b.innerText).join(';'); out3.click(); await W(3000)
return 'toast '+window.__kc.getState().toast?.text+' | trace '+(window.__out||['none']).join(' | ')+' | errors '+JSON.stringify(window.__errs)`, 500),
    { wait: 300, quit: true }
  ],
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
for(const [re,name] of [[/Gerador/,'bulk'],[/Analisador/,'analyzer'],[/Biblioteca/,'library'],[/Definições/,'settings'],[/^Kits$/,'teams']]){ nav(re).click(); await W(1500)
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
  // game export on the real game folder, undone at once: Guardar (draft), "Importar para o jogo" writes the team into the game, the map and the versions list show it,
  // "Versões…" > Original (jogo) puts the original back; then "Exportar para o Sider" into a folder (KC_PICK_FOLDER). The runner backs the game files up before and puts them back if anything differs after.
  export: () => [
    step(`${OPEN}\nlocalStorage.setItem('kc.kitlabWarned','1'); const b=document.querySelector('.save-btn'); b.click(); const t=await until(()=>window.__kc.getState().toast,30000); await W(1500); return 'saved: '+(t&&t.text)`, 1500),
    step(`const out=[]; window.__kc.getState().setView('teams'); await W(1500)
const all=await until(()=>Array.from(document.querySelectorAll('button')).find(x=>/^Todas/.test(x.innerText.trim()))); all.click(); await W(1500)
const q=document.querySelector('input.search'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(q,'SL Benfica'); q.dispatchEvent(new Event('input',{bubbles:true})); await W(1200)
const card=Array.from(document.querySelectorAll('.team-card')).find(c=>/SL Benfica/.test(c.innerText)&&!/CB|B$/.test(c.querySelector('b,.team-name')?c.querySelector('b,.team-name').innerText:'')); out.push('card '+!!card)
const imp=await until(()=>Array.from(card.querySelectorAll('button')).find(b=>/Importar para o jogo/.test(b.innerText))); out.push('import button '+!!imp)
const before=(await window.kc.listMapLines()).filter(m=>m.id===191); out.push('map before '+JSON.stringify(before.map(m=>m.ours)))
imp.click(); const t=await until(()=>{const s=window.__kc.getState(); return !s.progress&&s.toast&&/exportada|rro/.test(s.toast.text)?s.toast:null},120000); out.push('export toast '+(t&&t.kind+': '+t.text))
const after=(await window.kc.listMapLines()).filter(m=>m.id===191); out.push('map after '+JSON.stringify(after.map(m=>m.ours)))
const snaps=await window.kc.listSnapshots(191); out.push('versions '+snaps.map(s=>s.name+(s.active?'*':'')).join(' / '))
return out.join(' | ')`, 500),
    step(`const out=[]; const card=Array.from(document.querySelectorAll('.team-card')).find(c=>/SL Benfica/.test(c.innerText))
const more=Array.from(card.querySelectorAll('button')).find(b=>/Mais ações/.test(b.title||'')); more.click(); await W(500)
const ver=Array.from(document.querySelectorAll('[role=menuitem]')).find(x=>/Versões/.test(x.innerText)); out.push('versions item '+!!ver); ver.click(); await W(1200)
const rows=Array.from(document.querySelectorAll('.modal *')).filter(x=>x.children.length===0&&/Original \\(jogo\\)/.test(x.textContent)); out.push('original row '+rows.length)
const row=rows[0]&&rows[0].closest('.snap-row, .set-row, li, div[class*=snap], div'); let act=null; let n=rows[0]; for(let i=0;i<6&&n&&!act;i++){n=n.parentElement; act=n&&Array.from(n.querySelectorAll('button')).find(b=>/Ativar|Usar|Repor/.test(b.innerText))} out.push('activate button '+(act?act.innerText:'none'))
if(act){act.click(); await until(()=>false,3000)}
const snaps=await window.kc.listSnapshots(191); out.push('versions after '+snaps.map(s=>s.name+(s.active?'*':'')).join(' / '))
const map=(await window.kc.listMapLines()).filter(m=>m.id===191); out.push('map after restore '+JSON.stringify(map.map(m=>m.ours)))
const close=document.querySelector('.modal [aria-label=Fechar]'); close&&close.click()
return out.join(' | ')`, 500),
    step(`const out=[]; const card=Array.from(document.querySelectorAll('.team-card')).find(c=>/SL Benfica/.test(c.innerText))
const more=Array.from(card.querySelectorAll('button')).find(b=>/Mais ações/.test(b.title||'')); more.click(); await W(500)
const it=Array.from(document.querySelectorAll('[role=menuitem]')).find(x=>/Exportar para o Sider/.test(x.innerText)); out.push('sider item '+!!it); it.click()
const t=await until(()=>{const s=window.__kc.getState(); return !s.progress&&s.toast?s.toast:null},60000); out.push('sider toast '+(t&&t.kind+': '+t.text.replace(/[A-Z]:[^ ]*/g,'<path>')))
return out.join(' | ')`, 500),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // the lasso tool on the 2D texture: a shot with the message and a selection drawn
  cleanTool: (ctx) => [
    step(`${OPEN}
return 'open ok'`, 1000),
    step(`const st=window.__kc.getState(); st.setView('teams'); await W(600); const t=st.teams.find(x=>/Juventus/.test(x.name)&&x.slots.length); await st.openTeam(t,{fromGame:true}); await W(2500)
Array.from(document.querySelectorAll('.icon-tab')).find(x=>/Logos/.test(x.title)).click(); await W(500); Array.from(document.querySelectorAll('button')).find(b=>/Selecionar na textura/.test(b.innerText)).click(); await W(1200)
const cv=document.querySelector('.texview canvas'); const r=cv.getBoundingClientRect(); const ev=(t,x,y)=>cv.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:r.left+x,clientY:r.top+y,pointerId:1,button:0}))
const cx=r.width*0.5, cy=r.height*0.62; ev('pointerdown',cx-60,cy-40); for(let a=0;a<=24;a++){const t=a/24*Math.PI*2; ev('pointermove',cx+Math.cos(t)*70-Math.sin(t)*10,cy+Math.sin(t)*45)} ev('pointerup',cx-60,cy-40); await W(500)
return 'rows '+document.querySelectorAll('.clean-row').length+' pts '+JSON.stringify(((window.__kc.getState().project.kits[0].base.cleanRects||[])[0]||{}).pts||[]).length`, 500),
    { wait: 500, shot: `${ctx.out}/shots/clean-tool.png` },
    { quit: true }
  ],
  // content-aware fill of "remover do kit importado": a striped game kit with the chest and crest areas erased; time and a shot of the 2D texture
  cleanFill: (ctx) => [
    step(`${OPEN}
return 'open ok'`, 1000),
    step(`const st=window.__kc.getState(); st.setView('teams'); await W(600); const t=st.teams.find(x=>/Juventus/.test(x.name)&&x.slots.length)||st.teams.find(x=>x.slots.length&&x.id<990000); await st.openTeam(t,{fromGame:true}); await W(2500)
const rs=[[870,1060,1200,1450]].map((r,i)=>({id:'t'+i,name:'S'+i,x0:r[0],y0:r[1],x1:r[2],y1:r[3],on:true}))
const t0=performance.now(); window.__kc.getState().setProject(p=>({...p,kits:p.kits.map((k,i)=>i===0?{...k,base:{...k.base,cleanRects:rs}}:k)})); await W(100)
return t.name+' set'`, 500),
    step(`Array.from(document.querySelectorAll('.icon-tab')).find(x=>/Logos/.test(x.title)).click(); await W(500); Array.from(document.querySelectorAll('button')).find(b=>/Selecionar na textura/.test(b.innerText)).click(); await W(800); Array.from(document.querySelectorAll('.clean-banner button')).find(b=>/Concluir/.test(b.innerText)).click(); await W(4000); Array.from(document.querySelectorAll('button')).find(b=>b.innerText.trim()==='Textura').click(); await W(1500); return 'in 2d'`, 500),
    { wait: 300, shot: `${ctx.out}/shots/cleanfill.png` },
    { quit: true }
  ],
  // referee sets list the game's own kits: the cards of an international category show kit thumbnails
  refThumbs: () => [
    step(`${OPEN}
return 'open ok'`, 1000),
    step(`window.__kc.getState().setView('teams'); await W(800); const side=await until(()=>document.querySelector('aside.leagues')); Array.from(side.querySelectorAll('button')).find(x=>/Kits de árbitro/.test(x.innerText)).click(); await W(800)
const heads=Array.from(document.querySelectorAll('.ref-group-head')); const closed=heads.every(b=>b.getAttribute('aria-expanded')==='false'); heads.find(b=>/seleções/.test(b.innerText)).click(); await W(4000)
return 'groups '+heads.length+' all closed '+closed+' | thumbs '+document.querySelectorAll('.team-card .kit-thumb').length+' with image '+document.querySelectorAll('.team-card .kit-thumb img').length`, 500),
    step(`const t=window.__kc.getState().teams.find(x=>x.id===990001); await window.__kc.getState().openTeam(t,{fromGame:true}); await W(2500); const k=window.__kc.getState().project.kits[0]; return 'WC collar '+k.config.Collar+' / '+k.config.WinterCollar+' base '+k.base.kind`, 500),
    step(`const tabs=Array.from(document.querySelectorAll('.icon-tab')); tabs.find(x=>/Logos/.test(x.title)).click(); await W(600)
const out=[]; const btn=Array.from(document.querySelectorAll('button')).find(b=>/Selecionar na textura/.test(b.innerText)); out.push('button '+!!btn); btn.click(); await W(1200)
out.push('banner '+!!document.querySelector('.clean-banner')+' texview '+!!document.querySelector('.texview'))
const cv=document.querySelector('.texview canvas'); const r=cv.getBoundingClientRect(); const ev=(t,x,y)=>cv.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:r.left+x,clientY:r.top+y,pointerId:1,button:0}))
const x0=r.width*0.40, y0=r.height*0.45; ev('pointerdown',x0,y0); ev('pointermove',x0+60,y0+40); ev('pointermove',x0+120,y0+80); ev('pointerup',x0+120,y0+80); await W(500)
ev('pointerdown',x0-100,y0); ev('pointermove',x0-60,y0); ev('pointermove',x0-60,y0+50); ev('pointerup',x0-60,y0+50); await W(500)
out.push('rows '+document.querySelectorAll('.clean-row').length+' kit '+JSON.stringify((window.__kc.getState().project.kits[0].base.cleanRects||[]).map(q=>q.name+':'+q.x0+','+q.y0+','+q.x1+','+q.y1)))
document.querySelector('.clean-row input').click(); await W(300); out.push('first on '+window.__kc.getState().project.kits[0].base.cleanRects[0].on)
Array.from(document.querySelectorAll('.clean-banner button')).find(b=>/Concluir/.test(b.innerText)).click(); await W(300); out.push('banner after '+!!document.querySelector('.clean-banner'))
return out.join(' | ')`, 500),
    { quit: true }
  ],
  // referee kit sets (listed as teams 990001-990008): open one, pick a competition for its first kit, save, "Importar para o jogo" writes content\referee and
  // map_competitions.txt, then restore the original. The runner backs the game files up before and checks they are identical after.
  referee: () => [
    step(`${OPEN}\nreturn 'open ok'`, 1000),
    step(`const out=[]; const st=window.__kc.getState(); await st.refreshTeams(); const t=window.__kc.getState().teams.find(x=>x.id===990001); out.push('referee team '+(t&&t.name)+' slots '+(t&&t.slots.map(s=>s.slot).join(',')))
await window.__kc.getState().openTeam(t,{fromGame:false}); await W(2500)
const p=window.__kc.getState().project; out.push('kits '+p.kits.map(k=>k.slot).join(',')+' shirt '+p.kits[0].colors.shirt)
const groups=await window.kc.listCompGroups(); out.push('groups '+groups.length+' UCL '+JSON.stringify((groups.find(g=>g.name==='UCL')||{}).ids))
window.__kc.getState().setProject(pp=>({...pp,kits:pp.kits.map((k,i)=>i===0?{...k,competition:'UCL'}:k)})); await W(500)
return out.join(' | ')`, 500),
    step(`document.querySelectorAll('.icon-tab')[0].click(); await W(800); let b=await until(()=>Array.from(document.querySelectorAll('.section button')).find(x=>/^(Criado na app|Kit do jogo|Importar ficheiro externo)/.test(x.innerText.trim())),8000); if(!b) return 'NO BUTTON'; window.__kc.setState({toast:null}); b.click(); await W(400)
const it=Array.from(document.querySelectorAll('[role=menuitem]')).find(x=>/Copiar de outro kit da app/.test(x.innerText)); if(!it) return 'NO ITEM'; it.click(); await W(600)
const inp=document.querySelector('.origin-modal input.search'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(inp,'Mundo'); inp.dispatchEvent(new Event('input',{bubbles:true})); await W(400)
const row=Array.from(document.querySelectorAll('.origin-modal .copy-kit-row')).find(x=>/Campeonato do Mundo/.test(x.innerText)); if(!row) return 'NO TEAM ROW'; row.click()
const slot=await until(()=>Array.from(document.querySelectorAll('.origin-modal .origin-pick')).find(x=>/Kit 1/.test(x.innerText)&&/Kit do jogo/.test(x.innerText)),15000); if(!slot) return 'NO SLOT'; slot.click(); await W(1500); return 'clicked'`, 30000),
    step(`const s=window.__kc.getState(); const p=s.project; return 'toast '+(s.toast&&s.toast.text)+' | bases '+p.kits.map(k=>k.slot+':'+k.base.kind).join(',')`, 20000),
    step(`const out=[]; localStorage.setItem('kc.kitlabWarned','1'); document.querySelector('.save-btn').click(); const t=await until(()=>window.__kc.getState().toast,30000); out.push('saved '+(t&&t.text)); await W(1500)
window.__kc.setState({toast:null}); window.__kc.getState().exportTeams([990001]); const e=await until(()=>{const s=window.__kc.getState(); return !s.progress&&s.toast?s.toast:null},120000); out.push('export '+(e&&e.kind+': '+e.text))
const snaps=await window.kc.listSnapshots(990001); out.push('versions '+snaps.map(s=>s.name+(s.active?'*':'')).join(' / '))
return out.join(' | ')`, 500),
    step(`const r=await window.kc.restoreOriginal(990001); const snaps=await window.kc.listSnapshots(990001); return 'restore '+JSON.stringify(r)+' versions '+snaps.map(s=>s.name+(s.active?'*':'')).join(' / ')`, 500),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // Scoreboards tab (read-only, nothing is written): lists the packs, opens ARG, shows the named plates over a texture, steps through the files and textures
  scoreboards: () => [
    step(`${OPEN}
window.__kc.getState().setView('scoreboards'); await W(2500); const n=document.querySelectorAll('.leagues .league').length; return 'view '+window.__kc.getState().view+' packs '+n`, 1000),
    step(`const b=Array.from(document.querySelectorAll('.leagues .league')).find(x=>x.title==='ARG'); if(!b) return 'no ARG pack'; b.click()
await until(()=>!!document.querySelector('.sb-scene')&&document.querySelector('.sb-scene').naturalWidth>0,60000); await W(500)
const sc='scene '+document.querySelector('.sb-scene').naturalWidth+'x'+document.querySelector('.sb-scene').naturalHeight+' states '+document.querySelectorAll('.sb-state').length+' scenes '+(document.querySelectorAll('.sb-files')[2]?document.querySelectorAll('.sb-files')[2].querySelectorAll('button').length:0)
const tb=Array.from(document.querySelectorAll('button')).find(x=>x.textContent.includes('Texturas e placas')); tb.click()
await until(()=>document.querySelectorAll('.sb-uv').length>0&&!!document.querySelector('.sb-frame img'),60000); await W(800)
const files=Array.from(document.querySelectorAll('.sb-files')[0].querySelectorAll('button')).map(x=>x.textContent); const texs=Array.from(Array.from(document.querySelectorAll('.sb-files')).pop().querySelectorAll('button')).map(x=>x.textContent)
const rows=Array.from(document.querySelectorAll('.sb-uvrow')).map(x=>x.textContent); const img=document.querySelector('.sb-frame img')
return sc+' | files '+files.length+' ['+files.join(', ')+'] | textures '+texs.join(' ; ')+' | uvs '+document.querySelectorAll('.sb-uv').length+' | plateMain '+rows.some(r=>/score-plateMain/.test(r))+' | img '+img.naturalWidth+'x'+img.naturalHeight+' | copy button '+!!Array.from(document.querySelectorAll('button')).find(x=>/Criar cópia/.test(x.innerText))+' | replace button '+!!Array.from(document.querySelectorAll('button')).find(x=>/Substituir textura/.test(x.innerText))`, 500),
    { shot: 'scoreboards-tab.png' },
    step(`const r=Array.from(document.querySelectorAll('.sb-uvrow')).find(x=>/score-plateMain/.test(x.innerText)); r.click(); await W(500); const on=document.querySelectorAll('.sb-uv.on').length; const b=Array.from(document.querySelectorAll('.sb-files')[0].querySelectorAll('button')).find(x=>/game2dPesEnter/.test(x.title)); b.click()
await until(()=>!!document.querySelector('.sb-scene'),60000); await W(800)
const names=Array.from(document.querySelectorAll('.sb-files')[2].querySelectorAll('button')).map(x=>x.textContent).join(' / ')
const tb=Array.from(document.querySelectorAll('button')).find(x=>x.textContent.includes('Texturas e placas')); tb.click()
await until(()=>Array.from(document.querySelectorAll('.sb-files')).pop().querySelectorAll('button').length>=6,60000); await until(()=>!!document.querySelector('.sb-frame img'),60000); await W(800)
return 'selected '+on+' | enter scenes '+names+' | enter textures '+Array.from(document.querySelectorAll('.sb-files')).pop().querySelectorAll('button').length+' | uvs '+document.querySelectorAll('.sb-uv').length`, 500),
    { shot: 'scoreboards-enter.png' },
    step(`const f=Array.from(document.querySelectorAll('.sb-files')[0].querySelectorAll('button')).find(x=>/general[/]pauseMenu[.]bin/.test(x.title)); f.click()
await until(()=>!!document.querySelector('.sb-scene')&&document.querySelectorAll('.sb-files')[2]&&/completo/.test(document.querySelectorAll('.sb-files')[2].textContent),60000); await until(()=>document.querySelector('.sb-scene').naturalWidth>0,60000); await W(800)
const btns=Array.from(document.querySelectorAll('.sb-files')[2].querySelectorAll('button')).map(x=>x.textContent)
const tx=Array.from(document.querySelectorAll('.sb-txt')).map(x=>x.textContent)
const crest=Array.from(document.querySelectorAll('label')).some(x=>/Emblemas e fotos de exemplo/.test(x.textContent))
return 'pause screens '+btns.length+' first '+btns[0]+' | crest switch '+crest+' | texts '+tx.length+' ['+tx.slice(0,6).join(', ')+'] | image '+document.querySelector('.sb-scene').naturalWidth+'x'+document.querySelector('.sb-scene').naturalHeight+' | states '+Array.from(document.querySelectorAll('.sb-state')).map(x=>x.textContent.split(' ')[0]).join(',')`, 500),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // Scoreboards tab, editing: copies ARG to KitCreator_uitest (the runner's caller deletes it afterwards), moves a plate, recolours it, edits a shape,
  // checks the game's own pack refuses writes, then looks for the editors in the UI. Nothing of the game's own packs changes.
  // "Cenários do jogo": every scenario and view draws its layers over the game screenshot; shots of the live game, the pause menu and the line-up
  // New Scoreboards tab: group tree + pack grid, opens a pack in the scoreboard editor, steps through screens, switches the background
  sbnew: () => [
    step(`${OPEN}
window.__kc.getState().setView('sb'); await W(2500); return 'groups '+document.querySelectorAll('.leagues .league').length+' cards '+document.querySelectorAll('.sb-card').length`, 500),
    { shot: 'sb-browser.png' },
    step(`document.querySelector('.sb-card .btn').click(); await until(()=>!!document.querySelector('.sb-sc-layer img')&&document.querySelector('.sb-sc-layer img').naturalWidth>0,60000); await W(800); const names=()=>Array.from(document.querySelectorAll('.lrows .lr-name')).map(x=>x.textContent); return 'editor rows '+names().join(', ')`, 500),
    // switching: a part of the scoreboard, a notice inside it, then the whole scoreboard (everything inside leaves with it)
    step(`const eye=(t)=>Array.from(document.querySelectorAll('.lrows .lrow')).find(x=>x.querySelector('.lr-name').textContent===t).querySelector('.lr-eye').click()
const pic=()=>document.querySelector('.sb-sc-layer[title="Marcador"] img')?.src
const a=pic(); eye('Logo da TV'); await W(1500); const logo=pic()!==a; eye('Estatísticas'); await W(2500); const st=!!document.querySelector('.sb-sc-layer[title="Estatísticas"] img')
eye('Marcador'); await W(2500); const gone=!pic()&&!document.querySelector('.sb-sc-layer[title="Estatísticas"]'); eye('Marcador'); await W(2500)
return 'logo changes '+logo+' | stats drawn '+st+' | scoreboard off takes notices '+gone+' | back '+(!!pic())`, 500),
    { shot: 'sb-editor.png' },
    step(`const b=Array.from(document.querySelectorAll('.cat-tabs button')).find(x=>/Menu de pausa/.test(x.textContent)); b.click(); await W(2500); const f=Array.from(document.querySelectorAll('.lrow.fixed')).pop(); f.click(); await W(300); document.querySelector('.sb-bgsw').click(); await W(500); return 'pause layers '+document.querySelectorAll('.lrow').length+' bg '+document.querySelector('.sb-sc-stage').style.background`, 500),
    { shot: 'sb-pause.png' },
    step(`const tab=Array.from(document.querySelectorAll('.cat-tabs button')).find(x=>/Extras/.test(x.textContent)); tab.click(); window.__sbx=0; await W(300); return 'extras views '+document.querySelectorAll('.panel-head .slot-tab').length`, 300),
    step(`const t=document.querySelectorAll('.panel-head .slot-tab')[0]; t.click(); await W(9000); return t.textContent+': layers '+document.querySelectorAll('.lrows > .lrow-wrap').length+' drawn '+document.querySelectorAll('.sb-sc-layer').length+' missing ['+(Array.from(document.querySelectorAll('.stage-bar .muted')).map(x=>x.textContent).find(x=>/existe/.test(x))||'')+']'`, 300),
    { shot: 'sb-extras0.png' },
    step(`const t=document.querySelectorAll('.panel-head .slot-tab')[1]; t.click(); await W(9000); return t.textContent+': layers '+document.querySelectorAll('.lrows > .lrow-wrap').length+' drawn '+document.querySelectorAll('.sb-sc-layer').length+' missing ['+(Array.from(document.querySelectorAll('.stage-bar .muted')).map(x=>x.textContent).find(x=>/existe/.test(x))||'')+']'`, 300),
    { shot: 'sb-extras1.png' },
    step(`const t=document.querySelectorAll('.panel-head .slot-tab')[2]; t.click(); await W(9000); return t.textContent+': layers '+document.querySelectorAll('.lrows > .lrow-wrap').length+' drawn '+document.querySelectorAll('.sb-sc-layer').length+' missing ['+(Array.from(document.querySelectorAll('.stage-bar .muted')).map(x=>x.textContent).find(x=>/existe/.test(x))||'')+']'`, 300),
    { shot: 'sb-extras2.png' },
    step(`const t=document.querySelectorAll('.panel-head .slot-tab')[3]; t.click(); await W(9000); return t.textContent+': layers '+document.querySelectorAll('.lrows > .lrow-wrap').length+' drawn '+document.querySelectorAll('.sb-sc-layer').length+' missing ['+(Array.from(document.querySelectorAll('.stage-bar .muted')).map(x=>x.textContent).find(x=>/existe/.test(x))||'')+']'`, 300),
    { shot: 'sb-extras3.png' },
    step(`const t=document.querySelectorAll('.panel-head .slot-tab')[4]; t.click(); await W(9000); return t.textContent+': layers '+document.querySelectorAll('.lrows > .lrow-wrap').length+' drawn '+document.querySelectorAll('.sb-sc-layer').length+' missing ['+(Array.from(document.querySelectorAll('.stage-bar .muted')).map(x=>x.textContent).find(x=>/existe/.test(x))||'')+']'`, 300),
    { shot: 'sb-extras4.png' },
    step(`const t=document.querySelectorAll('.panel-head .slot-tab')[5]; t.click(); await W(9000); return t.textContent+': layers '+document.querySelectorAll('.lrows > .lrow-wrap').length+' drawn '+document.querySelectorAll('.sb-sc-layer').length+' missing ['+(Array.from(document.querySelectorAll('.stage-bar .muted')).map(x=>x.textContent).find(x=>/existe/.test(x))||'')+']'`, 300),
    { shot: 'sb-extras5.png' },
    // PNG round trip on a copy of the pack, and the unused-image list (the copy is removed by the caller)
    step(`const cat=await window.kc.compList(); const src=cat.scoreboards.find(s=>s.folder==='WC')?.folder??cat.scoreboards[0].folder
const dir=await window.kc.pickFolder('x'); const pcs=await window.kc.sbPieces(src,'licence/game2dPes.bin','game2d_score',{window:'#0'},[]); const n=await window.kc.sbExportImages(src,pcs,dir+'/score')
let refused=''; try{ await window.kc.sbImportImages(src,dir+'/score') }catch(e){ refused='game pack refused' }
const nf=await window.kc.sbMakeCopy(src,'uitest_sbnew'); const same=await window.kc.sbImportImages(nf,dir+'/score')
const g=[{name:'Marcador',x:99,y:50,pieces:pcs}]; const layers=await window.kc.sbExportPsd(src,g,null,dir+'/psd')
const untouched=await window.kc.sbImportImages(nf,dir+'/psd')
const u=await window.kc.sbImageUsage(src,[['licence/game2dPes.bin','game2d_score'],['licence/game2dPes.bin','game2d_card']])
return 'exported '+n+' | '+refused+' | unchanged import wrote '+same.changed+' | psd layers '+layers+' untouched wrote '+untouched.changed+' | unused '+u.length+' | copy '+nf`, 500),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  scoreboardScenarios: () => [
    step(`${OPEN}
window.__kc.getState().setView('scoreboards'); await W(2500)
const b=Array.from(document.querySelectorAll('.leagues .league')).find(x=>x.title==='ARG'); b.click()
await until(()=>!!document.querySelector('.sb-scene')&&document.querySelector('.sb-scene').naturalWidth>0,60000); await W(500)
const tb=Array.from(document.querySelectorAll('button')).find(x=>x.textContent.includes('Cenários do jogo')); tb.click(); await W(500)
const btn=(t)=>Array.from(document.querySelectorAll('.sb-files button')).filter(x=>x.textContent.trim()===t).pop()
const out=[]
for(const sc of ['Jogo','Marcador depois do golo','Entrada em campo','Menu de pausa','Penáltis','Resultado final']){
  const bb=btn(sc); if(!bb){ out.push(sc+' MISSING'); continue } bb.click(); await W(600)
  out.push(sc+' layers '+document.querySelectorAll('.sb-sc-layer').length)
}
return out.join(' | ')`, 500),
    step(`const btn=(t)=>Array.from(document.querySelectorAll('.sb-files button')).filter(x=>x.textContent.trim()===t).pop()
btn('Jogo').click(); await until(()=>document.querySelectorAll('.sb-sc-layer').length>=1,30000); await W(1200); return 'jogo layers '+document.querySelectorAll('.sb-sc-layer').length+' shot '+!!document.querySelector('.sb-sc-shot')`, 500),
    { wait: 300, shot: 'scenario-game.png' },
    step(`const hide=Array.from(document.querySelectorAll('label')).find(x=>x.textContent.includes('Mostrar a imagem do jogo')).querySelector('input'); hide.click(); await W(600); return 'jogo sem imagem'`, 300),
    { wait: 300, shot: 'scenario-game-noshot.png' },
    step(`const hide=Array.from(document.querySelectorAll('label')).find(x=>x.textContent.includes('Mostrar a imagem do jogo')).querySelector('input'); hide.click(); await W(300); return 'imagem de volta'`, 300),
    step(`const btn=(t)=>Array.from(document.querySelectorAll('.sb-files button')).filter(x=>x.textContent.trim()===t).pop()
btn('Menu de pausa').click(); await until(()=>document.querySelectorAll('.sb-sc-layer').length>=3,60000); await W(1500); return 'pausa layers '+document.querySelectorAll('.sb-sc-layer').length`, 500),
    { wait: 300, shot: 'scenario-pause.png' },
    step(`const btn=(t)=>Array.from(document.querySelectorAll('.sb-files button')).filter(x=>x.textContent.trim()===t).pop()
btn('Entrada em campo').click(); await W(500); const lh=btn('Formação (casa)'); lh.click(); await until(()=>document.querySelectorAll('.sb-sc-layer').length>=1,60000); await W(1500)
return 'formacao layers '+document.querySelectorAll('.sb-sc-layer').length`, 500),
    { wait: 300, shot: 'scenario-formation.png' },
    step(`const btn=(t)=>Array.from(document.querySelectorAll('.sb-files button')).filter(x=>x.textContent.trim()===t).pop()
btn('Resultado final').click(); await W(500); btn('Fim do jogo').click(); await until(()=>document.querySelectorAll('.sb-sc-layer').length>=3,60000); await W(2000); return 'final layers '+document.querySelectorAll('.sb-sc-layer').length`, 500),
    { wait: 300, shot: 'scenario-final.png' },
    step(`const btn=(t)=>Array.from(document.querySelectorAll('.sb-files button')).filter(x=>x.textContent.trim()===t).pop()
btn('Estatísticas do jogo').click(); await until(()=>document.querySelectorAll('.sb-sc-layer').length>=1,60000); await W(2000); return 'result stats layers '+document.querySelectorAll('.sb-sc-layer').length`, 500),
    { wait: 300, shot: 'scenario-result-stats.png' },
    step(`const btn=(t)=>Array.from(document.querySelectorAll('.sb-files button')).filter(x=>x.textContent.trim()===t).pop()
btn('Menu de pausa').click(); await W(500); const v=btn('Áreas de ataque'); v.click(); await until(()=>document.querySelectorAll('.sb-sc-layer').length>=3,60000); await W(2000)
const hide=Array.from(document.querySelectorAll('label')).find(x=>x.textContent.includes('Mostrar a imagem do jogo')).querySelector('input'); hide.click(); await W(400)
return 'ataque layers '+document.querySelectorAll('.sb-sc-layer').length+' shot hidden '+!document.querySelector('.sb-sc-shot')`, 500),
    { wait: 300, shot: 'scenario-attack-noshot.png' },
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  scoreboardEdit: () => [
    step(`${OPEN}\nwindow.__kc.getState().setView('scoreboards'); await W(1500); return 'view '+window.__kc.getState().view`, 500),
    step(`const out=[]; const own='KitCreator_uitest'; const rel='licence/game2dPes.bin'
try{ await window.kc.sbMakeCopy('ARG','uitest') }catch(e){ out.push('copy '+(e.message||e)) }
const before=await window.kc.sbInspect(own,rel); const u0=before.uvs.find(u=>u.name==='game2dPes-score-plateMain'); out.push('uv before '+[u0.x1,u0.y1,u0.x2,u0.y2])
await window.kc.sbSetUv(own,rel,u0.index,[u0.x1+4,u0.y1+2,u0.x2-4,u0.y2-2])
const after=await window.kc.sbInspect(own,rel); const u1=after.uvs.find(u=>u.index===u0.index); out.push('uv after '+[u1.x1,u1.y1,u1.x2,u1.y2])
const cols=await window.kc.sbPlateColors(own,rel,u0.index); out.push('colours '+cols.map(c=>c.rgb.join('/')+'x'+c.count).join(' '))
const n=await window.kc.sbRecolor(own,rel,u0.index,cols[0].rgb,[200,20,20],8); out.push('recoloured '+n)
const cols2=await window.kc.sbPlateColors(own,rel,u1.index); out.push('after '+cols2.map(c=>c.rgb.join('/')+'x'+c.count).join(' '))
const sh=after.shapes.find(s=>s.name==='game2d_card_shape8'); await window.kc.sbSetShape(own,rel,sh.index,sh.vertices.map(([x,y])=>[x+1,y])); const s2=(await window.kc.sbInspect(own,rel)).shapes.find(s=>s.index===sh.index); out.push('shape '+JSON.stringify(s2.vertices))
let refused='NOT refused'; try{ await window.kc.sbSetUv('ARG',rel,u0.index,[0,0,1,1]) }catch(e){ refused='refused: '+String(e.message||e).slice(0,50) }; out.push(refused)
let refused2='NOT refused'; try{ await window.kc.sbRecolor('ARG',rel,u0.index,[0,0,0],[1,1,1],8) }catch(e){ refused2='refused: '+String(e.message||e).slice(0,50) }; out.push(refused2)
return out.join(' | ')`, 500),
    step(`const out=[]; try{ const nf=await window.kc.sbImport('D:/Games/SP Football Life 2027/SiderAddons/content/scoreboards/ARG','uitestimp'); const f=await window.kc.sbFiles(nf); out.push('import '+nf+' files '+f.length) }catch(e){ out.push('import fail '+(e.message||e)) }
let bad='NOT refused'; try{ await window.kc.sbImport('D:/Games/SP Football Life 2027/SiderAddons/content/stadiums','uitestbad') }catch(e){ bad='refused: '+String(e.message||e).slice(0,60) }; out.push(bad)
return out.join(' | ')`, 500),
    step(`const out=[]; const own='KitCreator_uitest'; const rel='licence/game2dPes.bin'; const v='teams_color/red/blue'
try{ await window.kc.sbAddVariantFile(own,v,rel); const vs=await window.kc.sbVariants(own); out.push('variants '+vs.map(x=>x.path+':'+x.files).join(',')); const f=await window.kc.sbFiles(own+'/'+v); out.push('variant files '+f.length); const sc=await window.kc.sbScene(own+'/'+v,rel,'game2d_score',{},null); out.push('scene '+sc.width+'x'+sc.height+' missing '+sc.missing.length) }catch(e){ out.push('variant fail '+(e.message||e)) }
let bad='NOT refused'; try{ await window.kc.sbAddVariantFile('ARG','teams_color/red/blue',rel) }catch(e){ bad='refused: '+String(e.message||e).slice(0,40) }; out.push(bad)
let bad2='NOT refused'; try{ await window.kc.sbAddVariantFile(own,'teams_color/../x/y',rel) }catch(e){ bad2='refused: '+String(e.message||e).slice(0,40) }; out.push(bad2)
const tc=await window.kc.sbTeamColors(); out.push('colours '+tc.length+' '+tc.slice(0,3).map(c=>c.color+'x'+c.teams.length).join(','))
return out.join(' | ')`, 500),
    step(`window.__kc.getState().setView('teams'); await W(800); window.__kc.getState().setView('scoreboards'); await W(2500)
const b=Array.from(document.querySelectorAll('.leagues .league')).find(x=>x.title==='KitCreator_uitest'); if(!b) return 'own pack not listed'; b.click()
await until(()=>!!document.querySelector('.sb-scene'),60000); await W(500)
const tb=Array.from(document.querySelectorAll('button')).find(x=>x.textContent.includes('Texturas e placas')); tb.click()
await until(()=>document.querySelectorAll('.sb-uvrow').length>0&&!!document.querySelector('.sb-frame img'),60000); await W(600)
const r=Array.from(document.querySelectorAll('.sb-uvrow')).find(x=>x.textContent.includes('score-plateMain')); r.click(); await until(()=>document.querySelectorAll('.sb-edit-grid input').length===4,10000); await W(1200)
const ins=Array.from(document.querySelectorAll('.sb-edit-grid input')); const sw=document.querySelectorAll('.sb-color').length
const out=['plate inputs '+ins.length+' enabled '+ins.every(i=>!i.disabled)+' values '+ins.map(i=>i.value).join(',')+' colours '+sw]
const dg=document.querySelector('.sb-drag'); if(dg){ const r=dg.getBoundingClientRect(); const fire=(t,x,y,el)=>el.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:x,clientY:y,pointerId:1}))
const cx=r.left+r.width/2, cy=r.top+r.height/2; fire('pointerdown',cx,cy,dg); fire('pointermove',cx+30,cy+10,window); fire('pointerup',cx+30,cy+10,window); await W(300)
out.push('drag moved '+Array.from(document.querySelectorAll('.sb-edit-grid input')).map(i=>i.value).join(','))
const hd=document.querySelector('.sb-h-se'); const hr=hd.getBoundingClientRect(); fire('pointerdown',hr.left+4,hr.top+4,hd); fire('pointermove',hr.left+44,hr.top+24,window); fire('pointerup',hr.left+44,hr.top+24,window); await W(300)
out.push('resized '+Array.from(document.querySelectorAll('.sb-edit-grid input')).map(i=>i.value).join(',')) } else out.push('no drag box')
const sr=Array.from(document.querySelectorAll('.sb-uvrow')).find(x=>x.textContent.includes('card_shape8')); sr.click(); await until(()=>document.querySelectorAll('.sb-vert').length>0,10000)
out.push('shape vertices '+document.querySelectorAll('.sb-vert').length)
const g=Array.from(document.querySelectorAll('.leagues .league')).find(x=>x.title==='ARG'); g.click(); await until(()=>!!document.querySelector('.sb-scene'),60000); await W(500)
const tb2=Array.from(document.querySelectorAll('button')).find(x=>x.textContent.includes('Texturas e placas')); tb2.click()
await until(()=>document.querySelectorAll('.sb-uvrow').length>0&&!!document.querySelector('.sb-frame img'),60000); await W(600)
const r2=Array.from(document.querySelectorAll('.sb-uvrow')).find(x=>x.textContent.includes('score-plateMain')); r2.click(); await until(()=>document.querySelectorAll('.sb-edit-grid input').length===4,10000); await W(800)
const ins2=Array.from(document.querySelectorAll('.sb-edit-grid input')); out.push('game pack inputs disabled '+ins2.every(i=>i.disabled))
return out.join(' | ')`, 500),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // Competitions tab: list, pick UCL, change scoreboard / ball / stadium through the API, see the state, restore everything (run.mjs checks the game maps are back as they were)
  competitions: () => [
    step(`${OPEN}
window.__kc.getState().setView('competitions'); await W(2500); const n=document.querySelectorAll('.leagues .league').length; return 'view '+window.__kc.getState().view+' comps '+n`, 1000),
    step(`const out=[]; const cat=await window.kc.compList(); out.push('sidebar '+Array.from(document.querySelectorAll('.leagues .league')).slice(0,3).map(x=>x.innerText.replace(/\s+/g,' ')).join(' / ')); out.push('comps '+cat.comps.length+' stadiums '+cat.stadiums.length+' balls '+cat.balls.length+' sb '+cat.scoreboards.length+' has '+cat.has.length)
const ucl=cat.comps.find(c=>c.id===2); out.push('ucl teams '+(ucl&&ucl.teams.length))
const head=Array.from(document.querySelectorAll('.leagues .league')).find(x=>/Internacionais Clubes/.test(x.innerText)); if(head){head.click(); await W(400)}; const b=Array.from(document.querySelectorAll('.leagues .league')).find(x=>/Liga dos Campe/.test(x.innerText)); if(b){b.click(); await W(700)}
const ucl2=cat.comps.find(c=>c.id===2); out.push('ucl '+ucl2.name+' / '+ucl2.group+' ids '+ucl2.siderIds.slice(0,4)); const uel=cat.comps.find(c=>c.id===3); out.push('uel '+uel.name); out.push('c56 '+cat.comps.find(c=>c.id===56).name)
out.push('panel '+!!document.querySelector('.comp-body')+' sections '+document.querySelectorAll('.comp-body .section, .comp-body details, .comp-body h3').length)
const sb=cat.scoreboards[0].folder; const st=cat.stadiums[0]; const ball=cat.balls[0]
let s=await window.kc.compSet(2,{scoreboard:sb,stadium:st,ball:{id:ball.id,name:ball.name,folder:ball.folder}}); out.push('set '+JSON.stringify(s.comps[2]).slice(0,120))
const prev=await window.kc.compPreview('stadium',st.folder); out.push('stadium preview '+(prev&&prev.length))
const c2=await window.kc.compList(); out.push('state '+!!c2.state.comps[2])
await window.kc.compTeamSet(191,{name:'SL Benfica UI',abbr:'uit',rivals:[108],coachName:'Coach UI'}); await window.__kc.getState().refreshTeams(); const tb=window.__kc.getState().teams.find(t=>t.id===191); out.push('team '+tb.name+'/'+tb.abbr)
const c4=await window.kc.compList(); out.push('rivals '+JSON.stringify(c4.rivals[191])+' coach '+(c4.coaches.find(c=>c[0]===c4.teamCoach[191])||[])[1])
await window.kc.compResetAll(); const c3=await window.kc.compList(); await window.__kc.getState().refreshTeams(); out.push('after reset '+Object.keys(c3.state.comps).length+' name '+window.__kc.getState().teams.find(t=>t.id===191).name)
return out.join(' | ')`, 500),
    step(`const h=Array.from(document.querySelectorAll('.leagues .league')).find(x=>/Inglaterra/.test(x.innerText)); if(h){h.click(); await W(400)}; const p=Array.from(document.querySelectorAll('.leagues .league.sub')).find(x=>/Premier/.test(x.innerText)); if(p){p.click(); await W(1200)}; const t=document.querySelector('.comp-team'); if(t){t.click(); await W(1500)}; return 'team panel '+!!document.querySelector('.comp-team-panel')`, 500),
    { shot: 'competitions.png' },
    step(`const b=Array.from(document.querySelectorAll('button')).find(x=>/Escolher scoreboard/.test(x.innerText)); if(b){b.click(); await W(2500)}; return 'picker '+!!document.querySelector('.comp-pick-wide')+' cols '+getComputedStyle(document.querySelector('.comp-pick-wide')||document.body).gridTemplateColumns`, 500),
    { shot: 'scoreboards.png' },
    step(`document.querySelector('.modal-bg')&&document.querySelector('.modal-bg').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); return 'closed'`, 300),
    step(`const b=Array.from(document.querySelectorAll('button')).find(x=>/Cores dos kits/.test(x.innerText)); if(!b) return 'no button'; b.click(); await until(()=>document.querySelectorAll('.comp-colors-kit').length>0,60000); await W(800); const st=window.__kc.getState(); return 'colors kits '+document.querySelectorAll('.comp-colors-kit').length+' inputs '+document.querySelectorAll('.comp-colors .hex').length+' project '+(st.project&&st.project.teamId)+' view '+st.view`, 500),
    { shot: 'kitcolors.png' },
    step(`const st=window.__kc.getState(); const k=st.project.kits[0]; st.updateKit(k.slot, kk=>({...kk, colors:{...kk.colors, shirt:'#123456'}, fills:{...kk.fills, shirt:{kind:'solid',color:'#123456'}}})); await W(600); const hx=Array.from(document.querySelectorAll('.comp-colors .hex')).map(x=>x.value); return 'hex '+hx.slice(0,3).join(',')+' kitshirt '+window.__kc.getState().project.kits[0].colors.shirt`, 500),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // Settings > Verificar kits: read-only check of the kit-server folders; the button, the count and the list of problems (nothing is written)
  doctor: () => [
    step(`${OPEN}\nwindow.__kc.getState().setView('settings'); await W(1200); return 'view '+window.__kc.getState().view`, 1000),
    step(`const out=[]; const b=await until(()=>Array.from(document.querySelectorAll('button')).find(x=>x.innerText.trim()==='Verificar kits'),8000); out.push('button '+!!b); if(!b) return out.join(' | ')
b.click(); const res=await until(()=>{const sp=Array.from(document.querySelectorAll('.set-row .muted.small')).map(x=>x.innerText).find(t=>/problemas|Sem problemas/.test(t)); return sp},60000); out.push('result '+res)
const direct=await window.kc.checkKits(); out.push('api '+direct.length+' codes '+Array.from(new Set(direct.map(i=>i.code))).join(','))
const rows=Array.from(document.querySelectorAll('.set-card .muted.small div')).filter(d=>/\u25cf|\u25cb/.test(d.innerText)); out.push('rows '+rows.length+(rows[0]?' first: '+rows[0].innerText.slice(0,90):''))
return out.join(' | ')`, 500),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // General tab > Competição: the picker lists the game's competitions, sets and clears kit.competition (no export, nothing is written to the game)
  // a badge given to a competition without one: saved in the app only, listed in the editor and on the right sleeve (writes nothing into the game)
  compbadge: ({ root }) => [
    step(`const out=[]; await until(()=>window.__kc.getState().teams.length>0,60000)
const cat=await window.kc.compList(); const teams=window.__kc.getState().teams
let c, t
let n=0; const t0=Date.now(); for(const x of cat.comps){ if(!x.siderIds.length||/Competições/.test(x.group)) continue; const y=teams.find(y=>x.teams.includes(y.id)&&y.slots.length); if(!y) continue; n++; if(await window.kc.compPreview('badge',String(x.id))) continue; t=y; c=x; break } window.__c={c,t}; return 'tried '+n+' in '+(Date.now()-t0)+'ms found '+(c&&c.name)`, 500),
    step(`const out=[]; const {c,t}=window.__c
out.push('comp '+c.name+' ('+c.group+') team '+t.name+' badge before '+await window.kc.teamBadge(t.id))
const st=await window.kc.compSet(c.id,{badgePath:'${root.split(String.fromCharCode(92)).join('/')}/public/logo.png'}); out.push('pending '+st.pending+' '+await window.kc.compPending())
const code=await window.kc.teamBadge(t.id); const list=await window.kc.listBadgeComps(t.id); const img=await window.kc.readCompBadge(code)
out.push('preview '+!!(await window.kc.compPreview('badge',String(c.id))))
out.push('after '+code+' listed '+JSON.stringify(list.find(l=>l.code===code))+' image '+(img&&img.width))
return out.join(' | ')`, 500),
    step(`const out=[]; const {t}=window.__c; const code=await window.kc.teamBadge(t.id)
window.__kc.setState(st=>({teamsFilter:{...st.teamsFilter,recent:false}})); window.__kc.getState().setView('teams'); await W(2000); out.push('teams bar: '+(document.querySelector('.sel-bar')||{}).textContent)
return out.join(' | ')`, 500),
    step(`const out=[]; const {t}=window.__c; const code=await window.kc.teamBadge(t.id)
window.__kc.getState().setView('competitions'); await W(2500); out.push('comp import button '+Array.from(document.querySelectorAll('.toolbar button')).filter(b=>/Importar para o jogo/.test(b.innerText)).map(b=>b.disabled?'off':'on'))
return out.join(' | ')`, 500),
    step(`const out=[]; const {t}=window.__c; const code=await window.kc.teamBadge(t.id)
await window.__kc.getState().openTeam(t,{fromGame:true}); window.__kc.getState().setView('editor'); await W(5000)
return out.join(' | ')`, 500),
    step(`const out=[]; const {t}=window.__c; const code=await window.kc.teamBadge(t.id)
Array.from(document.querySelectorAll('.icon-tab')).find(x=>/Logos/.test(x.title)).click(); await W(1500)
const sub=Array.from(document.querySelectorAll('button,summary,h3,h4')).find(x=>/Badge de competição/.test(x.innerText)); if(sub){sub.click(); await W(800)}
const sel=Array.from(document.querySelectorAll('select')).find(x=>Array.from(x.options).some(o=>/A da equipa/.test(o.text)))
out.push('select has it '+(sel&&Array.from(sel.options).some(o=>o.value===code))+' sliders '+Array.from(document.querySelectorAll('.row')).filter(r=>/à volta do braço/.test(r.innerText)).length)
return out.join(' | ')`, 1500),
    step(`window.dispatchEvent(new KeyboardEvent('keydown',{key:'4',code:'Digit4',bubbles:true})); await W(3000)
const v=window.__kcGetView(); const m=(p)=>[-p[0],p[1],p[2]]; window.__kcView(m(v[0]),m(v[1])); await W(2500)
const b=Array.from(document.querySelectorAll('.stage-bar button')).find(x=>/Exportar/.test(x.innerText)); b.click(); await W(500)
Array.from(document.querySelectorAll('[role=menuitem]')).find(x=>/PNG da vista 3D/.test(x.innerText)).click(); await W(5000)
return 'errors '+JSON.stringify(window.__errs)`, 500),
    { quit: true }
  ],
  competition: () => [
    step(`${OPEN}\ndocument.querySelectorAll('.icon-tab')[0].click(); await W(900); return 'tab '+(document.querySelector('.icon-tab.active')||{}).title`, 1000),
    step(`const out=[]; const row=()=>Array.from(document.querySelectorAll('label.row')).find(r=>/Usar só em/.test(r.innerText)); const sel=row()&&row().querySelector('select'); out.push('picker '+!!sel); if(!sel) return out.join(' | ')
const setv=async(v)=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(row().querySelector('select'),v); row().querySelector('select').dispatchEvent(new Event('change',{bubbles:true})); await W(600)}
const cur=()=>{const s=window.__kc.getState(); return s.project.kits.find(k=>k.slot===s.activeSlot).competition}
out.push('options '+Array.from(sel.options).length+' has UCL '+Array.from(sel.options).some(o=>o.value==='UCL')+' first '+sel.options[0].text)
await setv('UCL'); out.push('after UCL '+cur()); await setv(''); out.push('after clear '+cur())
return out.join(' | ')`, 500),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // the config.txt keys added to the editor: Camisola (short sleeves model, shirt pattern, winter collar picker), Números (two-digit back number), Logos (competition badge position)
  cfgkeys: () => [
    step(`${OPEN}\nreturn 'open ok'`, 1000),
    step(`const out=[]; const cfg=()=>{const s=window.__kc.getState(); return s.project.kits.find(k=>k.slot===s.activeSlot).config}
const row=(re)=>Array.from(document.querySelectorAll('label.row')).find(r=>re.test(r.querySelector('.row-label').innerText))
const setSel=async(re,v)=>{const r=row(re); if(!r) return false; const sel=r.querySelector('select'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(sel,v); sel.dispatchEvent(new Event('change',{bubbles:true})); await W(500); return true}
const openRow=async(re)=>{const op=document.querySelector('.lrow.open'); if(op){op.click(); await W(300)} const r=Array.from(document.querySelectorAll('.lrow')).find(x=>re.test(x.innerText.trim())); out.push('lrow '+re+' '+!!r); if(r){r.click(); await W(600)}}
document.querySelectorAll('.icon-tab')[1].click(); await W(900); await openRow(/^Base/)
out.push('short sleeves row '+await setSel(/Mangas curtas/,'2')+' => '+cfg().ShortSleevesModel)
out.push('shirt pattern row '+await setSel(/Padrão da camisola/,'3')+' => '+cfg().ShirtPattern)
await openRow(/^Gola/); const before=[cfg().Collar,cfg().WinterCollar]
const tb=Array.from(document.querySelectorAll('.thumb-btn')).find(b=>/Gola de inverno/.test(b.innerText)); out.push('winter thumb '+!!tb+' '+(tb?tb.innerText.trim():''))
if(tb){tb.click(); await W(1200); const fly=()=>document.querySelector('.flyout'); out.push('fly '+(fly()&&fly().querySelector('.flyout-head').innerText.slice(0,30)))
 const items=()=>Array.from(fly().querySelectorAll('button')).filter(b=>b.querySelector('img')); items()[0].click(); await W(1200); out.push('category open '+(fly()&&fly().querySelector('.flyout-head').innerText.slice(0,30)))
 const pick=items().find(b=>!/^Gola 66/.test(b.innerText)&&/Gola/.test(b.innerText)); out.push('pick '+(pick&&pick.innerText.trim())); if(pick){pick.click(); await W(900)}
 document.querySelectorAll('.flyout').forEach(f=>{const b=f.querySelector('.flyout-head button'); if(b) b.click()}); await W(300)}
out.push('collar '+before[0]+'/'+before[1]+' -> '+cfg().Collar+'/'+cfg().WinterCollar+' (the normal collar must not change)')
document.querySelectorAll('.icon-tab')[6].click(); await W(900)
out.push('two digits row '+await setSel(/Dois dígitos/,'1')+' => '+cfg().BackNumberType)
document.querySelectorAll('.icon-tab')[5].click(); await W(900)
const bar=Array.from(document.querySelectorAll('.sub-head')).find(x=>/Posição do badge da competição/.test(x.innerText)); out.push('badge section '+!!bar); if(bar){ if(!row(/Direita, curta · X/)) {bar.click(); await W(500)}
 const r=row(/Direita, curta · X/); const inp=r&&r.querySelector('input[type=range]'); out.push('slider '+!!inp+(inp?' value '+inp.value+' cfg '+cfg().RightShortX:''))
 if(inp){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(inp,'20'); inp.dispatchEvent(new Event('input',{bubbles:true})); await W(500); out.push('RightShortX -> '+cfg().RightShortX)}
 out.push('rows '+['Direita, curta · Y','Direita, comprida · X','Esquerda, curta · X','Esquerda, comprida · Y'].map(t=>!!row(new RegExp(t))).join(','))}
return out.join(' | ')`, 500),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // Teams sidebar: Internacional / Outras equipas split by continent, the Árbitros section at the end, and the referee editor without the armband and numbers tabs
  sidebar: () => [
    step(`${OPEN}\nwindow.__kc.getState().setView('teams'); await W(1500); return 'view '+window.__kc.getState().view`, 1000),
    step(`const out=[]; const side=()=>document.querySelector('aside.leagues'); const heads=()=>Array.from(side().querySelectorAll('.country-head b')).map(b=>b.innerText)
const all=await until(()=>Array.from(side().querySelectorAll('button')).find(x=>/^Todas/.test(x.innerText.trim()))); all.click(); await W(800)
out.push('countries '+heads().join(' / ')); out.push('todas '+all.innerText.split(String.fromCharCode(10)).join(' '))
out.push('section header '+Array.from(side().querySelectorAll('.leagues-head')).map(x=>x.innerText).join(' | ')+' | last button '+Array.from(side().querySelectorAll('button')).pop().innerText.split(String.fromCharCode(10)).join(' '))
const open=async(name)=>{const b=Array.from(side().querySelectorAll('.country-head')).find(x=>x.querySelector('b').innerText===name); if(!b) return 'none'; b.click(); await W(500); return Array.from(side().querySelectorAll('.league.sub')).map(x=>x.innerText.split(String.fromCharCode(10)).join(' ')).join(' ; ')}
out.push('Internacional: '+await open('Internacional')); out.push('Outras equipas: '+await open('Outras equipas'))
return out.join(' | ')`, 500),
    step(`const out=[]; const side=document.querySelector('aside.leagues'); const rb=Array.from(side.querySelectorAll('button')).find(x=>/Kits de árbitro/.test(x.innerText)); out.push('referee entry '+!!rb); rb.click(); await W(900)
const cards=Array.from(document.querySelectorAll('.team-card')); out.push('cards '+cards.length+' first '+(cards[0]&&cards[0].querySelector('.team-name b').innerText))
const t=window.__kc.getState().teams.find(x=>x.id===990001); await window.__kc.getState().openTeam(t,{fromGame:false}); await W(2000)
out.push('tabs '+Array.from(document.querySelectorAll('.icon-tab')).map(x=>x.title).join(',')+' | +kit select '+!!document.querySelector('.slot-add')+' | slot tabs '+document.querySelectorAll('.slot-tab').length)
return out.join(' | ')`, 500),
    step(`const out=[]; const bar=document.querySelector('.stage-bar'); const labels=()=>Array.from(document.querySelectorAll('.pop-body label, [role=menuitem], .pop label')).map(x=>x.innerText.trim()).join(' / ')
out.push('slot labels '+Array.from(document.querySelectorAll('.slot-tab')).map(x=>x.innerText.trim()).join(','))
const vb=Array.from(bar.querySelectorAll('button')).find(b=>/Vista/.test(b.innerText)||/Vista/.test(b.title)); vb.click(); await W(500)
const menu=labels(); out.push('view menu has Braçadeira '+/Braçadeira/.test(menu)+' | Nome e número '+/Nome e número/.test(menu)+' | Manga comprida '+/Manga comprida/.test(menu))
document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); await W(300)
document.querySelectorAll('.icon-tab')[0].click(); await W(900)
const row=Array.from(document.querySelectorAll('label.row')).find(r=>/Usar só em/.test(r.innerText)); out.push('competition picker '+!!row+(row?' options '+row.querySelector('select').options.length:''))
return out.join(' | ')`, 500),
    step(`const out=[]; window.__kc.getState().setView('teams'); await W(1500)
const side=document.querySelector('aside.leagues'); const rb=await until(()=>Array.from(side.querySelectorAll('button')).find(x=>/Kits de árbitro/.test(x.innerText))); rb.click(); await W(900)
const heads=()=>Array.from(document.querySelectorAll('.ref-group-head')).map(x=>x.innerText.split(String.fromCharCode(10)).join(' '))
out.push('groups '+heads().length+': '+heads().slice(0,4).join(' ; ')+' ... '+heads().slice(-2).join(' ; '))
const cards=()=>document.querySelectorAll('.team-card').length
out.push('cards open at start '+cards()+' (the two international groups)')
const por=Array.from(document.querySelectorAll('.ref-group-head')).find(x=>/Portugal/.test(x.innerText)); por.click(); await W(600)
out.push('after opening Portugal '+cards()+' cards: '+Array.from(document.querySelectorAll('.team-card .team-name b')).map(x=>x.innerText).slice(-3).join(', '))
await W(2500); out.push('badges shown '+document.querySelectorAll('.team-card .emblem img').length+' of '+cards())
const euro=window.__kc.getState().teams.find(x=>x.name==='Campeonato da Europa'); const wc=window.__kc.getState().teams.find(x=>x.name==='Campeonato do Mundo')
out.push('euro '+(euro&&euro.id+' '+euro.abbr)+' wc '+(wc&&wc.id+' '+wc.abbr)+' total sets '+window.__kc.getState().teams.filter(x=>x.country==='Árbitros').length)
await window.__kc.getState().openTeam(wc,{fromGame:false}); await W(1800); out.push('World Cup set: +kit select '+!!document.querySelector('.slot-add')+' | slots '+document.querySelectorAll('.slot-tab').length+' | competition section '+document.body.innerText.includes('Usar só em'))
await window.__kc.getState().openTeam(euro,{fromGame:false}); await W(1800); const sel=document.querySelector('.slot-add'); out.push('Euro set: +kit select '+!!sel+' options '+(sel?Array.from(sel.options).map(o=>o.text).join('/'):''))
if(sel){Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(sel,'p6'); sel.dispatchEvent(new Event('change',{bubbles:true})); await W(900); out.push('after adding p6: slots '+Array.from(document.querySelectorAll('.slot-tab')).map(x=>x.innerText.trim()).join(','))}
return out.join(' | ')`, 500),
    step(`window.__kc.getState().setView('teams'); await W(1200)
const side=document.querySelector('aside.leagues'); const all=Array.from(side.querySelectorAll('button')).find(x=>/^Todas/.test(x.innerText.trim())); all.click(); await W(600)
const inter=Array.from(side.querySelectorAll('.country-head')).find(x=>x.querySelector('b').innerText==='Internacional'); inter&&inter.click(); await W(600)
return 'flags in the sidebar '+side.querySelectorAll('.country-head img.flag').length+' images, globe '+side.querySelectorAll('.country-head .flag-globe').length+' | heads '+Array.from(side.querySelectorAll('.country-head')).slice(0,4).map(x=>x.innerText.split(String.fromCharCode(10)).join(' ')).join(' ; ')`, 500),
    { shot: 'sidebar-flags.png' },
    step(`const side=document.querySelector('aside.leagues'); const rb=Array.from(side.querySelectorAll('button')).find(x=>/Kits de árbitro/.test(x.innerText)); rb.click(); await W(1000)
const por=Array.from(document.querySelectorAll('.ref-group-head')).find(x=>/Portugal/.test(x.innerText)); if(por) por.click(); await W(2500)
const heads=Array.from(document.querySelectorAll('.ref-group-head')).map(x=>x.innerText.split(String.fromCharCode(10)).join(' '))
const pt=Array.from(document.querySelectorAll('.ref-group')).find(g=>/Portugal/.test(g.innerText)); const names=pt?Array.from(pt.querySelectorAll('.team-name b')).map(x=>x.innerText):[]
return 'referee groups order: '+heads.join(' ; ')+' | Portugal: '+names.join(' > ')+' | flags in groups '+document.querySelectorAll('.ref-group-head img.flag').length`, 500),
    { shot: 'referee-accordion.png' },
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // the texture analyser: a PNG file (KC_PICK_FILE), then a kit read from the game; analyse, merge rows, switch a row off, undo, apply to the kit
  // Adboard tab (beta build): tree + thumbnails, edits ger_bayern, saves it to the game (guarded), reads the video back, deletes it.
  // Needs an ffmpeg: KC_FFMPEG or the one on the PATH.
  adboard: ({ out }) => {
    const UI = `const btn=(t)=>Array.from(document.querySelectorAll('button')).find(x=>x.textContent.trim()===t)
const set=(el,v)=>{Object.getOwnPropertyDescriptor(el.constructor.prototype,'value').set.call(el,v); el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}))}
const rows=()=>document.querySelectorAll('.layers-panel .lrows .lrow-wrap')
const save=async()=>{btn('Guardar no jogo').click(); await W(1500); await until(()=>btn('Guardar no jogo')&&!btn('Guardar no jogo').disabled,300000); await W(800)}
const video=async(n)=>{const pv=await window.kc.abPreview(n,20); const im=new Image(); im.src=pv.url; await im.decode(); return {pv,im}}
const tab=async(n)=>{btn(n).click(); await W(400)}
const show=async(im,h,from,k)=>{document.getElementById('abpv')?.remove(); const c=document.createElement('canvas'); c.id='abpv'; c.width=im.width; c.height=h*k; c.getContext('2d').drawImage(im,0,-from*h); c.style.cssText='position:fixed;left:0;top:0;width:1100px;z-index:9999;background:#000'; document.body.appendChild(c); await W(600)}
const hide=()=>document.getElementById('abpv')?.remove()
const create=async(kind,fn)=>{hide(); btn('＋ Novo adboard').click(); await W(600); const m=document.querySelector('.ab-new'); const sel=m.querySelector('select'); set(sel,sel.options[1].value); await W(300)
m.querySelectorAll('input[name=kind]')[kind].click(); await W(300); if(fn) await fn(m); btn('Criar').click(); await until(()=>document.querySelector('.ab-stadium'),30000); await W(1500)}
window.__made=window.__made||[]`
    const run = (body) => step(`${UI}\n${body}`, 500)
    return [
      step(`${OPEN}
await window.kc.saveSettings({ffmpeg: ${JSON.stringify(process.env.KC_FFMPEG ?? '')}}); window.__kc.getState().setView('ab')
await until(()=>document.querySelectorAll('.sb-card').length>0,60000); await W(5000); return 'groups '+document.querySelectorAll('.leagues .league').length+' cards '+document.querySelectorAll('.sb-card').length+' thumbs '+document.querySelectorAll('.ab-thumb img').length`, 500),
      run(`btn('＋ Novo adboard').click(); await W(600); const groups=Array.from(document.querySelectorAll('.ab-new optgroup')).map(g=>g.label); btn('Cancelar').click(); await W(300)
await create(0, async(m)=>{ m.querySelector('input[type=checkbox]').click(); await W(200) })
const names=()=>Array.from(rows()).map(r=>r.querySelector('.lr-name').textContent)
return 'countries '+groups.length+' ('+groups.slice(0,3).join(', ')+') | groups mode: '+names().join(',')+' | uses '+Array.from(rows()).map(r=>r.querySelector('.lrow .small').textContent).join(',')`),
      run(`const mode=async(v)=>{await tab('Opções gerais'); set(document.querySelector('select.ab-mode'),v); await W(700); await tab('Camadas')}
const names=()=>Array.from(rows()).map(r=>r.querySelector('.lr-name').textContent)
const width=()=>document.querySelector('.ab-panel canvas').width
await mode('all'); const all=names().length+' rows, width '+width()
document.querySelectorAll('.ab-cat-head button.btn')[0].click(); await W(700); const more=names().length+' rows, new panel width '+width()
Array.from(document.querySelectorAll('.ab-body button')).find(b=>b.textContent.trim()==='Apagar painel').click(); await W(700); const less=names().length
await mode('symmetric'); const sym=names().length+' rows: '+Array.from(document.querySelectorAll('.ab-cat-head b')).map(b=>b.textContent).join('+')
document.querySelectorAll('.ab-fold')[1].click(); await W(400); const folded=names().length; document.querySelectorAll('.ab-fold')[1].click(); await W(400)
rows()[1].querySelector('.lrow').click(); await W(400); set(document.querySelector('.ab-body .row input'),'Betano'); await W(500)
return 'all '+all+' | add '+more+' | delete '+less+' | symmetric '+sym+' | rows with goals folded '+folded+' | renamed '+names()[1]`),
      run(`await tab('Opções gerais'); set(document.querySelector('select.ab-mode'),'groups'); await W(900)
const chip=()=>document.querySelector('.ab-chips > div button'); document.querySelectorAll('.ab-groups button')[1].click(); await W(400)
const states=[]; for(let i=0;i<3;i++){ chip().click(); await W(500); states.push(chip().getAttribute('aria-pressed')+' '+document.querySelector('.ab-groups button.on').textContent) }
document.querySelectorAll('input[type=checkbox]')[1].click(); await W(500)
await tab('Camadas'); rows()[1].querySelector('.lrow').click(); await W(400); btn('＋ Texto').click(); await W(600)
const props=Array.from(document.querySelectorAll('.ab-layer .row-label')).map(x=>x.textContent)
const size=document.querySelectorAll('.ab-layer input[type=range]')[1]; const draggableAbove=!!size.closest('[draggable="true"]'); set(size,'90'); await W(500); set(document.querySelectorAll('.ab-layer input[type=range]')[0],'14'); await W(600)
document.querySelector('.ab-layer-head button[aria-pressed]').click(); await W(400); const off=document.querySelectorAll('.ab-layer.off').length; document.querySelector('.ab-layer-head button[aria-pressed]').click(); await W(400)
return 'chip '+states.join(' / ')+' | props '+props.join(',')+' | slider draggable '+draggableAbove+' | hidden '+off+' | foot '+Array.from(document.querySelectorAll('.ab-foot button')).map(b=>b.textContent).join(' / ')`),
      run(`Array.from(document.querySelectorAll('.ab-body button')).find(b=>b.textContent.includes('Imagem')&&b.textContent.includes('＋')).click(); await W(900)
return 'picker '+Array.from(document.querySelectorAll('.side-fly .picker-top button')).map(b=>b.textContent.trim()).join(' | ')+' url '+!!document.querySelector('.side-fly input[placeholder*="logo.png"]')`),
      run(`document.querySelector('.side-fly .flyout-head button').click(); await W(400); return 'closed '+!document.querySelector('.side-fly')`),
      run(`await save(); const mine=(await window.kc.abList()).patterns.find(p=>p.source==='own'&&!window.__made.includes(p.name)); window.__made.push(mine.name)
const {pv,im}=await video(mine.name); await show(im,pv.height,0,1); return 'static saved '+mine.name+' rules '+mine.conds.length+' video '+pv.width+'x'+pv.height+' toast '+window.__kc.getState().toast?.text`),
      run(`hide(); btn('Fechar').click(); await until(()=>document.querySelector('.sb-card'),30000); await W(1500)
await create(1); rows()[0].querySelector('.lrow').click(); await W(300)
document.querySelector('.slot-tab[title^="Junta"]').click(); await W(400); btn('＋ Texto').click(); await W(400); await tab('Opções gerais'); set(Array.from(document.querySelectorAll('.ab-video select')).find(x=>x.querySelector('option[value=up]')),'up'); await W(400)
set(document.querySelector('select.ab-kind'),'static'); await W(500); window.__static=!document.querySelector('.ab-player'); set(document.querySelector('select.ab-kind'),'anim'); await W(500)
set(document.querySelectorAll('.ab-video input[type=number]')[0],'1.5'); await W(300)
btn('Reproduzir').click(); await W(5300); const at=document.querySelector('.ab-player span.small').textContent; btn('Parar').click(); await W(300)
return 'anim playing at '+at+' | static has no player '+window.__static`),
      run(`await save(); const mine=(await window.kc.abList()).patterns.find(p=>p.source==='own'&&!window.__made.includes(p.name)); window.__made.push(mine.name)
const {pv,im}=await video(mine.name); await show(im,pv.height,3,5); return 'anim saved video '+pv.width+'x'+pv.height+' seconds '+pv.count`),
      run(`hide(); btn('Fechar').click(); await until(()=>document.querySelector('.sb-card'),30000); await W(1500)
await create(2, async(m)=>{ m.querySelectorAll('input[name=model]')[1].click(); await W(200) })
btn('Camadas').click(); await W(300); Array.from(document.querySelectorAll('button')).find(b=>/template PNG/.test(b.textContent)).click(); await W(1500)
const template=Array.from(document.querySelectorAll('button')).length; await window.kc.abExportVideo('ger_bayern', (await window.kc.pickFolder('x'))+'/clip.mp4'); btn('Importar vídeo…').click(); await until(()=>document.querySelector('.ab-film video')?.readyState>=2,120000); await W(1500)
const px=document.querySelector('.ab-scroll canvas').getContext('2d').getImageData(20,4,1,1).data
return 'video player '+document.querySelector('.ab-film video').videoWidth+'x'+document.querySelector('.ab-film video').videoHeight+' state '+document.querySelector('.ab-film video').readyState+' board pixel '+Array.from(px).slice(0,3).join(',')`),
      run(`await save(); const mine=(await window.kc.abList()).patterns.find(p=>p.source==='own'&&!window.__made.includes(p.name)); window.__made.push(mine.name)
const {pv}=await video(mine.name); const layout=await window.kc.abLayout(mine.name)
await tab('Camadas'); document.querySelector('.ab-video input[type=checkbox]').click(); await W(600); await save()
const off=await video(mine.name)
document.querySelector('.ab-video input[type=checkbox]').click(); await W(600); btn('Vídeo do central…').click(); await until(()=>document.querySelector('video.ab-own')?.readyState>=2,240000); await W(1500); await save()
const own=await video(mine.name)
return 'video saved '+pv.width+'x'+pv.height+' layout '+layout+' | central off '+off.pv.width+'x'+off.pv.height+' | own central '+own.pv.width+'x'+own.pv.height+' toast '+window.__kc.getState().toast?.text`),
      run(`btn('Fechar').click(); await until(()=>document.querySelector('.sb-card'),30000); await W(1500)
await create(2); await tab('Camadas'); document.querySelector('.ab-video input[type=checkbox]').click(); await W(500)
btn('Importar vídeo…').click(); await W(500); btn('Vídeo do central…').click(); await until(()=>document.querySelector('video.ab-own')?.readyState>=2&&document.querySelector('.ab-film video')?.readyState>=2,240000); await W(1500)
await save(); const mine=(await window.kc.abList()).patterns.find(p=>p.source==='own'&&!window.__made.includes(p.name)); window.__made.push(mine.name)
const {pv}=await video(mine.name); return 'centre saved '+pv.width+'x'+pv.height+' toast '+window.__kc.getState().toast?.text`),
      run(`btn('Fechar').click(); await until(()=>document.querySelector('.sb-card'),30000); await W(1500)
set(document.querySelector('.comp-search'),'fra_ligue1'); await W(1000); Array.from(document.querySelectorAll('.sb-card')).find(c=>c.textContent.includes('fra_ligue1')&&!c.textContent.includes('p_')).querySelector('.btn').click()
await until(()=>document.querySelector('.ab-film video')?.readyState>=2,120000); await W(2000); return 'game pattern opened as '+document.querySelector('.team-title .small').textContent`),
      run(`const dir=await window.kc.pickFolder('x'); await window.kc.abExportVideo(window.__made[0], dir+'/adboard.mp4'); for(const n of window.__made) await window.kc.abDelete(n)
return 'left '+(await window.kc.abList()).patterns.filter(p=>p.source==='own').length+' errors '+JSON.stringify(window.__errs)`),
      { quit: true }
    ]
  },
  analyzer: () => [
    step(`${OPEN}\nwindow.__kc.getState().setView('analyzer'); await W(1500); return 'analyzer view '+window.__kc.getState().view`, 1500),
    step(`const out=[]; const side=document.querySelector('.az-side'); const btn=(re,root=side)=>Array.from(root.querySelectorAll('button')).find(b=>re.test(b.innerText))
btn(/Ficheiro \\(PNG/).click(); await W(2500); out.push('label '+side.querySelector('.muted.small:last-of-type, .muted.small').innerText.slice(0,50))
const run=await until(()=>btn(/^Analisar/)); out.push('analyse button '+!!run); run.click()
const rows=await until(()=>document.querySelectorAll('.az-row').length?document.querySelectorAll('.az-row').length:0,90000); out.push('rows '+rows)
return out.join(' | ')`, 500),
    step(`const out=[]; const rowsEl=()=>Array.from(document.querySelectorAll('.az-row')); const n0=rowsEl().length
rowsEl()[0].dispatchEvent(new MouseEvent('click',{bubbles:true})); rowsEl()[1].dispatchEvent(new MouseEvent('click',{bubbles:true,ctrlKey:true})); await W(500)
const join=Array.from(document.querySelectorAll('button')).find(b=>/^Juntar/.test(b.innerText)); out.push('merge button '+(join?join.innerText+(join.disabled?' (off)':''):'none'))
if(join&&!join.disabled){join.click(); await W(800)} out.push('rows '+n0+' -> '+rowsEl().length)
const undo=Array.from(document.querySelectorAll('button')).find(b=>/Desfazer \\(Ctrl\\+Z\\)/.test(b.title)&&!b.disabled); if(undo){undo.click(); await W(800)} out.push('after undo '+rowsEl().length)
const cb=rowsEl()[0].querySelector('input[type=checkbox]'); cb.click(); await W(500); out.push('row off '+rowsEl()[0].classList.contains('off'))
cb.click(); await W(300)
return out.join(' | ')`, 500),
    step(`const out=[]; const side=document.querySelector('.az-side'); const sels=side.querySelectorAll('select')
const set=(el,v)=>{Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(el,String(v)); el.dispatchEvent(new Event('change',{bubbles:true}))}
const team=sels[0]; set(team,191); await W(400)
const rd=Array.from(side.querySelectorAll('button')).find(b=>/Ler do jogo/.test(b.innerText)); out.push('read button '+(rd&&!rd.disabled)); rd.click(); await W(3000)
out.push('label '+Array.from(side.querySelectorAll('.muted.small')).map(x=>x.innerText).filter(x=>/Benfica/.test(x)).join('').slice(0,50))
const run=await until(()=>Array.from(side.querySelectorAll('button')).find(b=>/Analisar/.test(b.innerText)&&!b.disabled)); run.click()
const rows=await until(()=>document.querySelectorAll('.az-row').length||0,90000); out.push('rows '+rows)
return out.join(' | ')`, 500),
    step(`const out=[]; const ap=await until(()=>Array.from(document.querySelectorAll('button')).find(b=>/^Aplicar \\(/.test(b.innerText)&&!b.disabled)); out.push('apply button '+(ap?ap.innerText.slice(0,30):'none'))
const st=()=>window.__kc.getState().project.kits.map(k=>k.slot+':'+k.layers.length).join(',')
const before=st(); if(ap){ap.click(); await W(2000)} out.push('kits '+before+' -> '+st()+' view '+window.__kc.getState().view)
return out.join(' | ')`, 500),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // the bulk generator: two teams, generate, edit one, save both as drafts (nothing goes to the game)
  bulk: () => [
    step(`${OPEN}\nconst s=window.__kc.getState(); window.__ids=[191, s.teams.find(t=>t.id!==191).id]; s.setView('bulk'); await W(1000); s.setBulk(window.__ids); await W(1000); return 'selected '+JSON.stringify(window.__ids)`, 1500),
    step(`const out=[]; const gen=await until(()=>Array.from(document.querySelectorAll('button')).find(b=>/^Gerar/.test(b.innerText.trim())&&!b.disabled)); out.push('generate button '+(gen?gen.innerText:'none'))
gen.click(); const done=await until(()=>Array.from(document.querySelectorAll('button')).filter(b=>/Regenerar/.test(b.innerText)).length>=2,180000); out.push('rows generated '+done)
const save=await until(()=>Array.from(document.querySelectorAll('button')).find(b=>/^Guardar \\d+ equipa/.test(b.innerText.trim()))); out.push('save button '+(save?save.innerText:'none'))
if(save){save.click(); const t=await until(()=>window.__kc.getState().toast,60000); out.push('toast '+(t&&t.text)); await W(1500)}
const drafts=await window.kc.listDrafts(); out.push('drafts '+drafts.map(d=>d.teamId).sort().join(','))
const edit=Array.from(document.querySelectorAll('button')).find(b=>/^Editar$/.test(b.innerText.trim())); out.push('edit button '+!!edit); if(edit){edit.click(); await W(2000)}
out.push('view '+window.__kc.getState().view+' team '+(window.__kc.getState().project&&window.__kc.getState().project.teamId))
return out.join(' | ')`, 500),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // 2D handles beyond the simple case: an image layer, a rotated text, a member of a group, and a locked group (cannot be picked)
  handles2d2: () => [
    step(`${OPEN}\nconst st=window.__kc.getState(); const hasCrest=!!st.project.assets.crest
st.updateKit(st.activeSlot,(k)=>({...k,layers:[
 {id:'trot',kind:'text',part:'torso',visible:true,opacity:1,color:'#ffd400',text:'GIRO',size:80,x:820,y:1550,rotation:40,dx:0,dy:0,zones:['front','back']},
 {id:'timg2',kind:'image',part:'torso',visible:true,opacity:1,color:'#ffffff',assetId:'crest',size:300,x:1250,y:1100,rotation:0,dx:0,dy:0,zones:['front','back']},
 {id:'g1',kind:'group',part:'torso',visible:true,opacity:1,color:'#888888',name:'Grupo'},
 {id:'tmem',kind:'text',part:'torso',visible:true,opacity:1,color:'#00ccff',text:'MEMBRO',size:80,x:1024,y:1700,rotation:0,dx:0,dy:0,zones:['front','back'],group:'g1'}]})); await W(1500)
return 'crest asset '+hasCrest+' layers '+L().length`, 1500),
    step(`const out=[]; Array.from(document.querySelectorAll('.seg button')).find(b=>/Textura/.test(b.innerText)).click(); await W(1500)
Array.from(document.querySelectorAll('button')).find(x=>/Selecionar/.test(x.title)).click(); await W(300)
const cv=document.querySelector('.texview canvas'); const r=()=>cv.getBoundingClientRect(); const fit=Math.min(r().width,r().height)/2048*0.96, ox=(r().width-2048*fit)/2, oy=(r().height-2048*fit)/2
const cl=(x,y,dx=0,dy=0)=>({clientX:r().left+ox+x*fit+dx,clientY:r().top+oy+y*fit+dy})
const ev=(t,x,y,dx,dy)=>cv.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:1,button:0,...cl(x,y,dx,dy)}))
const get=(id)=>L().find(l=>l.id===id); const S=window.__kcSelect; const dimsOf=async(id)=>{const a=window.__kc.getState().project.assets[id]; return new Promise(res=>{const im=new Image(); im.onload=()=>res({w:im.naturalWidth,h:im.naturalHeight}); im.src=a.dataUrl})}
const crest=await dimsOf('crest'); const dm=(id)=>id==='crest'?crest:undefined
const drag=async(id,hx,hy,dx,dy)=>{ev('pointerdown',hx,hy); ev('pointermove',hx,hy,dx,dy); await W(150); ev('pointerup',hx,hy,dx,dy); await W(500)}
const center=(id)=>{const L0=get(id); const o0=S.boxOutline(S.layerBox(L0,dm),'front',L0); return [o0.pts.reduce((a,p)=>a+p[0],0)/4, o0.pts.reduce((a,p)=>a+p[1],0)/4]}
const pick=async(id)=>{const [x,y]=center(id); out.push('center '+id+' '+Math.round(x)+','+Math.round(y)); ev('pointerdown',x,y); ev('pointerup',x,y); await W(400)}
// image layer: corner resize + rotate
await pick('timg2'); out.push('image picked '+(document.querySelector('.lrow.open')||{innerText:'none'}).innerText.slice(0,16))
let I=get('timg2'); let box=S.layerBox(I,dm); let o=S.boxOutline(box,'front',I); const i0=JSON.stringify({s:I.size,sx:I.sx,sy:I.sy,w:I.width})
await drag('timg2',o.pts[2][0],o.pts[2][1],60,60); I=get('timg2'); out.push('image resize '+i0+' -> '+JSON.stringify({s:I.size,sx:I.sx,sy:I.sy,w:I.width}))
box=S.layerBox(I,dm); o=S.boxOutline(box,'front',I); await drag('timg2',o.rot[0],o.rot[1],110,0); out.push('image rotate 0 -> '+(get('timg2').rotation||0))
// rotated text: the corner handle follows the rotation
await pick('trot'); out.push('rotated picked '+(document.querySelector('.lrow.open')||{innerText:'none'}).innerText.slice(0,16))
let T=get('trot'); box=S.layerBox(T,dm); o=S.boxOutline(box,'front',T); const t0=JSON.stringify({sx:T.sx,sy:T.sy,r:T.rotation})
await drag('trot',o.pts[2][0],o.pts[2][1],50,40); T=get('trot'); out.push('rotated resize '+t0+' -> '+JSON.stringify({sx:T.sx,sy:T.sy,r:T.rotation}))
T=get('trot'); const x0=T.x; const [cx,cy]=center('trot'); await drag('trot',cx,cy,70,0); out.push('rotated move x '+x0+' -> '+get('trot').x)
return out.join(' | ')`, 500),
    step(`const out=[]; const cv=document.querySelector('.texview canvas'); const r=()=>cv.getBoundingClientRect(); const fit=Math.min(r().width,r().height)/2048*0.96, ox=(r().width-2048*fit)/2, oy=(r().height-2048*fit)/2
const ev=(t,x,y,dx=0,dy=0)=>cv.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:1,button:0,clientX:r().left+ox+x*fit+dx,clientY:r().top+oy+y*fit+dy}))
const get=(id)=>L().find(l=>l.id===id)
const m0=get('tmem'); ev('pointerdown',1024,1700); ev('pointermove',1024,1700,60,0); await W(150); ev('pointerup',1024,1700,60,0); await W(500)
out.push('group member moved '+m0.x+' -> '+get('tmem').x+' | group layer intact '+(JSON.stringify(get('g1'))===JSON.stringify({id:'g1',kind:'group',part:'torso',visible:true,opacity:1,color:'#888888',name:'Grupo'})))
const st=window.__kc.getState(); st.updateKit(st.activeSlot,(k)=>({...k,layers:k.layers.map(l=>l.id==='g1'?{...l,locked:true}:l)})); await W(600)
const m1=get('tmem').x; ev('pointerdown',1024,1700); ev('pointermove',1024,1700,90,0); await W(150); ev('pointerup',1024,1700,90,0); await W(500)
out.push('locked group: member x '+m1+' -> '+get('tmem').x)
return out.join(' | ')`, 500),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // the 3D socks: screenshots of the socks camera with the default settings, with the knit relief off, and with a coarse strong knit (the sock settings have no control, they come from localStorage)
  socksVisual: (ctx) => [
    step(`${OPEN}\nfor(const k of ['kc.v3.sk','kc.v3.ss','kc.v3.sg','kc.v3.sm']) localStorage.removeItem(k); return 'defaults'`, 1500),
    { wait: 300, js: `(async()=>{setTimeout(()=>location.reload(),200); return 'reloading'})()` },
    step(`${OPEN}\nconst c=await until(()=>Array.from(document.querySelectorAll('.cam-buttons .icon-cam')).find(b=>/Meias/.test(b.title))); c.click(); await W(4000); return 'default view ready'`, 3000),
    { wait: 300, shot: `${ctx.out}/shots/socks-default.png` },
    step(`localStorage.setItem('kc.v3.sk','0'); return 'knit off'`),
    { wait: 300, js: `(async()=>{setTimeout(()=>location.reload(),200); return 'reloading'})()` },
    step(`${OPEN}\nconst c=await until(()=>Array.from(document.querySelectorAll('.cam-buttons .icon-cam')).find(b=>/Meias/.test(b.title))); c.click(); await W(4000); return 'knit off view ready'`, 3000),
    { wait: 300, shot: `${ctx.out}/shots/socks-knit-off.png` },
    step(`localStorage.setItem('kc.v3.sk','1'); localStorage.setItem('kc.v3.ss','300'); localStorage.setItem('kc.v3.sg','250'); localStorage.setItem('kc.v3.sm','0'); return 'coarse strong knit'`),
    { wait: 300, js: `(async()=>{setTimeout(()=>location.reload(),200); return 'reloading'})()` },
    step(`${OPEN}\nconst c=await until(()=>Array.from(document.querySelectorAll('.cam-buttons .icon-cam')).find(b=>/Meias/.test(b.title))); c.click(); await W(4000); return 'coarse view ready'`, 3000),
    { wait: 300, shot: `${ctx.out}/shots/socks-coarse.png` },
    step(`for(const k of ['kc.v3.sk','kc.v3.ss','kc.v3.sg','kc.v3.sm']) localStorage.removeItem(k); return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // every class, label and menu item the other scenarios click on: when the UI changes, this says what moved (the other scenarios would only time out)
  selectors: () => [
    step(`${OPEN}\n${LAYERS}\nreturn 'ready'`, 1500),
    step(`const miss=[]; const has=(sel,n=1,what=sel)=>{ if(document.querySelectorAll(sel).length<n) miss.push(what) }
const text=(re,what,sel='button, [role=menuitem], label')=>{ if(!Array.from(document.querySelectorAll(sel)).some(x=>re.test(x.innerText||'')||re.test(x.title||''))) miss.push(what) }
for(const n of ['Kits','Editor','Gerador em massa','Analisador','Biblioteca','Definições']) text(new RegExp('^'+n+'$'),'nav '+n,'nav button')
has('.icon-tab',7,'.icon-tab x7'); has('.save-btn',1); has('.stage-bar .seg button',2,'.seg button x2'); has('.resize-handle'); has('.slot-tab'); has('.slot-add'); has('.panel-scroll'); has('.cam-buttons .icon-cam',3); has('.view-tools button',2); has('.viewport')
const bar=()=>Array.from(document.querySelectorAll('.stage-bar button')); const pop=(re)=>bar().find(b=>re.test(b.innerText)||re.test(b.title))
const closeAll=async()=>{document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); await W(300)}
for(const [re,name] of [[/Desfazer/,'undo'],[/Refazer/,'redo'],[/Hist/,'history'],[/Exportar/,'Exportar'],[/Mais ações/,'Mais ações'],[/Vista/,'Vista']]) if(!pop(re)) miss.push('stage-bar '+name)
pop(/Vista/).click(); await W(400); for(const n of ['Manga comprida','Camisola por dentro','Braçadeira','Esconder calções','Esconder meias']) text(new RegExp(n),'Vista(3D): '+n,'[role=menuitem]'); has('.np-name',1,'.np-name'); await closeAll()
pop(/Exportar/).click(); await W(400); for(const n of ['PNG da textura','PNG da vista 3D','\\\\.kitlab']) text(new RegExp(n),'Exportar: '+n,'[role=menuitem]'); await closeAll()
pop(/Mais ações/).click(); await W(400); for(const n of ['Descartar alterações','Eliminar este kit']) text(new RegExp(n),'Mais ações: '+n,'[role=menuitem]'); await closeAll()
Array.from(document.querySelectorAll('.seg button')).find(b=>/Textura/.test(b.innerText)).click(); await W(1500); has('.texview canvas',1,'.texview canvas')
for(const t of [/Mão/,/Selecionar/,/Conta-gotas/,/Ajustar à janela/]) text(t,'2D tool '+t,'button')
pop(/Vista/).click(); await W(400); for(const n of ['Malha 3D','Mostrar tecidos','Mostrar costuras']) text(new RegExp(n),'Vista(2D): '+n,'[role=menuitem]'); await closeAll()
Array.from(document.querySelectorAll('.seg button')).find(b=>/3D/.test(b.innerText)).click(); await W(1500)
document.querySelectorAll('.icon-tab')[1].click(); await W(800); text(/Adicionar camada/,'Adicionar camada'); has('.lrow',4,'.lrow x4'); has('.mask-handle',1,'.mask-handle')
const add=Array.from(document.querySelectorAll('button')).find(b=>/Adicionar camada/.test(b.innerText)); add.click(); await W(400); for(const n of ['Padrão','Designs','Caneta','Texto','Grupo']) text(new RegExp('^'+n),'Adicionar camada: '+n,'[role=menuitem]'); await closeAll()
document.querySelectorAll('.icon-tab')[0].click(); await W(800); text(/Partilhar/,'Origin: Partilhar','*'); text(/Cores do kit/i,'Origin: Cores do kit','*')
return miss.length?'missing: '+miss.join(' | '):'selectors ok'`, 500),
    step(`return 'errors '+JSON.stringify(window.__errs)`),
    { quit: true }
  ],
  // flyouts and side panels: template, pattern/design pickers, collar, shirt model, add-layer menu, saved templates, number sets (search + favourites), fabric
  flyouts: () => [
    step(`${OPEN}\n${LAYERS}\nreturn 'layers '+L().length`, 1500),
    step(`const out=[]; const closeF=async()=>{document.querySelectorAll('.flyout').forEach(f=>{const b=f.querySelector('.flyout-head button'); if(b) b.click()}); await W(250)}
const rep=async(label)=>{await W(900); const f=document.querySelectorAll('.flyout'); out.push(label+' => '+f.length+' fly: '+Array.from(f).map(x=>(x.querySelector('.flyout-head')||{innerText:'?'}).innerText.slice(0,34)+' imgs '+x.querySelectorAll('img').length).join(' ; ')); await closeF()}
let out3; const btn=(re)=>Array.from(document.querySelectorAll('button')).find(x=>re.test(x.innerText))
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

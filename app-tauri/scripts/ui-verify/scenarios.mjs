import { step, OPEN, LAYERS } from './common.mjs'

// Every scenario returns the KC_SCRIPT steps. Each js step returns a string that ends up in the .log (one line per step).
export const scenarios = {
  // the 7 tabs: length of the page text (a hash would change with the version shown in the header)
  tabs: () => [
    step(`${OPEN}\nreturn window.__kc.getState().teams.length+' teams'`, 1500),
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => step(`const b=document.querySelectorAll('.icon-tab'); b[${i}]&&b[${i}].click(); await W(2500); return 'tab ${i} '+document.body.innerText.replace(/v\\d+\\.\\d+\\.\\d+/,'').length`, 500)),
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

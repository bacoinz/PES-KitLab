// Shared bits of the UI verification scenarios (they run inside the app through KC_SCRIPT, see CLAUDE.md).
export const H = `const H=(t)=>{let h=0;for(const c of t)h=(h*31+c.charCodeAt(0))|0;return t.length+':'+h};const W=(ms)=>new Promise(r=>setTimeout(r,ms));const until=async(f,ms=10000)=>{const t0=Date.now();for(;;){const v=f();if(v)return v;if(Date.now()-t0>ms)return null;await W(100)}};`
// install error capture, open the first team named like "Benfica" in the editor
export const OPEN = `window.__errs=[];const _o=console.error;console.error=(...a)=>{window.__errs.push(a.map(x=>String(x&&x.stack||x)).join(' ').slice(0,300));_o(...a)};window.addEventListener('error',e=>window.__errs.push('E '+e.message))
for(let i=0;i<120;i++){const t=window.__kc.getState().teams; if(t.length){await window.__kc.getState().openTeam(t.find(x=>x.name.includes('Benfica'))||t[0]); window.__kc.getState().setView('editor'); break} await W(500)}
await W(1500)`
// the kit of the test: a template plus one layer of every kind (text, image, pattern, texture, shape, design, vector, group)
export const LAYERS = `const st=window.__kc.getState()
st.updateKit(st.activeSlot,(k)=>{const T=window.__kcTest;let n=T.applyTemplate(k,T.TEMPLATES[1].id,'#c8102e','#ffffff','#111111');const b=(kind,more)=>({id:'t'+kind,kind,part:'torso',visible:true,opacity:1,color:'#ffd400',pattern:kind==='pattern'?'stripes':'dots',count:3,width:40,shape:'band',text:'TEXTO',size:kind==='image'?300:60,dx:0,dy:0,rotation:0,zones:['front','back'],...more});
 return {...n,layers:[b('text',{x:1024,y:1350,size:90}),b('image'),b('pattern'),b('texture',{pattern:'dots'}),b('shape'),b('design',{design:'vbands'}),b('vector',{vpaths:[]}),{id:'tgroup',kind:'group',part:'torso',visible:true,opacity:1,color:'#888888',name:'Grupo 1'}]}}); await W(1500)`
export const L = `const L=()=>window.__kc.getState().project.kits.find(k=>k.slot===window.__kc.getState().activeSlot).layers;`
export const step = (body, wait = 300) => ({ wait, js: `(async()=>{${H}${L}\n${body}\n})()` })

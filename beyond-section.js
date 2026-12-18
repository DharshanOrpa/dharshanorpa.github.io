(function(){
'use strict';
const $=id=>document.getElementById('be-'+id);
const categories=['Tecnología solidaria','Bienestar animal','Medio ambiente','Voluntariado'];
const states=['Propuesta','En evaluación','En ejecución','Finalizada'];
const defaultData=()=>({version:1,settings:{paypal:'https://www.paypal.com/donate/?hosted_button_id=YAVZYEKWGBYXU',playlist:'',whatsapp:'',email:'',showYape:true,showPlin:true},initiatives:[],proposals:[]});
function node(tag,txt,cls){const n=document.createElement(tag);if(txt!=null)n.textContent=String(txt);if(cls)n.className=cls;return n}
function link(raw){try{let u=new URL(raw,location.href);return raw&&['https:','http:'].includes(u.protocol)?u:null}catch{return null}}
function imageUrl(raw){if(typeof raw==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(raw))return raw;return link(raw)?.href||''}
function img(raw,alt){const src=imageUrl(raw);if(!src)return null;const n=node('img');n.src=src;n.alt=alt;n.loading='lazy';n.onerror=()=>n.remove();return n}
function youtubeId(raw){const u=link(raw);if(!u)return '';const h=u.hostname.toLowerCase();const id=h==='youtu.be'?u.pathname.split('/')[1]:['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(h)?u.searchParams.get('v')||u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1]:'';return /^[\w-]{11}$/.test(id||'')?id:''}
function playlistUrl(raw){const u=link(raw);return u&&['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)&&u.searchParams.get('list')?u.href:''}
function paypalUrl(raw){const u=link(raw);return u&&u.protocol==='https:'&&['paypal.com','www.paypal.com'].includes(u.hostname)?u.href:''}
function whats(raw){const u=link(raw);if(u&&['wa.me','api.whatsapp.com','web.whatsapp.com'].includes(u.hostname))raw=u.hostname==='wa.me'?u.pathname.slice(1):u.searchParams.get('phone')||'';const n=String(raw||'').replace(/[\s()+-]/g,'');return /^\d{8,15}$/.test(n)?n:''}
function email(raw){return /^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(String(raw||''))?raw:''}
function options(sel,vals){for(const v of vals){const o=node('option',v);o.value=v;sel.append(o)}}
function validateData(d){if(!d||!Array.isArray(d.initiatives))throw Error('El archivo no es beyond.json válido.');return {...d,version:1,settings:{...defaultData().settings,...d.settings},initiatives:d.initiatives.filter(p=>p&&typeof p==='object').map(p=>({...p,photos:Array.isArray(p.photos)?p.photos.filter(x=>typeof x==='string'):[],videos:Array.isArray(p.videos)?p.videos.filter(x=>typeof x==='string'):[]})),proposals:Array.isArray(d.proposals)?d.proposals.filter(p=>p&&typeof p==='object'):[]}}
async function loadData(){const r=await fetch('beyond.json',{cache:'no-store'});if(!r.ok)throw Error('No se pudo cargar beyond.json (HTTP '+r.status+').');return validateData(await r.json())}
async function profile(){try{const r=await fetch('projects.json',{cache:'no-store'});if(r.ok)return (await r.json()).profile||{}}catch{}return {}}
async function copyText(text){try{await navigator.clipboard.writeText(text);return true}catch{const a=node('textarea');a.value=text;document.body.append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();return ok}}

const section=document.getElementById('impacto-social');
function mountProjectFilter(){
 const section=document.getElementById('proyectos'),filters=document.getElementById('filters'),box=document.getElementById('pc-mobile-filter'),select=document.getElementById('pc-category');
 if(!section||!filters||!box||!select)return;
 const buttons=()=>Array.from(filters.querySelectorAll('button'));
 function syncSelection(){const list=buttons(),i=list.findIndex(b=>b.getAttribute('aria-pressed')==='true');if(i>=0)select.value=String(i);}
 function build(){const list=buttons();if(!list.length){box.hidden=true;section.classList.remove('pc-filter-ready');return}
  select.replaceChildren();list.forEach((b,i)=>{const option=node('option',i===0&&b.textContent.trim()==='Todos'?'Todos los proyectos':b.textContent.trim());option.value=String(i);select.append(option)});
  syncSelection();box.hidden=false;section.classList.add('pc-filter-ready');
 }
 select.addEventListener('change',()=>{const b=buttons()[Number(select.value)];if(b)b.click()});
 filters.addEventListener('click',()=>queueMicrotask(syncSelection));
 if(typeof MutationObserver!=='undefined')new MutationObserver(build).observe(filters,{childList:true});
 build();
}
mountProjectFilter();
function mountCarousel(id,cardSelector){
 const track=document.getElementById(id),controls=document.querySelector('[data-carousel-controls="'+id+'"]');
 if(!track||!controls)return;
 const prev=controls.querySelector('[data-carousel-prev]'),next=controls.querySelector('[data-carousel-next]'),count=controls.querySelector('[data-carousel-count]');
 const cards=()=>Array.from(track.querySelectorAll(cardSelector));
 const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 let rafPending=false,pointer=null,dragged=false;
 function metrics(){
  const list=cards(),rect=track.getBoundingClientRect(),width=track.clientWidth;
  const sizes=list.map((card,i)=>({i,r:card.getBoundingClientRect()}));
  const visible=sizes.filter(x=>Math.min(x.r.right,rect.right)-Math.max(x.r.left,rect.left)>=Math.min(x.r.width||x.r.right-x.r.left,width)*.52);
  const nearest=sizes.reduce((best,x)=>!best||Math.abs(x.r.left-rect.left)<Math.abs(best.r.left-rect.left)?x:best,null);
  const first=visible[0]?.i??nearest?.i??0,last=visible.at(-1)?.i??first;
  const cardWidth=sizes[0]?(sizes[0].r.width||sizes[0].r.right-sizes[0].r.left):0;
  const pitch=sizes.length>1?Math.abs(sizes[1].r.left-sizes[0].r.left):cardWidth;
  const page=pitch>0?Math.max(1,Math.round((width+Math.max(0,pitch-cardWidth))/pitch)):1;
  return {list,rect,first,last,page};
 }
 function update(){const {list,first,last}=metrics(),width=track.clientWidth,max=Math.max(0,track.scrollWidth-width);controls.hidden=!list.length||!width||max<3;if(!list.length){count.textContent='';return}const label=(first===last?String(first+1):(first+1)+'–'+(last+1))+' de '+list.length;if(count.textContent!==label)count.textContent=label;prev.disabled=track.scrollLeft<3;next.disabled=track.scrollLeft>=max-3;}
 function schedule(){if(rafPending)return;rafPending=true;requestAnimationFrame(()=>{rafPending=false;update()})}
 function step(direction){const {list,rect,first,page}=metrics();if(!list.length)return;const target=Math.max(0,Math.min(list.length-1,first+direction*page));track.scrollTo({left:track.scrollLeft+list[target].getBoundingClientRect().left-rect.left,behavior:reduced()?'auto':'smooth'})}
 prev.onclick=()=>step(-1);next.onclick=()=>step(1);
 track.addEventListener('scroll',schedule,{passive:true});
 // Native touch scrolling retains momentum. A swipe beginning on a button is not a tap.
 track.addEventListener('pointerdown',e=>{pointer={x:e.clientX,y:e.clientY,id:e.pointerId};dragged=false},{passive:true});
 track.addEventListener('pointermove',e=>{if(pointer&&pointer.id===e.pointerId&&Math.abs(e.clientX-pointer.x)>12)dragged=true},{passive:true});
 track.addEventListener('pointercancel',()=>{if(pointer)dragged=true;pointer=null},{passive:true});
 track.addEventListener('pointerup',()=>{pointer=null},{passive:true});
 track.addEventListener('click',e=>{if(dragged&&e.detail!==0&&e.target.closest('button,a')){e.preventDefault();e.stopImmediatePropagation();dragged=false}},true);
 if(typeof MutationObserver!=='undefined')new MutationObserver(()=>{track.scrollLeft=0;schedule()}).observe(track,{childList:true});
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(schedule).observe(track);
 window.addEventListener('resize',schedule);schedule();
}
mountCarousel('grid','.project');mountCarousel('be-initiativeList','.be-card');mountCarousel('be-communityList','.be-card');
function renderCommunity(){
 const grid=$('communityList'),empty=$('communityEmpty');
 const list=data.proposals.filter(p=>p.published===true&&p.consent===true&&String(p.title||'').trim()&&String(p.summary||'').trim()).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
 grid.replaceChildren();grid.hidden=!list.length;empty.hidden=!!list.length;empty.textContent='Aún no hay propuestas aprobadas. ¿Conoces una causa? Compártela de forma privada.';
 for(const p of list){
 const c=node('article',null,'be-card be-comment');
 c.append(node('div',String(p.status||'Propuesta'),'be-status'),node('h3',p.title),node('p',p.summary,'be-comment-summary'));
 const meta=[p.author||'Comunidad',p.location,p.date].filter(Boolean).join(' · ');c.append(node('p',meta,'be-comment-meta'));grid.append(c);
 }
}
const qrMethods={yape:{label:'Yape',src:'yape-qr.webp'},plin:{label:'Plin',src:'plin-qr.webp'}};
section.querySelectorAll('[data-qr]').forEach(b=>b.addEventListener('click',()=>{const method=qrMethods[b.dataset.qr];if(!method)return;$('qrTitle').textContent='Donación voluntaria · '+method.label;$('qrImage').src=method.src;$('qrImage').alt='Código QR original de '+method.label;$('qrOriginal').href=method.src;$('qrDownload').href=method.src;const dlg=$('qrDialog');if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','')}));
$('closeQr').onclick=()=>{const dlg=$('qrDialog');if(dlg.close)dlg.close();else dlg.removeAttribute('open')};

function selectPanel(panel){for(const id of ['overview','proposalPanel','support'])$(id).hidden=id!==panel;section.querySelectorAll('.be-tab').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.bePanel===panel)));}
section.querySelectorAll('[data-be-panel]').forEach(b=>b.addEventListener('click',()=>{selectPanel(b.dataset.bePanel);if(!b.classList.contains('be-tab'))section.querySelector('.be-tab[aria-pressed="true"]').focus();}));

'use strict';
let data=defaultData();
options($('filterCat'),categories);options($('filterStatus'),states);options($('category'),categories);
function detail(p){const d=$('detailBody');const title=node('h2',p.title);title.id='be-detailTitle';d.replaceChildren(node('p',p.category,'be-status'),title,node('p',[p.location,p.status].filter(Boolean).join(' · '),'be-note'));
for(const [k,l] of [['description','Desafío'],['solution','Solución o plan de acción'],['impact','Avances y resultados'],['resources','Uso de recursos']])if(p[k])d.append(node('h3',l),node('p',p[k],'be-message'));
if(p.credit)d.append(node('p','Propuesta compartida por '+p.credit,'be-note'));
if(p.photos.length||p.videos.length)d.append(node('h3','Evidencias'));
const g=node('div',null,'be-gallery');for(const raw of p.photos){const i=img(raw,'Evidencia de '+p.title);if(i){const a=node('a');a.href=i.src;a.target='_blank';a.rel='noopener noreferrer';a.append(i);g.append(a)}}d.append(g);
for(const raw of p.videos){const id=youtubeId(raw);if(!id)continue;const f=node('iframe',null,'be-video');f.src='https://www.youtube-nocookie.com/embed/'+id;f.title='Video de '+p.title;f.loading='lazy';f.allow='accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';f.allowFullscreen=true;d.append(f);const a=node('a','Ver en YouTube ↗');a.href='https://www.youtube.com/watch?v='+id;a.target='_blank';a.rel='noopener noreferrer';d.append(a)}
if($('detail').showModal)$('detail').showModal();else $('detail').setAttribute('open','')}
$('closeDetail').onclick=()=>$('detail').close();
function render(){const list=data.initiatives.filter(p=>p.published===true&&p.title&&(!$('filterCat').value||p.category===$('filterCat').value)&&(!$('filterStatus').value||p.status===$('filterStatus').value));const grid=$('initiativeList');grid.replaceChildren();grid.hidden=!list.length;$('empty').hidden=!!list.length;$('empty').textContent=data.initiatives.some(p=>p.published===true)?'No hay iniciativas para los filtros seleccionados.':'Aún no hay iniciativas publicadas. Las primeras causas y sus evidencias aparecerán aquí.';
for(const p of list){const c=node('article',null,'be-card');const i=img(p.photos[0],p.title);if(i){i.className='be-cover';c.append(i)}c.append(node('p',p.status+' · '+p.category,'be-status'),node('h3',p.title),node('p',p.location,'be-note'),node('p',String(p.description||'').slice(0,180)+(String(p.description||'').length>180?'…':'')));const b=node('button','Ver iniciativa y evidencias','be-button be-secondary');b.onclick=()=>detail(p);c.append(b);grid.append(c)}}
$('filterCat').onchange=$('filterStatus').onchange=render;
function setContact(){const wa=document.querySelector('#socials a[aria-label="WhatsApp"]')?.href||'',mail=document.querySelector('#socials a[aria-label="Correo electrónico"]')?.getAttribute('href')||'';const n=whats(data.settings.whatsapp)||whats(wa),e=email(data.settings.email)||email(mail.replace(/^mailto:/i,''));return {n,e}}
$('proposal').addEventListener('submit',ev=>{ev.preventDefault();const msg=['BEYOND ENGINEERING — Propuesta de causa','Nombre: '+($('person').value.trim()||'No indicado'),'Área: '+$('category').value,'Ubicación aproximada: '+$('place').value.trim(),'Desafío: '+$('problem').value.trim()].join('\n');$('draft').value=msg;const {n,e}=setContact();$('waSend').hidden=!n;$('emailSend').hidden=!e;if(n)$('waSend').href='https://wa.me/'+n+'?text='+encodeURIComponent(msg);if(e)$('emailSend').href='mailto:'+e+'?subject='+encodeURIComponent('Propuesta de causa | Beyond Engineering')+'&body='+encodeURIComponent(msg);$('formStatus').textContent=n||e?'Se abrirá el canal elegido; debes confirmar el envío allí.':'Los canales de contacto no están disponibles. Puedes copiar la propuesta.';$('submission').hidden=false;$('submission').scrollIntoView({behavior:'smooth',block:'nearest'})});
$('proposal').addEventListener('input',()=>{$('submission').hidden=true});
$('copyDraft').onclick=async()=>{$('formStatus').textContent=await copyText($('draft').value)?'Mensaje copiado.':'Selecciona el texto y cópialo manualmente.'};
(async()=>{try{data=await loadData();render();renderCommunity();$('yapeMethod').hidden=data.settings.showYape===false;$('plinMethod').hidden=data.settings.showPlin===false;const pay=paypalUrl(data.settings.paypal);if(pay){$('paypal').href=pay;$('paypal').hidden=false;$('paypalMethod').hidden=false}const pl=playlistUrl(data.settings.playlist);if(pl){$('playlist').href=pl;$('playlist').hidden=false}}catch(e){$('empty').textContent='Las iniciativas no están disponibles en este momento.';$('communityEmpty').textContent='Las propuestas no están disponibles en este momento.';$('filterStatus').disabled=$('filterCat').disabled=true}$('prepare').disabled=false})()

})();

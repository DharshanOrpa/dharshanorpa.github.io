'use strict';
const $=id=>document.getElementById(id);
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

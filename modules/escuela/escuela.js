(()=>{'use strict';
// Veyra · Escuela en la web: los aviones 3D del plan Escuela (Cirrus SR20 y SR22T). Se entra con la cuenta Veyra de la app
// (la misma de la app, de premium.html y del módulo del A320): el plan vive en esa cuenta y lo abren el plan Escuela y el
// Global. La función escuela-premium-acceso del proyecto principal le pregunta a la app por la cuenta y da un pase para la
// carpeta del avión; el visor corre aquí con esa carpeta como base, sin cambiarle nada. Un avión a la vez, y lo que el
// visor guarda en el equipo queda aparte por avión y por cuenta. Aquí no hay credenciales con privilegios: solo la llave
// pública de la app.
const APP_URL='https://ogdncxrhdnnpphvuhvpf.supabase.co';
const APP_KEY='sb_publishable_sMiuK0h-FlN0LKyiEmgRWQ_oY9MTGvL';
const ACCESS_URL='https://japjyiccjwnhbfpwqtti.supabase.co/functions/v1/escuela-premium-acceso';
const AVIONES={
 sr20:{corto:'SR20',nombre:'Cirrus SR20',videos:'../../cirrus-sr20.html',imagen:'sr20.jpg',alt:'El Cirrus SR20 de Veyra en 3D'},
 sr22t:{corto:'SR22T',nombre:'Cirrus SR22T',videos:'',imagen:'sr22t.jpg',alt:'El Cirrus SR22T de Veyra en 3D, visto desde atrás'},
};
const LLAVE_AVION='veyra.escuela.avion';
const SANDBOX='allow-scripts allow-same-origin allow-downloads allow-modals allow-popups allow-popups-to-escape-sandbox';
const $=id=>document.getElementById(id),db=window.supabase?.createClient(APP_URL,APP_KEY);
let userId=null,authorized=false,opening=false,generation=0,avion=inicial();

function inicial(){
 const pedido=new URLSearchParams(location.search).get('avion');
 if(pedido&&Object.hasOwn(AVIONES,pedido))return pedido;
 try{const guardado=localStorage.getItem(LLAVE_AVION);if(guardado&&Object.hasOwn(AVIONES,guardado))return guardado;}catch{}
 return 'sr20';
}
// La foto del avión escogido; al cambiar, se funde (las dos ya quedaron bajadas al abrir la página).
function foto(a){
 const img=$('planeImg');if(img.getAttribute('src')===a.imagen)return;
 img.classList.add('cambiando');
 setTimeout(()=>{img.src=a.imagen;img.alt=a.alt;const ver=()=>img.classList.remove('cambiando');if(img.complete)ver();else{img.onload=ver;img.onerror=ver;}},120);
}
function pintar(){
 const a=AVIONES[avion];
 document.querySelectorAll('[data-avion]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.avion===avion)));
 foto(a);$('planeTag').textContent=a.corto;$('planeEyebrow').textContent=a.nombre+' · Avión 3D';
 $('videosLink').hidden=!a.videos;if(a.videos)$('videosLink').href=a.videos;
 $('enter').setAttribute('aria-label','Entrar al avión 3D del '+a.nombre);
}
function escoger(nuevo){
 if(!Object.hasOwn(AVIONES,nuevo)||nuevo===avion||opening)return;
 avion=nuevo;try{localStorage.setItem(LLAVE_AVION,nuevo);}catch{}
 try{const u=new URL(location.href);u.searchParams.set('avion',nuevo);history.replaceState(null,'',u);}catch{}
 $('moduleStatus').textContent='';pintar();
}
function marco(){
 const f=document.createElement('iframe');f.id='visorFrame';f.title='Avión 3D';
 f.setAttribute('allow','fullscreen; autoplay; web-share');f.setAttribute('sandbox',SANDBOX);return f;
}
// Cerrar suelta el visor entero (memoria y gráficos): se cambia el marco por uno vacío.
function closeViewer(){generation++;const f=$('visorFrame');if(f)f.replaceWith(marco());$('viewer').hidden=true;document.body.style.overflow='';}
function showLogin(show){$('loginForm').hidden=!show;$('accountHelp').hidden=!show;}
function locked(message){authorized=false;closeViewer();$('access').hidden=false;$('status').textContent=message;}
async function checkAccess(){
 if(!db){locked('No se pudo conectar. Recarga la página.');return false;}
 const {data:{user},error}=await db.auth.getUser();
 if(error||!user){userId=null;locked('Inicia sesión con tu cuenta Veyra.');showLogin(true);$('logout').hidden=true;$('requestAccess').hidden=true;return false;}
 userId=user.id;$('logout').hidden=false;
 const {data,error:accessError}=await db.rpc('veyra_premium_paquetes');
 if(accessError){locked('No pudimos verificar tu acceso. Vuelve a intentar.');return false;}
 authorized=data?.escuela?.active===true;
 if(!authorized){locked('Tu cuenta todavía no tiene el plan Escuela.');showLogin(false);$('requestAccess').hidden=false;return false;}
 $('access').hidden=true;$('requestAccess').hidden=true;$('status').textContent='';return true;
}
// Pide el pase del avión. Si la sesión venció, la renueva una vez y vuelve a pedir.
async function pase(elegido){
 for(let attempt=0;attempt<2;attempt++){
  const {data:{session}}=await db.auth.getSession();
  if(!session)return {status:'session'};
  const response=await fetch(ACCESS_URL,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({avion:elegido})});
  const body=await response.json().catch(()=>({}));
  if(response.status===401&&attempt===0){await db.auth.refreshSession().catch(()=>null);continue;}
  if(response.ok&&body.status==='ok')return body;
  return {status:typeof body.status==='string'?body.status:'unavailable'};
 }
 return {status:'session'};
}
// Los avisos propios van en español; un fallo de red del navegador se dice con palabras de aquí.
class Aviso extends Error{}
const esBase=b=>typeof b==='string'&&b.startsWith(ACCESS_URL+'/v/')&&b.endsWith('/')&&/^[A-Za-z0-9._~:\/-]+$/.test(b);
// Lo primero que corre en el visor: lo que guarde en el equipo queda aparte por avión y por cuenta.
function ajustes(prefijo,elegido){
 return '(function(){var P='+prefijo+';try{var S=Storage.prototype,ls=window.localStorage,g=S.getItem,s=S.setItem,r=S.removeItem,k=S.key,c=S.clear,largo=Object.getOwnPropertyDescriptor(S,"length");'
  +'var mio=function(t){return t===ls;};var propias=function(t){var out=[];for(var i=0,n=largo.get.call(t);i<n;i++){var x=k.call(t,i);if(x!==null&&x.indexOf(P)===0)out.push(x.slice(P.length));}return out;};'
  +'S.getItem=function(key){return g.call(this,mio(this)?P+String(key):key);};S.setItem=function(key,v){return s.call(this,mio(this)?P+String(key):key,v);};'
  +'S.removeItem=function(key){return r.call(this,mio(this)?P+String(key):key);};S.key=function(i){if(!mio(this))return k.call(this,i);var p=propias(this);return i>=0&&i<p.length?p[i]:null;};'
  +'S.clear=function(){if(!mio(this))return c.call(this);var t=this;propias(t).forEach(function(x){r.call(t,P+x);});};'
  +'Object.defineProperty(S,"length",{configurable:true,enumerable:largo.enumerable,get:function(){return mio(this)?propias(this).length:largo.get.call(this);}});}catch(e){}'
  +'try{window.VEYRA_ESCUELA=Object.freeze({avion:'+elegido+'});}catch(e){}})();';
}
// El visor tal cual, con la carpeta del avión como base: cada archivo que pida por su nombre llega por el pase.
function prepararVisor(html,base,elegido,cuenta){
 const json=v=>JSON.stringify(v).replace(/</g,'\\u003c');
 const cabeza='<base href="'+base+'"><script>'+ajustes(json('veyra.escuela.'+elegido+'.'+cuenta+'.'),json(elegido))+'<\/script>';
 const head=/<head(?:\s[^>]*)?>/i.exec(html);
 if(head){const fin=head.index+head[0].length;return html.slice(0,fin)+cabeza+html.slice(fin);}
 const doctype=/^\s*<!doctype[^>]*>/i.exec(html);
 if(doctype){const fin=doctype.index+doctype[0].length;return html.slice(0,fin)+'<head>'+cabeza+'</head>'+html.slice(fin);}
 return '<!doctype html><head>'+cabeza+'</head>'+html;
}
async function abrir(){
 if(opening)return;opening=true;const turn=++generation,elegido=avion;
 const botones=[...document.querySelectorAll('#enter,[data-avion]')];botones.forEach(b=>b.disabled=true);
 $('moduleStatus').textContent='Preparando tu avión…';
 try{
  if(!await checkAccess()||turn!==generation){$('moduleStatus').textContent='';if(!authorized){$('access').scrollIntoView({behavior:'smooth',block:'center'});if(!$('loginForm').hidden)$('email').focus({preventScroll:true});}return;}
  const answer=await pase(elegido);if(turn!==generation)return;
  if(answer.status==='locked'){$('moduleStatus').textContent='';await checkAccess();return;}
  if(answer.status==='session'){$('moduleStatus').textContent='';userId=null;locked('Tu sesión venció. Vuelve a entrar.');showLogin(true);$('logout').hidden=true;$('requestAccess').hidden=true;return;}
  if(answer.status==='empty')throw new Aviso('El '+AVIONES[elegido].corto+' todavía no está en el sitio.');
  if(answer.status!=='ok'||answer.avion!==elegido||!esBase(answer.base))throw new Aviso('El avión no está disponible en este momento. Intenta de nuevo más tarde.');
  $('moduleStatus').textContent='Cargando el '+AVIONES[elegido].corto+'…';
  const response=await fetch(answer.base+'index.html',{cache:'no-store'});if(!response.ok)throw new Aviso('No se pudo abrir el avión. Intenta de nuevo.');
  const html=await response.text();if(turn!==generation)return;
  const f=marco();f.title='Avión 3D · '+AVIONES[elegido].nombre;f.srcdoc=prepararVisor(html,answer.base,elegido,userId);
  $('visorFrame').replaceWith(f);$('viewerTitle').textContent=AVIONES[elegido].nombre;$('viewer').hidden=false;document.body.style.overflow='hidden';
  $('moduleStatus').textContent='';$('closeViewer').focus({preventScroll:true});
 }catch(e){$('moduleStatus').textContent=e instanceof Aviso?e.message:'No hay conexión o el avión no respondió. Vuelve a intentar.';}
 finally{opening=false;botones.forEach(b=>b.disabled=false);}
}
$('loginForm').onsubmit=async e=>{e.preventDefault();if(!db)return;$('loginButton').disabled=true;$('status').textContent='Verificando…';try{const {error}=await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});$('password').value='';if(error){$('status').textContent='Revisa tu correo y contraseña.';return;}await checkAccess();}catch{$('status').textContent='No hay conexión. Vuelve a intentar.';}finally{$('loginButton').disabled=false;}};
$('logout').onclick=async()=>{locked('Sesión cerrada.');await db.auth.signOut({scope:'local'});location.reload();};
$('closeViewer').onclick=()=>{closeViewer();$('enter').focus({preventScroll:true});};
$('enter').onclick=abrir;
document.querySelectorAll('[data-avion]').forEach(b=>b.onclick=()=>escoger(b.dataset.avion));
db?.auth.onAuthStateChange((event,session)=>{if(userId&&(!session||session.user.id!==userId))locked('Tu sesión cambió. Vuelve a entrar.');});
setInterval(()=>{if(authorized&&!document.hidden)checkAccess().catch(()=>locked('No pudimos verificar tu acceso.'));},60000);
pintar();
Object.values(AVIONES).forEach(a=>{const i=new Image();i.src=a.imagen;});
checkAccess().catch(()=>locked('No pudimos verificar tu acceso. Recarga la página.'));
})();

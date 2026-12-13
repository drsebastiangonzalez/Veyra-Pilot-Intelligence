(()=>{'use strict';
// Veyra · A320 Procedures & Operations en la web. Se entra con la cuenta Veyra de la app (la misma de la app y de
// premium.html): el Premium vive en esa cuenta, lo habilite un administrador, un pago en la web o una suscripción de Apple.
// Los archivos Premium los firma por 15 minutos la función a320-premium-acceso del proyecto principal, que antes le
// pregunta a la app si la cuenta tiene Premium. Aquí no hay credenciales con privilegios: solo la llave pública de la app.
const APP_URL='https://ogdncxrhdnnpphvuhvpf.supabase.co';
const APP_KEY='sb_publishable_sMiuK0h-FlN0LKyiEmgRWQ_oY9MTGvL';
const ACCESS_URL='https://japjyiccjwnhbfpwqtti.supabase.co/functions/v1/a320-premium-acceso';
const $=id=>document.getElementById(id),db=window.supabase?.createClient(APP_URL,APP_KEY);
let userId=null,authorized=false,opening=false,generation=0;
function closeViewer(){generation++;$('moduleFrame').srcdoc='';$('viewer').hidden=true;document.body.style.overflow='';}
function showLogin(show){$('loginForm').hidden=!show;$('accountHelp').hidden=!show;}
function locked(message){authorized=false;closeViewer();$('dashboard').hidden=true;$('access').hidden=false;$('status').textContent=message;}
async function checkAccess(){
 if(!db){locked('No se pudo conectar. Recarga la página.');return false;}
 const {data:{user},error}=await db.auth.getUser();
 if(error||!user){userId=null;locked('Inicia sesión con tu cuenta Veyra.');showLogin(true);$('logout').hidden=true;$('requestAccess').hidden=true;return false;}
 userId=user.id;$('logout').hidden=false;
 const {data,error:accessError}=await db.rpc('veyra_premium_status');
 if(accessError){locked('No pudimos verificar tu acceso. Vuelve a intentar.');return false;}
 authorized=data===true;
 if(!authorized){locked('Tu cuenta todavía no tiene acceso activo a A320 Procedures & Operations.');showLogin(false);$('requestAccess').hidden=false;return false;}
 $('access').hidden=true;$('dashboard').hidden=false;$('requestAccess').hidden=true;return true;
}
// Pide las direcciones firmadas del recurso. Si la sesión venció, la renueva una vez y vuelve a pedir.
async function signedFiles(name){
 for(let attempt=0;attempt<2;attempt++){
  const {data:{session}}=await db.auth.getSession();
  if(!session)return {status:'session'};
  const response=await fetch(ACCESS_URL,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({recurso:name})});
  const body=await response.json().catch(()=>({}));
  if(response.status===401&&attempt===0){await db.auth.refreshSession().catch(()=>null);continue;}
  if(response.ok&&body.status==='ok'&&Array.isArray(body.archivos))return body;
  return {status:typeof body.status==='string'?body.status:'unavailable'};
 }
 return {status:'session'};
}
$('loginForm').onsubmit=async e=>{e.preventDefault();if(!db)return;$('loginButton').disabled=true;$('status').textContent='Verificando…';try{const {error}=await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});$('password').value='';if(error){$('status').textContent='Revisa tu correo y contraseña.';return;}await checkAccess();}catch{$('status').textContent='No hay conexión. Vuelve a intentar.';}finally{$('loginButton').disabled=false;}};
$('logout').onclick=async()=>{locked('Sesión cerrada.');await db.auth.signOut({scope:'local'});location.reload();};
$('closeViewer').onclick=closeViewer;
async function openModule(name){
 if(opening||!['flows','cockpit'].includes(name))return;opening=true;const turn=++generation;
 document.querySelectorAll('[data-module]').forEach(b=>b.disabled=true);$('moduleStatus').textContent='Preparando tu recurso…';
 try{
  if(!await checkAccess()||turn!==generation)return;
  const answer=await signedFiles(name);if(turn!==generation)return;
  if(answer.status==='locked'){await checkAccess();return;}
  if(answer.status==='session'){userId=null;locked('Tu sesión venció. Vuelve a entrar.');showLogin(true);$('logout').hidden=true;$('requestAccess').hidden=true;return;}
  if(answer.status!=='ok')throw Error('El recurso todavía no está disponible. Intenta de nuevo más tarde.');
  const urls=Object.fromEntries(answer.archivos.map(d=>[d.path.split('/').pop(),d.signedUrl]));
  if(!urls['index.html'])throw Error('El recurso todavía no está disponible. Intenta de nuevo más tarde.');
  const response=await fetch(urls['index.html'],{cache:'no-store'});if(!response.ok)throw Error('No se pudo abrir el recurso.');
  let html=await response.text();if(turn!==generation)return;
  const doc=new DOMParser().parseFromString(html,'text/html');
  if(name==='cockpit'){
   doc.querySelectorAll('script[src]').forEach(el=>{const key=el.getAttribute('src').split('?')[0];if(!urls[key])throw Error('Falta un archivo de la cabina.');el.setAttribute('src',urls[key]);});
   const config=doc.createElement('script');config.textContent='window.VEYRA_ASSETS='+JSON.stringify(urls).replace(/</g,'\\u003c')+';';doc.head.prepend(config);
  }else{
   // Keep progress separate for each signed-in account on this device.
   doc.querySelectorAll('script:not([src])').forEach(el=>{el.textContent=el.textContent.replace('const KEY="veyra.a320.flows.v1";',`const KEY=${JSON.stringify('veyra.a320.flows.v1.'+userId)};`);});
  }
  $('moduleFrame').srcdoc='<!doctype html>'+doc.documentElement.outerHTML;$('viewerTitle').textContent=name==='cockpit'?'Cabina A320':'Flow Patterns';$('viewer').hidden=false;document.body.style.overflow='hidden';$('moduleStatus').textContent='';
 }catch(e){$('moduleStatus').textContent=e.message||'No se pudo abrir el recurso.';}
 finally{opening=false;document.querySelectorAll('[data-module]').forEach(b=>b.disabled=false);}
}
document.querySelectorAll('[data-module]').forEach(b=>b.onclick=()=>openModule(b.dataset.module));
db?.auth.onAuthStateChange((event,session)=>{if(userId&&(!session||session.user.id!==userId))locked('Tu sesión cambió. Vuelve a entrar.');});
setInterval(()=>{if(authorized&&!document.hidden)checkAccess().catch(()=>locked('No pudimos verificar tu acceso.'));},60000);
checkAccess().catch(()=>locked('No pudimos verificar tu acceso. Recarga la página.'));
})();

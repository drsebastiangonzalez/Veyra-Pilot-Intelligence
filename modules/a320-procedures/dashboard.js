(()=>{'use strict';
// Veyra · A320 Procedures & Operations en la web: el espacio de cada miembro. Se entra con la cuenta Veyra de la app (la
// misma de premium.html): el Premium vive en esa cuenta, lo habilite un administrador, un pago en la web o Apple.
// Los archivos Premium los firma por 15 minutos la función a320-premium-acceso del proyecto principal, que antes le
// pregunta a la app si la cuenta tiene Premium. Aquí no hay credenciales con privilegios: solo la llave pública de la app.
// El nombre sale del perfil de la cuenta y las fechas, de su Premium: cada cuenta solo puede leer lo suyo. El nombre completo
// para la constancia lo escribe el alumno cuando quiera, y va con su avance. El número de su documento no: se pide al final, es
// opcional y solo viaja al servidor cuando genera la constancia. En este equipo no queda guardado.
// La ruta son siete pasos en orden. El orden es una guía, no un candado: se puede entrar a cualquiera. El avance lo guarda
// cada módulo en este dispositivo, aparte para cada cuenta; esta página lo lee, dibuja la gráfica y lo guarda en la cuenta.
// Con los siete pasos hechos se pide la constancia: quien decide si se emite es el servidor, con lo guardado en la cuenta.
const APP_URL='https://ogdncxrhdnnpphvuhvpf.supabase.co';
const APP_KEY='sb_publishable_sMiuK0h-FlN0LKyiEmgRWQ_oY9MTGvL';
const ACCESS_URL='https://japjyiccjwnhbfpwqtti.supabase.co/functions/v1/a320-premium-acceso';
const FLOW_ITEMS=435,GOAL=.75,FINAL=100,CERT_URL='../../constancia.html?c=',CERT_JS='../../constancia.js',CERT_WEB='https://veyrapilot.com/constancia.html';
// key: la línea del módulo que dice dónde guarda; store: la llave en este dispositivo, con la cuenta al final.
const MODULES={
 flows:{title:'Flow Patterns',key:'const KEY="veyra.a320.flows.v1";',store:'veyra.a320.flows.v1.',own:k=>`const KEY=${JSON.stringify(k)};`},
 cockpit:{title:'Cabina 3D'},
 ecam:{title:'El ECAM del A320',key:"const CLAVE='veyra.ecam.practica',",store:'veyra.ecam.practica.',own:k=>`const CLAVE=${JSON.stringify(k)},`},
 maniobras:{title:'Maniobras del A320',key:"const CLAVE='veyra.maniobras.practica',",store:'veyra.maniobras.practica.',own:k=>`const CLAVE=${JSON.stringify(k)},`},
 examen:{title:'Examen del A320',key:"const CLAVE='veyra.examen.a320',",store:'veyra.examen.a320.',own:k=>`const CLAVE=${JSON.stringify(k)},`}
};
// Las 23 clases de A320 Foundations, con el número que llevan en la web. La página del curso no pide cuenta y guarda un solo
// avance por equipo: es de la primera cuenta que entra aquí. Si en ese equipo entra otra, lleva el suyo aparte.
const CLASSES_KEY='veyra-a320-foundations-progress-v1',OWNER_KEY='veyra.a320.clases.de',CLASSES_URL='../a320-intro/';
const CLASSES=['Filosofía Airbus','El avión en general','El exterior del avión','Electricidad','Hidráulica','APU','Aire neumático','Aire acondicionado y presurización','Protección contra hielo y lluvia','Motores','Combustible','Tren de aterrizaje y frenos','Controles de vuelo','Vuelo automático','Indicación y registro','Navegación','Comunicaciones','Protección contra fuego','Oxígeno','Puertas, salidas y ventanas','Luces','Limitaciones','Procedimientos normales'];
const classFile=n=>'class-'+String(n).padStart(2,'0')+(n<2?'-v3':'')+'.html?v=1.0';
// Lo que se busca en la cabina, en el orden en que se mira.
const CONTROLS=[
 {id:'overhead',name:'Panel superior (overhead)',where:'Está en el techo. Toca «Overhead».',what:'Ahí se manejan la electricidad, el combustible, el aire y las luces.'},
 {id:'fcu',name:'FCU',where:'Está debajo del parabrisas, en el centro. Toca «Glareshield».',what:'Ahí se seleccionan velocidad, rumbo, altitud y velocidad vertical.'},
 {id:'pfd',name:'PFD',where:'Es la pantalla de afuera de cada piloto. Toca «Panel».',what:'Muestra actitud, velocidad y altitud.'},
 {id:'nd',name:'ND',where:'Es la pantalla que está al lado del PFD.',what:'Muestra el rumbo y la ruta.'},
 {id:'ecam',name:'ECAM',where:'Son las dos pantallas del centro, una encima de la otra.',what:'Arriba, los motores y los avisos. Abajo, cada sistema.'},
 {id:'tren',name:'Palanca del tren de aterrizaje',where:'Está a la derecha de las pantallas del centro.',what:'Sube y baja el tren.'},
 {id:'mcdu',name:'MCDU',where:'Está en el pedestal, una para cada piloto. Toca «Pedestal».',what:'Ahí se cargan la ruta y los datos del vuelo.'},
 {id:'empuje',name:'Palancas de empuje',where:'Están en el centro del pedestal.',what:'Controlan el empuje de los motores.'}
];
const STEPS=[
 {id:'avion',title:'Conoce el avión',tag:'A320 Foundations',from:0,to:2,text:'Qué es el A320, cómo piensa Airbus y cómo es el avión por fuera.',end:'Terminas este paso cuando marcas las tres clases.'},
 {id:'cabina',title:'Ubica los mandos',tag:'Cabina 3D',module:'cockpit',go:'Entrar a la cabina',text:'Entra a la cabina en 3D. Una guía te pide ocho cosas, una por una, y te dice dónde están y para qué sirven.',end:'Terminas este paso cuando encuentras las ocho.'},
 {id:'sistemas',title:'Entiende los sistemas',tag:'A320 Foundations',from:3,to:22,text:'Electricidad, hidráulica, combustible, motores, controles de vuelo: qué hace cada sistema y cómo te avisa.',end:'Terminas este paso cuando marcas las veinte clases. Las preguntas del examen salen de las clases.'},
 {id:'flujos',title:'Aprende los flujos',tag:'Flow Patterns',module:'flows',go:'Abrir los flujos',text:'Un flujo es el recorrido del piloto por los paneles, siempre en el mismo orden, para dejar el avión listo: primero el 1, después el 2.',todo:['Abre «Fundamentos»: qué es un flujo y por qué no reemplaza la lista de chequeo.','Sigue con el bloque «Preparación»: del avión apagado al avión listo.','Marca cada ítem cuando lo ubiques. En el modo práctica los tocas en orden, sin ver los números.'],end:'Terminas este paso cuando marcas los 435 ítems.'},
 {id:'ecam',title:'Lee el ECAM',tag:'ECAM',module:'ecam',go:'Abrir el ECAM',text:'Son las dos pantallas del centro. Muestran cómo está el avión y, si algo falla, te dicen qué pasa y qué se hace.',todo:['Mira qué muestra cada pantalla.','Aprende qué significa cada color y cada nivel de alerta.','Ve a «Practicar» y responde las doce preguntas.'],end:'Terminas este paso con 9 aciertos de 12.'},
 {id:'maniobras',title:'Practica las maniobras',tag:'Maniobras',module:'maniobras',go:'Abrir las maniobras',text:'Falla de motor después de V1, go-around, windshear y TCAS RA: qué hace y qué dice cada piloto, paso a paso.',todo:['Lee cada maniobra: cuándo se hace, la regla y los pasos.','Fíjate en el reparto: PF es el piloto que vuela y PM, el que supervisa.','Ve a «Practicar» y haz «¿PF o PM?».'],end:'Terminas este paso con 9 aciertos de 12 en «¿PF o PM?».'},
 {id:'examen',title:'Ponte a prueba',tag:'Examen',module:'examen',go:'Abrir el examen',text:'Exámenes de 40 o 100 preguntas sobre lo que estudiaste. Al final ves tu resultado por área y qué repasar.',todo:['Empieza con el de 40 preguntas.','Mira tu gráfica por área y repasa las clases de la más baja.','Cuando pases de 75 %, presenta el de 100: es el examen final.'],end:'Terminas este paso con 75 % o más en el examen de 100 preguntas.'}
];
// Las áreas del examen y las clases de donde salen sus preguntas.
const AREAS={'Generalidades':[0,2],'Energía y aire':[3,8],'Motores y combustible':[9,10],'Tren y mandos de vuelo':[11,12],'Aviónica':[13,16],'Protección y cabina':[17,20],'Limitaciones':[21,21]};
const $=id=>document.getElementById(id),db=window.supabase?.createClient(APP_URL,APP_KEY);
let userId=null,member=null,authorized=false,opening=false,generation=0,justDone=null;

/* ---- lo que hay guardado en este dispositivo ---- */
function read(key){try{const v=JSON.parse(localStorage.getItem(key)||'null');return v&&typeof v==='object'?v:{};}catch{return {};}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{/* sin espacio: no se guarda */}}
const int=(v,max)=>Math.max(0,Math.min(max,Math.round(Number(v))||0));
const visitsKey=()=>'veyra.a320.visitas.'+userId,routeKey=()=>'veyra.a320.ruta.'+userId,copyKey=()=>'veyra.a320.copia.'+userId,nameKey=()=>'veyra.a320.nombre.'+userId,PASS_KEY='veyra.constancia.documento';
const classesKey=()=>{const o=read(OWNER_KEY).id;return !o||o===userId?CLASSES_KEY:'veyra.a320.clases.'+userId;};
function visit(name){const v=read(visitsKey());v[name]=Date.now();write(visitsKey(),v);}
function route(){const r=read(routeKey());return {found:r.found&&typeof r.found==='object'?r.found:{},known:r.known&&typeof r.known==='object'?r.known:{}};}
function best(data){const m=data&&data.mejor;if(!m)return null;const n=int(m.total,1000);return n?{a:int(m.aciertos,n),n}:null;}
// f: qué tanto del paso está hecho, de 0 a 1. known: el alumno dijo «ya lo sé».
function progress(){
 const flows=read(MODULES.flows.store+userId),exam=read(MODULES.examen.store+userId),seen=read(classesKey()),r=route(),visits=read(visitsKey());
 const ecam=best(read(MODULES.ecam.store+userId).preg),man=best(read(MODULES.maniobras.store+userId).papel);
 const exams=(Array.isArray(exam.examenes)?exam.examenes:[]).filter(x=>x&&typeof x==='object'&&int(x.total,1000)).map(x=>({p:int(x.porcentaje,100),n:int(x.total,1000),at:Date.parse(x.fecha)||0,areas:(Array.isArray(x.grupos)?x.grupos:[]).map(g=>({name:String(g?.nombre||'').slice(0,40),n:int(g?.total,100),a:int(g?.aciertos,int(g?.total,100))})).filter(g=>g.name&&g.n)}));
 const items=Math.min(FLOW_ITEMS,Object.keys(flows).filter(k=>flows[k]&&/-\d+$/.test(k)).length),found=CONTROLS.filter(c=>r.found[c.id]).length;
 // El mejor de cada tamaño. El módulo guarda los últimos 30 exámenes y, aparte, el mejor de 40 y el mejor de 100.
 const kept=exam.mejor&&typeof exam.mejor==='object'?exam.mejor:{},tops=(list,keys)=>{const v=[...list.map(x=>x.p),...keys.filter(k=>kept[k]&&Number.isFinite(kept[k].porcentaje)).map(k=>int(kept[k].porcentaje,100))];return v.length?Math.max(...v):null;};
 const top=tops(exams,['40','100']),last=tops(exams.filter(x=>x.n>=FINAL),['100']);
 const score=b=>b?Math.min(1,b.a/b.n/GOAL):0,goal=n=>Math.ceil(n*GOAL);
 const steps=STEPS.map(s=>{
  let f=0,note='';
  if(s.from!==undefined){const list=CLASSES.map((_,n)=>n).slice(s.from,s.to+1),n=list.filter(k=>seen[k]).length;f=n/list.length;note=`${n} de ${list.length} clases`;}
  else if(s.id==='cabina'){f=found/CONTROLS.length;note=found?`${found} de ${CONTROLS.length} encontrados`:'Ocho cosas por encontrar';}
  else if(s.id==='flujos'){f=items/FLOW_ITEMS;note=`${items} de ${FLOW_ITEMS} ítems`;}
  else if(s.id==='ecam'){f=score(ecam);note=ecam?`Tu mejor: ${ecam.a} de ${ecam.n}. Meta: ${goal(ecam.n)}`:'12 preguntas de práctica';}
  else if(s.id==='maniobras'){f=score(man);note=man?`Tu mejor: ${man.a} de ${man.n}. Meta: ${goal(man.n)}`:'12 pasos de práctica';}
  else{const part=v=>v===null?0:Math.min(1,v/100/GOAL);f=(part(top)+part(last))/2;note=last!==null?(last>=GOAL*100?`Examen final: ${last}\u00a0%`:`Tu mejor en el de 100: ${last}\u00a0%. Meta: 75\u00a0%`):top===null?'Examen final de 100 preguntas':`Tu mejor en el de 40: ${top}\u00a0%. Falta el de 100`;}
  f=f>.999?1:f;const known=f<1&&!!r.known[s.id];return {f:known?1:f,done:f===1||known,real:f===1,known,note:known?'Lo marcaste como sabido: no cuenta para la constancia':note,started:f>0};
 });
 const now=steps.findIndex(s=>!s.done),sum=steps.reduce((t,s)=>t+s.f,0)/steps.length*100;
 return {steps,now,total:now<0?100:sum>0?Math.max(1,Math.min(99,Math.round(sum))):0,seen,found:r.found,exams,top,last,
  visits:Object.fromEntries(Object.keys(visits).filter(k=>Number.isFinite(visits[k])).map(k=>[k,visits[k]]))};
}

/* ---- el avance, guardado en la cuenta ---- */
// Va en una fila de veyra_sync_records, la tabla de respaldo de la app: cada cuenta solo lee y escribe la suya. Se une lo de
// este equipo con lo de la cuenta y lo hecho nunca se pierde. Los ítems de los flujos y los «ya lo sé» sí se pueden desmarcar:
// para distinguir «lo quitó» de «no lo tiene», se compara con la última copia que quedó igual en los dos lados.
const ITEM=/^[A-Za-z0-9_-]{1,40}-\d{1,3}$/,SHELF={collection:'learning_progress',record_id:'a320_web'},onShelf=(q,id)=>q.eq('user_id',id).eq('collection',SHELF.collection).eq('record_id',SHELF.record_id);
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},num=v=>Number.isFinite(v)?v:0,arr=v=>Array.isArray(v)?v:[],among=(o,keys,ok)=>Object.fromEntries(keys.filter(k=>ok(obj(o)[k])).map(k=>[k,obj(o)[k]]));
const same=v=>Array.isArray(v)?'['+v.map(same).join()+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+same(v[k])).join()+'}':JSON.stringify(v??null);
// La misma regla del servidor para el nombre de la constancia: nombre y apellido, con letras, tildes, guion y apóstrofo.
const neat=v=>String(v??'').normalize('NFC').trim().replace(/\s+/g,' ').slice(0,80).trim(),fullName=v=>v.length>4&&/\S \S/.test(v)&&/^[ -~\u00c0-\u024f\u1e00-\u1eff\u2019]+$/.test(v)&&!/[0-9<>@#$%&*/\\(){}\[\]_=+|~^"!?;:,`]/.test(v);
// La misma forma para lo de aquí y lo de la cuenta; lo que no se reconoce se deja por fuera.
function tidy(d){
 const own=obj(obj(d).nombre),told=neat(own.texto),e=obj(obj(d).examen),r=obj(obj(d).ruta),date=Number.isFinite,result=x=>Object.keys(obj(obj(x).mejor)).length>0;
 return {v:1,flujos:[...new Set(arr(obj(d).flujos).filter(x=>typeof x==='string'&&ITEM.test(x)))].sort(),clases:Object.fromEntries(CLASSES.map((_,n)=>n).filter(n=>obj(obj(d).clases)[n]).map(n=>[n,true])),
  ruta:{found:among(r.found,CONTROLS.map(c=>c.id),date),known:among(r.known,STEPS.map(s=>s.id),date)},ecam:among(obj(d).ecam,['preg','orden'],result),maniobras:among(obj(d).maniobras,['papel','orden'],result),
  examen:{examenes:arr(e.examenes).filter(x=>x&&typeof x==='object'&&typeof x.fecha==='string').slice(-30),mejor:among(e.mejor,['40','100'],x=>Number.isFinite(obj(x).porcentaje)),areas:among(e.areas,Object.keys(obj(e.areas)).slice(0,40),result)},visitas:among(obj(d).visitas,Object.keys(MODULES),date),...(fullName(told)&&date(own.fecha)?{nombre:{texto:told,fecha:own.fecha}}:{})};
}
const collect=()=>{const f=read(MODULES.flows.store+userId);return tidy({flujos:Object.keys(f).filter(k=>f[k]),clases:read(classesKey()),ruta:read(routeKey()),ecam:read(MODULES.ecam.store+userId),maniobras:read(MODULES.maniobras.store+userId),examen:read(MODULES.examen.store+userId),visitas:read(visitsKey()),nombre:read(nameKey())});};
function merge(a,b,old){
 const all=(x,y)=>[...new Set([...Object.keys(x),...Object.keys(y)])],join=(x,y,f)=>Object.fromEntries(all(x,y).map(k=>[k,!(k in x)?y[k]:!(k in y)?x[k]:f(x[k],y[k],k)]));
 const first=(x,y)=>Math.min(x,y),latest=(x,y)=>Math.max(x,y);
 const marks=(x,y,z)=>all(x,y).filter(k=>k in x&&k in y||!(k in z)),set=l=>Object.fromEntries(arr(l).map(k=>[k,1]));
 // De dos resultados queda el mejor. En un empate siempre el mismo, en cualquier equipo.
 const pick=(x,y,score)=>(score(y)-score(x)||(same(y)>same(x)?1:-1))>0?y:x,result=(x,y,k)=>({...pick(x,y,v=>num(v.veces)),mejor:pick(x.mejor,y.mejor,v=>k==='orden'?-num(v.errores):num(v.aciertos))});
 return {v:1,flujos:marks(set(a.flujos),set(b.flujos),set(obj(old).flujos)).sort(),clases:{...b.clases,...a.clases},
  ruta:{found:join(a.ruta.found,b.ruta.found,first),known:among(join(a.ruta.known,b.ruta.known,first),marks(a.ruta.known,b.ruta.known,obj(obj(old).known)),()=>true)},ecam:join(a.ecam,b.ecam,result),maniobras:join(a.maniobras,b.maniobras,result),
  examen:{examenes:[...new Map([...b.examen.examenes,...a.examen.examenes].map(x=>[x.fecha,x])).values()].sort((x,y)=>x.fecha<y.fecha?-1:1).slice(-30),mejor:join(a.examen.mejor,b.examen.mejor,(x,y)=>pick(x,y,v=>num(v.porcentaje))),areas:join(a.examen.areas,b.examen.areas,result)},visitas:join(a.visitas,b.visitas,latest),...(a.nombre||b.nombre?{nombre:a.nombre&&b.nombre?pick(a.nombre,b.nombre,v=>v.fecha):a.nombre||b.nombre}:{})};
}
function apply(m){
 const put=(k,v)=>{if(Object.keys(v).length&&same(read(k))!==same(v))write(k,v);},flows=MODULES.flows.store+userId,f=read(flows);
 put(flows,{...Object.fromEntries(Object.entries(f).filter(([k])=>!ITEM.test(k))),...Object.fromEntries(m.flujos.map(k=>[k,true]))});put(classesKey(),{...read(classesKey()),...m.clases});put(routeKey(),m.ruta);put(visitsKey(),m.visitas);put(nameKey(),obj(m.nombre));
 for(const k of ['ecam','maniobras'])if(Object.keys(m[k]).length)put(MODULES[k].store+userId,{...read(MODULES[k].store+userId),...m[k]});
 if(['examenes','mejor','areas'].some(k=>Object.keys(m.examen[k]).length))put(MODULES.examen.store+userId,m.examen);
}
// saved: si la última vez quedó guardado en la cuenta. synced: lo que había aquí en ese momento.
let syncing=null,saved=null,synced='',syncedAt=0;
const dirty=()=>same(collect())!==synced;
function saveNote(){$('saved').hidden=saved===null;$('saved').textContent=saved?'Tu avance se guarda en tu cuenta: puedes seguir en otro equipo.':'No pudimos guardar tu avance en la cuenta. Está en este equipo y lo volvemos a intentar solos.';}
function sync(){
 if(syncing)return syncing;const id=userId;if(!db||!id)return Promise.resolve(false);let moved=false;
 syncing=(async()=>{
  for(let n=0;n<5;n++){
   const table=()=>db.from('veyra_sync_records'),row=await onShelf(table().select('payload,revision'),id).maybeSingle();if(row.error||userId!==id)return false;
   const mine=collect(),theirs=tidy(row.data?.payload),all=merge(mine,theirs,read(copyKey()));
   if(!row.data||same(all)!==same(theirs)){
    // Solo escribe si nadie guardó en medio: la revisión tiene que ser la que se leyó. Si no, se vuelve a leer y a unir.
    const rev=row.data?.revision,w=await(row.data?onShelf(table().update({payload:all,deleted:false,revision:rev+1}),id).eq('revision',rev):table().insert({...SHELF,user_id:id,payload:all})).select('revision');
    if(userId!==id)return false;if(w.error?.code==='23505'||!w.error&&!w.data?.length)continue;if(w.error)return false;
   }
   // Mientras se guardaba pudo cambiar algo aquí. Con un módulo abierto no se toca lo suyo: lo que llegó de otro equipo entra al cerrarlo.
   const now=collect(),shut=$('viewer').hidden,here=shut?merge(now,all,{flujos:mine.flujos,known:mine.ruta.known}):now,inHere=new Set(here.flujos);
   if(shut&&same(here)!==same(now)){apply(here);moved=true;}
   write(copyKey(),{flujos:all.flujos.filter(k=>inHere.has(k)),known:among(all.ruta.known,Object.keys(here.ruta.known),x=>x!==undefined)});
   const even=same(here)===same(all);synced=even?same(here):'';if(even||!shut)return true;
  }
  return false;
 })().catch(()=>false).then(ok=>{syncing=null;if(userId!==id)return false;saved=ok;syncedAt=Date.now();saveNote();if(moved&&shown&&authorized&&$('viewer').hidden)paint();return ok;});
 return syncing;
}
const atMost=(job,ms)=>Promise.race([job,new Promise(r=>setTimeout(r,ms))]);

/* ---- textos ---- */
const ZONE={timeZone:'America/Bogota'};
const date=(v,o)=>{const d=new Date(v);return v&&!Number.isNaN(d.getTime())?new Intl.DateTimeFormat('es-CO',o).format(d):'';};
const longDate=v=>date(v,{day:'numeric',month:'long',year:'numeric',...ZONE});
function when(ms){const d=new Date(ms),day=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime(),n=Math.round((day(new Date())-day(d))/864e5);return n<=0?'hoy':n===1?'ayer':n<7?'hace '+n+' días':'el '+date(ms,{day:'numeric',month:'long'});}
function greeting(){const h=new Date().getHours();return h>=5&&h<12?'Buenos días':h>=12&&h<19?'Buenas tardes':'Buenas noches';}
function firstName(profile){const full=String(profile?.full_name||'').trim().split(/\s+/)[0],name=(full||String(profile?.username||'').trim()).slice(0,26);return name?name[0].toLocaleUpperCase('es')+name.slice(1):'';}
const el=(tag,props={},...kids)=>{const n=document.createElement(tag);for(const k in props){if(k==='class')n.className=props[k];else if(k.startsWith('on'))n[k]=props[k];else if(props[k]!==false&&props[k]!=null)n.setAttribute(k,props[k]);}n.append(...kids.filter(x=>x!=null&&x!==false));return n;};
const nextClass=(s,p)=>{for(let n=s.from;n<=s.to;n++)if(!p.seen[n])return n;return s.from;};
function action(i,p){const s=STEPS[i];if(s.from!==undefined){const n=nextClass(s,p);return {label:p.steps[i].done?'Repasar las clases':n?'Abrir la clase '+n:'Empezar la primera clase',run:()=>openClass(n)};}return {label:s.go,run:()=>openModule(s.module)};}

/* ---- la gráfica: la ruta como un ascenso ---- */
// Cada tramo es un paso. La línea dorada es lo que ya está hecho de cada uno y el avión va en el paso en curso.
const climb=u=>{const v=Math.max(0,(u-.045)/.955);return 1-Math.pow(1-Math.pow(v,1.3),1.7);};
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
let shown=null,frameId=0;
const place=p=>{const i=p.now<0?STEPS.length:p.now;return p.now<0?1:(i+p.steps[i].f)/STEPS.length;};
function drawProfile(fs,at){
 const box=$('profile'),W=box.clientWidth;if(!W)return;
 const small=matchMedia('(max-width:620px)').matches,plane=small?108:W<900?164:204,H=small?172:W<900||innerHeight<780?214:242,N=STEPS.length,left=small?26:44,L=(W-left)/(N+.5),ground=H-1,top=plane*.327+12;
 const X=u=>left+u*N*L,Y=u=>ground-climb(u)*(ground-top),P=(a,b)=>{let d='';const k=Math.max(2,Math.ceil((b-a)*130));for(let j=0;j<=k;j++){const u=a+(b-a)*j/k;d+=(j?'L':'M')+X(u).toFixed(1)+' '+Y(u).toFixed(1);}return d;};
 let back='',gold='',fill='',dots='';
 for(let i=0;i<N;i++){const a=i/N,b=(i+1)/N,f=fs[i],x=X(b).toFixed(1);back+=`<line x1="${x}" x2="${x}" y1="${Y(b).toFixed(1)}" y2="${ground}"/>`;
  if(f>0){const e=a+(b-a)*f,d=P(a,e);gold+=`<path d="${d}"/>`;fill+=`<path${a>at+1e-6?' opacity=".45"':''} d="${d}L${X(e).toFixed(1)} ${ground}L${X(a).toFixed(1)} ${ground}Z"/>`;}
  dots+=`<circle cx="${x}" cy="${Y(b).toFixed(1)}" r="${small?3.5:4.5}" class="${f>=1?'si':''}"/>`;}
 let lights='';for(let x=2;x<X(.06);x+=small?9:12)lights+=`<circle cx="${x}" cy="${ground-.5}" r="1.5"/>`;
 box.querySelector('svg').setAttribute('viewBox',`0 0 ${W} ${H}`);box.style.height=H+'px';
 box.querySelector('svg').innerHTML=`<defs><linearGradient id="gF" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e3bd70" stop-opacity=".34"/><stop offset="1" stop-color="#c8a45d" stop-opacity=".03"/></linearGradient><linearGradient id="gL" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#b98f48"/><stop offset="1" stop-color="#f5dfa4"/></linearGradient><radialGradient id="gS"><stop offset="0" stop-color="#c8a45d" stop-opacity=".2"/><stop offset="1" stop-color="#c8a45d" stop-opacity="0"/></radialGradient></defs><ellipse cx="${W*.3}" cy="${ground}" rx="${W*.62}" ry="${H*.66}" fill="url(#gS)"/><g class="guias">${back}</g><g fill="url(#gF)">${fill}</g><path class="resto" d="${P(0,1)}"/><g class="hecho">${gold}</g><g class="puntos">${dots}</g><line class="suelo" x1="0" x2="${W}" y1="${ground-.5}" y2="${ground-.5}"/><g class="luces">${lights}</g>`;
 // El avión va sobre la línea; en las puntas se corre lo justo para que se vea entero.
 const pad=Math.min(box.getBoundingClientRect().left,60)-4,px=Math.max(plane/2-pad,Math.min(W+pad-plane/2,X(at)));at=(px-left)/(N*L);
 const air=at>.05&&fs.some(f=>f>0),d=.012,slope=Math.atan2(Y(Math.min(1,at+d))-Y(Math.max(0,at-d)),X(Math.min(1,at+d))-X(Math.max(0,at-d)))*180/Math.PI,img=$('plane');
 img.classList.toggle('pista',!air);img.style.width=plane+'px';img.style.left=px+'px';img.style.top=Y(at)+'px';img.style.transform=`translate(-50%,${air?-90:-98}%) rotate(${air?Math.max(-20,slope).toFixed(2):0}deg)`;
}
function drawRoute(p){
 const fs=p.steps.map(s=>s.f),at=place(p),N=fs.length,from=shown||{fs:fs.map(()=>0),at:0,total:0},same=shown&&from.at===at&&fs.every((f,i)=>f===from.fs[i]),num=n=>{$('total').textContent=Math.round(n)+' %';};cancelAnimationFrame(frameId);shown={fs,at,total:p.total};num(p.total);
 if(same||calm()||document.hidden){drawProfile(fs,at);return;}
 // El avión sube y la línea dorada va quedando detrás de él; los pasos de más adelante aparecen a su ritmo.
 const t0=performance.now(),ms=1700,step=t=>{const k=Math.max(0,Math.min(1,(t-t0)/ms)),e=1-Math.pow(1-k,3),x=from.at+(at-from.at)*e;drawProfile(fs.map((f,i)=>{const a=from.fs[i];return f>a&&i<at*N?Math.max(a,Math.min(f,x*N-i)):a+(f-a)*e;}),x);num(from.total+(p.total-from.total)*e);if(k<1)frameId=requestAnimationFrame(step);};
 frameId=requestAnimationFrame(step);
}
const RING=2*Math.PI*19;
const ring=(i,s)=>{const box=el('span',{class:'aro','aria-hidden':'true'});box.innerHTML=`<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="lleno" cx="22" cy="22" r="19" stroke-dasharray="${(s.f*RING).toFixed(2)} ${RING.toFixed(2)}"/></svg>${s.done?'<svg class="ok" viewBox="0 0 24 24"><path d="M5 12.5l4.6 4.6L19 7.6"/></svg>':`<b>${i+1}</b>`}`;return box;};
function stations(p){
 $('stations').replaceChildren(...STEPS.map((s,i)=>{const t=p.steps[i];return el('li',{class:(t.done?'hecho ':'')+(i===p.now?'actual':'')},el('button',{type:'button','aria-label':`Paso ${i+1}, ${s.title}. ${t.done?'Listo. ':''}${t.note}`,'aria-current':i===p.now?'step':null,onclick:()=>goStep(i)},ring(i,t),el('span',{class:'nom','aria-hidden':'true'},s.title)));}));
}
// Deja la gráfica a la vista: si no cabe desde arriba, baja lo justo.
function showChart(){const r=document.querySelector('.ruta').getBoundingClientRect();scrollTo({top:Math.max(0,Math.min(scrollY+r.top-8,scrollY+r.bottom-innerHeight+14)),behavior:'auto'});}
function goStep(i){const row=$('paso-'+(i+1));row.querySelector('details').open=true;row.scrollIntoView({behavior:calm()?'auto':'smooth',block:'start'});}

/* ---- los exámenes ---- */
function exams(p){
 const list=p.exams.slice(-12);$('examenes').hidden=!list.length;if(!list.length)return;
 const top=Math.max(...list.map(x=>x.p)),cols=$('cols'),say=i=>{const x=list[i];$('colNote').textContent=`Examen de ${x.n} preguntas: ${x.p} %${x.at?', '+when(x.at):''}.`;cols.querySelectorAll('button').forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));};
 const labels=new Set([list.length-1,list.findIndex(x=>x.p===top)]);
 cols.replaceChildren(...list.map((x,i)=>{const b=el('button',{type:'button','aria-label':`Examen ${i+1} de ${list.length}: ${x.p} %, ${x.n} preguntas${x.at?', '+longDate(x.at):''}`,'aria-pressed':'false',onclick:()=>say(i),onfocus:()=>say(i),onpointerenter:e=>{if(e.pointerType==='mouse')say(i);}},labels.has(i)&&el('b',{},x.p+' %'),el('i'));b.style.setProperty('--h',x.p+'%');return b;}));say(list.length-1);
 const last=p.exams.at(-1),areas=[...last.areas].sort((a,b)=>a.a/a.n-b.a/b.n);$('areas').parentElement.hidden=!areas.length;
 $('areas').replaceChildren(...areas.map(g=>{const k=Math.round(g.a*100/g.n),c=AREAS[g.name],low=g.a/g.n<GOAL,bar=el('span',{class:'bar'},el('b'));bar.firstChild.style.width=k+'%';return el('li',{class:low?'baja':''},el('span',{class:'n'},g.name),low&&c?el('button',{type:'button',class:'enlace',onclick:()=>openClass(c[0])},c[0]===c[1]?`Repasar la clase ${c[0]}`:`Repasar las clases ${c[0]} a ${c[1]}`):null,el('span',{class:'v'},`${g.a} de ${g.n}`),bar);}));
}

/* ---- los siete pasos ---- */
function classRow(n,p){const ok=!!p.seen[n];return el('li',{class:ok?'si':''},el('button',{type:'button',onclick:()=>openClass(n),'aria-label':`Clase ${n}, ${CLASSES[n]}${ok?', vista':''}`},el('span',{class:'chk','aria-hidden':'true'}),el('span',{},el('small',{},'Clase '+n),CLASSES[n])));}
function steps(p){
 const open=new Set([...document.querySelectorAll('.paso details[open]')].map(d=>d.closest('.paso').id));const first=!$('pasos').children.length;
 $('pasos').replaceChildren(...STEPS.map((s,i)=>{
  const t=p.steps[i],go=action(i,p),now=i===p.now;let inside;
  if(s.from!==undefined)inside=el('ul',{class:'clases'},...CLASSES.map((_,n)=>n).slice(s.from,s.to+1).map(n=>classRow(n,p)));
  else if(s.id==='cabina')inside=el('ul',{class:'mandos'},...CONTROLS.map(c=>el('li',{class:p.found[c.id]?'si':''},el('span',{class:'chk','aria-hidden':'true'}),el('span',{},el('b',{},c.name),' ',c.what))));
  else inside=el('ol',{class:'haz'},...s.todo.map(x=>el('li',{},x)));
  const more=el('details',{},el('summary',{},'Qué haces en este paso'),inside,el('p',{class:'fin'},el('span',{},s.end),t.known?el('button',{type:'button',class:'enlace',onclick:()=>know(i,false)},'Quitar la marca'):!t.done&&el('button',{type:'button',class:'enlace',onclick:()=>know(i,true)},'Ya lo sé, marcarlo')));
  more.open=first?now:open.has('paso-'+(i+1));
  return el('li',{id:'paso-'+(i+1),class:'paso'+(now?' actual':'')+(t.done?' hecho':'')},ring(i,t),el('div',{class:'foto f'+(i+1),'aria-hidden':'true'}),
   el('div',{class:'cuerpo'},now&&el('p',{class:'marca'},p.total?'Vas aquí':'Empieza aquí'),el('h3',{},s.title),el('p',{class:'que'},s.text),el('p',{class:'va'},el('span',{},s.tag),t.done&&!t.known?'Paso listo. '+t.note:t.note)),
   el('button',{type:'button',class:now?'btn':'open','data-step':i,onclick:go.run},go.label),more);
 }));
}
function know(i,yes){const r=route();if(yes)r.known[STEPS[i].id]=Date.now();else delete r.known[STEPS[i].id];write(routeKey(),r);justDone=yes?i:null;paint();sync();}

/* ---- la constancia ---- */
// Se pide con los siete pasos hechos de verdad: «ya lo sé» deja seguir, pero no cuenta. El documento lo dibuja el mismo
// archivo de constancia.html, y aquí se ve con el nombre mientras se escribe. Pesa, así que se baja solo al acercarse.
// El nombre completo se puede dejar escrito desde el primer día: muchas cuentas solo tienen el primer nombre.
// asking: está confirmando. canIssue: ya puede generarla. edited: lo escrito todavía no se ha guardado.
let asking=false,canIssue=false,edited=false;
// Los documentos de identidad: cómo salen en la constancia, cómo se le nombran al alumno y qué forma tiene su número. Es la misma regla del servidor.
const DOCS={cc:['C.C.','tu cédula',/^[1-9]\d{3,9}$/],ti:['T.I.','tu tarjeta de identidad',/^\d{10,11}$/],ce:['C.E.','tu cédula de extranjería',/^(?=.*\d{3})[A-Z0-9]{4,12}$/],pa:['Pasaporte','tu pasaporte',/^(?=.*\d{3})[A-Z0-9]{5,15}$/]};
const docNumber=()=>$('docNumber').value.toUpperCase().replace(/[\s.,-]/g,''),docText=(t,n)=>DOCS[t]&&n?DOCS[t][0]+' '+(/^(cc|ti)$/.test(t)?n.replace(/\B(?=(\d{3})+$)/g,'.'):n):'';
function docForm(){
 const t=$('docType').value,only=/^(cc|ti)$/.test(t);$('docMore').hidden=!t;$('docNumber').inputMode=only?'numeric':'text';$('docNumber').autocapitalize=only?'off':'characters';
 $('docOkText').textContent=(t==='ti'?'Soy menor de edad y mi representante legal autoriza':'Autorizo')+' a Veyra a guardar mi documento solo para emitir y comprobar esta constancia.';
}
function docClear(){$('docType').value=$('docNumber').value='';$('docOk').checked=false;docForm();}
const undone=p=>STEPS.map((_,i)=>i).filter(i=>!p.steps[i].real),valid=c=>!!c&&!c.revoked_at,typed=()=>neat($('certName').value),ownName=()=>tidy({nombre:read(nameKey())}).nombre?.texto||member?.full||'';
const listed=v=>v.length<2?v.join(''):v.slice(0,-1).join(', ')+' y '+v.at(-1),said=v=>`Marcaste como ${v.length>1?'sabidos los pasos':'sabido el paso'} ${listed(v.map(i=>i+1))}. Para la constancia hay que hacer${v.length>1?'los':'lo'}.`;
// El número completo no va en la dirección ni lo da la consulta pública: esta página se lo deja a la del documento, en la misma pestaña.
const openCert=()=>{const c=member.cert;try{if(c.doc_number)sessionStorage.setItem(PASS_KEY,JSON.stringify({codigo:c.code,tipo:c.doc_type,numero:c.doc_number}));else sessionStorage.removeItem(PASS_KEY);}catch{/* sin espacio: sale con los últimos tres */}location.href=CERT_URL+encodeURIComponent(c.code);};
let certKit=null,paper=null,drawing=false,nearCert=false;
const kit=()=>certKit??=new Promise((ok,no)=>{if(window.VeyraConstancia)return ok(window.VeyraConstancia);const s=document.createElement('script');s.src=CERT_JS;s.onload=()=>window.VeyraConstancia?ok(window.VeyraConstancia):no();s.onerror=no;document.head.append(s);}).catch(()=>{certKit=null;return null;});
async function sheet(){
 const c=$('certSheet');if(!paper||!nearCert||!c.clientWidth)return;if(drawing){drawing='otra';return;}drawing=true;
 const k=await kit();try{await k?.dibujar(c,paper,'noche',k.medida(c));}catch{/* sin la imagen queda el recuadro: lo demás sigue igual */}
 const again=drawing==='otra';drawing=false;if(again)sheet();
}
new IntersectionObserver((e,o)=>{if(e.some(x=>x.isIntersecting)){nearCert=true;o.disconnect();sheet();}},{rootMargin:'700px'}).observe($('certSheet'));
function askName(on){
 const v=typed(),settled=!canIssue&&fullName(v)&&v===ownName();
 asking=on;$('certDoc').hidden=!canIssue||on;$('docSaid').hidden=!on;$('docSaid').textContent=docText($('docType').value,docNumber())||'Sin número de documento';$('certName').readOnly=on;$('certBack').hidden=!on;$('certGo').hidden=settled;$('certGo').textContent=on?'Sí, generar':canIssue?'Generar mi constancia':'Guardar mi nombre';
 $('certHelp').textContent=on?'¿Está bien escrito? Así queda en el documento, y después no se puede cambiar.'
  :canIssue?'Escríbelo como en tu documento de identidad. Quien tenga el código de la constancia verá tu nombre, la fecha y tu resultado.'
  :settled?'Así va a salir en tu constancia. Puedes corregirlo hasta que la generes.'
  :(v&&!/\S \S/.test(v)?'Falta tu apellido. ':'')+'Escríbelo como en tu documento de identidad.';
}
function certificate(p){
 const c=member.cert,left=undone(p),skipped=left.filter(i=>p.steps[i].known),done=STEPS.length-left.length,ready=!c&&!left.length;
 $('constancia').className='wrap sec '+(valid(c)?'lista':ready?'puede':'falta');$('certForm').hidden=!!c;$('certOpen').hidden=!valid(c);$('certSkipped').replaceChildren(...(c?[]:skipped).map(i=>el('button',{type:'button',class:'enlace',onclick:()=>goStep(i)},'Ver el paso '+(i+1))));
 canIssue=ready;if(!c&&!edited&&!asking)$('certName').value=ownName();if(!c&&!(asking&&ready))askName(false);
 const v=valid(c)?c:null;if(v||ready)nearCert=true;
 paper={preguntas:FINAL,nombre:v?v.full_name:(c?ownName():typed())||'Tu nombre',documento:v?docText(v.doc_type,v.doc_number):ready?docText($('docType').value,docNumber()):'',guia:c||ready?'':'Tu documento de identidad',fecha:v?longDate(v.issued_at):ready?longDate(Date.now()):'Al terminar',examen:v?v.exam_percent:ready?p.last:'',codigo:v?.code||'Tu código',url:CERT_WEB+(v?'?c='+v.code:'')};
 $('certSheet').setAttribute('aria-label',`${v?'Tu constancia':'Vista previa de tu constancia'}, a nombre de ${paper.nombre}`);
 $('certText').textContent=valid(c)?`Emitida el ${longDate(c.issued_at)} a nombre de ${c.full_name}, ${c.doc_number?docText(c.doc_type,c.doc_number)+', ':''}con ${c.exam_percent}\u00a0% en el examen final. Cualquiera la comprueba con el código ${c.code}${c.doc_number?': de tu documento solo ve los últimos tres números':''}.`:c?'Tu constancia fue anulada. Si crees que es un error, escríbenos a veyrapilotintelligence@gmail.com.':ready?`Hiciste los siete pasos y pasaste el examen final con ${p.last}\u00a0%. ${fullName(typed())?'Revisa':'Escribe'} tu nombre y queda lista.`:`Lleva tu nombre, la fecha y el resultado de tu examen final, con un código para que cualquiera compruebe que es tuya. La recibes cuando haces los siete pasos${done?': llevas '+done:''}.`+(skipped.length?' '+said(skipped):'');
 sheet();
}
$('certName').oninput=()=>{edited=true;askName(false);$('certStatus').textContent='';paper={...paper,nombre:typed()||'Tu nombre'};$('certSheet').setAttribute('aria-label','Vista previa de tu constancia, a nombre de '+paper.nombre);sheet();};
$('docType').onchange=()=>{$('docOk').checked=false;docForm();$('docNumber').oninput();};
$('docNumber').oninput=()=>{$('certStatus').textContent='';paper={...paper,documento:docText($('docType').value,docNumber())};sheet();};$('docOk').onchange=()=>{$('certStatus').textContent='';};docForm();
$('certBack').onclick=()=>{askName(false);$('certName').focus();};$('certOpen').onclick=openCert;
$('certForm').onsubmit=async e=>{
 e.preventDefault();const say=m=>{$('certStatus').textContent=m;if(m)requestAnimationFrame(()=>$('certStatus').scrollIntoView({block:'nearest'}));},name=typed(),go=$('certGo'),id=userId;
 if(!fullName(name)){askName(false);say('Escribe tu nombre y tu apellido, solo con letras.');$('certName').focus();return;}
 $('certName').value=name;if(name!==ownName()||!read(nameKey()).texto)write(nameKey(),{texto:name,fecha:Date.now()});edited=false;
 if(!canIssue){
  say('Guardando…');$('certStatus').tabIndex=-1;$('certStatus').focus({preventScroll:true});askName(false);const kept=await sync()&&(!dirty()||await sync());if(userId!==id)return;
  say(kept?'Guardado en tu cuenta.':'Quedó guardado en este equipo. Cuando vuelva la conexión, pasa a tu cuenta.');return;
 }
 const t=$('docType').value,number=docNumber();
 if(t&&!DOCS[t][2].test(number)){askName(false);say(`Revisa el número de ${DOCS[t][1]}${/^(cc|ti)$/.test(t)?': solo números':''}.`);$('docNumber').focus();return;}
 if(t&&!$('docOk').checked){askName(false);say('Para que salga tu documento, marca la autorización. Si prefieres, escoge «Sin documento».');$('docOk').focus();return;}
 if(!asking){say('');askName(true);return;}
 go.disabled=$('certBack').disabled=true;say('Generando tu constancia…');
 try{
  // Primero se guarda el avance: el servidor decide con lo que hay en la cuenta, no con lo que diga esta página.
  if(!await sync()||dirty()&&!await sync())throw Error();
  const {data,error}=await db.rpc('veyra_certificate_issue',t?{p_full_name:name,p_doc_type:t,p_doc_number:number,p_doc_authorized:true}:{p_full_name:name});if(userId!==id)return;if(error||!data)throw Error();
  if(data.status==='ok'||data.status==='revoked'){member.cert=await loadCert(id)||{code:data.code,full_name:name,exam_percent:progress().last,issued_at:new Date().toISOString(),revoked_at:data.status==='ok'?null:new Date().toISOString(),doc_type:t||null,doc_number:t?number:null};askName(false);docClear();say('');paint();if(valid(member.cert))openCert();return;}
  askName(false);say(data.status==='name'?'Escribe tu nombre y tu apellido, solo con letras.':data.status==='document'||data.status==='authorization'?'Revisa tu documento: el tipo, el número y la autorización.':data.status==='locked'?'Para generarla, tu Premium tiene que estar activo.':`En tu cuenta todavía falta ${listed(arr(data.missing).map(k=>STEPS.findIndex(s=>s.id===k)).filter(i=>i>=0).map(i=>`el paso ${i+1} (${STEPS[i].title})`))}. Ábrelo y vuelve a intentar.`);
 }catch{if(userId===id)say('No pudimos generarla. Revisa tu conexión y vuelve a intentar.');}
 finally{go.disabled=$('certBack').disabled=false;}
};

/* ---- pintar el espacio del miembro ---- */
function paint(){
 const p=progress(),name=member?.name||'',N=STEPS.length,last=Object.keys(p.visits).filter(k=>MODULES[k]).sort((a,b)=>p.visits[b]-p.visits[a])[0];
 $('hello').textContent=greeting()+(name?', ':'.');$('who').textContent=name?name+'.':'';
 $('passName').textContent=name||'Miembro Veyra';$('passSince').textContent=member?.since||'Activo';$('passUntil').textContent=member?.until||'Sin vencimiento';
 $('totalNote').textContent=p.now<0?'Nivel de crucero. Ruta completa.':p.total?`Vas en el paso ${p.now+1} de ${N}`:'Tu avión está en la pista. Despega con el paso 1.';
 const skip=$('skipButton'),main=$('nextButton');skip.hidden=true;
 if(p.now<0){
  const c=member.cert,left=undone(p),test=()=>openModule('examen');$('lede').textContent=left.length?'Recorriste los siete pasos. Todo sigue abierto para repasar.':'Hiciste los siete pasos. Todo sigue abierto para repasar.';$('nextMark').textContent=left.length?'Llegaste al final de la ruta':'Ruta completa';
  skip.hidden=false;skip.textContent='Abrir el examen';skip.onclick=test;
  if(valid(c)){$('nextTitle').textContent='Tu constancia está lista';$('nextText').textContent='Para mantener el nivel, presenta un examen de 100 preguntas de vez en cuando y repasa el área que salga más baja.';main.textContent='Ver mi constancia';main.onclick=openCert;}
  else if(c){$('nextTitle').textContent='Mantén el nivel';$('nextText').textContent='Presenta un examen de 100 preguntas de vez en cuando y repasa el área que salga más baja.';main.textContent='Abrir el examen';main.onclick=test;skip.hidden=true;}
  else if(left.length){const i=left[0],go=action(i,p);$('nextTitle').textContent=`Para tu constancia falta hacer ${left.length>1?left.length+' pasos':'un paso'}`;$('nextText').textContent=said(left);main.textContent=`Hacer el paso ${i+1}: ${STEPS[i].title.toLocaleLowerCase('es')}`;main.onclick=go.run;}
  else{$('nextTitle').textContent='Recibe tu constancia';$('nextText').textContent=`Pasaste el examen final con ${p.last}\u00a0%. ${fullName(ownName())?'Revisa':'Escribe'} tu nombre y queda lista, con un código para que cualquiera compruebe que es tuya.`;main.textContent='Generar mi constancia';main.onclick=()=>{$('constancia').scrollIntoView({behavior:calm()?'auto':'smooth',block:'start'});$('certName').focus({preventScroll:true});};}
 }else{
  const i=p.now,s=STEPS[i],go=action(i,p),ready=s.id==='examen'&&p.exams.at(-1)?.p>=GOAL*100,low=s.id==='examen'&&p.exams.length?[...p.exams.at(-1).areas].sort((a,b)=>a.a/a.n-b.a/b.n)[0]:null,c=low&&low.a/low.n<GOAL&&AREAS[low.name];
  $('lede').textContent=p.total?'Siete pasos, de conocer el avión a presentar el examen.'+(last?` La última vez abriste ${MODULES[last].title}, ${when(p.visits[last])}.`:''):'Esta es tu ruta para aprender el A320: siete pasos, de conocer el avión a presentar el examen. Al terminar recibes tu constancia.';
  $('nextMark').textContent=justDone!==null&&p.steps[justDone].done?`Paso ${justDone+1} listo. Ahora, el paso ${i+1} de ${N}`:`${p.total?'Sigue aquí':'Empieza aquí'}: paso ${i+1} de ${N}`;$('nextTitle').textContent=s.title;$('nextText').textContent=s.text;main.textContent=go.label;main.onclick=go.run;
  if(ready)$('nextText').textContent=`Pasaste el de ${p.exams.at(-1).n} preguntas con ${p.exams.at(-1).p}\u00a0%. Ahora presenta el de 100: es el examen final.`;
  else if(c){$('nextText').textContent=`En tu último examen, tu área más baja fue ${low.name.toLocaleLowerCase('es')}: ${low.a} de ${low.n}. Repasa esas clases y vuelve a presentarlo.`;main.textContent='Repasar '+low.name.toLocaleLowerCase('es');main.onclick=()=>openClass(c[0]);skip.hidden=false;skip.textContent='Abrir el examen';skip.onclick=()=>openModule('examen');}
  else if(i<N-1){skip.hidden=false;skip.textContent=`Ya lo sé, pasar al paso ${i+2}`;skip.onclick=()=>know(i,true);}
 }
 stations(p);steps(p);exams(p);certificate(p);drawRoute(p);
}
const loadCert=id=>Promise.resolve(db.from('veyra_certificates').select('code,full_name,exam_percent,issued_at,revoked_at,doc_type,doc_number').eq('user_id',id).eq('program','a320').maybeSingle()).then(r=>r?.error?null:r?.data??null,()=>null);
// Nombre y fechas. Si algo no responde, el espacio abre igual, sin ese dato.
async function loadMember(id){
 const ask=q=>Promise.resolve(q).then(r=>r?.error?null:r?.data??null,()=>null);
 const [profile,access,row,cert]=await Promise.all([ask(db.from('profiles').select('full_name,username').eq('id',id).maybeSingle()),ask(db.rpc('veyra_premium_my_access')),ask(db.from('veyra_premium_access').select('granted_at').eq('user_id',id).eq('package','a320').maybeSingle()),loadCert(id)]);
 return {id,name:firstName(profile),full:neat(profile?.full_name),cert,since:longDate(row?.granted_at),until:longDate(access?.expires_at)};
}

/* ---- entrar y salir ---- */
let before=null;
function closeViewer(){
 generation++;const f=$('moduleFrame'),was=!$('viewer').hidden;f.onload=null;f.removeAttribute('srcdoc');f.src='about:blank';$('viewer').hidden=true;$('guide').hidden=true;document.body.style.overflow='';
 if(!authorized||!member)return;const p=progress();justDone=before?p.steps.findIndex((s,i)=>s.done&&!before.steps[i].done):-1;if(justDone<0)justDone=null;const moved=before&&p.steps.some((s,i)=>s.f!==before.steps[i].f);before=null;paint();if(was&&moved)showChart();if(was)sync();
}
function showLogin(show){$('loginForm').hidden=!show;$('accountHelp').hidden=!show;}
function locked(message){authorized=false;closeViewer();$('dashboard').hidden=true;$('access').hidden=false;$('status').textContent=message;}
async function checkAccess(){
 if(!db){locked('No se pudo conectar. Recarga la página.');return false;}
 const {data:{user},error}=await db.auth.getUser();
 if(error||!user){userId=null;member=null;locked('');showLogin(true);$('logout').hidden=true;$('requestAccess').hidden=true;return false;}
 userId=user.id;$('logout').hidden=false;
 const {data,error:accessError}=await db.rpc('veyra_premium_status');
 if(accessError){locked('No pudimos verificar tu acceso. Vuelve a intentar.');return false;}
 if(data!==true){locked('Tu cuenta todavía no tiene acceso activo a A320 Procedures & Operations.');showLogin(false);$('requestAccess').hidden=false;return false;}
 const fresh=member?.id!==user.id;
 if(fresh){if(!read(OWNER_KEY).id)write(OWNER_KEY,{id:user.id});saved=null;synced='';shown=null;const [found]=await Promise.all([loadMember(user.id),atMost(sync(),1800)]);if(userId!==user.id)return false;member=found;shown=null;justDone=null;asking=edited=false;docClear();$('certStatus').textContent='';$('pasos').replaceChildren();}
 authorized=true;$('access').hidden=true;$('dashboard').hidden=false;$('requestAccess').hidden=true;if(fresh)paint();return true;
}
function visibility(show){$('password').type=show?'text':'password';const b=$('togglePassword');b.textContent=show?'Ocultar':'Mostrar';b.setAttribute('aria-label',show?'Ocultar contraseña':'Mostrar contraseña');b.setAttribute('aria-pressed',String(show));}
$('togglePassword').onclick=()=>visibility($('password').type==='password');
$('loginForm').onsubmit=async e=>{e.preventDefault();if(!db)return;visibility(false);$('loginButton').disabled=true;$('status').textContent='Verificando…';try{const {error}=await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});$('password').value='';if(error){$('status').textContent='Revisa tu correo y contraseña.';return;}if(await checkAccess())scrollTo(0,0);}catch{$('status').textContent='No hay conexión. Vuelve a intentar.';}finally{$('loginButton').disabled=false;}};
$('logout').onclick=async()=>{if(authorized&&dirty())await atMost(sync(),2000);locked('Sesión cerrada.');try{sessionStorage.removeItem(PASS_KEY);}catch{/* nada que borrar */}await db.auth.signOut({scope:'local'});location.reload();};
$('closeViewer').onclick=closeViewer;

/* ---- abrir una clase o un módulo ---- */
function openViewer(title){
 if($('viewer').hidden)before=progress();
 $('moduleStatus').textContent='';$('viewerTitle').textContent=$('loadingTitle').textContent=title;$('loading').classList.remove('out');$('viewerAction').hidden=true;$('guide').hidden=true;$('viewer').hidden=false;document.body.style.overflow='hidden';
}
function guide(mark,title,text,main,run,alt,other){$('guideMark').textContent=mark;$('guideTitle').textContent=title;$('guideText').textContent=text;$('guideMain').textContent=main;$('guideMain').onclick=run;$('guideAlt').hidden=!alt;$('guideAlt').textContent=alt||'';$('guideAlt').onclick=other||null;$('guide').hidden=false;}
// Los módulos Premium abren con lo mínimo. Las clases son páginas del mismo sitio: su glosario es un aviso del navegador y
// algunas citan documentos de Airbus que abren aparte.
const SANDBOX='allow-scripts allow-same-origin allow-downloads',CLASS_SANDBOX=SANDBOX+' allow-modals allow-popups allow-popups-to-escape-sandbox',wired=new WeakSet();
// Los enlaces de una clase a otra siguen dentro del visor, también en las clases que van en un marco interior.
function wireClass(win){
 try{const doc=win.document,root=doc.documentElement;if(!root||wired.has(root))return;wired.add(root);
  root.addEventListener('click',e=>{const a=e.target.closest?.('a[href]'),href=a?.getAttribute('href')||'';if(!a||href.startsWith('#'))return;const path=new URL(href,doc.baseURI).pathname,m=path.match(/\/a320-intro\/class-(\d\d)[^/]*\.html$/);if(m&&CLASSES[Number(m[1])]){e.preventDefault();openClass(Number(m[1]));}else if(/\/a320-intro\/(index\.html)?$/.test(path)){e.preventDefault();closeViewer();}},true);
  for(const f of doc.querySelectorAll('iframe')){f.addEventListener('load',()=>wireClass(f.contentWindow));wireClass(f.contentWindow);}
 }catch{/* otra página: se deja como está */}
}
const stepOf=n=>STEPS.findIndex(s=>s.from!==undefined&&n>=s.from&&n<=s.to);
async function openClass(n){
 if(opening)return;opening=true;const turn=++generation,frame=$('moduleFrame'),act=$('viewerAction');openViewer(`Clase ${n}: ${CLASSES[n]}`);
 try{if(!await checkAccess()||turn!==generation)return;
  // Si dentro de la clase pasa a otra, el título y el botón van con la que está a la vista.
  frame.onload=()=>{if(turn!==generation)return;$('loading').classList.add('out');wireClass(frame.contentWindow);let k=null;try{const m=frame.contentWindow.location.pathname.match(/class-(\d\d)[^/]*\.html$/);k=m?Number(m[1]):null;}catch{k=null;}
   act.hidden=k===null||k>=CLASSES.length;if(act.hidden){$('viewerTitle').textContent='A320 Foundations';return;}$('viewerTitle').textContent=`Clase ${k}: ${CLASSES[k]}`;act.textContent='Terminé esta clase';act.onclick=()=>endClass(k);if(k!==n)$('guide').hidden=true;};
  frame.setAttribute('sandbox',CLASS_SANDBOX);frame.removeAttribute('srcdoc');frame.src=CLASSES_URL+classFile(n);
 }finally{opening=false;}
}
function endClass(n){
 const seen=read(classesKey());seen[n]=true;write(classesKey(),seen);$('viewerAction').hidden=true;sync();
 const i=stepOf(n),s=STEPS[i],p=progress(),left=CLASSES.map((_,k)=>k).slice(s.from,s.to+1).filter(k=>!p.seen[k]);
 if(!left.length){guide(`Paso ${i+1} listo`,p.now<0?'Completaste la ruta':`Ahora sigue el paso ${p.now+1}: ${STEPS[p.now].title}`,'Tu avión ya subió en la gráfica.','Volver a tu ruta',closeViewer);return;}
 const k=left.find(x=>x>n)??left[0];guide(`Clase ${n} lista`,`Sigue la clase ${k}: ${CLASSES[k]}`,left.length===1?'Es la última de este paso.':`Quedan ${left.length} clases en este paso.`,'Abrir la clase '+k,()=>openClass(k),'Volver a tu ruta',closeViewer);
}
// La guía de la cabina: una cosa a la vez, dónde está y para qué sirve.
function searchGuide(at=0){
 const r=route(),left=CONTROLS.filter(c=>!r.found[c.id]),act=$('viewerAction');act.hidden=false;act.textContent='Ocultar la guía';act.onclick=()=>{const hide=!$('guide').hidden;$('guide').hidden=hide;act.textContent=hide?'Ver la guía':'Ocultar la guía';};
 if(!left.length){const p=progress();guide('Ya ubicas los ocho mandos',p.now<0?'Completaste la ruta':`Ahora sigue el paso ${p.now+1}: ${STEPS[p.now].title}`,'Quédate explorando o vuelve a tu ruta.','Volver a tu ruta',closeViewer);return;}
 const k=at%left.length,c=left[k];guide(`Encuentra: ${CONTROLS.length-left.length+1} de ${CONTROLS.length}`,c.name,c.where+' '+c.what,'Encontrado',()=>{const x=route();x.found[c.id]=Date.now();write(routeKey(),x);searchGuide(k);},left.length>1?'Buscar otro':'',()=>searchGuide(k+1));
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
async function openModule(name){
 const module=Object.hasOwn(MODULES,name)?MODULES[name]:null;if(opening||!module)return;opening=true;const turn=++generation,frame=$('moduleFrame');openViewer(module.title);
 try{
  if(!await checkAccess()||turn!==generation)return;
  const answer=await signedFiles(name);if(turn!==generation)return;
  if(answer.status==='locked'){await checkAccess();return;}
  if(answer.status==='session'){userId=null;member=null;locked('Tu sesión venció. Vuelve a entrar.');showLogin(true);$('logout').hidden=true;$('requestAccess').hidden=true;return;}
  if(answer.status!=='ok')throw Error('Este módulo no está disponible en este momento. Intenta de nuevo más tarde.');
  const urls=Object.fromEntries(answer.archivos.map(d=>[d.path.split('/').pop(),d.signedUrl])),page=urls['index.html']||urls[name+'.html'];
  if(!page)throw Error('Este módulo no está disponible en este momento. Intenta de nuevo más tarde.');
  const response=await fetch(page,{cache:'no-store'});if(!response.ok)throw Error('No se pudo abrir el módulo.');
  const html=await response.text();if(turn!==generation)return;
  const doc=new DOMParser().parseFromString(html,'text/html');
  if(name==='cockpit'){
   doc.querySelectorAll('script[src]').forEach(s=>{const key=s.getAttribute('src').split('?')[0];if(!urls[key])throw Error('Falta un archivo de la cabina.');s.setAttribute('src',urls[key]);});
   const config=doc.createElement('script');config.textContent='window.VEYRA_ASSETS='+JSON.stringify(urls).replace(/</g,'\\u003c')+';';doc.head.prepend(config);
  }else{
   // El avance de cada cuenta queda aparte en este dispositivo.
   doc.querySelectorAll('script:not([src])').forEach(s=>{s.textContent=s.textContent.replace(module.key,()=>module.own(module.store+userId));});
  }
  frame.onload=()=>{if(turn!==generation)return;$('loading').classList.add('out');if(name==='cockpit'&&!progress().steps[1].done)searchGuide();};
  frame.setAttribute('sandbox',SANDBOX);frame.srcdoc='<!doctype html>'+doc.documentElement.outerHTML;visit(name);
 }catch(e){if(turn===generation){closeViewer();$('moduleStatus').textContent=e.message||'No se pudo abrir el módulo.';$('moduleStatus').scrollIntoView({block:'center'});}}
 finally{opening=false;}
}
let resize=0;addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(()=>{if(authorized&&shown){cancelAnimationFrame(frameId);drawProfile(shown.fs,shown.at);sheet();}},120);});
db?.auth.onAuthStateChange((event,session)=>{if(userId&&(!session||session.user.id!==userId))locked('Tu sesión cambió. Vuelve a entrar.');});
setInterval(()=>{if(authorized&&!document.hidden){checkAccess().catch(()=>locked('No pudimos verificar tu acceso.'));if(dirty())sync();}},60000);
// Al salir de la página se guarda lo último; al volver, se trae lo que se hizo en otro equipo.
document.addEventListener('visibilitychange',()=>{if(authorized&&(document.hidden?dirty():Date.now()-syncedAt>60000))sync();});
checkAccess().catch(()=>locked('No pudimos verificar tu acceso. Recarga la página.'));
})();

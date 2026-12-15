// El correo solo se utiliza en el perfil local. Nunca forma parte de un mensaje de sala.
const profileKey='truco.player.v1';
let player=JSON.parse(localStorage.getItem(profileKey)||'null');
let installPrompt;
window.addEventListener('beforeinstallprompt',event=>{
 installPrompt=event;
});
window.addEventListener('appinstalled',()=>{
 $('installHelp').textContent='Instalación completada. Ya podés solicitar jugar.';
 $('installHelp').hidden=false;
});
async function installGame(){
 if(!installPrompt){
  $('installHelp').hidden=false;
  return;
 }
 const prompt=installPrompt;
 installPrompt=null;
 await prompt.prompt();
}
function registerPlayer(event){
 event.preventDefault();
 const name=$('onName').value.trim();
 const email=$('onEmail').value.trim();
 if(!name||name==='Vos'||name.includes('@')){
  $('profileError').textContent='Elegí un nombre de jugador distinto de tu correo.';
  return;
 }
 if(!email||!$('onEmail').checkValidity())return;
 try{
  localStorage.setItem(profileKey,JSON.stringify({name,email}));
 }catch{
  $('profileError').textContent='Permití el almacenamiento de datos en este navegador.';
  return;
 }
 player={name,email};
 $('onEmail').value='';
 renderOnline();
}
function forgetPlayer(){
 if(NET.mode||!confirm('¿Borrar el perfil de este navegador?'))return;
 stopDirectory();
 localStorage.removeItem(profileKey);
 if(S.guestMatch){delete S.guestMatch.ticket;save()}
 player=null;
 $('onEmail').value='';
 $('onName').value='';
 S.name='Vos';
 save();
 renderOnline();
}
function profileUI(){
 $('profileForm').hidden=!!player;
 $('club').hidden=!player;
 $('profileError').textContent='';
 if(!player)return;
 drawLobby();
 S.name=player.name;
 save();
 $('playerName').textContent=player.name;
 startDirectory();
}
function invitation(code){
 $('welcome').hidden=false;
 $('inviteRoom').textContent='Sala '+code+' · Guardá este código antes de instalar.';
 $('onCode').value=code;
 show('online');
 renderOnline();
}

// La lista solo muestra a quienes tienen la pantalla online abierta.
const directoryTopic='trucopy/social/v1/players';
const inbox=id=>'trucopy/social/v1/invite/'+id;
const validId=id=>typeof id==='string'&&/^[a-z0-9]{1,32}$/.test(id);
const validCode=code=>typeof code==='string'&&/^\d{6}$/.test(code);
const peers=new Map(),offers=new Map(),requests=new Map(),sentInvites=new Map();
let directory=null;
function publishSocial(topic,fields){
 const data=JSON.stringify({...fields,id:NET.sid,name:player.name});
 for(const client of directory.clients)if(client.connected)client.publish(topic,data);
}
function announce(){
 publishSocial(directoryTopic,{available:!NET.mode});
}
async function startDirectory(){
 if(directory)return;
 const current={clients:[]};
 directory=current;
 try{await loadMqtt()}catch{
  if(directory===current){
   directory=null;
   $('onSt').textContent='No se pudo conectar. Volvé a abrir Online con amigos.';
  }
  return;
 }
 if(directory!==current)return;
 current.clients=BROKERS.map(url=>{
  const client=mqtt.connect(url,{reconnectPeriod:2500,connectTimeout:8000});
  client.on('connect',()=>{
   if(directory!==current)return;
   client.subscribe([directoryTopic,inbox(NET.sid)]);
   announce();
  });
  client.on('message',(topic,raw)=>{
   if(directory!==current||raw.length>1024)return;
   let data;
   try{data=JSON.parse(raw)}catch{return}
   receiveSocial(topic,data);
  });
  client.on('error',()=>{});
  return client;
 });
 current.timer=setInterval(()=>{
  announce();
  for(const [id,p] of peers)if(Date.now()-p.seen>18000)peers.delete(id);
  for(const [id,o] of offers)if(Date.now()-o.seen>60000)offers.delete(id);
  for(const [id,r] of requests)if(Date.now()-r.seen>10000)requests.delete(id);
  drawLobby();
 },5000);
 drawLobby();
}
function stopDirectory(){
 if(!directory)return;
 publishSocial(directoryTopic,{available:false});
 clearInterval(directory.timer);
 for(const client of directory.clients)client.end();
 directory=null;
 peers.clear();
 offers.clear();
 requests.clear();
 sentInvites.clear();
 $('requests').hidden=$('players').hidden=true;
}
function receiveSocial(topic,data){
 if(!data||!validId(data.id)||data.id===NET.sid||typeof data.name!=='string')return;
 const name=data.name.trim().slice(0,14);
 if(!name)return;
 const id=data.id,seen=Date.now();
 if(topic===directoryTopic){
  if(!data.available)peers.delete(id);
  else if(peers.size<100||peers.has(id))peers.set(id,{name,seen});
 }else if(topic===inbox(NET.sid)&&!NET.mode&&validCode(data.code)&&offers.size<30){
  offers.set(id,{name,seen,code:data.code,withFlor:!!data.withFlor});
 }
 drawLobby();
}
function invitePlayer(id){
 if(!directory||NET.mode!=='h'||!peers.has(id)||!netOn())return;
 publishSocial(inbox(id),{code:NET.code,withFlor:NET.withFlor});
 sentInvites.set(id,Date.now());
 drawLobby();
}
function useOffer(id){
 const offer=offers.get(id);
 if(!offer||NET.mode)return;
 $('onCode').value=offer.code;
 joinRoom();
}
function drawLobby(){
 const host=NET.mode==='h';
 $('cancelRoom').hidden=!NET.mode;
 $('joinBox').hidden=$('roomOptions').hidden=$('forgetPlayer').hidden=!!NET.mode;
 const list=host?requests:offers;
 const rows=[];
 for(const [id,item] of list){
  const details=host?'':florLabel(item.withFlor)+' · '+item.code;
  rows.push(`<div class="player-line"><b>${esc(item.name)}<small>${details}</small></b>
   <button class="ab ok" onclick="${host?'acceptPlayer':'useOffer'}('${id}')">${host?'Aceptar':'Solicitar jugar'}</button>
   <button class="ab mz" onclick="dismissPlayer('${id}')">Rechazar</button></div>`);
 }
 $('requests').hidden=!rows.length||NET.mode==='g';
 $('requests').innerHTML=`<h4>${host?'Solicitudes para jugar':'Invitaciones'}</h4>`+rows.join('');
 $('players').hidden=!host;
 if(!host)return;
 const buttons=[];
 for(const [id,p] of peers){
  const sent=Date.now()-sentInvites.get(id)<10000;
  buttons.push(`<div class="player-line"><b>${esc(p.name)}</b><button class="ab en" ${sent?'disabled':''} onclick="invitePlayer('${id}')">${sent?'Enviada':'Invitar'}</button></div>`);
 }
 $('players').innerHTML='<h4>Jugadores conectados</h4>'+(buttons.join('')||'<small>Tus amigos aparecerán al abrir Online con amigos.</small>');
}
function dismissPlayer(id){
 if(NET.mode==='h'){
  const request=requests.get(id);
  if(!request)return;
  requests.delete(id);
  netSend({t:'decline',to:id,request:request.request});
 }else offers.delete(id);
 drawLobby();
}
function requestSeat(o){
 if(!validId(o.sid)||!validId(o.request)||typeof o.name!=='string'||!o.name.trim())return;
 if(requests.size>=30&&!requests.has(o.sid))return;
 requests.set(o.sid,{name:o.name.trim().slice(0,14),request:o.request,seen:Date.now()});
 drawLobby();
}
function acceptPlayer(id){
 const choice=requests.get(id);
 if(!choice||NET.mode!=='h'||G?.online||!netOn())return;
 if(Date.now()-choice.seen>10000){
  requests.delete(id);
  drawLobby();
  return;
 }
 for(const other of requests.keys())if(other!==id)dismissPlayer(other);
 NET.peer=id;
 NET.ticket=choice.request;
 NET.previousPeers=new Set();
 stopDirectory();
 hostStart(choice.name);
}
function cancelRoom(reason){
 if(NET.mode==='g'){
  netSend({t:'cancel',request:NET.ticket});
  sessionStorage.removeItem('truco.request.'+NET.code);
 }
 if(NET.mode==='h')for(const id of requests.keys())dismissPlayer(id);
 netClose();
 requests.clear();
 sentInvites.clear();
 renderOnline();
 drawLobby();
 if(reason)$('onSt').textContent=reason;
}
function prepareLobby(mode,code){
 $('welcome').hidden=true;
 requests.clear();
 offers.clear();
 sentInvites.clear();
 if(mode==='g'){
  const key='truco.request.'+code;
  const match=S.guestMatch;
  const resume=match?.code===code&&!match.settled&&match.ticket;
  NET.ticket=resume||sessionStorage.getItem(key)||crypto.randomUUID().replaceAll('-','');
  sessionStorage.setItem(key,NET.ticket);
 }else NET.ticket=null;
 if(directory)announce();
 drawLobby();
}
const invitedCode=new URLSearchParams(location.search).get('sala');
if(validCode(invitedCode))invitation(invitedCode);

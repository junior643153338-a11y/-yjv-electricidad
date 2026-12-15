// Declaración de puntos en la práctica guiada y en Partida rápida.
const cantoDemo=(()=>{
 const mine=[{s:'basto',n:1},{s:'basto',n:6},{s:'oro',n:3}];
 const rival=[{s:'copa',n:2},{s:'copa',n:7},{s:'espada',n:4}];
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 let listening=null;
 let onPoints=null;
 let onClaim=null;
 let onContinue=null;
 const normalize=text=>text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[¡!¿?.,]/g,'').trim().replace(/\s+/g,' ');
 const words=['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve'];
 function numberName(n){
  if(n<10)return words[n];
  if(n===20)return 'veinte';
  if(n<30)return 'veinti'+words[n-20];
  return n===30?'treinta':'treinta y '+words[n-30];
 }
 function points(text){
  const value=normalize(text).replace(/^(tengo|canto) /,'').replace(/ puntos?$/,'').replace(/un$/,'uno');
  for(let n=0;n<=33;n++){
   if(n>7&&n<20)continue;
   if(value===String(n)||value===numberName(n))return n;
  }
  return null;
 }
 function stop(){
  const active=listening;
  listening=null;
  if(active)active.abort();
 }
 function button(label,action,dark=false){
  return `<button type="button" class="mb${dark?' dark':''}" onclick="cantoDemo.${action}">${label}</button>`;
 }
 function screen(title,body,practice=true){
  stop();
  document.querySelector('.screen.on').inert=true;
  overlay(`<div class="canto" role="dialog" aria-modal="true" aria-labelledby="cantoTitle"><h3 id="cantoTitle" tabindex="-1">${title}</h3>${body}
   ${practice?'<button class="exit" onclick="cantoDemo.exit()">Volver al menú</button>':''}</div>`);
  $('cantoTitle').focus({preventScroll:true});
  $('ovBox').scrollTop=0;
 }
 function cards(hand){
  return '<div class="sampleHand">'+hand.map(cardSVG).join('')+'</div>';
 }
 function mic(){
  return (Speech?button('Hablar','listen()',true):'')+
   '<p id="heard" role="status">'+(Speech?'Al tocar Hablar, el navegador puede enviar audio a su servicio de voz.':'Voz no disponible en este navegador. Usá los controles.')+'</p>';
 }
 function start(){
  promptPoints();
 }
 function promptPoints(stake){
  const practice=stake===undefined;
  const hand=practice?mine:G.orig.p;
  const pc=practice?null:envOf(G.orig.c);
  const declared=practice?null:pc<31&&Math.random()<0.3?31:pc;
  onPoints=practice?null:n=>record(n,declared,stake);
  const turn=practice?'Sos mano. Probá cantar 31.':
   G.mano==='p'?'Sos mano. Cantá primero.':`La PC canta ${declared}. Te toca.`;
  screen('Envido querido',`<p>${practice?'Práctica contra la PC':'En juego'} · ${stake??2} puntos</p>
   ${cards(hand)}<p>Tenés <b>${envOf(hand)}</b>. ${turn}</p>
   <form onsubmit="cantoDemo.declare();return false">
    <input id="amount" inputmode="numeric" maxlength="2" placeholder="Puntos" aria-label="Puntos que cantás">
    ${button('Cantar puntos','declare()')}
   </form>${mic()}
   ${practice?button('Que cante la PC','challenge()',true):''}`,practice);
 }
 function declare(){
  const n=points($('amount').value);
  if(n===null){
   $('heard').textContent='Cantá de 0 a 7 o de 20 a 33.';
   return;
  }
  if(onPoints){
   const submit=onPoints;
   onPoints=null;
   submit(n);
   return;
  }
  screen('Cantaste '+n,`<p>La PC canta ${envOf(rival)}. Terminó la mano. Elegí qué hace tu rival antes del próximo reparto.</p>
   ${button('La PC deja pasar',`finish(true,${n},false)`)}
   ${button('La PC reclama',`finish(true,${n},true)`,true)}`);
 }
 function record(p,c,stake){
  const leader=p===c?G.mano:p>c?'p':'c';
  G.env.claim={p,c,stake,leader};
  say('p','Tengo '+p);
  say('c','Tengo '+c);
  const resume=()=>{
   G.resolving=false;
   G.pending=G.susp;
   G.susp=null;
   next();
  };
  // Si el envido puede cerrar la partida, resolver antes de jugar otra carta.
  if(Math.max(G.score.p,G.score.c)+stake>=G.target){
   settle(resume);
  }else{
   dismiss();
   resume();
  }
 }
 function settle(resume){
  const claim=G.env.claim;
  const {p,c,leader,stake}=claim;
  const summary=`<p>Vos cantaste ${p} · PC ${c}</p>`;
  // Un reclamo ya puntuado solo espera el cierre de la mano para enseñar las cartas.
  if(stake===0){
   delete G.env.claim;
   onContinue=resume;
   screen('Cartas de la PC',summary+cards(G.orig.c)+
    `<p>Envido real · ${envOf(G.orig.c)}</p>`+button('Seguir','advance()'),false);
   return;
  }
  function resolve(check){
   stop();
   onClaim=null;
   const actual=envOf(G.orig[leader]);
   const wrong=check&&claim[leader]!==actual;
   const winner=wrong?other(leader):leader;
   const detail=check?
    `<p>${leader==='p'?'La PC reclamó':'Reclamaste'}. ${wrong?'Mal cantado':'Canto correcto'} · ${actual} reales.</p>`:
    '<p>Sin reclamo, vale lo cantado.</p>';
   const endsGame=G.score[winner]+stake>=G.target;
   const deferProof=check&&leader==='c'&&!G.handOver&&!endsGame;
   const proof=deferProof?'<p>Vas a ver las cartas de la PC al terminar la mano.</p>':
    check?cards(G.orig[leader]):'';
   onContinue=()=>{
    if(deferProof)claim.stake=0;
    else delete G.env.claim;
    addPts(winner,stake,'Envido · +'+stake);
    if(!G.over)resume();
   };
   screen(winner==='p'?'Ganás el envido':'La PC gana el envido',
    summary+detail+proof+button('Anotar '+stake+' y seguir','advance()'),false);
  }
  if(leader==='p'){
   resolve(Math.random()<0.5);
   return;
  }
  onClaim=resolve;
  screen('La PC gana el canto',summary+'<p>Última oportunidad para reclamar el envido.</p>'+
   button('¡Mostrá! · Reclamar','answer(true)')+
   button('Dejar pasar','answer(false)',true)+mic(),false);
 }
 function answer(check){
  if(onClaim)onClaim(check);
  else finish(false,31,check);
 }
 function advance(){
  if(!onContinue)return;
  const resume=onContinue;
  onContinue=null;
  dismiss();
  resume();
 }
 function dismiss(){
  stop();
  closeOv();
  document.querySelector('.screen.on').inert=false;
 }
 function challenge(){
  screen('La PC canta 31',`<p>Vos cantaste ${envOf(mine)}. Terminó la mano. Podés reclamar hasta el próximo reparto.</p>
   ${button('¡Mostrá! · Reclamar','finish(false,31,true)')}
   ${button('Dejar pasar','finish(false,31,false)',true)}
   ${mic()}`);
 }
 function finish(own,n,check){
  const hand=own?mine:rival;
  const actual=envOf(hand);
  const wrong=check&&actual!==n;
  const won=wrong?!own:own?n>=envOf(rival):envOf(mine)>=n;
  const detail=check?cards(hand)+`<p>${own?'Cantaste':'La PC cantó'} ${n}. Las cartas suman ${actual}. ${wrong?'Mal cantado.':'Canto correcto.'}</p>`:
   `<p>Pasó el plazo para reclamar. Queda firme el canto de ${n}.</p>`;
  screen(won?'Ganaste 2 puntos':'La PC gana 2 puntos',detail+
   '<p>Solo cuenta el envido de esta prueba.</p>'+button('Probar otra vez','start()'));
 }
 function listen(){
  if(listening||!Speech)return;
  const status=$('heard');
  try{
   window.speechSynthesis?.cancel();
   const rec=new Speech();
   listening=rec;
   rec.lang='es-PY';
   rec.onresult=e=>{
    if(listening!==rec)return;
    listening=null;
    const text=e.results[0][0].transcript;
    if(!$('amount')){
     if(['mostra','reclamar','reclamo'].includes(normalize(text)))answer(true);
     else if(normalize(text)==='dejar pasar')answer(false);
     else status.textContent='Decí «Mostrá» o «Dejar pasar».';
     return;
    }
    const n=points(text);
    if(n===null){
     status.textContent='Decí solo los puntos, por ejemplo «tengo 31».';
     return;
    }
    $('amount').value=String(n);
    declare();
   };
   rec.onerror=rec.onend=()=>{
    if(listening!==rec)return;
    listening=null;
    status.textContent='No pude escucharte. Revisá el permiso del micrófono o usá los controles.';
   };
   status.textContent=$('amount')?'Escuchando… Decí «tengo 31».':'Escuchando… Decí «Mostrá» o «Dejar pasar».';
   rec.start();
  }catch{
   listening=null;
   status.textContent='No se pudo iniciar la voz. Usá los controles.';
  }
 }
 function exit(){
  dismiss();
  document.querySelector('.screen.on').querySelector('button')?.focus();
 }
 return {start,declare,challenge,finish,listen,exit,promptPoints,settle,answer,advance};
})();
if(new URLSearchParams(location.search).has('canto'))cantoDemo.start();
else if(new URLSearchParams(location.search).has('rapida'))quick();

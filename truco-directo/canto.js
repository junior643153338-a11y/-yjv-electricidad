// Una mano de práctica aislada del saldo y de la partida online.
const cantoDemo=(()=>{
 const mine=[{s:'basto',n:1},{s:'basto',n:6},{s:'oro',n:3}];
 const rival=[{s:'copa',n:2},{s:'copa',n:7},{s:'espada',n:4}];
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 let listening=null;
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
 function screen(title,body){
  stop();
  document.querySelector('.screen.on').inert=true;
  overlay(`<div class="canto" role="dialog" aria-modal="true" aria-labelledby="cantoTitle"><h3 id="cantoTitle" tabindex="-1">${title}</h3>${body}
   <button class="exit" onclick="cantoDemo.exit()">Volver al menú</button></div>`);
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
  screen('Envido querido',`<p>Práctica contra la PC · 2 puntos</p>
   ${cards(mine)}<p>Tenés <b>${envOf(mine)}</b>. Sos mano. Probá cantar 31.</p>
   <form onsubmit="cantoDemo.declare();return false">
    <input id="amount" inputmode="numeric" maxlength="2" placeholder="Puntos" aria-label="Puntos que cantás">
    ${button('Cantar puntos','declare()')}
   </form>${mic()}
   ${button('Que cante la PC','challenge()',true)}`);
 }
 function declare(){
  const n=points($('amount').value);
  if(n===null){
   $('heard').textContent='Cantá de 0 a 7 o de 20 a 33.';
   return;
  }
  screen('Cantaste '+n,`<p>La PC canta ${envOf(rival)}. Terminó la mano. Elegí qué hace tu rival antes del próximo reparto.</p>
   ${button('La PC deja pasar',`finish(true,${n},false)`)}
   ${button('La PC reclama',`finish(true,${n},true)`,true)}`);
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
   const rec=new Speech();
   listening=rec;
   rec.lang='es-PY';
   rec.onresult=e=>{
    if(listening!==rec)return;
    listening=null;
    const text=e.results[0][0].transcript;
    if(!$('amount')){
     if(['mostra','reclamar','reclamo'].includes(normalize(text)))finish(false,31,true);
     else if(normalize(text)==='dejar pasar')finish(false,31,false);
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
  stop();
  closeOv();
  const active=document.querySelector('.screen.on');
  active.inert=false;
  active.querySelector('button')?.focus();
 }
 return {start,declare,challenge,finish,listen,exit};
})();
if(new URLSearchParams(location.search).has('canto'))cantoDemo.start();

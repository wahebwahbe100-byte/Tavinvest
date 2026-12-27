'use strict';
(() => {
 const engine=window.TavInvestEngine;
 const panel=document.querySelector('#assistent'), dock=document.querySelector('#assistent-launch');
 if(!engine||!panel||!dock)return;
 const page={mietangebote:'miete',immobilienangebote:'kauf',grundstuecke:'grund',neubauprojekte:'neubau'}[document.body.classList[0]]||'';
 const hero=document.querySelector('.hero'),controls=document.querySelector('.hero-tools');
 let state=engine.fresh(page), hasMessages=false, compact=false, capable=false, ai=false, tail=[],pending=null;
 let endpoint='',loadingConfig=false;
 async function findService(){
  if(capable||loadingConfig||location.protocol!=='https:')return;
  loadingConfig=true;
  try{
   const r=await fetch('groq.json',{mode:'same-origin',cache:'no-store',credentials:'omit',redirect:'error'});
   if(!r.ok)return;
   const config=await r.json();
   if(config.site!==new URL('./',location.href).href||typeof config.worker!=='string')return;
   const u=new URL(config.worker);
   if(u.protocol!=='https:'||u.port||u.username||u.password||u.search||u.hash||u.pathname!=='/'||
     !/^[a-z0-9][a-z0-9-]{0,62}\.[a-z0-9][a-z0-9-]{0,62}\.workers\.dev$/.test(u.hostname))return;
   endpoint=u.origin+'/chat';
   capable=true;paint();
  }catch{/* Offline mode works without any remote service. */}
  finally{loadingConfig=false}
 }
 const $=sel=>panel.querySelector(sel);
 const t=(...a)=>a[state.lang];
 const icons={
  plus:'M5 12h14M12 5v14',
  x:'M6 6l12 12M6 18 18 6',
  arrow:'M4 12h16m-6-6 6 6-6 6',
  send:'M12 20V4m-7 7 7-7 7 7',
  down:'M6 9l6 6 6-6',
  bin:'M3 6h18m-12 0V3h6v3m-10 0 1.5 15h11L19 6M10 10v7m4-7v7',
  miete:'M13 14a6 6 0 1 0-3-3l-8 8v3h4v-3h3v-3h2zM16 7h.01',
  kauf:'M2 11 12 3l10 8M5 9v12h14V9M10 21v-7h4v7',
  verkauf:'M3 21V3m-1 3h20M8 6v4m10-4v4M6 10h14v9H6zM10 14.5h6',
  grund:'m8 10-4 1-2 10 7-2 6 2 7-2-2-10-3 1M9 19v-5m6 7v-7M17 7c0 3-5 8-5 8S7 10 7 7a5 5 0 0 1 10 0ZM12 7h.01',
  neubau:'M2 21h20M4 21V4h10v17m0-12h6v12M8 8h2m-2 4h2m-2 4h2m7-3h.1m-.1 4h.1',
  verwaltung:'M14 7l3 3 4-4a6 6 0 0 1-7 8L7 21a2.8 2.8 0 0 1-4-4l7-7a6 6 0 0 1 8-7Z',
  termin:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5',
  kontakt:'M6 3H3c-1 10 8 19 18 18v-5l-5-2-2 2c-2-1-5-4-6-6l2-2-2-5z',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c6 5 6 15 0 20-6-5-6-15 0-20Z',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2'
 };
 const svg=id=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>';
 const mark='<img class="mi-mark" src="assets/assistent.svg" alt="" width="64" height="64" draggable="false">';
 const elem=(tag,css,text)=>{
  const e=document.createElement(tag);e.className=css;if(text)e.textContent=text;return e;
 };
 function btn(css,txt,key){
  const b=elem('button',css,txt);b.type='button';b.dataset.cmd=key;return b;
 }
 function link(name,url,blank=false){
  const a=elem('a','mi-link',name);a.href=url;
  if(blank){a.target='_blank';a.rel='noopener noreferrer'}
  return a;
 }
 dock.innerHTML=`
 <button type="button" class="launcher open-help" aria-label="TavInvest KI-Assistent öffnen" aria-haspopup="dialog" aria-controls="assistent">
  ${mark}
  <span class="mi-invite"><strong>TavInvest KI-Assistent</strong><span>Frage stellen ${svg('arrow')}</span></span>
 </button>
 <button class="mi-shrink" type="button" aria-label="Hinweis ausblenden" title="Hinweis ausblenden">${svg('x')}</button>`;
 panel.innerHTML=`<div class="mi-head">
  <div class="mi-id">${mark}<h2 id="mi-title"></h2></div>
  <div class="mi-top">
   <div class="mi-lang">${svg('globe')}<select aria-label="Sprache · Language · اللغة"><option value="0">DE</option><option value="1">EN</option><option value="2">AR</option></select>${svg('down')}</div>
   <button data-cmd="clear">${svg('bin')}</button>
   <button data-cmd="close">${svg('x')}</button>
  </div>
 </div>
 <div class="mi-flow">
  <div class="mi-greeting">
    <img class="mi-sketch" src="assets/architektur.webp" alt="" width="2172" height="724" draggable="false">
    <div><h3></h3><p></p></div>
  </div>
  <div class="mi-log" role="log" aria-live="polite" aria-relevant="additions"></div>
  <div class="mi-options" id="tv-choices"></div>
 </div>
 <div class="mi-confirm" hidden><p></p><button data-cmd="yes"></button><button data-cmd="no"></button></div>
 <div class="mi-bottom">
  <div class="mi-suggest" role="group" hidden></div>
  <form class="mi-compose"><button type="button" class="mi-plus" data-cmd="options" aria-controls="tv-choices" aria-expanded="false">${svg('plus')}</button><textarea dir="auto" rows="1" autocomplete="off" maxlength="700" enterkeyhint="send"></textarea>
   <button type="submit">${svg('send')}</button></form>
  <div class="mi-fine"><button data-cmd="mode" hidden></button><span></span><a href="datenschutz.html#assistent-datenschutz" target="_blank" rel="noopener noreferrer"></a></div>
 </div>`;
 const log=$('.mi-log'),flow=$('.mi-flow'),options=$('.mi-options'),input=$('textarea'),lang=$('select'),greet=$('.mi-greeting'),confirm=$('.mi-confirm'),form=$('form'),submit=$('[type=submit]');
 const textFor=key=>({
  skip:t('Überspringen','Skip','تخطّي'),damage:t('Schaden melden','Report damage','الإبلاغ عن ضرر'),
  billing:t('Abrechnung','Billing','الفاتورة'),handover:t('Wohnungsübergabe','Handover','تسليم الشقة')
 }[key]||engine.topics[key]?.[state.lang]);
 function paint(){
  const l=state.lang;panel.lang=['de','en','ar'][l];panel.dir=l===2?'rtl':'ltr';lang.value=l;
  const title=t('TavInvest KI-Assistent','TavInvest AI Assistant','مساعد TavInvest الذكي');
  panel.setAttribute('aria-label',title);
  const company=elem('bdi','mi-name','TavInvest');
  const role=elem('span','mi-role',t('KI-Assistent','AI Assistant','المساعد الذكي'));
  $('#mi-title').replaceChildren(company,' ',role);
  suggestions.setAttribute('aria-label',t('Vorschläge','Suggestions','اقتراحات'));
  $('.mi-fine span').textContent=ai?t('KI-Modus','AI mode','وضع الذكاء الاصطناعي'):t('Lokaler Chat','Local chat','محادثة محلية');
  for(const [key,txt] of Object.entries({close:t('Schließen','Close','إغلاق'),clear:t('Chat löschen','Clear chat','حذف المحادثة')})){
   const b=$('[data-cmd='+key+']');b.title=txt;b.setAttribute('aria-label',txt);
  }
  $('.mi-greeting h3').textContent=t('Wie kann ich Ihnen helfen?','How can I help you?','كيف يمكنني مساعدتك؟');
  $('.mi-greeting p').textContent=t('Stellen Sie mir Ihre Immobilienfrage oder wählen Sie über + ein Thema.','Ask about renting, buying or selling a property. Tap + to explore all topics.','اسألني عن الإيجار أو الشراء أو البيع، أو اضغط على علامة (+) لاختيار موضوع.');
  input.placeholder=t('Nachricht schreiben …','Write a message …','اكتب رسالتك…');
  input.setAttribute('aria-label',input.placeholder);
  submit.setAttribute('aria-label',t('Nachricht senden','Send message','إرسال الرسالة'));
  $('.mi-fine a').textContent=t('Datenschutz','Privacy','الخصوصية');
  $('.mi-fine a').insertAdjacentHTML('afterbegin',svg('lock'));
  const safety=t('Bitte keine persönlichen Daten eingeben.','Please do not enter personal data.','تجنّب إدخال البيانات الشخصية.');
  input.setAttribute('aria-description',safety);
  $('.mi-fine span').title=safety;
  const mode=$('[data-cmd=mode]');mode.hidden=!capable;
  mode.textContent=ai?t('KI aus','Turn off AI','إيقاف الذكاء'):t('KI aktivieren','Enable AI','تفعيل الذكاء');
  mode.setAttribute('aria-pressed',String(ai));
  form.classList.toggle('mi-ai',ai);
  menu(menuView);
 }
 function start(){
  const topics=['miete','kauf','verkauf','grund','neubau','verwaltung'];
  if(page)topics.unshift(...topics.splice(topics.indexOf(page),1));
  const grid=elem('div','mi-grid');
  for(const key of topics){
   const b=btn('mi-topic',textFor(key),key);
   b.insertAdjacentHTML('afterbegin',svg(key));grid.append(b);
  }
  const human=btn('mi-team',t('Persönlich mit dem Team sprechen','Speak to the team','تواصل مع الفريق مباشرة'),'kontakt');
  human.insertAdjacentHTML('afterbegin',svg('kontakt'));human.insertAdjacentHTML('beforeend',svg('arrow'));
  const label=elem('h3','mi-list-title',t('Thema auswählen','Choose a topic','اختر موضوعًا'));
  options.replaceChildren(label,grid,human);
 }
 // Only user-requested actions live in the menu. Replies do not append a toolbar.
 const plus=$('[data-cmd=options]'),suggestions=$('.mi-suggest');
 let menuView='', lastResult=null;
 const actionLabel=k=>({
  handoff:t('Anfrage vorbereiten','Prepare enquiry','تجهيز الطلب'),
  topics:t('Alle Themen','All topics','كل المواضيع'),
  skip:textFor('skip'),kontakt:textFor('kontakt')
 }[k]||textFor(k));
 function actionButton(key){
  const button=btn(key==='handoff'?'mi-primary':'mi-pill',actionLabel(key),key);
  if(key==='handoff')button.insertAdjacentHTML('beforeend',svg('arrow'));
  return button;
 }
 function links(){
  const action=lastResult?.action;
  if(action==='contact'){
   for(const a of [link(t('Anrufen','Call','اتصال'),'tel:+4915205473707'),link('WhatsApp','https://wa.me/4915205473707',true),link(t('E-Mail','Email','بريد إلكتروني'),'mailto:info@tavinvestproperty.de')])options.append(a);
  }
  if(action==='gallery')options.append(link(t('Zur Galerie','Open gallery','فتح المعرض'),'index.html#galerie',true));
  if(action==='privacy')options.append(link(t('Datenschutz','Privacy','الخصوصية'),'datenschutz.html#assistent-datenschutz',true));
  if(action==='about')options.append(link(t('Alle Leistungen','All services','كل الخدمات'),'leistungen.html',true));
 }
 function menu(view=''){
  menuView=view;
  options.replaceChildren();
  plus.setAttribute('aria-expanded',String(!!view));
  const label=view?t('Optionen schließen','Close options','إخفاء الخيارات'):t('Optionen und Themen','Options and topics','الخيارات والمواضيع');
  plus.title=label;plus.setAttribute('aria-label',label);
  panel.classList.toggle('mi-menu-open',!!view);
  if(!view){links();return}
  clearSuggestions();
  if(view==='topics'||(!state.topic&&(!hasMessages||lastResult?.action==='start'))){
   start();
  }else{
   const keys=new Set();
   if(state.topic||lastResult?.action==='form')keys.add('handoff');
   if(state.pending&&lastResult?.choices?.includes('skip'))keys.add('skip');
   for(const k of lastResult?.choices||[])if(k!=='skip'&&k!=='kontakt')keys.add(k);
   keys.add('topics');keys.add('kontakt');
   for(const k of keys)options.append(actionButton(k));
  }
  if(!hasMessages)flow.scrollTop=0;else reveal();
 }
 function clearSuggestions(){
  suggestions.replaceChildren();suggestions.hidden=true;
 }
 const quickWords=[
  ['miete','miet wohnung mietwohnung','rent flat apartment','ايجار اجار استئجار استاجر للايجار شقة شقه'],
  ['kauf','kauf kaufen eigentum haus','buy purchase house','شراء اشتري للشراء منزل بيت'],
  ['verkauf','verkaufen verkauf anbieten','sell selling','بيع ابيع للبيع'],
  ['grund','grundstück bauland bauplatz','plot land','ارض ارضي اراضي'],
  ['neubau','neubau bauprojekt','new build construction','بناء مشروع مشاريع'],
  ['verwaltung','verwaltung hausverwaltung','management tenant','ادارة صيانه صيانة'],
  ['termin','termin beratung rückruf','appointment meeting callback','موعد استشارة'],
  ['kontakt','kontakt telefon whatsapp','phone email contact whatsapp','تواصل اتصال تلفون رقم واتساب'],
  ['damage','schaden reparatur','damage repair','ضرر عطل'],
  ['billing','abrechnung','billing invoice','فاتورة حساب'],
  ['handover','übergabe auszug','handover keys','تسليم اخلاء']
 ];
 const menuCommand=/^(optionen|auswahl|themen|alle themen|options?|choices|all topics|اختيار|الاختيار|اختيارات|خيارات|الخيارات|كل المواضيع)$/;
 const norm=engine.norm;
 function suggest(){
  clearSuggestions();
  if(pending||!input.value.trim())return;
  const raw=input.value.trim(),n=norm(raw);
  if(menuCommand.test(n)){
   const detected=/[\u0621-\u064a]/.test(raw)?2:/options?|choices|topics/i.test(raw)?1:0;
   if(state.lang!==detected){state.lang=detected;paint()}
   menu(/themen|topics|مواضيع/.test(n)?'topics':'context');
   return;
  }
  if(!n||raw.length>100||/@|https?:|[<>]/.test(raw))return;
  const last=n.split(' ').pop().replace(/^ال(?=.{2})/,''),list=[];
  const l=/[\u0621-\u064a]/.test(raw)?2:engine.language(raw,state.lang);
  const local=(...a)=>a[l];
  function add(text,complete=text,action='fill'){
   if(!text||list.length>=3||list.some(v=>v.text===text))return;
   list.push({text,complete,action});
  }
  if(state.pending&&lastResult?.choices?.includes('skip')&&/^(uber|ubers|ubersp|uberspringen|sk|ski|skip|تخ|تخط|تخطي|تجاوز)$/.test(n))add(local('Überspringen','Skip','تخطّي'),'','skip');
  if((state.topic||lastResult?.action==='form')&&/^(anfr|anfrage|anfrage vor.*|form.*|prepare.*|enqui.*|تجه.*|جهز.*|النموذ.*|طلب)$/.test(n))add(local('Anfrage vorbereiten','Prepare enquiry','تجهيز الطلب'),'','handoff');
  if(/^(ausw|opt|option|the|اخت|اختي|اختيا|خيا|خيار|المواضيع)$/.test(n))add(local('Alle Themen','All topics','كل المواضيع'),'','topics');
  if(last.length>=2){
   const places=['Soltau','Schneverdingen','Walsrode','Bispingen','Bad Fallingbostel','Hamburg','Hannover','Lüneburg','Munster','Celle','Bremen','Berlin'];
   for(const city of places){
    if(norm(city).startsWith(last)&&norm(city)!==last)add(city,raw.replace(/\S+$/u,city));
   }
   if(l===2)for(const city of ['سولتاو','هامبورغ','هانوفر','برلين','بريمن'])if(norm(city).startsWith(last)&&norm(city)!==last)add(city,raw.replace(/\S+$/u,city));
   if(state.pending==='type'||state.pending==='goal'||state.pending==='use'){
    const pool=state.pending==='type'?local(['Haus','Wohnung','Mehrfamilienhaus','Garage'],['House','Flat','Apartment building','Garage'],['منزل','شقة','عمارة','كراج']):state.pending==='goal'?local(['Kaufen','Mieten'],['Buy','Rent'],['شراء','إيجار']):local(['Bebaut','Unbebaut'],['Developed','Undeveloped'],['مبنيّة','خالية']);
    pool.filter(v=>norm(v).startsWith(n)).forEach(v=>add(v));
   }
   if(!list.length&&n.split(' ').length<=4&&!/\d/.test(n)&&!['place','rooms','area','budget','when','price','year','time','use'].includes(state.pending)){
    for(const [key,...words] of quickWords){
     const idx=words.findIndex(col=>norm(col).split(' ').some(w=>w.startsWith(last)));
     if(idx<0)continue;
     const text=engine.topics[key]?.[idx]||textFor(key);
     if(!text||norm(text)===n)continue;
     if(!n.includes(' ')||/^(ich (mochte|will|suche|brauche)( eine?n?)?|i (want|need|would like)( to| a)?|اريد|بدي|ابحث عن|ابي) \S+$/.test(n)){
      add(text);
     }
    }
   }
  }
  if(/^[1-9]$/.test(n)&&state.pending==='rooms')add(local(n+' Zimmer',n+(n==='1'?' room':' rooms'),n==='1'?'غرفة واحدة':n==='2'?'غرفتين':n+' غرف'),local(n+' Zimmer',n+' rooms',n+' غرف'));
  if(/^\d{2,7}$/.test(n)){
   if(state.pending==='budget'){
    add(local(n+' € kalt',n+' € excl. bills',n+' € دون مصاريف'));
    add(local(n+' € warm',n+' € including bills',n+' € شامل المصاريف'));
   }
   if(state.pending==='price')add(n+' €');
   if(state.pending==='area')add(n+' m²');
  }
  if(!list.length)return;
  suggestions.lang=['de','en','ar'][l];suggestions.dir=l===2?'rtl':'ltr';
  for(const item of list){
   const el=btn('mi-completion',item.text,item.action);
   if(item.action==='fill')el.dataset.completion=item.complete;
   suggestions.append(el);
  }
  suggestions.hidden=false;
 }
 function onInput(){
  if(menuView)menu();
  const atEnd=flow.scrollHeight-flow.clientHeight-flow.scrollTop<20;
  fit();suggest();if(atEnd&&hasMessages)reveal();
 }
 function showRequestedMenu(text){
  if(!menuCommand.test(norm(text)))return false;
  const before=state.lang;
  state.lang=/[\u0621-\u064a]/.test(text)?2:/options?|choices|topics/i.test(text)?1:0;
  if(before!==state.lang)paint();
  input.value='';fit();clearSuggestions();
  menu(/themen|topics|مواضيع/.test(norm(text))?'topics':'context');
  return true;
 }
 function line(txt,who){
  const bubble=elem('div','mi-msg mi-'+who,txt);bubble.dir='auto';log.append(bubble);
  while(log.children.length>48)log.firstElementChild.remove();
  return bubble;
 }
 function reveal(last){
  requestAnimationFrame(()=>{
    if(!panel.open)return;
    const max=flow.scrollHeight-flow.clientHeight;
    flow.scrollTop=last?Math.min(max,flow.scrollTop+last.getBoundingClientRect().top-flow.getBoundingClientRect().top-18):max;
  });
 }
 function fit(){
  input.classList.toggle('mi-numeric',/^[\d٠-٩ .,+€-]+$/.test(input.value));
  input.style.height='auto';input.style.height=Math.min(92,input.scrollHeight)+'px';
  submit.disabled=!!pending||!input.value.trim();plus.disabled=!!pending;
 }
 function prompt(kind){
  confirm.hidden=!kind;confirm.dataset.kind=kind||'';
  for(const area of panel.children)if(area!==confirm)area.inert=!!kind;
  if(!kind)return;
  const clear=kind==='clear';
  $('.mi-confirm p').textContent=clear?t('Diesen Chat löschen und neu beginnen?','Clear this chat and start over?','حذف هذه المحادثة والبدء من جديد؟'):t('Wenn Sie zustimmen, werden neue Fragen und bis zu vier vorherige Nachrichten aus diesem KI-Modus über Cloudflare an Groq gesendet. Die Verarbeitung kann außerhalb der EU stattfinden. Bitte keine persönlichen Daten eingeben. KI kann sich irren. Sie können jederzeit zum lokalen Chat wechseln.','If you agree, new questions and up to four previous messages from AI mode will be sent via Cloudflare to Groq. Processing may occur outside the EU. Avoid personal details. AI can make mistakes. Switch back to local chat at any time.','بموافقتك نرسل أسئلتك الجديدة وآخر أربع رسائل كحد أقصى من وضع الذكاء عبر Cloudflare إلى Groq. قد تُعالَج البيانات خارج الاتحاد الأوروبي. تجنّب كتابة بيانات شخصية. قد يخطئ المساعد ويمكنك الرجوع إلى المحادثة المحلية في أي وقت.');
    $('[data-cmd=yes]').textContent=clear?t('Löschen','Clear','حذف'):t('Zustimmen & KI starten','Agree & enable AI','أوافق وأفعّل الذكاء');
  $('[data-cmd=no]').textContent=clear?t('Abbrechen','Cancel','إلغاء'):t('Lokal bleiben','Stay local','البقاء محليًا');
  $('[data-cmd=no]').focus({preventScroll:true});
 }
 function reset(){
  const l=state.lang;
  pending?.abort();pending=null;state=engine.fresh(page);state.lang=l;
  lastResult=null;menuView='';clearSuggestions();panel.classList.remove('mi-talking');input.value='';log.replaceChildren();tail=[];greet.hidden=false;hasMessages=false;ai=false;fit();paint();flow.scrollTop=0;
 }
 function syncViewport(){
  const v=window.visualViewport;
  if(v&&panel.open){panel.classList.toggle('mi-short',v.height<520);panel.style.setProperty('--mi-h',v.height+'px');panel.style.setProperty('--mi-top',v.offsetTop+'px')}
 }
 function position(){
  const y=controls?.getBoundingClientRect().top??0;
  const small=innerWidth<=700;
  const top=hero?Math.min(y-(small?10:24),innerHeight-20):0;
  const room=small?top-(document.querySelector('.hero-slides')?.getBoundingClientRect().bottom||0):top-155;
  const onHero=hero&&scrollY<96&&room>(small?90:154)&&innerWidth>=320;
  const intro=onHero&&!compact;
  dock.classList.toggle('mi-intro',!!intro);
  const avoid=!intro&&controls&&y<innerHeight&&y+controls.offsetHeight>innerHeight-90;
  dock.style.setProperty('--mi-up',onHero?Math.round(innerHeight-top)+'px':avoid?Math.ceil(innerHeight-y+8)+'px':'');
  const wizard=document.querySelector('#anfrage');
  if(wizard){
   const r=wizard.getBoundingClientRect();
   dock.classList.toggle('mi-in-form',scrollY>70&&r.top<innerHeight&&r.bottom>innerHeight-100);
  }
 }
 function shrink(){
  compact=true;position();
  try{sessionStorage.setItem('tv-assistent-small','1')}catch{}
 }
 function open(){
  shrink();panel.showModal();syncViewport();fit();
  if(matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true});
  else $('[data-cmd=close]').focus({preventScroll:true});
  if(!hasMessages)flow.scrollTop=0;else reveal();
  findService();
 }
 function handoff(){
  const d=engine.draft(state);
  if(document.querySelector('#anfrage')){
   const ev=new CustomEvent('assistent:draft',{detail:d,cancelable:true});
   if(!window.dispatchEvent(ev)){panel.close();return}
   line(t('Das Formular enthält bereits Angaben. Bitte prüfen Sie es, bevor Sie eine neue Anfrage beginnen.','Please review your existing form before starting a new enquiry.','لديك بيانات سابقة في النموذج. راجعها أولًا.'),'reply');reveal();return;
  }
  const target='kontakt.html?thema='+d.thema;
  try{
   sessionStorage.setItem('tv-assistent-draft',JSON.stringify({d,at:Date.now()}));
   location.assign(target+'&assistent=1#anfrage');
  }catch{
   const summary=engine.describe(state);
   if(summary)line(summary,'reply');
   line(t('Bitte übernehmen Sie die Angaben beim Öffnen selbst.','Please copy your details into the form.','انسخ التفاصيل إلى النموذج يدويًا.'),'reply');
   options.replaceChildren(link(t('Zum Formular','Open form','فتح النموذج'),target+'#anfrage',true));reveal();
  }
 }
 async function talk(raw,choice){
  if(pending||!raw)return;
  if(/(?:gsk_|sk-(?:proj-)?)[\w-]{8,}/i.test(raw)){
   input.value='';fit();clearSuggestions();menu();
   greet.hidden=true;hasMessages=true;panel.classList.add('mi-talking');
   line(t('Zugangsdaten gehören nicht in diesen Chat. Diese Nachricht wurde nicht gesendet.','Keep credentials private. This message was not sent.','احتفظ بالمفتاح في مكان آمن. لم نرسل هذه الرسالة.'),'system');reveal();return;
  }
  if(!choice&&showRequestedMenu(raw))return;
  if(!choice&&/^(anfrage vorbereiten|prepare enquiry|تجهيز الطلب|جهز الطلب)$/.test(norm(raw))&&state.topic){
   input.value='';clearSuggestions();fit();menu('context');return;
  }
  lastResult=null;menu();clearSuggestions();panel.classList.add('mi-talking');
  prompt();greet.hidden=true;hasMessages=true;options.replaceChildren();
  input.value='';fit();
  line(raw,'mine');
  const result=engine.respond(state,raw,choice);paint();
  const controller=new AbortController();pending=controller;fit();
  const wait=line('…','typing');wait.setAttribute('aria-label',t('Antwort wird erstellt','Preparing answer','جارٍ تحضير الرد'));reveal();
  let cloud=false;
  if(ai&&capable&&endpoint&&!result.local){
   const timeout=setTimeout(()=>controller.abort(),19000);
   try{
    const rows=[...tail,{role:'user',content:raw}].slice(-5);
    while(rows.length>1&&rows.reduce((n,m)=>n+m.content.length,0)>3400)rows.splice(0,2);
    const r=await fetch(endpoint,{method:'POST',mode:'cors',redirect:'error',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json',Accept:'application/json'},credentials:'omit',signal:controller.signal,body:JSON.stringify({consent:true,lang:panel.lang,messages:rows})});
    if(!r.ok)throw new Error('status'+r.status);
    const data=await r.json();
    if(!data?.answer?.trim())throw Error();
    if(pending!==controller||!ai)throw new Error('disabled');
    result.text=data.answer.slice(0,1500);cloud=true;
    tail=[...rows,{role:'assistant',content:result.text}].slice(-4);
    if(result.action==='start'){result.action='form';result.choices=['kontakt']}
   }catch(error){
    if(pending!==controller)return;
    const wasOn=ai;
    ai=false;tail=[];paint();
    if(wasOn){
     const note=error.message==='status429'
      ?t('KI-Limit erreicht. Wir antworten lokal.','AI limit reached. Continuing locally.','وصلنا إلى حدّ الاستخدام. سنتابع بالردود المحلية.')
      :error.message==='status422'
      ?t('Bitte keine persönlichen Daten eingeben. Der Chat bleibt lokal.','Please omit personal information. Chat is now local.','تجنّب البيانات الشخصية. سنتابع بالردود المحلية.')
      :t('KI nicht erreichbar. Der lokale Chat übernimmt.','AI unavailable. Continuing locally.','تعذّر الاتصال بخدمة الذكاء. سنتابع بالردود المحلية.');
     line(note,'system');
    }
   }finally{clearTimeout(timeout)}
  }else if(!matchMedia('(prefers-reduced-motion:reduce)').matches)await new Promise(resolve=>setTimeout(resolve,200));
  if(pending!==controller)return;
  pending=null;wait.remove();fit();
  const last=line(result.text,'reply');
  if(cloud)last.dataset.ai=t('KI-Antwort · Groq','AI reply · Groq','إجابة بالذكاء · Groq');
  lastResult=result;menu();if(input.value.trim())suggest();reveal(last);
 }
 form.addEventListener('submit',e=>{e.preventDefault();talk(input.value.trim())});
 input.oninput=onInput;
 input.addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'&&!suggestions.hidden){e.preventDefault();suggestions.querySelector('button')?.focus()}
 });
 suggestions.addEventListener('keydown',e=>{
  if(e.key==='ArrowUp'){e.preventDefault();input.focus()}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault();const step=(e.key==='ArrowRight')!==(suggestions.dir==='rtl')?1:-1;
   const group=Array.from(suggestions.children);group[(group.indexOf(e.target)+step+group.length)%group.length].focus();
  }
 });
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit()}});
 lang.onchange=()=>{state.lang=+lang.value;menuView='';clearSuggestions();paint();reveal()};
 panel.addEventListener('click',e=>{
  if(e.target===panel){
   const b=panel.getBoundingClientRect();
   if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)panel.close();
  }
  const b=e.target.closest('[data-cmd]');if(!b)return;
  const key=b.dataset.cmd;
  if(key==='close'){panel.close();return}
  if(key==='clear'){prompt('clear');return}
  if(key==='mode'){
   if(!ai)prompt('ai');
   else{ai=false;tail=[];if(pending)pending.abort();paint()}
   return;
  }
  if(key==='yes'){
   const kind=confirm.dataset.kind;prompt();
   if(kind==='clear'){reset();input.focus({preventScroll:true})}
   else{ai=capable;tail=[];paint();input.focus({preventScroll:true})}
   return;
  }
  if(key==='no'){const back=confirm.dataset.kind==='clear'?'clear':'mode';prompt();$('[data-cmd='+back+']').focus({preventScroll:true});return}
  if(key==='options'){
   if(menuCommand.test(norm(input.value))){input.value='';fit()}
   clearSuggestions();menu(menuView?'':'context');return;
  }
  if(key==='fill'){
   input.value=b.dataset.completion;clearSuggestions();menu();fit();input.focus({preventScroll:true});
   input.setSelectionRange(input.value.length,input.value.length);return;
  }
  if(key==='handoff'){clearSuggestions();handoff();return}
  if(key==='topics'){if(menuCommand.test(norm(input.value))||b.closest('.mi-suggest')){input.value='';fit()}menu('topics');return}
  talk(b.textContent.trim(),engine.topics[key]?key:undefined);
 });
 panel.addEventListener('cancel',e=>{
  if(!confirm.hidden){e.preventDefault();prompt()}
  else if(menuView||!suggestions.hidden){e.preventDefault();menu();clearSuggestions();input.focus({preventScroll:true})}
 });
 panel.addEventListener('close',()=>{prompt();menu();clearSuggestions();position()});
 dock.querySelector('.mi-shrink').onclick=shrink;
 for(const b of document.querySelectorAll('.open-help')){b.hidden=false;b.onclick=open}
 try{compact=sessionStorage.getItem('tv-assistent-small')==='1'}catch{}
 dock.hidden=false;paint();position();
 if(hero&&'ResizeObserver' in window)new ResizeObserver(position).observe(hero);
 window.addEventListener('scroll',position,{passive:true});
 window.addEventListener('resize',position);
 window.addEventListener('pageshow',position);
 window.visualViewport?.addEventListener('resize',syncViewport);
 window.visualViewport?.addEventListener('scroll',syncViewport);
})();

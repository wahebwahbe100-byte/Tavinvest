'use strict';
(() => {
 const engine=window.TavInvestEngine;
 const panel=document.querySelector('#assistent'), dock=document.querySelector('#assistent-launch');
 if(!engine||!panel||!dock)return;
 const page={mietangebote:'miete',immobilienangebote:'kauf',grundstuecke:'grund',neubauprojekte:'neubau'}[document.body.classList[0]]||'';
 let state=engine.fresh(page), hasMessages=false, compact=false, capable=false, ai=false, tail=[],pending=null;
 let endpoint='',mailEndpoint='',loadingConfig=false,historyLimit=4,consentAsked=false,leadMessages=[],aiSummary='',ready=false,reviewBusy=false,mailSent=false,serviceProbe=null;
 async function findService(){
  if(capable||loadingConfig||location.protocol!=='https:')return;
  loadingConfig=true;
  try{
   const r=await fetch('groq.json',{mode:'same-origin',cache:'no-store',credentials:'omit',redirect:'error'});
   if(!r.ok)return;
   const config=await r.json();
   if(![config.site,'https://tavinvestproperty.de/','https://www.tavinvestproperty.de/'].includes(new URL('./',location.href).href)||typeof config.worker!=='string')return;
   const u=new URL(config.worker);
   if(u.protocol!=='https:'||u.port||u.username||u.password||u.search||u.hash||u.pathname!=='/'||
     !/^[a-z0-9][a-z0-9-]{0,62}\.[a-z0-9][a-z0-9-]{0,62}\.workers\.dev$/.test(u.hostname))return;
   endpoint=u.origin+'/chat';
   capable=true;mailEndpoint=u.origin+'/enquiry';paint();
   if(panel.open&&!consentAsked&&!ai&&!pending&&!hasMessages){consentAsked=true;prompt('ai');}
  }catch{/* Offline mode works without any remote service. */}
  finally{loadingConfig=false}
 }
 function negotiateService(){
  if(serviceProbe||!endpoint)return serviceProbe;
  serviceProbe=(async()=>{
   try{
    const info=await fetch(new URL('/capabilities',endpoint),{mode:'cors',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(4000)});
    if(info.ok){const data=await info.json();if(data?.extendedChat===true)historyLimit=14;}
   }catch{/* Older Workers accept the legacy four-message context. */}
  })();
  return serviceProbe;
 }
 const $=sel=>panel.querySelector(sel);
 const t=(...a)=>a[state.lang===1?1:0];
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
 const dots='<span class="mi-dots" aria-hidden="true"><i></i><i></i><i></i></span>';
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
  <span class="mi-invite" aria-hidden="true"><span class="mi-invite-text"></span>${dots}</span>
 </button>
 <button class="mi-shrink" type="button" aria-label="Hinweis ausblenden" title="Hinweis ausblenden">${svg('x')}</button>`;
 panel.innerHTML=`<div class="mi-head">
  <div class="mi-id">${mark}<h2 id="mi-title"></h2></div>
  <div class="mi-top">
   <div class="mi-lang">${svg('globe')}<select aria-label="Sprache · Language"><option value="0">DE</option><option value="1">EN</option></select>${svg('down')}</div>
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
 </div>
 <section class="mi-enquiry" hidden aria-labelledby="mi-enquiry-title">
  <header class="mi-enquiry-head"><button type="button" class="mi-review-back"></button><h2 id="mi-enquiry-title"></h2></header>
  <form class="mi-review-form">
   <p class="mi-review-intro"></p>
   <label><span data-review="message"></span><textarea name="message" rows="6" required maxlength="5000"></textarea></label>
   <label><span data-review="name"></span><input name="name" autocomplete="name" maxlength="120" required></label>
   <label><span data-review="email"></span><input name="email" type="email" autocomplete="email" maxlength="190" required></label>
   <label><span data-review="phone"></span><input name="phone" type="tel" autocomplete="tel" maxlength="60"></label>
   <label class="mi-review-trap" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
   <label class="mi-review-consent"><input type="checkbox" name="consent" required><span></span></label>
   <a class="mi-review-privacy" href="datenschutz.html#assistent-datenschutz" target="_blank" rel="noopener noreferrer"></a>
   <p class="mi-review-status" role="status" aria-live="polite"></p>
   <button type="submit" class="mi-review-send"></button>
  </form>
 </section>`;
 const log=$('.mi-log'),flow=$('.mi-flow'),options=$('.mi-options'),input=$('textarea'),lang=$('select'),greet=$('.mi-greeting'),confirm=$('.mi-confirm'),form=$('form'),submit=$('[type=submit]');
 const reviewPanel=$('.mi-enquiry'),review=$('.mi-review-form'),reviewStatus=$('.mi-review-status');
 const textFor=key=>({
  skip:t('Überspringen','Skip','تخطّي'),damage:t('Schaden melden','Report damage','الإبلاغ عن ضرر'),
  billing:t('Abrechnung','Billing','الفاتورة'),handover:t('Wohnungsübergabe','Handover','تسليم الشقة')
 }[key]||engine.topics[key]?.[state.lang]);
 function paint(){
  const l=state.lang===1?1:0;state.lang=l;panel.lang=['de','en'][l];panel.dir='ltr';lang.value=l;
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
  options.replaceChildren(label,grid,human,actionButton('handoff'));
 }
 // Only user-requested actions live in the menu. Replies do not append a toolbar.
 const plus=$('[data-cmd=options]'),suggestions=$('.mi-suggest');
 let menuView='', lastResult=null;
 const actionLabel=k=>({
  handoff:t('Anfrage prüfen & senden','Review & send enquiry','تجهيز الطلب'),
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
  if(action==='gallery')options.append(link(t('Zur Galerie','Open gallery','فتح المعرض'),'neubauprojekte.html#galerie',true));
  if(action==='privacy')options.append(link(t('Datenschutz','Privacy','الخصوصية'),'datenschutz.html#assistent-datenschutz',true));
  if((leadMessages.length&&!mailSent&&!pending)||(!pending&&ready))options.append(actionButton('handoff'));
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
   if(leadMessages.length||state.topic||lastResult?.action==='form')keys.add('handoff');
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
   const detected=/options?|choices|topics/i.test(raw)?1:0;
   if(state.lang!==detected){state.lang=detected;paint()}
   menu(/themen|topics|مواضيع/.test(n)?'topics':'context');
   return;
  }
  if(!n||raw.length>100||/@|https?:|[<>]/.test(raw))return;
  const last=n.split(' ').pop().replace(/^ال(?=.{2})/,''),list=[];
  const l=engine.language(raw,state.lang)===1?1:0;
  const local=(...a)=>a[l];
  function add(text,complete=text,action='fill'){
   if(!text||list.length>=3||list.some(v=>v.text===text))return;
   list.push({text,complete,action});
  }
  if(state.pending&&lastResult?.choices?.includes('skip')&&/^(uber|ubers|ubersp|uberspringen|sk|ski|skip|تخ|تخط|تخطي|تجاوز)$/.test(n))add(local('Überspringen','Skip','تخطّي'),'','skip');
  if((state.topic||lastResult?.action==='form')&&/^(anfr|anfrage|anfrage vor.*|form.*|prepare.*|enqui.*|تجه.*|جهز.*|النموذ.*|طلب)$/.test(n))add(local('Anfrage prüfen & senden','Review & send enquiry','تجهيز الطلب'),'','handoff');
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
     const idx=words.slice(0,2).findIndex(col=>norm(col).split(' ').some(w=>w.startsWith(last)));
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
  suggestions.lang=['de','en'][l];suggestions.dir='ltr';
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
  state.lang=/options?|choices|topics/i.test(text)?1:0;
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
  $('.mi-confirm p').textContent=clear?t('Diesen Chat löschen und neu beginnen?','Clear this chat and start over?','حذف هذه المحادثة والبدء من جديد؟'):t('Wenn Sie zustimmen, werden neue Fragen und bis zu 14 vorherige Nachrichten aus diesem KI-Modus über Cloudflare an Groq gesendet. Die Verarbeitung kann außerhalb der EU stattfinden. Bitte keine persönlichen Daten eingeben. KI kann sich irren. Sie können jederzeit zum lokalen Chat wechseln. Kontaktdaten erfassen wir erst beim Absenden der Anfrage.','If you agree, new questions and up to 14 previous messages from AI mode will be sent via Cloudflare to Groq. Processing may occur outside the EU. Avoid personal details. AI can make mistakes. Switch back to local chat at any time. Contact details are collected separately before sending an enquiry.','بموافقتك نرسل أسئلتك الجديدة وآخر أربع رسائل كحد أقصى من وضع الذكاء عبر Cloudflare إلى Groq. قد تُعالَج البيانات خارج الاتحاد الأوروبي. تجنّب كتابة بيانات شخصية. قد يخطئ المساعد ويمكنك الرجوع إلى المحادثة المحلية في أي وقت.');
    $('[data-cmd=yes]').textContent=clear?t('Löschen','Clear','حذف'):t('Zustimmen & KI starten','Agree & enable AI','أوافق وأفعّل الذكاء');
  $('[data-cmd=no]').textContent=clear?t('Abbrechen','Cancel','إلغاء'):t('Lokal bleiben','Stay local','البقاء محليًا');
  $('[data-cmd=no]').focus({preventScroll:true});
 }
 function reset(){
  const l=state.lang,useAI=ai;
  pending?.abort();pending=null;state=engine.fresh(page);state.lang=l;
  lastResult=null;menuView='';clearSuggestions();panel.classList.remove('mi-talking');input.value='';log.replaceChildren();tail=[];greet.hidden=false;hasMessages=false;ai=useAI;leadMessages=[];aiSummary='';ready=false;mailSent=false;review.reset();fit();paint();flow.scrollTop=0;
 }
 function syncViewport(){
  const v=window.visualViewport;
  if(v&&panel.open){panel.classList.toggle('mi-short',v.height<520);panel.style.setProperty('--mi-h',v.height+'px');panel.style.setProperty('--mi-top',v.offsetTop+'px')}
 }
 const invite=dock.querySelector('.mi-invite');
 const inviteText=dock.querySelector('.mi-invite-text');
 let inviteTimer;
 function showInvitation(){
  if(compact)return;
  dock.classList.add('mi-intro');
  const message='Wie kann ich Ihnen helfen?';
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
   inviteText.textContent=message;
   invite.classList.add('mi-written');
   return;
  }
  let i=0;
  function type(){
   if(compact)return;
   inviteText.textContent=message.slice(0,++i);
   if(i<message.length)inviteTimer=setTimeout(type,43);
   else invite.classList.add('mi-written');
  }
  inviteTimer=setTimeout(type,1250);
 }
 function shrink(){
  compact=true;clearTimeout(inviteTimer);dock.classList.remove('mi-intro');
  try{sessionStorage.setItem('tv-assistent-small-v17','1')}catch{}
 }
 function open(){
  shrink();panel.showModal();syncViewport();fit();
  if(matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true});
  else $('[data-cmd=close]').focus({preventScroll:true});
  if(!hasMessages)flow.scrollTop=0;else reveal();
  if(capable&&!consentAsked&&!ai&&!hasMessages){consentAsked=true;prompt('ai')}else findService();
 }
 function reviewLabels(){
  $('.mi-review-back').textContent=t('← Zurück zum Chat','← Back to chat');
  $('#mi-enquiry-title').textContent=t('Anfrage prüfen','Review your enquiry');
  $('.mi-review-intro').textContent=t('Prüfen und ergänzen Sie Ihre Angaben. Ihre Anfrage wird direkt per E-Mail an TavInvest gesendet, ohne die Seite zu verlassen.','Check and complete your details. Your enquiry will be emailed directly to TavInvest without leaving this page.');
  for(const [key,value] of Object.entries({message:t('Ihre Anfrage','Your enquiry'),name:t('Vollständiger Name','Full name'),email:t('E-Mail-Adresse','Email address'),phone:t('Telefon (optional)','Phone (optional)')})) $('[data-review='+key+']').textContent=value;
  $('.mi-review-consent span').textContent=t('Ich habe die Datenschutzhinweise gelesen und möchte, dass TavInvest meine Anfrage und Kontaktdaten zur Bearbeitung erhält.','I have read the privacy notice and agree to send my enquiry and contact details to TavInvest for processing.');
  $('.mi-review-privacy').textContent=t('Datenschutzhinweise','Privacy notice');
  $('.mi-review-send').textContent=t('Anfrage jetzt senden','Send enquiry');
 }
 function closeReview(){
  if(reviewBusy)return;
  reviewPanel.hidden=true;panel.classList.remove('mi-reviewing');
  for(const area of panel.children)area.inert=false;
  fit();input.focus({preventScroll:true});
 }
 function handoff(extra=''){
  if(pending||reviewBusy)return;
  prompt();clearSuggestions();menu();reviewLabels();
  const summary=aiSummary||[engine.topics[state.topic]?.[0],engine.describe(state,0)].filter(Boolean).join(': ');
  const details=leadMessages.filter(Boolean).join('\n');
  const message=[summary,details&&t('Ihre Angaben:','Your details:')+'\n'+details,extra].filter(Boolean).join('\n\n');
  if(!review.elements.message.value.trim()||extra)review.elements.message.value=message.slice(0,5000);
  const email=extra.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0];
  if(email)review.elements.email.value=email;
  const name=extra.match(/(?:mein name ist|ich heiße|ich heisse|my name is)\s+([^,\n.]+?)(?=\s+(?:und|and|email|e-mail)|[,\n.]|$)/i)?.[1];
  if(name)review.elements.name.value=name.trim().slice(0,120);
  const phone=extra.match(/(?:telefon|tel\.?|handy|phone|mobile)\s*[:=]?\s*(\+?[\d ()/-]{7,}\d)/i)?.[1];
  if(phone)review.elements.phone.value=phone.trim().slice(0,60);
  review.elements.consent.checked=false;reviewStatus.textContent='';
  panel.classList.add('mi-reviewing');reviewPanel.hidden=false;
  for(const area of panel.children)if(area!==reviewPanel)area.inert=true;
  review.elements.message.focus({preventScroll:true});
 }
 $('.mi-review-back').onclick=closeReview;
 review.addEventListener('submit',async e=>{
  e.preventDefault();
  if(reviewBusy||!review.reportValidity())return;
  const values=Object.fromEntries(new FormData(review));
  if(!values.name.trim()||!values.message.trim()||!review.elements.consent.checked)return;
  if(!mailEndpoint){reviewStatus.textContent=t('Der Direktversand ist noch nicht eingerichtet. Ihre Angaben bleiben hier erhalten.','Direct delivery is not configured. Your details remain here.');return}
  reviewBusy=true;
  const buttons=[review.querySelector('button[type=submit]'),$('.mi-review-back')];buttons.forEach(b=>b.disabled=true);
  reviewStatus.textContent=t('Ihre Anfrage wird gesendet …','Sending your enquiry …');
  try{
   const r=await fetch(mailEndpoint,{method:'POST',mode:'cors',credentials:'omit',redirect:'error',headers:{'Content-Type':'application/json',Accept:'application/json'},signal:AbortSignal.timeout(22000),body:JSON.stringify({name:values.name.trim(),email:values.email.trim(),phone:values.phone.trim(),message:values.message.trim(),website:values.website||'',consent:true,lang:panel.lang})});
   const data=await r.json().catch(()=>null);
   if(!r.ok||data?.sent!==true)throw new Error(r.status===429?'limit':r.status===503||r.status===404||r.status===405?'setup':'delivery');
   review.reset();leadMessages=[];aiSummary='';ready=false;mailSent=true;tail=[];state=engine.fresh(page);state.lang=panel.lang==='en'?1:0;lastResult=null;
   hasMessages=true;greet.hidden=true;panel.classList.add('mi-talking');
   line(t('Vielen Dank! Ihre Anfrage wurde erfolgreich an TavInvest gesendet. Das Team meldet sich bei Ihnen.','Thank you! Your enquiry was successfully sent to TavInvest. The team will contact you.'),'reply');
   reviewBusy=false;closeReview();paint();reveal();
  }catch(err){
   reviewStatus.textContent=err.message==='limit'?t('Bitte warten Sie kurz, bevor Sie erneut senden.','Please wait before attempting another submission.'):err.message==='setup'?t('Der E-Mail-Dienst ist noch nicht eingerichtet. Ihre Angaben wurden nicht gesendet.','The email service is not configured. Your information was not sent.'):t('Der Versand konnte nicht bestätigt werden. Ihre Angaben bleiben erhalten. Bitte prüfen Sie vor einem erneuten Versuch, ob die Anfrage angekommen ist.','Delivery could not be confirmed. Your details are preserved. Check whether the enquiry arrived before retrying.');
  }finally{reviewBusy=false;buttons.forEach(b=>b.disabled=false);}
 });
 function sensitive(raw){
  return /[\w.%+-]+@[\w.-]+\.[A-Za-z]{2,}|\b(?:mein name ist|ich hei[sß]e|my name is|meine anschrift|my address|geburtsdatum|iban|personalausweis)\b|\b[A-Z]{2}\s?\d{2}[\d ]{10,}|(?:telefon|handy|phone|mobile|tel\.?|\+49)\s*[:=]?\s*\+?[\d ()/-]{7,}\d|(?:^|[\s:])(?:\+|00)\d[\d ()/-]{7,}\d|(?:^|[\s:])01[567][\d ()/-]{7,}\d/i.test(raw);
 }
 async function talk(raw,choice){
  if(pending||!raw)return;
  if(!choice&&capable&&!consentAsked&&!ai){consentAsked=true;prompt('ai');return;}
  if(/(?:gsk_|sk-(?:proj-)?)[\w-]{8,}/i.test(raw)){
   input.value='';fit();clearSuggestions();menu();
   greet.hidden=true;hasMessages=true;panel.classList.add('mi-talking');
   line(t('Zugangsdaten gehören nicht in diesen Chat. Diese Nachricht wurde nicht gesendet.','Keep credentials private. This message was not sent.','احتفظ بالمفتاح في مكان آمن. لم نرسل هذه الرسالة.'),'system');reveal();return;
  }
  if(!choice&&showRequestedMenu(raw))return;
  if(!choice&&/\b(?:iban|personalausweis|passport number|bank account|geburtsdatum)\b/i.test(raw)){
   input.value='';fit();clearSuggestions();line(t('Bitte senden Sie keine Bank- oder Ausweisdaten im Chat. Für eine Anfrage reichen Name, E-Mail und Ihr Anliegen.','Please do not share bank or identity information in chat. Your name, email and enquiry are enough.'),'system');greet.hidden=true;hasMessages=true;panel.classList.add('mi-talking');reveal();return;
  }
  if(!choice&&sensitive(raw)){
   input.value='';clearSuggestions();fit();handoff(raw);return;
  }
  if(!choice&&((ready&&/^(ja|ja bitte|ja gerne|gerne|ok|yes|yes please|sure)$/.test(norm(raw)))||/^(?:(?:bitte )?(?:anfrage|nachricht|das|alles|jetzt) (?:vorbereiten|prufen|senden|absenden|abschicken|weiterleiten)|(?:bitte )?(?:senden|absenden|abschicken)|prepare enquiry|send (?:my |the )?(?:enquiry|request|message)|submit (?:my |the )?(?:enquiry|request)|(?:bitte )?senden sie (?:die |meine )?(?:anfrage|nachricht)(?: bitte)?|(?:bitte )?schicken sie (?:die |meine )?(?:anfrage|nachricht)(?: bitte)?)$/.test(norm(raw)))){
   input.value='';clearSuggestions();fit();handoff();return;
  }
  mailSent=false;leadMessages.push(raw);if(leadMessages.length>24)leadMessages.shift();
  review.elements.message.value='';
  lastResult=null;menu();clearSuggestions();panel.classList.add('mi-talking');
  prompt();greet.hidden=true;hasMessages=true;options.replaceChildren();
  input.value='';fit();
  line(raw,'mine');
  const result=engine.respond(state,raw,choice);paint();
  const controller=new AbortController();pending=controller;fit();
  const wait=line('','typing');wait.innerHTML=dots;wait.setAttribute('aria-label',t('Antwort wird erstellt','Preparing answer','جارٍ تحضير الرد'));reveal();
  let cloud=false;
  if(ai&&capable&&endpoint){
   const timeout=setTimeout(()=>controller.abort(),32000);
   try{
    await negotiateService();
    if(pending!==controller||!ai)throw new Error('disabled');
    const maxChars=historyLimit===14?14000:3400;
    const rows=[...tail,{role:'user',content:raw}].slice(-(historyLimit+1));
    while(rows.length>1&&rows.reduce((n,m)=>n+m.content.length,0)>maxChars)rows.splice(0,2);
    const r=await fetch(endpoint,{method:'POST',mode:'cors',redirect:'error',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json',Accept:'application/json'},credentials:'omit',signal:controller.signal,body:JSON.stringify({consent:true,lang:panel.lang,messages:rows,...(historyLimit===14?{context:aiSummary,page}: {})})});
    if(!r.ok)throw new Error('status'+r.status);
    const data=await r.json();
    if(!data?.answer?.trim())throw Error();
    if(pending!==controller||!ai)throw new Error('disabled');
    result.text=data.answer.slice(0,2500);cloud=true;
    tail=[...rows,{role:'assistant',content:result.text}].slice(-historyLimit);
    if(typeof data.summary==='string')aiSummary=data.summary.slice(0,2200);
    ready=data.ready===true;
    if(result.action==='start'){result.action='form';result.choices=['kontakt']}
   }catch(error){
    if(pending!==controller)return;
    const wasOn=ai;
    paint();
    if(wasOn){
     const note=error.message==='status429'
      ?t('KI-Limit erreicht. Diese Antwort erfolgt lokal; versuchen Sie es gleich erneut.','AI limit reached. This answer is local; please try again shortly.','وصلنا إلى حدّ الاستخدام. سنتابع بالردود المحلية.')
      :error.message==='status422'
      ?t('Bitte keine persönlichen Daten im KI-Chat eingeben. Nutzen Sie die Anfrageprüfung.','Please use the enquiry review for personal information.','تجنّب البيانات الشخصية. سنتابع بالردود المحلية.')
      :t('KI vorübergehend nicht erreichbar. Diese Antwort erfolgt lokal.','AI temporarily unavailable. This answer is local.','تعذّر الاتصال بخدمة الذكاء. سنتابع بالردود المحلية.');
     line(note,'system');
    }
   }finally{clearTimeout(timeout)}
  }else if(!matchMedia('(prefers-reduced-motion:reduce)').matches)await new Promise(resolve=>setTimeout(resolve,850));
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
 lang.onchange=()=>{state.lang=lang.value==='1'?1:0;menuView='';clearSuggestions();paint();reveal()};
 panel.addEventListener('click',e=>{
  if(e.target===panel){
   const b=panel.getBoundingClientRect();
   if(!reviewBusy&&reviewPanel.hidden&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))panel.close();
  }
  const b=e.target.closest('[data-cmd]');if(!b)return;
  const key=b.dataset.cmd;
  if(key==='close'){if(!reviewBusy)panel.close();return}
  if(key==='clear'){prompt('clear');return}
  if(key==='mode'){
   consentAsked=true;
   if(!ai)prompt('ai');
   else{ai=false;tail=[];if(pending)pending.abort();paint()}
   return;
  }
  if(key==='yes'){
   const kind=confirm.dataset.kind;prompt();
   if(kind==='clear'){reset();input.focus({preventScroll:true})}
   else{ai=capable;tail=[];if(ai)negotiateService();paint();input.focus({preventScroll:true})}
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
  if(!reviewPanel.hidden){e.preventDefault();closeReview()}
  else if(!confirm.hidden){e.preventDefault();prompt()}
  else if(menuView||!suggestions.hidden){e.preventDefault();menu();clearSuggestions();input.focus({preventScroll:true})}
 });
 panel.addEventListener('close',()=>{if(!reviewPanel.hidden)closeReview();prompt();menu();clearSuggestions()});
 dock.querySelector('.mi-shrink').onclick=shrink;
 for(const b of document.querySelectorAll('.open-help')){b.hidden=false;b.onclick=open}
 try{compact=sessionStorage.getItem('tv-assistent-small-v17')==='1'}catch{}
 dock.hidden=false;paint();showInvitation();findService();
 window.visualViewport?.addEventListener('resize',syncViewport);
 window.visualViewport?.addEventListener('scroll',syncViewport);
})();

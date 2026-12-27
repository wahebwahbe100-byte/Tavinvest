'use strict';
(()=>{
 const form=document.querySelector('#anfrage[data-wizard]');
 if(!form)return;
 const q=(s,root=form)=>root.querySelector(s),qa=(s,root=form)=>Array.from(root.querySelectorAll(s));
 const topic=q('#topic'),objects=q('#object-options'),details=q('#wizard-details'),summary=q('#wizard-summary');
 const status=q('#status'),submit=q('[type=submit]'),copy=q('#copy'),message=form.elements.nachricht;
 const title=q('#wizard-title'),firstHeading=q('#wizard-step-one');
 const services=q('#service-options'),serviceButtons=qa('button[data-service]',services);
 const changeService=q('#edit-service'),stepLabel=q('.wizard-progress-list li b');
 const iconSet={
  "sparkle": "<svg class=\"choice-icon\" aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10 3c1.2 6.5 2.2 7.6 8 9-5.8 1.4-6.8 2.5-8 9-1.2-6.5-2.2-7.6-8-9 5.8-1.4 6.8-2.5 8-9ZM19 2v6m-3-3h6\"/></svg>",
  "roller": "<svg class=\"choice-icon\" aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2\" y=\"3\" width=\"16\" height=\"7\" rx=\"1.8\"/><path d=\"M18 6.5h2.5A1.5 1.5 0 0 1 22 8v3a2 2 0 0 1-2 2H11v3\"/><rect x=\"9\" y=\"16\" width=\"4\" height=\"6\" rx=\".8\"/></svg>",
  "wrench": "<svg class=\"choice-icon\" aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M21.5 6.4a6.1 6.1 0 0 1-7.8 7.9L6.6 21.4a2.8 2.8 0 0 1-4-4l7.1-7.1a6.1 6.1 0 0 1 7.9-7.8l-4.2 4.2.9 3 3 .9z\"/></svg>",
  "question": "<svg class=\"choice-icon\" aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9.5\"/><path d=\"M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4.8M12 17.4h.01\"/></svg>",
  "clock": "<svg class=\"choice-icon\" aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 6.7V12l3.7 2.4\"/></svg>",
  "days": "<svg class=\"choice-icon\" aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M7.5 3v4m9-4v4M3 10h18M7 14h.1m4.9 0h.1m4.9 0h.1M7 17.5h.1m4.9 0h.1\"/></svg>",
  "open": "<svg class=\"choice-icon\" aria-hidden=\"true\" focusable=\"false\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9.5\"/><path d=\"M7.3 12h.2m4.4 0h.2m4.4 0h.2\" stroke-width=\"2.7\"/></svg>"
};
 const choiceIcons={zustand:['sparkle','roller','wrench','question'],zeitraum:['clock','days','open']};
 const labels={
  miete:['Wohnung mieten','Zimmer ab','Kaltmiete bis (€)','Einzugstermin oder Ausstattungswünsche'],
  kauf:['Immobilie kaufen','Immobilienart','Kaufpreis bis (€)','Lage, Größe und Ausstattung'],
  verkauf:['Immobilie verkaufen','Wohnfläche (m²)','Baujahr','Weitere Informationen zur Immobilie'],
  grund:['Grundstück anbieten','Grundstücksfläche (m²)','Aktuelle Nutzung','Angaben zur vorhandenen Bebauung'],
  neubau:['Neubauprojekt','Vorhaben','Zeitrahmen','Weitere Informationen zum Projekt'],
  verwaltung:['Immobilienverwaltung','Objektanschrift','Wohnung oder Bereich','Was können wir für Sie erledigen?'],
  termin:['Beratungstermin','Wunschtermin','Alternative','Welches Thema möchten Sie besprechen?'],
  sonstiges:['Sonstiges Anliegen','','','Wie können wir Ihnen helfen?']
 };
 const conditions=['Gepflegt','Renovierungsbedürftig','Sanierungsbedürftig','Nicht bekannt'];
 const timing=['Möglichst bald','In 3–6 Monaten','Später oder noch offen'];
 let step=1,direct=false,busy=false,sent=false,detailKey='';
 const saved=new Map();
 form.noValidate=true;
 const chosenObject=()=>q('input[name=objektart]:checked');
 const value=name=>{const el=form.elements.namedItem(name);return typeof el?.value==='string'?el.value.trim():''};
 const isSale=()=>topic.value==='verkauf',isLand=()=>topic.value==='grund'||(isSale()&&chosenObject()?.value==='grundstueck');
 const currentLabel=()=>labels[topic.value]?.[0]||'';
 const error=(n,msg='')=>{let e=q('[data-step-error="'+n+'"]');e.textContent=msg;e.hidden=!msg};
 const textField=(label,name,opts={})=>{
  const wrap=document.createElement('label');
  wrap.className=opts.wide?'wide':'';
  wrap.append(document.createTextNode(label+(opts.required?' *':'')));
  if(!opts.required){const small=document.createElement('small');small.textContent=' (optional)';wrap.append(small)}
  const input=document.createElement('input');input.name=name;input.maxLength=opts.max||100;
  if(opts.required)input.required=true;
  if(opts.numeric)input.inputMode='decimal';
  if(opts.placeholder)input.placeholder=opts.placeholder;
  input.autocomplete='off';wrap.append(input);return wrap;
 };
 function choices(label,name,options){
  const fieldset=document.createElement('fieldset');fieldset.className='wizard-fieldset wide';
  const legend=document.createElement('legend');legend.textContent=label;fieldset.append(legend);
  const items=document.createElement('div');items.className='wizard-choices '+name;
  for(const [index,option] of options.entries()){
   const label=document.createElement('label');label.className='wizard-choice';
   const input=document.createElement('input');input.type='radio';input.name=name;input.value=option;
   const span=document.createElement('span');span.className='choice-face';
   // Only the built-in outline pictograms are rendered as markup.
   span.innerHTML=iconSet[choiceIcons[name][index]];
   const caption=document.createElement('span');caption.textContent=option;
   const check=document.createElement('span');check.className='wizard-check';check.setAttribute('aria-hidden','true');
   span.append(caption,check);label.append(input,span);items.append(label);
  }
  fieldset.append(items);return fieldset;
 }
 function keepDetails(){
  if(!detailKey)return;
  saved.set(detailKey,Array.from(new FormData(form).entries()).filter(([k])=>['ort','info0','info1','flaeche','baujahr','zustand','zeitraum'].includes(k)));
 }
 function renderDetails(){
  keepDetails();
  detailKey=topic.value+(isSale()?':'+(chosenObject()?.value||''):'');
  details.replaceChildren();
  const sale=isSale(),land=isLand(),general=labels[topic.value];
  q('#wizard-step-two').textContent=sale?'Angaben zur Immobilie':topic.value==='grund'?'Angaben zum Grundstück':'Angaben zu Ihrem Vorhaben';
  details.append(textField('PLZ oder Ort','ort',{required:sale||topic.value==='grund',max:80,wide:true}));
  if(sale){
   details.append(textField(land?'Grundstücksfläche in m²':'Fläche in m²','flaeche',{numeric:true,max:30,wide:land}));
   if(!land){
    details.append(textField('Baujahr','baujahr',{numeric:true,max:20}));
    details.append(choices('Zustand (optional)','zustand',conditions));
   }
   details.append(choices('Wann möchten Sie verkaufen? (optional)','zeitraum',timing));
  }else if(general?.[1]){
   details.append(textField(general[1],'info0',{max:100}),textField(general[2],'info1',{max:100}));
  }
  const memory=saved.get(detailKey)||[];
  for(const [name,v] of memory){
   for(const input of qa('input',details).filter(el=>el.name===name)){
    if(input.type==='radio')input.checked=input.value===v;else input.value=v;
   }
  }
  message.placeholder=general?.[3]||'Wie können wir Ihnen helfen?';
 }
 function focusStep(n){
  const progress=q('.wizard-progress');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  progress.scrollIntoView({block:'start',behavior:reduce?'instant':'smooth'});
  q('[data-step="'+n+'"] h3').focus({preventScroll:true});
 }
 function revealNextIfNeeded(){
  const controls=q('[data-step="1"] .wizard-actions');
  if(controls.getBoundingClientRect().bottom>window.innerHeight-8){
   controls.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
 }
 function displayServices(showAll){
  const selectingProperty=isSale()&&!showAll;
  services.hidden=selectingProperty;
  objects.hidden=!selectingProperty;
  changeService.hidden=!selectingProperty;
  firstHeading.textContent=selectingProperty?'Was möchten Sie verkaufen?':'Worum geht es?';
  stepLabel.textContent=selectingProperty?'Objektart':'Anliegen';
  title.textContent=selectingProperty?'Immobilie verkaufen in drei Schritten':topic.value==='grund'?'Grundstück in drei Schritten anbieten':'Ihre Anfrage in drei Schritten';
  for(const btn of serviceButtons)btn.setAttribute('aria-pressed',String(btn.dataset.service===topic.value));
 }
 function refreshTopic(){
  displayServices(false);
  error(1);renderDetails();
 }
 for(const button of serviceButtons){
  button.addEventListener('click',()=>{
   if(busy||sent)return;
   topic.value=button.dataset.service;
   refreshTopic();
   if(isSale())focusStep(1);
   else revealNextIfNeeded();
  });
 }
 changeService.addEventListener('click',()=>{
  error(1);displayServices(true);focusStep(1);
 });
 function stepValid(n){
  error(n);
  if(n===1){
   if(!topic.value){error(1,'Bitte wählen Sie ein Anliegen aus.');serviceButtons[0].focus();return false}
   if(isSale()&&objects.hidden){displayServices(false);focusStep(1);return false}
   if(isSale()&&!chosenObject()){error(1,'Bitte wählen Sie die Objektart aus.');q('input',objects).focus();return false}
  }
  const section=q('[data-step="'+n+'"]');
  for(const el of qa('input:not([type=radio]),select,textarea',section)){
   if(el.required&&typeof el.value==='string'&&!el.value.trim()){el.setCustomValidity('Bitte füllen Sie dieses Feld aus.')}
   else el.setCustomValidity('');
   if(!el.checkValidity()){error(n,el.validationMessage||'Bitte prüfen Sie Ihre Angaben.');el.reportValidity();return false}
  }
  return true;
 }
 function detailRows(){
  const rows=[];
  const add=(name,v)=>{if(v)rows.push(name+': '+v)};
  if(isSale())add('Objektart',chosenObject()?.dataset.label);
  add('PLZ / Ort',value('ort'));
  if(isSale()){
   add(isLand()?'Grundstücksfläche (m²)':'Fläche (m²)',value('flaeche'));
   add('Baujahr',value('baujahr'));add('Zustand',value('zustand'));add('Verkaufszeitpunkt',value('zeitraum'));
  }else if(labels[topic.value]){
   add(labels[topic.value][1],value('info0'));add(labels[topic.value][2],value('info1'));
  }
  return rows;
 }
 function refreshSummary(){
  const strong=document.createElement('strong');strong.textContent=currentLabel();
  const p=document.createElement('p');p.textContent=detailRows().join(' · ')||'Keine weiteren Angaben';
  summary.replaceChildren(strong,p);
 }
 function show(n,{scroll=true}={}){
  step=n;
  qa('[data-step]').forEach(el=>{el.hidden=Number(el.dataset.step)!==n});
  qa('.wizard-progress-list li').forEach((el,i)=>{
   if(i+1===n)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
   el.classList.toggle('done',i+1<n);
  });
  const meter=q('.wizard-meter');meter.setAttribute('aria-valuenow',String(n));meter.setAttribute('aria-label','Schritt '+n+' von 3');
  q('.wizard-meter>span').style.width=(n*100/3)+'%';
  if(n===3)refreshSummary();
  if(scroll)focusStep(n);
 }
 function advance(){
  if(busy||sent||!stepValid(step))return;
  if(step===1)renderDetails();
  if(step<3)show(step+1);
 }

 objects.addEventListener('change',()=>{error(1);renderDetails();revealNextIfNeeded()});
 qa('[data-next]').forEach(el=>el.addEventListener('click',advance));
 qa('[data-back]').forEach(el=>el.addEventListener('click',()=>{if(!busy&&!sent&&step>1)show(step-1)}));
 form.addEventListener('input',e=>{error(step);if(e.target.setCustomValidity)e.target.setCustomValidity('')});
 function draft(){
  const rows=detailRows();
  const content=value('nachricht');
  const body=['Guten Tag,','','mein Anliegen: '+currentLabel(),...rows,...(content?['',content]:[]),'','Mit freundlichen Grüßen',value('name'),value('email'),value('telefon')].filter(s=>s!==null).join('\r\n');
  const subject=currentLabel()+' – '+value('name');
  return {body,href:'mailto:info@tavinvestproperty.de?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)};
 }
 function payload(){
  const d=new FormData();
  for(const name of ['thema','name','email','telefon','ort','website'])d.set(name,value(name));
  if(isSale()){
   // The existing PHP handler accepts a free-text message; include all sale-specific details here.
   const rows=detailRows().filter(x=>!x.startsWith('PLZ / Ort:'));
   d.set('nachricht',[...rows,value('nachricht')].filter(Boolean).join('\n')||'Anfrage zum Immobilienverkauf.');
  }else{
   d.set('info0',value('info0'));d.set('info1',value('info1'));
   d.set('nachricht',value('nachricht')||'Bitte kontaktieren Sie mich zu meinem Anliegen.');
  }
  return d;
 }
 function setStatus(s){status.textContent=s}
 function setSubmit(text){q('.submit-label',submit).textContent=text}
 function validFinal(){
  if(!topic.value||(isSale()&&!chosenObject())){show(1);stepValid(1);return false}
  if((isSale()||topic.value==='grund')&&!value('ort')){show(2);stepValid(2);return false}
  return stepValid(3);
 }
 copy.addEventListener('click',async()=>{
  if(!validFinal())return;
  const text=draft().body;
  try{await navigator.clipboard.writeText(text);setStatus('Anfragetext kopiert. Sie können ihn in Ihre E-Mail einfügen.')}
  catch{setStatus('Kopieren Sie den folgenden Anfragetext in Ihr E-Mail-Programm.');const area=document.createElement('textarea');area.value=text;area.readOnly=true;area.setAttribute('aria-label','Anfragetext');status.append(area);area.select()}
 });
 if(['www.tavinvestproperty.de','tavinvestproperty.de'].includes(location.hostname)&&location.protocol==='https:'){
  fetch('anfrage.php',{headers:{Accept:'application/json'}}).then(r=>r.json()).then(data=>{
   if(data.ready===true){direct=true;setSubmit('Anfrage senden');if(!sent)setStatus('Ihre Anfrage wird direkt an TavInvest übermittelt.')}
  }).catch(()=>{});
 }
 function reset(){
  form.reset();topic.value='';saved.clear();detailKey='';sent=false;submit.disabled=false;
  qa('[data-back], [data-step="3"] input, [data-step="3"] textarea').forEach(el=>{el.disabled=false});
  refreshTopic();show(1);setStatus(direct?'Ihre Anfrage wird direkt an TavInvest übermittelt.':'Die Anfrage öffnet sich in Ihrem E-Mail-Programm.');
 }
 form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(step<3){advance();return}
  if(busy||sent||form.elements.website.value||!validFinal())return;
  const d=draft();
  if(!direct){
   setStatus('Bitte senden Sie den Entwurf in Ihrem E-Mail-Programm ab. Alternativ können Sie den Anfragetext kopieren.');
   location.href=d.href;return;
  }
  busy=true;submit.disabled=true;setStatus('Anfrage wird übermittelt …');
  try{
   const r=await fetch('anfrage.php',{method:'POST',body:payload(),headers:{Accept:'application/json'}});
   if(!r.ok||!(await r.json()).ok)throw Error('Versand fehlgeschlagen');
   sent=true;qa('[data-back], [data-step="3"] input, [data-step="3"] textarea').forEach(el=>{el.disabled=true});
   setStatus('Vielen Dank. Ihre Anfrage wurde zum Versand angenommen. ');
   const again=document.createElement('button');again.type='button';again.className='under';again.textContent='Neue Anfrage';again.addEventListener('click',reset);status.append(again);
  }catch{
   setStatus('Der Versand konnte nicht bestätigt werden. ');
   const alternative=document.createElement('a');alternative.href=d.href;alternative.textContent='Im E-Mail-Programm öffnen';status.append(alternative);
  }finally{busy=false;submit.disabled=sent}
 });
 const wanted=new URLSearchParams(location.search).get('thema');
 topic.value=Object.hasOwn(labels,wanted)?wanted:'';
 refreshTopic();show(1,{scroll:false});
 // TavInvest passes only editable enquiry fields after a deliberate click. Never import contact data.
 function useDraft(d) {
   if(!d||!Object.hasOwn(labels,d.thema)||sent||busy)return false;
   if(step!==1||saved.size||chosenObject()||value('nachricht')||value('name')||value('telefon')||value('email'))return false;
   topic.value=d.thema;
   const obj=qa('input[name=objektart]').find(i=>i.value===d.objektart);
   if(isSale()&&obj)obj.checked=true;
   refreshTopic();
   for(const k of ['ort','info0','info1','flaeche','baujahr','nachricht']){
     const el=form.elements.namedItem(k);
     if(el&&typeof d[k]==='string')el.value=d[k].slice(0,el.maxLength);
   }
   show(1,{scroll:false});
   requestAnimationFrame(()=>form.scrollIntoView({block:'start',behavior:'instant'}));
   return true;
 }
 window.addEventListener('assistent:draft',event=>{if(useDraft(event.detail))event.preventDefault()});
 if(new URLSearchParams(location.search).get('assistent')==='1'){
   try{
     const raw=sessionStorage.getItem('tv-assistent-draft');
     sessionStorage.removeItem('tv-assistent-draft');
     const draft=JSON.parse(raw);
     if(draft?.d?.thema===wanted && Date.now()-draft.at<120000 && Date.now()>=draft.at)useDraft(draft.d);
   }catch{}
 }
})();

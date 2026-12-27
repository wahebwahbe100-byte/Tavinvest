'use strict';
(()=>{
 const form=document.querySelector('#anfrage[data-wizard]');
 if(!form)return;
 const q=(s,root=form)=>root.querySelector(s),qa=(s,root=form)=>Array.from(root.querySelectorAll(s));
 const topic=q('#topic'),objects=q('#object-options'),details=q('#wizard-details'),summary=q('#wizard-summary');
 const status=q('#status'),message=form.elements.nachricht;
 const send=q('button[type="submit"]'),sendLabel=q('.submit-label');
 const consent=form.elements.namedItem('consent');
 const finalStep=q('[data-step="3"]'),receipt=q('#wizard-success');
 let sending=false,delivered=false;
 const defaultStatus="";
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
 // Card content is local. Free-form entries are always rendered as text.
 const glyphs={
  search:'<circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6"/>',
  view:'<path d="M2 12s3.7-7 10-7 10 7 10 7-3.7 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  sheet:'<path d="M5 2h9l5 5v15H5zM14 2v6h5M8.5 12h7m-7 4h5"/>',
  plan:'<path d="M3 3h18v18H3zM3 12h6m4 0h8M11 3v5m2 4v5"/>',
  chat:'<path d="M20 15a4 4 0 0 1-4 4h-6l-6 3v-6a4 4 0 0 1-2-3V7a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v5a4 4 0 0 1-2 3Z"/><path d="M7 9h10M7 13h6"/>',
  chart:'<path d="M3 3v18h18M6 15l5-5 3 3 7-8m-6 0h6v6"/>',
  home:'<path d="m2 11 10-8 10 8M5 9v12h14V9M10 21v-7h4v7"/>',
  move:'<path d="M12 3h8v18h-8M2 12h13m-4-4 4 4-4 4"/>',
  month:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5"/>',
  link:'<path d="m9 15 6-6m-5-2 2-2a5 5 0 1 1 7 7l-2 2m-3 3-2 2a5 5 0 1 1-7-7l2-2"/>',
  partial:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18M12 8l4-4m-4 9 7-7m-7 12 9-9m-6 11 5-5"/>',
  empty:'<circle cx="12" cy="12" r="9"/><path d="M6 18 18 6"/>',
  cash:'<path d="M19 5a8.8 8.8 0 1 0 0 14M3 10h12M3 14h10"/>',
  receipt:'<path d="M5 2h14v20l-3.5-2-3.5 2-3.5-2L5 22zM9 7h6m-6 4h6m-6 4h4"/>',
  sun:'<circle cx="12" cy="12" r="4.3"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19"/>',
  rise:'<path d="M3 17h18M6 21h12m-12-4a6 6 0 0 1 12 0M12 8V2m-3 3 3-3 3 3M5 11 3 9m16 2 2-2"/>',
  set:'<path d="M3 17h18M6 21h12m-12-4a6 6 0 0 1 12 0M12 2v6M9 5l3 3 3-3M5 11 3 9m16 2 2-2"/>',
  flex:'<path d="M21 7h-5c-4 0-5 10-9 10H3M3 7h4c1.2 0 2.2 1 3 2.3m4 5.4c.8 1.3 1.8 2.3 3 2.3h4M18 4l3 3-3 3m0 4 3 3-3 3"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16 5a3 3 0 0 1 0 6m2 4a5 5 0 0 1 4 5"/>',
  tag:'<path d="M3 3h9l10 10-9 9L3 12z"/><circle cx="8" cy="8" r="1"/>'
 };
 const channels={email:'mailto:',call:'tel:',wa:'https://wa.me/'};
 function cardIcon(key){
  const source=channels[key]
   ?document.querySelector('.contact-row[href^="'+channels[key]+'"] svg')
   :q('[data-service="'+key+'"] svg',services);
  if(source){
   const svg=source.cloneNode(true);
   svg.setAttribute('class','choice-icon');svg.setAttribute('stroke-width','1.75');
   return svg;
  }
  const template=document.createElement('template');
  template.innerHTML=iconSet[key]||'<svg class="choice-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+glyphs[key]+'</svg>';
  return template.content.firstElementChild;
 }
 const group=(name,heading,summary,options,multiple=false)=>({name,heading,summary,options,multiple});
 const infoRequest=group('wunsch','Was wünschen Sie?','Gewünscht',[
  ['view','Besichtigung'],['sheet','Exposé'],['plan','Grundriss'],['chat','Beratung']
 ],true);
 const when=(heading,summary)=>group('zeitraum',heading,summary,[
  ['clock','Möglichst bald'],['days','In 1–3 Monaten'],['month','In 3–6 Monaten'],['open','Später oder noch offen']
 ]);
 const saleTime=when('Wann möchten Sie verkaufen?','Verkaufszeitpunkt');
 const utilities=group('erschliessung','Wie ist das Grundstück erschlossen?','Erschließung',[
  ['link','Vollständig'],['partial','Teilweise'],['empty','Noch nicht'],['question','Nicht bekannt']
 ]);
 const times=(name,heading,summary)=>group(name,heading,summary,[
  ['rise','Vormittags'],['sun','Mittags'],['set','Nachmittags'],['flex','Flexibel']
 ]);
 const purpose=group('themen','Worum geht es im Gespräch?','Beratung zu',[
  ['miete','Miete'],['kauf','Kauf'],['verkauf','Verkauf'],['grund','Grundstück'],
  ['neubau','Neubau'],['verwaltung','Verwaltung'],['chart','Kapitalanlage'],['open','Sonstiges']
 ],true);
 const detailGroups={
  miete:[infoRequest,when('Wann möchten Sie einziehen?','Einzug')],
  kauf:[group('nutzung','Wie möchten Sie die Immobilie nutzen?','Nutzung',[
   ['home','Selbst bewohnen'],['chart','Vermieten'],['users','Beides'],['open','Noch offen']
  ]),infoRequest],
  verkauf:[group('zustand','In welchem Zustand ist die Immobilie?','Zustand',[
   ['sparkle','Gepflegt'],['roller','Renovierungsbedürftig'],['wrench','Sanierungsbedürftig'],['question','Nicht bekannt']
  ]),saleTime],
  grund:[utilities,saleTime],
  neubau:[group('interesse','Was interessiert Sie am Neubau?','Interesse',[
   ['kauf','Kauf'],['miete','Miete'],['chart','Kapitalanlage'],['neubau','Projektplanung']
  ],true),infoRequest],
  verwaltung:[group('anliegenArt','Was möchten Sie klären?','Verwaltung',[
   ['wrench','Schaden melden'],['receipt','Abrechnung'],['miete','Übergabe'],['sheet','Mietvertrag'],
   ['cash','Mietzahlung'],['move','Ein- oder Auszug'],['verwaltung','Hausverwaltung'],['open','Sonstiges']
  ],true),group('rolle','In welcher Rolle fragen Sie an?','Rolle',[
   ['miete','Mieter/in'],['home','Eigentümer/in'],['search','Interessent/in'],['open','Sonstige']
  ])],
  termin:[purpose,times('terminzeit','Welche Tageszeit passt Ihnen?','Terminzeit')],
  sonstiges:[group('betreff','Was ist der Anlass Ihrer Anfrage?','Anlass',[
   ['question','Allgemeine Frage'],['sheet','Unterlagen'],['users','Zusammenarbeit'],['open','Anderes Thema']
  ]),group('hilfe','Wie können wir Ihnen helfen?','Gewünscht',[
   ['chat','Auskunft'],['receipt','Angebot'],['days','Termin'],['verwaltung','Ansprechpartner']
  ],true)]
 };
 const headings={
  miete:'Ihre Wohnungssuche',kauf:'Ihr Immobilienkauf',verkauf:'Angaben zur Immobilie',
  grund:'Angaben zum Grundstück',neubau:'Ihr Neubauprojekt',verwaltung:'Ihr Anliegen zur Verwaltung',
  termin:'Ihr Beratungstermin',sonstiges:'Details zu Ihrer Anfrage'
 };
 const contactWay=group('kontaktweg','Wie möchten Sie eine Antwort erhalten?','Bevorzugter Kontakt',[
  ['email','E-Mail'],['call','Rückruf'],['wa','WhatsApp'],['flex','Keine Präferenz']
 ]);
 const callbackTime=times('rueckrufzeit','Wann erreichen wir Sie am besten?','Rückrufzeit');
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
 let step=1,detailKey='';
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
 function choices(config){
  const {name,heading,summary,options,multiple}=config;
  const fieldset=document.createElement('fieldset');
  fieldset.className='wizard-fieldset wide tile-field';
  fieldset.dataset.rowLabel=summary;
  const legend=document.createElement('legend');
  legend.textContent=heading;
  const hint=document.createElement('small');
  hint.textContent=multiple?'Optional · Mehrfachauswahl möglich':'Optional';
  const reset=document.createElement('button');
  reset.type='button';reset.className='tile-reset';
  reset.textContent='Zurücksetzen';reset.setAttribute('aria-label',summary+' zurücksetzen');
  const meta=document.createElement('div');meta.className='tile-meta';
  meta.append(hint,reset);
  const items=document.createElement('div');
  items.className='wizard-options tile-grid';
  const check=q('.wizard-check',services);
  for(const [key,option] of options){
   const label=document.createElement('label');label.className='wizard-option';
   const input=document.createElement('input');
   input.type=multiple?'checkbox':'radio';input.name=name;input.value=option;
   input.setAttribute('aria-label',option);
   const face=document.createElement('span');face.className='wizard-card detail-tile';
   const caption=document.createElement('span');caption.className='tile-title';
   caption.textContent=option.replace(/(Renovierungs|Sanierungs|Haus|Projekt|Ansprech|Kapital|Zusammen|Miet|Grund|Immobilien)(?=[a-zäöü])/g,'$1\u00ad');
   face.append(cardIcon(key),caption,check.cloneNode(true));
   label.append(input,face);items.append(label);
  }
  reset.addEventListener('click',()=>{
   const inputs=qa('input',items);
   inputs.forEach(input=>{input.checked=false});
   inputs[0].dispatchEvent(new Event('input',{bubbles:true}));
   inputs[0].dispatchEvent(new Event('change',{bubbles:true}));
   inputs[0].focus({preventScroll:true});
  });
  fieldset.append(legend,meta,items);
  return fieldset;
 }
 const contactOptions=q('#contact-options');
 const contactCards=choices(contactWay),timeCards=choices(callbackTime);
 contactOptions.append(contactCards,timeCards);
 const phone=form.elements.telefon,phoneNote=q('#phone-note');
 function updateContact(){
  const method=value('kontaktweg');
  const call=method==='Rückruf';
  timeCards.hidden=!call;
  timeCards.disabled=!call;
  phone.required=call||method==='WhatsApp';
  phone.setCustomValidity('');
  phoneNote.textContent=phone.required?' *':' (optional)';
  phoneNote.classList.toggle('required',phone.required);
 }
 contactCards.addEventListener('change',updateContact);
 updateContact();
 function choiceRows(root){
  const lines=[];
  for(const field of qa('.tile-field',root)){
   if(field.hidden||field.disabled)continue;
   const picks=qa('input:checked',field).map(el=>el.value);
   if(picks.length)lines.push(field.dataset.rowLabel+': '+picks.join(', '));
  }
  return lines;
 }
 function keepDetails(){
  if(!detailKey)return;
  saved.set(detailKey,qa('input',details)
   .filter(el=>!el.matches('[type=radio],[type=checkbox]')||el.checked)
   .map(el=>[el.name,el.value]));
 }
 function renderDetails(){
  keepDetails();
  detailKey=topic.value+(isSale()?':'+(chosenObject()?.value||''):'');
  details.replaceChildren();
  error(2);
  const sale=isSale(),land=isLand(),general=labels[topic.value];
  if(!general)return;
  const key=land?'grund':topic.value;
  q('#wizard-step-two').textContent=headings[key];
  for(const group of detailGroups[key])details.append(choices(group));
  details.append(textField('PLZ oder Ort','ort',{required:sale||topic.value==='grund',max:80,wide:true}));
  if(sale){
   details.append(textField(land?'Grundstücksfläche in m²':'Fläche in m²','flaeche',{numeric:true,max:30,wide:land}));
   if(!land)details.append(textField('Baujahr','baujahr',{numeric:true,max:20}));
  }else if(general[1]){
   details.append(textField(general[1],'info0',{max:100}),textField(general[2],'info1',{max:100}));
  }
  const memory=saved.get(detailKey)||[];
  for(const input of qa('input',details)){
   if(input.type==='radio'||input.type==='checkbox'){
    input.checked=memory.some(([name,v])=>name===input.name&&v===input.value);
   }else{
    input.value=memory.find(([name])=>name===input.name)?.[1]||'';
   }
  }
  message.placeholder=general[3]||'Wie können wir Ihnen helfen?';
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

   setStatus(defaultStatus);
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
  for(const el of qa('input:not([type=radio]):not([type=checkbox]),select,textarea',section)){
   if(el.required&&typeof el.value==='string'&&!el.value.trim()){el.setCustomValidity('Bitte füllen Sie dieses Feld aus.')}
   else if(el===phone&&el.required&&(!/^[+()0-9 .\/-]+$/.test(el.value)||el.value.replace(/\D/g,'').length<5)){
    el.setCustomValidity('Bitte geben Sie eine gültige Telefonnummer ein.');
   }else el.setCustomValidity('');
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
   add('Baujahr',value('baujahr'));
  }else if(labels[topic.value]){
   add(labels[topic.value][1],value('info0'));add(labels[topic.value][2],value('info1'));
  }
  return rows.concat(choiceRows(details));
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
  if(n===3){updateContact();refreshSummary();setStatus('')}
  if(scroll)focusStep(n);
 }
 function advance(){
  if(!stepValid(step))return;
  if(step===1)renderDetails();
  if(step<3)show(step+1);
 }

 objects.addEventListener('change',()=>{error(1);renderDetails();revealNextIfNeeded()});
 qa('[data-next]').forEach(el=>el.addEventListener('click',advance));
 qa('[data-back]').forEach(el=>el.addEventListener('click',()=>{if(step>1)show(step-1)}));
 form.addEventListener('input',e=>{setStatus(defaultStatus);error(step);if(e.target.setCustomValidity)e.target.setCustomValidity('')});
 function setStatus(s,state=''){
  status.textContent=s;
  status.dataset.state=state;
 }
 function validFinal(){
  if(!topic.value||(isSale()&&!chosenObject())){show(1);stepValid(1);return false}
  if((isSale()||topic.value==='grund')&&!value('ort')){show(2);stepValid(2);return false}
  if(!stepValid(3))return false;
  if(!consent.checked){
   error(3,'Bitte bestätigen Sie die Datenschutzerklärung.');
   consent.focus();
   return false;
  }
  return true;
 }

 // The assistant and the form use the same mail service and field names.
 function enquiry(){
  const lines=['Anliegen: '+currentLabel(),...detailRows(),...choiceRows(contactOptions)];
  if(value('nachricht'))lines.push('','Weitere Informationen:',value('nachricht'));
  return {name:value('name'),email:value('email'),phone:value('telefon'),
   message:lines.join('\n'),website:value('website'),consent:consent.checked,lang:'de'};
 }
 async function mailEndpoint(signal){
  if(location.protocol==='file:')throw new Error('local');
  const response=await fetch('groq.json',{mode:'same-origin',cache:'no-store',
    credentials:'omit',redirect:'error',signal});
  if(!response.ok)throw new Error('setup');
  const cfg=await response.json();
  const base=new URL(cfg.worker);
  if(base.protocol!=='https:'||base.port||base.username||base.password||
     base.search||base.hash||base.pathname!=='/'||
     !/^[a-z0-9][a-z0-9-]{0,62}\.wahebwahbe100\.workers\.dev$/.test(base.hostname)){
   throw new Error('setup');
  }
  return base.origin+'/enquiry';
 }
 function success(){
  delivered=true;
  form.reset();
  saved.clear();detailKey='';topic.value='';
  details.replaceChildren();summary.replaceChildren();
  q('.wizard-intro').hidden=true;q('.wizard-progress').hidden=true;
  finalStep.hidden=true;receipt.hidden=false;
  setStatus('');
  q('#sent-heading').focus({preventScroll:true});
  form.scrollIntoView({block:'start',behavior:'instant'});
 }
 q('#wizard-restart').addEventListener('click',()=>{
  if(sending)return;
  receipt.hidden=true;delivered=false;
  q('.wizard-intro').hidden=false;q('.wizard-progress').hidden=false;
  updateContact();refreshTopic();show(1);
 });
 form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(sending||delivered)return;
  if(step<3){advance();return}
  if(!validFinal())return;
  if(form.elements.website.value){
   error(3,'Bitte lassen Sie das Feld „Webseite“ leer.');return;
  }
  const payload=enquiry();
  const controls=qa('input,textarea,select,button',finalStep).filter(el=>!el.disabled);
  sending=true;
  controls.forEach(el=>{el.disabled=true});
  sendLabel.textContent='Wird gesendet …';
  setStatus('Ihre Anfrage wird gesendet …','busy');
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),22000);
  let requested=false;
  try{
   const url=await mailEndpoint(controller.signal);
   requested=true;
   const response=await fetch(url,{
    method:'POST',mode:'cors',credentials:'omit',redirect:'error',
    referrerPolicy:'no-referrer',signal:controller.signal,
    headers:{'Content-Type':'application/json','Accept':'application/json'},
    body:JSON.stringify(payload)
   });
   if(response.status===429)throw new Error('limit');
   if([400,413,422].includes(response.status))throw new Error('fields');
   if([403,404,405,503].includes(response.status))throw new Error('setup');
   const data=await response.json().catch(()=>null);
   if(!response.ok||data?.sent!==true)throw new Error('unconfirmed');
   success();
  }catch(err){
   let msg='Der Versand konnte nicht bestätigt werden. Ihre Angaben bleiben im Formular erhalten. Bitte prüfen Sie vor einem erneuten Versand, ob Ihre Anfrage angekommen ist.';
   if(err.message==='local')msg='Bitte öffnen Sie das Formular auf der Website von TavInvest, um Ihre Anfrage zu senden.';
   else if(err.message==='limit')msg='Zu viele Anfragen. Bitte warten Sie einen Moment und versuchen Sie es erneut.';
   else if(err.message==='fields')msg='Bitte prüfen Sie Ihre Angaben und versuchen Sie es erneut.';
   else if(!requested||err.message==='setup')msg='Der Versand ist derzeit nicht verfügbar. Bitte versuchen Sie es später erneut oder schreiben Sie uns an info@tavinvestproperty.de.';
   setStatus(msg,'error');
   status.focus({preventScroll:true});
   status.scrollIntoView({block:'nearest'});
  }finally{
   clearTimeout(timer);
   controls.forEach(el=>{el.disabled=false});
   sendLabel.textContent='Anfrage senden';
   sending=false;
  }
 });
 send.disabled=false;
 const wanted=new URLSearchParams(location.search).get('thema');
 topic.value=Object.hasOwn(labels,wanted)?wanted:'';
 refreshTopic();show(1,{scroll:false});
 // Only use the known project name. The visitor can edit it in step two.
 if(wanted==='neubau' && new URLSearchParams(location.search).get('projekt')==='reihenhaeuser'){
   const projectField=form.elements.namedItem('info0');
   if(projectField&&!projectField.value)projectField.value='Drei Reihenhäuser';
 }
 // TavInvest passes only editable enquiry fields after a deliberate click. Never import contact data.
 function useDraft(d) {
   if(!d||!Object.hasOwn(labels,d.thema))return false;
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

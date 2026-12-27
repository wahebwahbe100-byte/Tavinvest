/* TavInvest | on-device question matching, multilingual conversation state and form handoff.
   No dependencies or network. Text and form values are always rendered as text. */
'use strict';
window.TavInvestEngine = (() => {
 const faq=window.TavInvestFAQ;
 const topics={
  miete:['Wohnung mieten','Rent a home','استئجار مسكن'],
  kauf:['Immobilie kaufen','Buy a home','شراء عقار'],
  verkauf:['Immobilie verkaufen','Sell a property','بيع عقار'],
  grund:['Grundstück anbieten','Offer land','عرض أرض للبيع'],
  neubau:['Neubauprojekte','New builds','مشاريع جديدة'],
  verwaltung:['Verwaltung','Management','إدارة العقارات'],
  termin:['Termin anfragen','Request a meeting','طلب موعد'],
  kontakt:['Team kontaktieren','Contact the team','التواصل مع الفريق'],
  sonstiges:['Andere Frage','Other enquiry','استفسار آخر']
 };
 const digits=t=>t.replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
 function norm(t){return digits(t).toLowerCase().replace(/ß/g,'ss').replace(/(^|[^aeiou])([aou])e/g,'$1$2').normalize('NFD')
  .replace(/\p{M}/gu,'').replace(/ى/g,'ي').replace(/ـ/g,'').replace(/[^\p{L}\d€]+/gu,' ').trim()}
 function language(text,last=0){
  if(/[\u0621-\u064a]/.test(text))return 0;
  if(/\b(english|hello|hi there|thanks|thank|what|what's|how|where|your|you|i|my|buy|sell|rent|rental|apartment|bedroom|can|please|are|need|looking|dog|pets?|contact|documents|land|viewing|rooms?|house|available|the|price|yes|no|new builds|help|address|email address)\b/i.test(text))return 1;
  if(/\b(ich|wir|ihr|Sie|sind|haben|wie|was|wo|bitte|danke|suche|wohnung|kaufen|verkaufen|mieten|haus|zimmer|hallo|guten|deutsch|hunde?|katze|kalt|warm|preis|ja|nein|kontakt)\b/i.test(text)||/[ßäöü]/i.test(text))return 0;
  return last;
 }

 // TF–IDF cosine retrieval over word and character features in the local FAQ.
 const stop=new Set(norm('an ab zu vor im für ich sie ist wir haben kann einer mit das dem den von und oder die der in mir ihr gibt es brauche was wo wie welche wann sind the a an can may i you to for what is how do are in my هل في من لي ما كيف بدي عندي انا شو').split(' '));
 function features(s){
  const v=new Map();
  for(let w of norm(s).split(' ')){
   if(w.length<2||stop.has(w)||/\d/.test(w))continue;
   v.set(w,2.1);
   if(w.length>=4){w='^'+w+'$';for(let i=0;i<w.length-2;i++)v.set(':'+w.slice(i,i+3),.65)}
  }
  return v;
 }
 const freq=new Map(), samples=[];
 for(const item of faq)for(const text of [item.question,...item.keywords.split('|')]){
  const v=features(text);
  for(const w of v.keys())freq.set(w,1+(freq.get(w)||0));
  samples.push({v,id:item.id});
 }
 function unit(v){
  let sq=0;
  for(const [w,count] of v){
   const f=count*(1+Math.log((1+samples.length)/(1+(freq.get(w)||0))));
   v.set(w,f);sq+=f*f;
  }
  for(const [w,f] of v)v.set(w,f/Math.sqrt(sq));
  return v;
 }
 samples.forEach(s=>unit(s.v));
 function nearest(text,topic){
  const test=unit(features(text));
  let best=-1,score=0;
  for(const s of samples){
   let sim=0;
   for(const [w,x] of test)sim+=x*(s.v.get(w)||0);
   if(faq[s.id].topic===topic)sim*=1.08;
   if(sim>score){best=s.id;score=sim}
  }
  return {id:best,score};
 }
 const prompts={
  place:['In welchem Ort oder PLZ-Gebiet?','Which town or postcode?','في أي مدينة أو رمز بريدي؟'],
  rooms:['Wie viele Zimmer wünschen Sie sich mindestens?','How many rooms do you need at minimum?','كم غرفة تريد على الأقل؟'],
  budget:['Wie hoch darf die monatliche Kaltmiete sein?','What is your monthly rent limit, excluding utilities?','ما الحد الأعلى للإيجار الشهري دون المصاريف؟'],
  price:['Bis zu welchem Kaufpreis möchten Sie suchen?','What is your maximum purchase price?','ما أعلى سعر للشراء يناسبك؟'],
  type:['Geht es um ein Haus, eine Wohnung oder eine andere Immobilie?','Is it a house, a flat or another property?','هل العقار منزل أم شقة أم نوع آخر؟'],
  area:['Wie groß ist die Fläche ungefähr in m²?','Roughly how large is it in m²?','كم تبلغ المساحة تقريبًا بالمتر المربع؟'],
  year:['Kennen Sie das ungefähre Baujahr?','Do you know the approximate year of construction?','هل تعرف سنة البناء التقريبية؟'],
  use:['Ist das Grundstück bebaut oder unbebaut?','Is the land developed or undeveloped?','هل الأرض مبنيّة أم خالية؟'],
  when:['Ab wann möchten Sie einziehen?','When would you like to move in?','متى ترغب في الانتقال؟'],
  goal:['Möchten Sie im Neubau mieten oder kaufen?','Would you like to rent or buy a new build?','هل تريد شراء مسكن جديد أم استئجاره؟'],
  time:['Wann passt Ihnen ein Gespräch? Sie können auch zwei Zeitfenster nennen.','When would a call suit you? You can suggest two time slots.','متى يناسبك التحدّث مع الفريق؟ يمكنك اقتراح موعدين.']
 };
 const flow={miete:['place','rooms','budget','when'],kauf:['type','place','price'],verkauf:['type','place','area','year'],grund:['place','area','use'],neubau:['place','goal','area'],termin:['time'],verwaltung:[],sonstiges:[]};
 function nextField(s){
  return (flow[s.topic]||[]).find(k=>!s.slots[k]&&!s.skip.includes(k)
   &&!(k==='budget'&&s.slots.warm)&&!(k==='year'&&s.slots.type==='grundstueck'))||'';
 }
 const lead={
  miete:['Ich helfe Ihnen bei der Wohnungssuche. Freie Wohnungen und Preise bestätigt das Team persönlich.','I can prepare a rental enquiry. The team will confirm availability and rent.','سأساعدك في طلب الإيجار. يؤكّد الفريق التوافر والأسعار.'],
  kauf:['Gern stelle ich Ihren Suchwunsch zusammen. Angebote und Kaufpreise erfahren Sie beim Team.','I can put together a search brief. The team will check listings and prices.','أستطيع تجهيز طلب شراء. يؤكّد الفريق العروض والأسعار.'],
  verkauf:['TavInvest prüft Häuser und Wohnungen für den direkten Ankauf.','TavInvest considers houses and flats for direct purchase.','تدرس TavInvest شراء المنازل والشقق مباشرة.'],
  grund:['TavInvest prüft auch Baulücken und Grundstücke mit Bestand in Nordniedersachsen.','TavInvest considers undeveloped and built plots in northern Lower Saxony.','تدرس الشركة الأراضي الخالية والمبنية في شمال سكسونيا السفلى.'],
  neubau:['Ich kann eine Anfrage zum Planungsstand und zu möglichen Wohnungen vorbereiten.','I can prepare a request about project progress and possible homes.','أستطيع تجهيز استفسار عن مرحلة المشروع والمساكن المحتملة.'],
  verwaltung:['Geht es um eine Reparatur, eine Abrechnung oder die Übergabe? Die genaue Adresse bitte erst im Formular eintragen.','Is this about repairs, billing or a handover? Enter the exact address only in the enquiry review.','هل سؤالك عن صيانة أم فاتورة أم تسليم؟ أدخل العنوان الدقيق في النموذج فقط.'],
  termin:['Das Team bestätigt den Termin persönlich.','The team will confirm the appointment with you.','الفريق هو من يؤكّد الموعد معك.']
 };
 const names={
  haus:['Haus','House','منزل'],wohnung:['Wohnung','Flat','شقة'],mehrfamilienhaus:['Mehrfamilienhaus','Apartment building','مبنى سكني'],garage:['Garage / Stellplatz','Garage / parking','موقف'],grundstueck:['Grundstück','Land','أرض'],sonstiges:['Sonstiges','Other','آخر']
 };
 const labels={budget:['Kaltmiete bis','Max. basic rent','الإيجار دون مصاريف حتى'],price:['Kaufpreis bis','Max. price','سعر الشراء حتى'],year:['Baujahr','Built','سنة البناء'],when:['Einzug','Move-in','الانتقال'],time:['Terminwunsch','Preferred time','الموعد المقترح'],warm:['Warmmiete bis','Max. rent incl. bills','الإيجار مع المصاريف حتى']};
 const amenity=[
  [/balkon|balcony|بلكون|شرفه|شرفة/,'Balkon','Balcony','شرفة'],
  [/garten|garden|حديقة/,'Garten','Garden','حديقة'],
  [/terrasse|terrace|تراس/,'Terrasse','Terrace','تراس'],
  [/aufzug|fahrstuhl|elevator|lift|مصعد/,'Aufzug','Lift','مصعد'],
  [/barrierefrei|accessible|كرسي متحرك/,'Barrierefrei','Accessible','وصول ميسّر'],
  [/stellplatz|parkplatz|parking|موقف سيار/,'Stellplatz','Parking','موقف سيارات'],
  [/garage|كراج/,'Garage','Garage','مرآب'],
  [/einbaukuche|fitted kitchen|مطبخ/,'Einbauküche','Fitted kitchen','مطبخ مجهّز']
 ];
 function fresh(page=''){
  return {page,lang:0,topic:'',slots:{},pending:'',skip:[],wishes:[],lastFAQ:-1};
 }
 function describe(s,l=s.lang){
  const f=s.slots;
  const items=[];
  if(f.type)items.push(names[f.type][l]);
  if(f.place)items.push(f.place);
  if(f.bedrooms)items.push(f.bedrooms+' '+['Schlafzimmer','bedrooms','غرف نوم'][l]);
  if(f.rooms)items.push(l===2&&f.rooms==='1'?'غرفة واحدة':l===2&&f.rooms==='2'?'غرفتان':f.rooms+' '+['Zimmer',f.rooms==='1'?'room':'rooms','غرف'][l]);
  if(f.area)items.push(f.area+' m²');
  for(const key of ['price','budget','warm','year','when','time']){
   if(f[key])items.push(labels[key][l]+' '+f[key]+(['price','budget','warm'].includes(key)?' €':''));
  }
  if(f.use)items.push(f.use==='bebaut'?['Bebaut','Developed','مبنيّة'][l]:['Unbebaut','Undeveloped','خالية'][l]);
  if(f.goal)items.push((f.goal==='miete'?['Mieten','Rent','إيجار']:['Kaufen','Buy','شراء'])[l]);
  for(const i of s.wishes)items.push(amenity[i][l+1]);
  return items.join(' · ');
 }
 function draft(s){
  const f=s.slots, t=s.topic||'sonstiges',d={thema:t,ort:f.place||''};
  let notes=[];
  if(t==='miete'){
   d.info0=f.rooms;d.info1=f.budget;
   if(f.when)notes.push('Einzug: '+f.when);
   if(f.warm)notes.push('Warmmiete bis '+f.warm+' €');
   if(f.type&&f.type!=='wohnung')notes.push(names[f.type][0]);
  }else if(t==='kauf'){d.info0=names[f.type]?.[0];d.info1=f.price}
  else if(t==='verkauf'){d.objektart=f.type;d.flaeche=f.area;d.baujahr=f.year}
  else if(t==='grund'){d.info0=f.area;d.info1=f.use}
  else if(t==='termin'){d.info0=f.time}
  else if(t==='neubau'){d.info0=topics[f.goal]?.[0];d.info1=f.when;if(f.type)notes.push(names[f.type][0])}
  if(f.bedrooms)notes.push(f.bedrooms+' Schlafzimmer');
  if(f.rooms&&t!=='miete')notes.push(f.rooms+' Zimmer');
  if(f.area&&!['grund','verkauf'].includes(t))notes.push('Fläche: '+f.area+' m²');
  if(s.wishes.length)notes.push('Wünsche: '+s.wishes.map(i=>amenity[i][1]).join(', '));
  if(s.lastFAQ>=0&&![0,9,13,17,24].includes(s.lastFAQ))notes.push('Mein Thema: '+faq[s.lastFAQ].question);
  d.nachricht=notes.join('\n');
  return Object.fromEntries(Object.entries(d).filter(([,v])=>v));
 }
 function detectTopic(n,s){
  if(/bin (schon )?mieter|wir sind mieter|mietverhaltnis|bereits mieter|schaden|verwaltung|mieterfrage|انا مستاجر|existing tenant|current tenant|heizung|defekt|reparatur|kaputt|schimmel|ubergabe|abrechnung|maintenance|management|repair|damage|broken|leak|handover|invoice|ادار[هة]|صيانة|صيانه|عطل|تسريب|تدفية|فاتور/.test(n))return 'verwaltung';
  if(/(grundstuck|bauland|bauluck|teilflache|bauplatz|flurstuck|\bland\b|\bplot\b|ارض|اراضي)/.test(n)&&!(/(\bkaufen|suche|buy|اشتري)/.test(n)&&!/verkauf|sell|ابيع/.test(n)))return 'grund';
  if(/verkauft ihr|verkaufen sie (auch )?(immobilien|wohnungen|hauser|hauser und wohnungen)|welche .*zum kauf|gibt es hauser|hauser im angebot/.test(n))return 'kauf';
  if(/verkauf|verausser|haus anbieten|wohnung anbieten|immobilie anbieten|direktankauf|kau(f|ft) ihr|kaufen sie (auch |mein)|\bsell|ابي[ع]|بيع|اعرض بيتي/.test(n))return 'verkauf';
  if(/neubau|bauprojekt|projektentwicklung|bauvorhaben|new (build|construction|project)|مشاريع|مشروع|بناء جديد/.test(n))return 'neubau';
  if(/beratungstermin|ruckruf|ruf\w* .*zuruck|zuruckruf|termin (anfragen|vereinbaren|buchen)|\btermin$|call back|appointment|consultation|استشار|موعد|احجز/.test(n)&&!/besichtig|معاين/.test(n))return 'termin';
  if(s.pending==='goal'&&/kauf|miet|buy|rent|شرا|ايجار|استاجر/.test(n))return 'neubau';
  if(/kaufen|kaufpreis|hauskauf|immobilienkauf|kaufanfrage|kapitalanlage|\bkauf\b|\bbuy|purchase|اشتري|شراء|للشراء/.test(n))return 'kauf';
  if(/\bmieten\b|anmiet|mietwohnung|mietpreis|mietangebot|mietanfrage|\bmiete\b|kaltmiet|warmmiet|\brent|است[اأ]?جر|استيجار|استئجار|ايجار|للاجار|اجار/.test(n))return 'miete';
  if(!s.topic&&/wohnung|wohnungssuche|wohnug|wohnng|wohnun|wonung|apartment|\bflat\b|شقه|شقة|شقق|zimmer/.test(n)&&s.page!=='kauf')return 'miete';
  return '';
 }
 function extract(s,raw,n,allowShort){
  const f=s.slots,t=s.topic,asked=allowShort?s.pending:'',before=JSON.stringify([f,s.wishes]);
  const str=digits(raw).trim();
  const match=re=>str.match(re)?.[1];
  if(/mehrfamilien|wohnblock|apartment building|مبني سكني|عمارة/.test(n))f.type='mehrfamilienhaus';
  else if(/grundstuck|\bplot\b|ارض/.test(n)&&t!=='grund')f.type='grundstueck';
  else if(/\b\w*haus\b|hauser|house|بيت|منزل|فيلا/.test(n))f.type='haus';
  else if(/wohnung|apartment|\bflat\b|شقة|شقه/.test(n))f.type='wohnung';
  else if(/garage|stellplatz/.test(n)&&t==='verkauf'&&!f.type)f.type='garage';
  if(t==='neubau'){
   if(/miet|rent|ايجار|استاجر/.test(n))f.goal='miete';
   if(/kauf|buy|شرا|اشتري/.test(n))f.goal='kauf';
  }
  let place=match(/\b(Soltau|Schneverdingen|Hamburg|Berlin|Münster|Munster|Walsrode|Bad Fallingbostel|Lüneburg|Bispingen|Bremen|Hannover|Neuenkirchen|Heidekreis|Celle|Buchholz|Rotenburg|Dorfmark|Schwarmstedt|Visselhövede|Wietzendorf|Hodenhagen)\b/i);
  if(!place&&/سولتاو|زولتاو/.test(n))place='Soltau';
  if(!place&&/هامبورغ|هامبورج/.test(n))place='Hamburg';
  if(!place&&/هانوفر|هانوڤر/.test(n))place='Hannover';
  if(!place&&/برلين/.test(n))place='Berlin';
  if(!place&&/بريمن/.test(n))place='Bremen';
  if(!place&&(!['price','budget','area'].includes(asked)||/plz|post/i.test(n)))place=match(/(?:\bin |\bbei |\bnear |\bort[: ]+|في |^)(\d{5})(?!\d)(?!\s*(?:€|Euro|eur|m²))/i);
  if(!place)place=match(/(?:\b(?:in|bei|near|um|Ort|PLZ)[: ]+|في )((?:Bad |Neu |Sankt )?[A-ZÄÖÜ][a-zäöüß-]{2,30})(?=\s|[,!?.]|$)/);
  if(!place&&asked==='place'&&!/^[^\d]*(?:miet|kauf|verkauf|m²|apartment|wohnung|mail|options|skip|hallo|dank|zimmer|gleich|sofort|warm|budget|schlaf|preis|deadline|immediately|unknown|möchte)/i.test(str)&&/^[\p{L}][\p{L} -]{1,34}$/u.test(str)&&!/\b(ich|meine|suche|habe|will|kann|noch|wie|was|und|nicht|zimmer|wohnung|haus|mieten|kaufen|verkaufen|danke|das|preis|zusammenfassung|details|formular|zusammenfassen|summary|hund|haustiere|katze|hello|please|yes|ja|ok|nein|none|with|rooms?|ab|kalt)\b|بيت|شقة|ايجار|مرحبا|غرف|ما بعرف|موعد|اريد|شراء|بيع|ممكن|بد[يى]|ملخص|خيارات|تجهيز|طلب|مشروع|ايش|انا|عندي|ما في|انتقل|تواصل|نعم|تمام|الرمز|فورا|تخطي/.test(n))place=str.replace(/^(?:في |بمدينة |مدينة )/, '');
  if(place&&!/^(januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember|der|die|einer?|den|ihr|einem|frage|wohnung|haus|euro|monaten|neubau|ordnung|welche|welcher|der nähe|the|germany|deutschland|miete)$/i.test(place))f.place=place[0].toUpperCase()+place.slice(1);
  let a=match(/(\d{1,3}(?:[. ]\d{3})*|\d{1,6})\s*(?:m²|m2|qm|quadratmeter|m²|square meters?|sqm|متر|م٢)/i);
  if(!a&&asked==='area')a=match(/^([1-9]\d{0,5})$/);
  if(a&&Number(a.replace(/[. ]/g,''))>0)f.area=a.replace(/[. ]/g,'');
  if(t==='grund'){
   if(/unbebaut|nicht bebaut|unentwickelt|undeveloped|vacant|فارغة|خالية/.test(n))f.use='unbebaut';
   else if(/bebaut|bestand|mit (einem )?(haus|gebaude)|developed|مبني|مبنية/.test(n))f.use='bebaut';
  }
  if(t==='verkauf'&&!(asked==='area'&&/^\d+$/.test(str))){
   const year=match(/\b((?:18|19|20)\d{2})\b(?!\s*(?:m2|m²|qm|€|euro))/i);
   if(year&&+year<=new Date().getFullYear())f.year=year;
  }
  if(['miete','kauf','neubau'].includes(t)){
   const bedrooms=match(/\b([1-9])\s*[- ]?\s*(?:schlafzimmer|bedrooms?|غرف نوم)/i);
   if(bedrooms)f.bedrooms=bedrooms;
   let count=match(/\b([1-9](?:[,.]5)?)\s*[- ]?\s*(?:zi(?:mmern?)?\b|rooms?\b|غرف(?! نوم))/i);
   if(!count&&asked==='rooms'){
    const idx=['ein eins one واحدة','zwei two اثنين','drei three ثلاثة ثلاث','vier four اربعة اربع','funf five خمسة خمس','sechs six ستة ست'].findIndex(a=>a.split(' ').includes(n));
    if(idx!==-1)count=String(idx+1);
   }
   if(!count&&asked==='rooms')count=match(/^(?:doch |lieber |mindestens |ab )?([1-9](?:[,.]5)?)$/i);
   const nums=[/ein|one|واحد/,/zwei|two|اثنتان/,/drei|three|ثلاث/,/vier|four|اربع/,/funf|five|خمس/,/sechs|six|ست/];
   if(!count){
    const word=n.match(/(\S+)\s*(?:zimmer|rooms?|غرف(?! نوم))/)?.[1];
    if(word){let i=nums.findIndex(re=>re.test(word));if(i>=0)count=String(i+1)}
    if(/غرفة واحدة|غرفه واحده/.test(n))count='1';
    if(/غرفتين|غرفتان/.test(n))count='2';
   }
   if(count)f.rooms=count;
   const cash=str.match(/(?:^|[^\d.,])(\d{1,3}(?:[. ,]\d{3})+|\d{2,7})\s*(k|tsd\.?|tausend|thousand|ألف|الف)?\s*(?:€|euros?\b|eur\b|kalt|warm|يورو)/i)||str.match(/(?:bis(?: zu)?|max(?:imal)?\.?|budget(?: von)?|höchstens|unter|up to|€|حدود|حتى|ميزانيتي)\s*[:=]?\s*(\d{1,3}(?:[. ,]\d{3})+|\d{2,7})\s*(k|tsd\.?|tausend|thousand|ألف|الف)?(?![\d]|\s*(?:m²|m2|qm|zimmer|rooms?|متر))/i)||str.match(/^(\d{2,3}(?:[. ,]\d{3})+|\d{3,7})\s*(k|tsd\.?|tausend|thousand|ألف|الف)?$/i);
   if(cash&&Number(cash[1].replace(/[., ]/g,''))>0&&!(place&&place===cash[1]&&!/€|eur|يورو|budget/i.test(str))){
    const amount=String(Number(cash[1].replace(/[., ]/g,''))*(cash[2]?1000:1));
    if(t==='kauf')f.price=amount;
    else if(t==='miete'&&/warm|including|شامل/.test(n)){f.warm=amount;delete f.budget}
    else if(t==='miete'){f.budget=amount;delete f.warm}
   }
   const date=match(/(?:\bab |\bzum |\bfrom |\bim |^)(sofort|ab sofort|baldmöglichst|immediately|asap|فورا|(?:\d{1,2}\. ?)?(?:jan\w*|feb\w*|märz|maerz|mar\w*|apr\w*|mai|may|jun\w*|jul\w*|aug\w*|sep\w*|o[kc]t\w*|nov\w*|dez\w*|dec\w*|[أا]بريل|يناير|يونيو|مايو|مارس|يوليو)(?: \d{4})?|\d{1,2}[./]\d{1,2}[./](?:\d{2,4})?)/i);
   if(date)f.when=date;
   else if(asked==='when'&&/monat|woche|nächst|herbst|winter|frühjahr|sommer|month|week|شهر|اسبوع/i.test(str)&&str.length<55)f.when=str;
   amenity.forEach(([re],i)=>{
    if(re.test(n)&&!s.wishes.includes(i)&&!/ohne|kein|without|بدون/.test(n))s.wishes.push(i);
   });
  }
  if(t==='termin'&&/morgen|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|uhr|tomorrow|monday|tuesday|wednesday|thursday|friday|week|غدا|بكر[هة]|الساعة|\d{1,2}[:.]\d{1,2}/.test(n+' '+str)&&str.length<=90)f.time=str;
  return before!==JSON.stringify([f,s.wishes]);
 }

 const triggers=[
 [8,/vor (einer |der )?besichtigung|checklist|vorher klaren|قبل المعاينة/],
 [1,/besichtig|anschauen|viewing|property tour|معاين|اشوف الشق/],
 [3,/haustier|\bhund|\bkatze|tierhaltung|\bpets?\b|\bdogs?\b|\bcats?\b|كلب|قطط|قطة|حيوان/],
 [22,/abrechnung|nachzahlung|invoice|billing|فاتور/],
 [21,/schad|heizung|defekt|schimmel|reparatur|leck|tropft|kaputt|storung|broken|leak|damage|repair|heating|صيان|عطل|خربان|تسريب|تدفئ/],
 [23,/ubergabe|auszug|handover|move out|تسليم المفاتيح|تسليم الشقة/],
 [4,/nebenkosten|betriebskosten|stellplatz|einbaukuche|parkplatz|utilities|parking|مصاريف اضافية|موقف سيار/],
 [5,/kapitalanlage|investment|buy to let|استثمار/],[6,/expos[eé]|grundriss|floor plan|brochure|مخطط الشق/],
 [7,/galerie|gallery|صور.*للبيع/],[20,/visualisierung|musterentwurf|fotos?|bilder|rendering|real photos|صور حقيقي/],
 [10,/vermietete|vermietet\b|bestehend.*mietvertrag|tenant occupied|عقار موجر/],
 [12,/bewert|wert\b|wertschatz|schatzen|erste prufung|einschatzung|appraisal|valuation|worth|تقييم|يسو[يا]/],
 [14,/teilflache|teilgrundstuck|teil (des|meines)|part of (a |the )?(plot|land)|جزء من/],
 [15,/flurstuck|lageplan|parcel number|رقم القطع/],[16,/bebau(ung|bar)|baurecht|planning permission|رخصة بناء/],
 [18,/mitentschei|mitbestimm|sonderwunsch|customi[sz]|تغيير التشطيب/],
 [19,/einzugstermin.*fest|fertigstellung|bezugsfertig|completion date|موعد التسليم/],
 [17,/baufortschritt|projektstand|welche.*projekte|wann.*(bau|fertig)|new projects|متي.*مشروع/]
 ];
 function respond(s,raw,choice){
  const n=norm(raw); if(!choice)s.lang=language(raw,s.lang);
  if(!choice&&/^(english|english please|auf englisch|englisch)$/.test(n))s.lang=1;
  if(!choice&&/^(arabic|arabisch|auf arabisch|بالعربي|العربية)$/.test(n))s.lang=0;
  const l=s.lang,T=(...a)=>a[l];
  const result=(text,action='',choices=[],local=false)=>({text,action,choices,local});
  const contact=T('Das Team erreichen Sie unter +49 152 05473707 oder info@tavinvestproperty.de.\nDinkelweg 21, 29614 Soltau.','Reach the team on +49 152 05473707 or info@tavinvestproperty.de.\nDinkelweg 21, 29614 Soltau.','يمكنك التواصل مع الفريق على ‎+49 152 05473707 أو info@tavinvestproperty.de.\nالعنوان Dinkelweg 21, 29614 Soltau.');
  if(/@|\+?\d[\d ()/-]{7,}\d|[A-Z]{2}\s?\d{2}[\d ]{10,}/i.test(raw)&&!/\d{1,2}\.\d{1,2}\.\d{4}/.test(raw)){
   return result(T('Bitte tragen Sie persönliche Daten in der Anfrageprüfung im Chat ein. Hier reichen die Eckdaten zu Ihrem Vorhaben.','Enter personal details only in the enquiry review inside the chat. I only need details about your project.','أدخل البيانات الشخصية في نموذج التواصل فقط. يكفي هنا وصف طلبك العقاري.'),'form',[],true);
  }
  if(/kundig|kundigung|terminate.*lease|end my lease|فسخ العقد|انهاء العقد/.test(n))
   return result(T('Eine Kündigung kann ich hier nicht entgegennehmen. Bitte klären Sie das Vorgehen für Ihren Vertrag direkt mit der Verwaltung.','I cannot accept a termination notice in chat. Please check the process for your contract with management.','لا يمكنني استلام إشعار إنهاء عقد في المحادثة. راجع الإدارة بخصوص إجراءات عقدك.'),'contact',['verwaltung'],true);
  if(/\b(ich habe eine frage|eine frage|habe eine frage|ich brauche hilfe|i have a question|i need help)$/.test(n)||/^(عندي سوال|عندي استفسار|ممكن سوال|بدي اسال)$/.test(n))
   return result(T('Gerne. Was möchten Sie wissen?','Of course. What would you like to know?','تفضّل، ما الذي تريد معرفته؟'),'start',[],true);
  if(/galerie|bilder zeigen|fotos zeigen|zeigen sie mir bilder|show me (photos|pictures)|ورجيني صور|صور العقارات/.test(n)&&!/(kaufobjekt|verkauf|verfugbar|available|للبيع)/.test(n))
   return result(T('In der Galerie sehen Sie Fassaden, Innenräume und die Baustelle. Öffnen Sie ein Bild, um bei vielen Motiven die Originalaufnahme mit der Visualisierung zu vergleichen.','Explore interiors, façades and construction work in the gallery. Many images have an original and an illustrative version.','يضم المعرض واجهات وغرفًا ومراحل بناء. يمكنك مقارنة عدد من التصاميم بالصور الأصلية.'),'gallery',['kontakt']);
  if(choice==='kontakt'||/telefon|anrufen|e mail|email|telefonnummer|handynummer|adresse|standort|anschrift|kontakt(ieren)?\b|erreiche|whats ?app|mensch|mitarbeiter|personlich sprechen|wo (sitzt|seid|finde ich (euch|sie))|buro|office location|الموقع وين|وين موقع|وين مكان|وين الشرك|رقم الهاتف|\bphone|contact|address|human|talk to|call you|رقم|واتس|عنوان|تواصل|موظف|البريد/.test(n)&&!/ersten kontakt|erster kontakt|erstkontakt|flurstuck|first contact|رقم القطع|رقم بريدي|الرمز البريدي/.test(n)){
   return result(contact,'contact',['termin'],true);
  }
  if(/offnungszeit|\boffen\b|geoffnet|sprechzeit|uhrzeit|opening hours|open today|دوام|مواعيد العمل/.test(n)&&!/bebaubar|noch offen/.test(n))return result(T('Auf der Website stehen keine festen Öffnungszeiten. Bitte stimmen Sie einen Besuch vorab ab.','No fixed opening hours are listed. Please arrange a visit in advance.','لا توجد ساعات دوام مؤكدة على الموقع. نسّق الزيارة مسبقًا.'),'contact',['termin'],true);
  if(/datenschutz|privacy|خصوصي|dsgvo|speicher/.test(n))return result(T('Im lokalen Modus bleibt die Unterhaltung auf dieser Seite. Über das Papierkorb-Symbol können Sie den Verlauf löschen.','Local chat stays on this page. Use the bin icon to clear it.','تبقى المحادثة المحلية في هذه الصفحة. يمكنك محوها برمز سلّة المهملات.'),'privacy',[],true);
  if(/wer bist|wer sind sie|roboter|was konnt ihr|ki assist|wie heisst|dein name|ihr name|your name|what s your name|مين انت|شو اسمك|ما اسمك|اسمك ايه|مين حضرتك|echte person|bist du|was kannst|what can you|who are you|من انت|شو بتعمل|انت انسان/.test(n))return result(T('Ich bin der KI-Assistent von TavInvest. Ich beantworte Fragen zu Immobilien und bereite Ihre Anfrage vor.','I’m the TavInvest AI assistant. I answer property questions and help prepare enquiries.','أنا مساعد TavInvest الذكي. أجيب عن أسئلة العقارات وأجهّز طلبك.'),'start',[],true);
  if(/mietwohnung|miete|wohnung|kaufen|verkauf|immobilie|immobilien|soltau|haus/.test(n)&&/unterschied|untersch(ei|ie)de|was (bedeutet|heisst|ist)/.test(n)&&/kaltmiet|warmmiet/.test(n))
   return result(T('Die Kaltmiete beschreibt die reine Miete für den Wohnraum. Bei der Warmmiete kommen Betriebskosten und in der Regel Heizkosten hinzu. Welche Posten enthalten sind, zeigt die Kostenübersicht zur Wohnung.','Basic rent excludes service charges. Warm rent generally includes service charges and heating. Ask for the itemised details for your flat.','الإيجار الأساسي هو بدل السكن فقط. الإيجار الشامل يضيف المصاريف وعادةً التدفئة. يبيّن كشف تكاليف الشقة ما يشمله المبلغ.'),'form',['miete','kontakt']);
  if(/geschaftsfuhrer|geschaftsfuhrung|managing director|مدير الشركة/.test(n))return result(T('Geschäftsführer von TavInvest Property GmbH ist Cihan Tavan.','Cihan Tavan is the managing director of TavInvest Property GmbH.','المدير التنفيذي لشركة TavInvest Property GmbH هو Cihan Tavan.'),'about',['kontakt'],true);
  if(/erfahrung|wie (viele|viel|lange).*(projekt|einheiten|wohnungen|jahren)|projekte abgeschlossen|how many projects|experience|خبرة|عدد المشاريع/.test(n))return result(T('TavInvest nennt über 10 Jahre Branchenerfahrung, mehr als 20 abgeschlossene Projekte und über 50 verwaltete Einheiten.','TavInvest reports 10+ years of industry experience, 20+ completed projects and 50+ units under management.','تذكر الشركة أكثر من 10 سنوات خبرة وأكثر من 20 مشروعًا منجزًا وإدارة أكثر من 50 وحدة.'),'about',['kontakt'],true);
  if(/\bvermieten\b|\bvermieter\b|rent out my|تاجير عقاري/.test(n)&&!/kapitalanlage|kauf|verkauf/.test(n)){
   return result(T('TavInvest vermietet und verwaltet Wohnimmobilien. Ob das Team die Vermietung für Ihr Objekt übernehmen kann, klären Sie am besten direkt.','TavInvest rents and manages homes. Please check with the team if they can manage your rental.','تعمل الشركة في تأجير وإدارة المساكن. يمكن للفريق تأكيد ما إذا كان بإمكانه إدارة تأجير عقارك.'),'contact',['verwaltung','termin']);
  }
  if(/(welche angebote|immobilienangebote|was (gibt es|habt ihr) (im angebot|fur angebote)|listings|عروض متوفرة)/.test(n))return result(T('Verfügbare Objekte und Preise nennt Ihnen das Team auf Anfrage. Was suchen Sie?','The team checks live availability and prices on request. What are you looking for?','يؤكّد الفريق التوافر والأسعار عند الطلب. ما نوع العقار الذي تبحث عنه؟'),'',['miete','kauf','neubau']);
  if(/(kostenlos|gebuhr|preis).*(beratung|termin)|beratung.*kosten/.test(n))return result(T('Ob für Ihr Gespräch Kosten anfallen, ist auf der Website nicht angegeben. Bitte fragen Sie vor dem Termin beim Team nach.','There is no published consultation fee. Check with the team before booking.','لم تُذكر رسوم الاستشارة على الموقع. استفسر من الفريق قبل تحديد الموعد.'),'contact',['termin'],true);
  if(/(sprache|can you speak|auf arabisch|auf englisch|sprecht ihr|بتحكي|بتحكو|لغات|languages)/.test(n))return result(T('Ich schreibe auf Deutsch und Englisch. Sie können oben die Sprache wechseln oder direkt in Ihrer Sprache schreiben.','I can reply in German or English. Use the language selector or simply type your question.','أتحدث العربية والألمانية والإنجليزية. يمكنك اختيار اللغة من أعلى المحادثة أو الكتابة مباشرة.'),'start',[],true);
  if(/welche leistung|was ist tavinvest|was (macht|bietet|machst)|was konnt ihr|wie funktioniert tavinvest|what is tavinvest|what do you do|خدماتكم|wer (ist|seid|sind)|unternehmen|firma|erfahrung|geschaftsfuhrer|uber euch|regions?|tatig|einzugsgebiet|service[s]?\b|about tavinvest|company|من انتم|الشرك|خدمات/.test(n)){
   return result(T('TavInvest Property GmbH sitzt in Soltau und betreut Wohnimmobilien in Nordniedersachsen. Zum Angebot gehören Kauf, Verkauf, Vermietung, Verwaltung, Grundstücksankauf und Neubau.','TavInvest Property GmbH is based in Soltau and works in northern Lower Saxony. Services include sales, rentals, management, land acquisition and new builds.','مقرّ TavInvest Property GmbH في سولتاو شمال سكسونيا السفلى. تشمل الخدمات البيع والشراء والتأجير والإدارة وشراء الأراضي والبناء الجديد.'),'about',['kontakt']);
  }
  if(/^(hallo|hi|hey|guten tag|guten morgen|guten abend|moin|servus|hallo tavinvest|hallo zusammen|hi tavinvest|moin wie geht es dir|hallo wie geht es dir|hallo wie gehts|wie gehts|how are you|hey tavinvest|مرحبا تاف انفست|مرحبا كيفك|hello|hello tavinvest|hallo wie geht s|wie geht es dir|hey there|مرحبا|هلا|سلام|السلام عليكم|اهلا|صباح الخير|كيفك|مسا الخير|english|english please|auf englisch|englisch|arabic|arabisch|auf arabisch|بالعربي|العربية|deutsch|عربي)$/.test(n)){
   return result(T('Hallo! Wobei darf ich Ihnen helfen? Sie können Ihre Frage einfach schreiben.','Hello! What can I help you with? Just type your question.','أهلًا بك! كيف أساعدك؟ اكتب سؤالك بالعربي وسأتابع معك.'),'start',[],true);
  }
  if(/^(vielen dank|danke|danke schon|super danke|dankeschon|merci|thank you|thanks|شكرا|يسلمو|تمام شكرا|tschuss|bye|باي)(?:\s|$)/.test(n)&&n.split(' ').length<=4)return result(T('Sehr gern. Wenn noch etwas offen ist, fragen Sie mich einfach.','You’re welcome. Feel free to ask another question.','على الرحب والسعة. أنا هنا إذا كان لديك سؤال آخر.'),s.topic?'form':'start',[],true);
  if(/(unterlagen|dokumente|nachweis|schufa|ausweis|documents|paperwork|اوراق|مستند)/.test(n)&&!/verkauf|sell|لبيع/.test(n)&&s.topic==='verkauf'){
    s.lastFAQ=11;return result(faq[11].answers[l],'form',['kontakt']);
  }
  const exact=faq.find(x=>norm(x.question)===n);
  let topic=choice||detectTopic(n,s);
  const ask=/\?|؟|^(was|welch|wie |wo |wann|wer |gibt |habt |sind |darf |kann |ist |konnen |how |what |can |when |where |is |هل |شو |كيف |متي |وين |كم )/.test(n)||/[?؟]/.test(raw);
  const recall=nearest(raw,s.topic||s.page);
  let ids=triggers.filter(([id,re])=>re.test(n)&&(ask||![4,6,10,20].includes(id)||n.split(' ').length<4)).map(([id])=>id);
  if(ids.includes(8))ids=ids.filter(i=>i!==1);
  if(ids.includes(7))ids=ids.filter(i=>i!==20);
  if(/unterlagen|dokument|nachweis|schufa|ausweis|documents|paperwork|اوراق|مستند/.test(n))ids.unshift((topic||s.topic||s.page)==='verkauf'?11:2);
  if(exact)ids=[exact.id];
  else if(/(frei(e[nrs]?)?\b|verfugbar|verfugung|verfugbarkeit|available|vacan|متوفر|فاضي|في شقق)/.test(n)&&!ids.length&&(topic||s.topic||s.page||'miete')==='miete')ids=[0];
  else if(!ids.length&&!choice&&!topic&&(!s.pending||ask)
   && !/^(wohnung|haus|apartment|schon|soltau|tavinvest|land|شقة|بيت)$/.test(n)
   &&recall.score>(ask?.49:.59))ids=[recall.id];
  if(choice)ids=[];
  const id=ids[0];
  if(id!==undefined){
   if([3,5,10].includes(id)&&!topic&&s.topic&&['kauf','verkauf','neubau'].includes(s.topic))topic=s.topic;
   if([1,8].includes(id))topic=topic||s.topic||s.page||'miete';
   else if(id===2)topic=topic||s.topic||s.page||'miete';
   else if([4,6,20].includes(id))topic=topic||s.topic||s.page||faq[id].topic;
   else if(!topic||![3,5,10].includes(id))topic=faq[id].topic;
  }
  if(!topic&&!s.topic&&!s.page&&!/preis|teuer|kostet|wie viel|wieviel|valuation|how much/.test(n)&&(/(^| )haus( |$)|\bwohnung\b|عقار|بيت|home|property/.test(n))){
   return result(T('Möchten Sie mieten, kaufen oder eine Immobilie anbieten?','Are you looking to rent, buy or sell?','هل تريد الاستئجار أم الشراء أم البيع؟'),'',['miete','kauf','verkauf']);
  }
  const was=s.topic;
  if(!topic&&!was&&s.page)topic=s.page;
  if(topic&&topic!==was)Object.assign(s,fresh(s.page),{lang:l,topic});
  const t=s.topic;
  const skip=/^(egal|weiss nicht|weiss ich nicht|noch unklar|spater|weiter|uberspringen|nicht bekannt|unbekannt|keine ahnung|skip|unknown|not sure|لا اعرف|ما بعرف|تخطي|تخط|تجاوز|تخطي السوال|ما بعرف حاليا|غير معروف)$/.test(n);
  if(skip&&s.pending&&!s.skip.includes(s.pending))s.skip.push(s.pending);
  if(skip&&!s.pending)return result(T('Derzeit ist keine Frage offen. Was möchten Sie wissen?','There is no open question right now. How can I help?','لا يوجد سؤال لتخطّيه الآن. كيف أساعدك؟'),'',[],true);
  const captured=t&&!skip&&!choice&&extract(s,raw,n,!ask&&id===undefined);
  const transfer=/zusammenfass|meine angaben|meine suche|formular|anfrage (stellen|vorbereiten)|summary|my details|enquiry form|تجهيز الطلب|جهز الطلب|طلب جاهز|ملخص|النموذج/.test(n);
  if(id!==undefined){
   s.lastFAQ=id;
   let a=ids.slice(0,2).map(i=>faq[i].answers[l]).join('\n\n');
   if(id===20&&/preis|kostet|wie viel|how much|price|سعر/.test(n))a=T('Das Bild zeigt ein Beispiel. Einen konkreten Preis kann das Team erst nach Zuordnung zum Objekt nennen.','That image is an example. The team needs to identify the property before quoting a price.','الصورة مثال توضيحي. يمكن للفريق تأكيد السعر بعد تحديد العقار.');
   if(id===0&&describe(s))a=T('Die Verfügbarkeit muss das Team prüfen. Ihre Angaben bisher: ','The team needs to check availability. Your preferences so far: ','يؤكد الفريق التوافر. تفاصيل طلبك حتى الآن: ')+describe(s);
   if(id===0||id===9||id===13||id===17||id===24){
    s.pending=nextField(s);
    if(s.pending&&(!ask||captured))a+='\n\n'+prompts[s.pending][l];
   }
   return result(a,'form',['kontakt']);
  }
  if(/provision|courtage|maklergebuhr|kaution|mietkaution|finanzier|darlehen|kredit|steuern|zins|commission|deposit|mortgage|loan|عمول|تامين|قرض|تمويل/.test(n)){
   return result(T('Dazu liegen mir keine bestätigten Konditionen vor. Lassen Sie sich die genauen Beträge und Bedingungen für das konkrete Objekt vom Team erläutern.','I don’t have confirmed terms. Please ask the team for the conditions and amounts for the specific home.','لا تتوفر لديّ شروط مؤكدة. اسأل الفريق عن المبالغ والتفاصيل الخاصة بالعقار.'),'contact',['termin'],true);
  }
  if(/(kostet|kosten|preis|wie teuer|wie hoch|wie viel|wieviel|teuer|how much|price|cost|السعر|اسعار|بكم|كم سعر|كم الايجار)/.test(n)&&(ask||!captured)&&!/(?:€|eur|budget|يورو)/.test(n))return result(T('Auf der Website stehen keine verbindlichen Preise. Lage, Größe und Ausstattung spielen eine Rolle. Das Team kann Ihnen den Preis für ein bestimmtes Objekt nennen.','There are no confirmed prices on this site. Location, size and amenities matter. Ask the team about a specific property.','لا يعرض الموقع أسعارًا مؤكدة. يعتمد السعر على الموقع والمساحة والتجهيزات، والفريق يؤكد سعر العقار المحدد.'),t?'form':'',['miete','kauf','kontakt'],true);
  if((transfer||(!s.pending&&/^(ja|ok|gerne|yes|نعم|تمام)$/.test(n)))&&t)return result((describe(s)||topics[t][l])+'\n\n'+T('Mit „Anfrage prüfen & senden“ können Sie die Anfrage hier im Chat prüfen und absenden. Es wurde noch nichts gesendet.','Tap “Review & send enquiry” to review and submit here. Nothing has been sent yet.','اختر «تجهيز الطلب» من زر (+). لم يُرسل شيء بعد.'),'form',[],true);
  if(ask&&['miete','kauf','neubau'].includes(t)&&/wie gross|gibt es|habt ihr|haben sie|bietet ihr|bieten sie|verkauft ihr|wie viele zimmer|zur verfugung|how big|how large|do you have|مساحة الشقق|عندكم/.test(n)){
   s.pending=nextField(s);
   return result(T('Konkrete Angebote, Größen und Verfügbarkeit bestätigt das Team auf Anfrage.','The team confirms listings, sizes and availability on request.','يؤكّد الفريق العروض والمساحات والتوافر بناءً على الطلب.')+(describe(s)?'\n'+describe(s):'')+(s.pending?'\n\n'+prompts[s.pending][l]:''),'form',['kontakt']);
  }
  if(t&&s.pending&&!choice&&!skip&&!topic&&!captured&&!ask&&(/^[\d\s.,]+$/.test(digits(raw))||/^(ja|ok|gerne|yes|نعم|تمام)$/.test(n))){
   return result(T('Bitte prüfen Sie die Angabe. ','Please check that entry. ','تحقّق من القيمة من فضلك. ')+prompts[s.pending][l],'',['skip'],true);
  }
  if(t&&(choice||topic||captured||skip||(!ask&&n.length<3))){
   if(!lead[t])return result(contact,'contact',[],true);
   s.pending=nextField(s);
   const summary=describe(s);
   const opening=s.pending&&(skip||was===t||Object.keys(s.slots).length===1&&s.slots.type)?'':summary?T('Ihre Angaben: ','Your details: ','تفاصيل طلبك: ')+summary:lead[t][l];
   const question=s.pending?prompts[s.pending][l]:t==='verwaltung'?'':T('Mit „Anfrage prüfen & senden“ können Sie Ihre Angaben hier im Chat prüfen und absenden.','Tap “Review & send enquiry” to review and submit here.','اضغط على (+) ثم «تجهيز الطلب» لمراجعة التفاصيل قبل الإرسال.');
   return result([opening,question].filter(Boolean).join('\n\n'),'form',t==='verwaltung'?['damage','billing','handover']:s.pending?['skip']:['kontakt']);
  }
  return result(T('Dazu finde ich keine sichere Antwort. Geht es um die Suche nach einer Immobilie, um den Verkauf oder um ein bestehendes Mietverhältnis?','I couldn’t match that to a confirmed answer. Are you looking for a home, selling or already a tenant?','لم أجد جوابًا مؤكّدًا. هل تبحث عن عقار، تريد البيع أم أنت مستأجر حاليًا؟'),t?'form':'start',t?['kontakt']:[]);
 }
 return {fresh,respond,topics,describe,draft,nearest,norm,language};
})();

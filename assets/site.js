'use strict';
const one=(s,base=document)=>base.querySelector(s);
const all=(s,base=document)=>[...base.querySelectorAll(s)];
const toggle=one('.toggle'), nav=one('#nav');
function menu(open){
  document.body.classList.toggle('nav-open',open);
  toggle.setAttribute('aria-expanded',String(open));
  toggle.setAttribute('aria-label',open?'Menü schließen':'Menü öffnen');
  if(open)one('a',nav).focus();
}
toggle.onclick=()=>menu(!document.body.classList.contains('nav-open'));
one('.mast').addEventListener('click',e=>{if(e.target.closest('a'))menu(false)});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&document.body.classList.contains('nav-open')){menu(false);toggle.focus()}
 if(e.key==='Tab'&&document.body.classList.contains('nav-open')){
   const links=all('.mast a, .mast button').filter(el=>el.offsetWidth);
   if(e.shiftKey && document.activeElement===links[0]){e.preventDefault();links.at(-1).focus()}
   else if(!e.shiftKey && document.activeElement===links.at(-1)){e.preventDefault();links[0].focus()}
 }
});
matchMedia('(min-width:1131px)').addEventListener('change',()=>menu(false));
all('dialog.viewer').forEach(d=>{
 one('.dismiss',d).onclick=()=>d.close();
 d.onclick=e=>{if(e.target===d){const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close()}}
});

const viewer=one('.viewer');
let series=[],current=0,original=false;
function displayPhoto(){
 const entry=series[current],kind=entry.dataset.kind,id=entry.dataset.photo;
 const shot=one('img',viewer);
 shot.alt=one('img',entry).alt;
 shot.src=original||kind==='Foto'?'assets/original/'+id+'.webp':'assets/bilder/'+id+'.webp';
 one('#counter').textContent=(current+1)+' / '+series.length;
 one('.legend h3',viewer).textContent=one('strong',entry).textContent;
 one('.legend p',viewer).textContent=original?(kind==='Musterentwurf'?'Ursprüngliches Musterfoto':'Originalaufnahme'):kind==='Foto'?'Originalaufnahme':kind==='Musterentwurf'?'Musterentwurf · KI-Visualisierung':'KI-Visualisierung nach Fotovorlage';
 const switcher=one('.switch',viewer);
 switcher.hidden=kind==='Foto';
 switcher.textContent=original?'Visualisierung zeigen':'Original zeigen';
 all('.stage button',viewer).forEach(b=>b.disabled=series.length<2);
}
function advance(step){current=(current+series.length+step)%series.length;original=series[current].dataset.original==='true';displayPhoto()}
if(viewer){
 one('.prev',viewer).onclick=()=>advance(-1);
 one('.next',viewer).onclick=()=>advance(1);
 one('.switch',viewer).onclick=()=>{original=!original;displayPhoto()};
 viewer.addEventListener('keydown',e=>{if(e.key==='ArrowRight')advance(1);if(e.key==='ArrowLeft')advance(-1)});
 let start;
 const stage=one('.stage',viewer);
 stage.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
 stage.addEventListener('touchend',e=>{if(!start)return;const t=e.changedTouches[0],x=t.clientX-start.clientX,y=t.clientY-start.clientY;if(Math.abs(x)>42&&Math.abs(x)>Math.abs(y)*1.25)advance(x>0?-1:1);start=null},{passive:true});
}
all('.gallery').forEach(g=>{
 const photos=all('.photo',g),more=one('.more',g),filters=all('[data-cat]',g);
 const grid=one('.photos',g),narrow=matchMedia('(max-width:700px)');
 let cat='Alle',expanded=false;
 const visible=()=>photos.filter(b=>cat==='Alle'||b.dataset.type===cat);
 function refresh(){
  const list=visible(),limit=narrow.matches?Math.min(3,+g.dataset.limit):+g.dataset.limit;
  const shown=limit&&!expanded?list.slice(0,limit):list;
  grid.dataset.count=shown.length;
  grid.dataset.tail=shown.length%3;
  grid.toggleAttribute('data-odd',shown.length%2===1);
  photos.forEach(photo=>{
    photo.classList.toggle('first-shot',photo===shown[0]);
    photo.classList.toggle('end-pair',shown.length%3===2&&shown.slice(-2).includes(photo));
    photo.hidden=!shown.includes(photo);
  });
  filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cat===cat)));
  if(more){more.hidden=list.length<=limit;more.setAttribute('aria-expanded',String(expanded));more.textContent=expanded?'Weniger zeigen':'Alle Bilder zeigen'}
 }
 photos.forEach(b=>b.onclick=()=>{series=visible();current=series.indexOf(b);original=b.dataset.original==='true';displayPhoto();viewer.showModal()});
 filters.forEach(b=>b.onclick=()=>{cat=b.dataset.cat;expanded=false;refresh()});
 narrow.addEventListener('change',refresh);
 refresh();
 if(more)more.onclick=()=>{expanded=!expanded;refresh();if(!expanded)g.scrollIntoView({block:'start'})};
});

const form=one('#anfrage');
if(form&&!form.hasAttribute('data-wizard')){
 const topic=one('#topic'),extra=one('#extra'),message=form.elements.nachricht,status=one('#status'),submit=one('[type=submit]',form);
 const fields={
  miete:['Zimmer ab','Kaltmiete bis (€)','Gewünschter Einzugstermin, Ausstattung oder Besichtigungswunsch …'],
  kauf:['Immobilienart','Kaufpreis bis (€)','Welche Lage, Größe und Ausstattung wünschen Sie sich?'],
  verkauf:['Wohnfläche (m²)','Baujahr','Beschreiben Sie Ihre Immobilie und den gewünschten Verkaufszeitpunkt.'],
  grund:['Grundstücksfläche (m²)','Aktuelle Nutzung','Wo befindet sich das Grundstück? Gibt es bereits eine Bebauung?'],
  neubau:['Vorhaben','Zeitrahmen','Was möchten Sie über unsere Projekte erfahren?'],
  verwaltung:['Objektanschrift','Wohnung oder Bereich','Was können wir für Sie erledigen?'],
  termin:['Wunschtermin','Alternative','Welches Thema möchten Sie mit uns besprechen?'],
  sonstiges:['','','Wie können wir Ihnen helfen?']
 };
 const memory={};let last='';
 function select(){
  if(last)memory[last]=all('input',extra).map(i=>i.value);
  const a=fields[topic.value];last=topic.value;
  extra.innerHTML=a[0]?a.slice(0,2).map((text,i)=>'<label>'+text+' <small>(optional)</small><input name="info'+i+'" maxlength="100"></label>').join(''):'';
  all('input',extra).forEach((input,i)=>input.value=memory[last]?.[i]||'');
  message.placeholder=a[2];
 }
 const wanted=new URLSearchParams(location.search).get('thema');
 if(Object.hasOwn(fields,wanted))topic.value=wanted;
 topic.onchange=select;select();
 function draft(){
   const data=new FormData(form),extras=fields[topic.value].slice(0,2).map((t,i)=>data.get('info'+i)?.trim()?t+': '+data.get('info'+i).trim():'').filter(Boolean);
   const name=data.get('name').trim(),subject=topic.selectedOptions[0].text+' – '+name;
   const body=['Guten Tag,','','mein Anliegen: '+topic.selectedOptions[0].text,data.get('ort').trim()?'Ort: '+data.get('ort').trim():null,...extras,'',message.value.trim(),'','Mit freundlichen Grüßen',name,data.get('email').trim(),data.get('telefon').trim()||null].filter(s=>s!==null).join('\r\n');
   return {subject,body,href:'mailto:info@tavinvestproperty.de?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)}
 }
 function validate(){
  for(const field of [form.elements.name,message]){
    field.setCustomValidity(field.value.trim()?'':'Bitte füllen Sie dieses Feld aus.');
    field.oninput=()=>field.setCustomValidity('');
  }
  return form.reportValidity()
 }
 one('#copy').onclick=async()=>{
  if(!validate())return;
  try{await navigator.clipboard.writeText(draft().body);status.textContent='Anfrage kopiert. Sie können den Text an info@tavinvestproperty.de senden.'}
  catch{const area=document.createElement('textarea');area.value=draft().body;area.readOnly=true;status.textContent='Bitte kopieren Sie den folgenden Text in Ihre E-Mail an info@tavinvestproperty.de.';status.append(area);area.select()}
 };
 let direct=false;
 if(['www.tavinvestproperty.de','tavinvestproperty.de'].includes(location.hostname)&&location.protocol==='https:'){
  fetch('anfrage.php',{headers:{Accept:'application/json'}}).then(r=>r.json()).then(data=>{if(data.ready===true){
    direct=true;submit.textContent='Anfrage senden';status.textContent='Ihre Anfrage wird direkt an TavInvest übermittelt.';
  }}).catch(()=>{});
 }
 form.onsubmit=async e=>{
  e.preventDefault();if(!validate()||form.elements.website.value)return;
  const d=draft();
  if(!direct){
   status.textContent='Bitte senden Sie den Entwurf in Ihrem E-Mail-Programm ab. Falls es sich nicht öffnet, kopieren Sie Ihre Anfrage und schicken Sie sie an info@tavinvestproperty.de.';
   location.href=d.href; return;
  }
  submit.disabled=true;status.textContent='Anfrage wird übermittelt …';
  try{
   const r=await fetch('anfrage.php',{method:'POST',body:new FormData(form),headers:{Accept:'application/json'}});
   if(!r.ok||!(await r.json()).ok)throw new Error();
   form.reset();last='';for(const k in memory)delete memory[k];select();
   status.textContent='Vielen Dank. Ihre Anfrage wurde zum Versand angenommen.';
  }catch{
   status.textContent='Der Versand konnte nicht bestätigt werden. ';
   const a=document.createElement('a');a.textContent='Alternativ im E-Mail-Programm öffnen';a.href=d.href;status.append(a);
  }finally{submit.disabled=false}
 };
}

all('[data-show]').forEach(button=>button.onclick=()=>{
 const key=button.dataset.show;
 all('[data-show]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
 all('[data-visual]').forEach(item=>item.hidden=item.dataset.visual!==key);
});
all('[data-phase]').forEach(button=>button.onclick=()=>{
 const key=button.dataset.phase;
 const expand=button.getAttribute('aria-expanded')!=='true';
 all('[data-phase]').forEach(b=>{
   b.setAttribute('aria-expanded',String(expand&&b===button));
   document.getElementById(b.getAttribute('aria-controls')).hidden=!expand||b!==button;
 });
 all('[data-stage]').forEach(item=>item.hidden=item.dataset.stage!==key);
});
const searchInput=one('#suchbegriff');
if(searchInput){
 const groups=all('.faq-group'),buttons=all('[data-topic]'),clear=one('.clear');
 let chosen='';
 const norm=word=>word.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9 ]/g,' ');
 function filterFaq(){
  let count=0;
  let tokens=norm(searchInput.value).split(/\s+/).filter(Boolean);
  for(const g of groups){
   const rows=all('details',g);
   rows.forEach(row=>{
    const haystack=norm(one('h2',g).textContent+' '+row.textContent);
    row.hidden=(chosen!==''&&chosen!==g.id)||tokens.some(t=>!haystack.includes(t));
    if(!row.hidden)count++;
   });
   g.hidden=rows.every(d=>d.hidden);
  }
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(chosen===b.dataset.topic)));
  one('.result').textContent=count===0?'Keine passende Frage gefunden. Prüfen Sie den Suchbegriff oder wechseln Sie das Thema.':count+(count===1?' Frage':' Fragen');
  clear.hidden=!chosen&&!searchInput.value;
 }
 searchInput.oninput=filterFaq;
 clear.onclick=()=>{chosen='';searchInput.value='';filterFaq();searchInput.focus()};
 buttons.forEach(btn=>btn.onclick=()=>{chosen=btn.dataset.topic;filterFaq()});
 filterFaq();
}


/* Each page owns a single set of observers and event listeners. */
function startPresentation(signal) {
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const mast=one('.mast');
 const hero=one('.hero');
 const listen=(el,event,handler,options={})=>el.addEventListener(event,handler,{...options,signal});
 const cleanup=fn=>signal.addEventListener('abort',fn,{once:true});
 let pendingFrame=false;
 function placeNavigation(){
   pendingFrame=false;
   mast.classList.toggle('scrolled',window.scrollY>24);
 }
 function onMove(){
   if(pendingFrame)return;
   pendingFrame=true;
   requestAnimationFrame(()=>{if(!signal.aborted)placeNavigation()});
 }
 listen(window,'scroll',onMove,{passive:true});
 listen(window,'resize',onMove,{passive:true});
 listen(window,'pageshow',placeNavigation);
 if(hero)setupCarousel(hero,reduce,listen,cleanup);
 placeNavigation();

 if(!('IntersectionObserver' in window)||reduce.matches)return;
 const observed=new Set();
 const observer=new IntersectionObserver(entries=>{
   for(const entry of entries){
     if(!entry.isIntersecting)continue;
     const el=entry.target;
     observer.unobserve(el);
     el.classList.add('arrived');
   }
 },{rootMargin:'0px 0px -24px 0px',threshold:0});
 function showImmediately(el){
   observer.unobserve(el);
   el.classList.remove('reveal-pending','arrived');
   observed.delete(el);
 }
 function stopEffects(){
   observer.disconnect();
   for(const el of observed)showImmediately(el);
 }
 cleanup(stopEffects);
 listen(reduce,'change',event=>{if(event.matches)stopEffects()});
 listen(document,'focusin',event=>{
   const el=event.target.closest('.reveal-pending');
   if(el)showImmediately(el);
 });
 listen(document,'transitionend',event=>{
   if(event.propertyName==='transform' && observed.has(event.target))showImmediately(event.target);
 });
 // Delays are local to the row, so a long or filtered list never blocks input.
 function group(selector,side=0,gap=0,columns=1,duration=1050){
   const narrow=matchMedia('(max-width:700px)').matches;
   all(selector).forEach((el,i)=>{
     if(observed.has(el)||el.closest('.reveal-pending'))return;
     el.style.setProperty('--delay',(i%columns)*gap+'ms');
     el.style.setProperty('--arrival',duration+'ms');
     if(side){
       el.style.setProperty('--from-x',side*(narrow?18:32)+'px');
       el.style.setProperty('--from-y','12px');
     }
     el.classList.add('reveal-pending');
     observed.add(el);
     observer.observe(el);
   });
 }
 group('.quick .shell>a',0,110,3);
 group('.services .keys',-1);
 group('.business');
 group('.checklist a',1,95,5);
 group('.res-text, .landscape figure, .process .panel>div:first-child>p, .process .panel h2, .process .panel>div:first-child>a',-1);
 group('.res-pics,.landscape .shell,.phase-pics',1);
 group('.phase-list>div',1,135,4,1400);
 group('.gallery-head');
 group('.photo',0,75,3);
 group('.gallery .more');
 group('.figures>div',0,100,3);
 group('.district',-1);
 group('.region-pics figure',0,110,2);
 group('.questions>div:first-child,.faq-group h2',-1);
 group('.questions details,.faq-group details',1,115,4,1300);
 group('.contact aside>p,.contact aside>h2',-1);
 group('.contact .data',-1,95,3);
 group('form>h2,form>label:not(.hp),form>.specific,form>.note,form>.form-end',1,80,2);
 group('.footgrid>div',0,95,4);
 group('.legalbar');
 group('.intro .shell>*',0,80,4);
 group('.feature:not(.reverse) .visual,.feature.reverse>div:last-child,.service-rows section:nth-child(odd)>img,.service-rows section:nth-child(even) .service-info',-1);
 group('.feature:not(.reverse)>div:last-child,.feature.reverse .visual,.service-rows section:nth-child(even)>img,.service-rows section:nth-child(odd) .service-info',1);
 group('.band .shell,.textpage>h1,.textpage>.eyebrow,.query,.topics');
 group('.text-row',0,75,2);
}
function setupCarousel(root,reduce,listen,cleanup){
 const photos=all('.hero-photos img',root);
 const panels=all('.pitch',root);
 const picker=all('.slide-picker button',root);
 const toggle=one('.autoplay',root);
 const tools=one('.hero-tools',root);
 const live=one('[role=status]',root);
 const delay=4000;
 let index=0,manualPause=reduce.matches,offscreen=false,linkHover=false,linkFocus=false;
 let timer=null,swipe=null,disposed=false;
 root.style.setProperty('--duration',delay+'ms');
 tools.hidden=false;
 function canPlay(){
   return !disposed&&!manualPause&&!offscreen&&!document.hidden&&!linkFocus&&!linkHover
     &&!document.body.classList.contains('nav-open')&&!one('dialog[open]');
 }
 function schedule(){
   clearTimeout(timer);
   const playing=canPlay();
   root.classList.toggle('running',playing);
   toggle.classList.toggle('stopped',manualPause);
   const label=manualPause?'Bildwechsel starten':'Bildwechsel anhalten';
   toggle.setAttribute('aria-label',label);
   toggle.title=label;
   if(playing)timer=setTimeout(()=>{if(canPlay())go(index+1,false)},delay);
 }
 function go(to,byHand=true){
   const next=(to+photos.length)%photos.length;
   if(next===index)return;
   if(!photos[next].complete){
     clearTimeout(timer);
     timer=setTimeout(()=>{if(byHand||canPlay())go(next,byHand)},180);
     return;
   }
   if(!photos[next].naturalWidth){
     const fallback=(next+1)%photos.length;
     if(!photos[fallback].naturalWidth||fallback===index){manualPause=true;schedule();return}
     to=fallback;
   }else to=next;
   index=to;
   for(let i=0;i<photos.length;i++){
     const here=i===index;
     photos[i].classList.toggle('current',here);
     panels[i].classList.toggle('current',here);
     panels[i].inert=!here;
     panels[i].setAttribute('aria-hidden',String(!here));
     picker[i].setAttribute('aria-pressed',String(here));
   }
   one('.slide-count strong',root).textContent=String(index+1).padStart(2,'0');
   live.textContent=byHand?(index+1)+' von '+panels.length+' – '+one('h2',panels[index]).textContent:'';
   schedule();
 }
 picker.forEach((b,i)=>listen(b,'click',()=>go(i)));
 all('[data-step]',root).forEach(btn=>listen(btn,'click',()=>go(index+Number(btn.dataset.step))));
 listen(toggle,'click',()=>{manualPause=!manualPause;schedule()});
 listen(tools,'keydown',e=>{
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
     e.preventDefault();
     go(index+(e.key==='ArrowRight'?1:-1));
   }
 });
 listen(root,'touchstart',e=>{
   swipe=e.touches.length===1&&!e.target.closest('button,a')?e.touches[0]:null;
 },{passive:true});
 listen(root,'touchend',e=>{
   if(!swipe)return;
   const point=e.changedTouches[0],x=point.clientX-swipe.clientX,y=point.clientY-swipe.clientY;
   swipe=null;
   if(Math.abs(x)>46&&Math.abs(x)>1.4*Math.abs(y))go(index+(x<0?1:-1));
 },{passive:true});
 listen(root,'touchcancel',()=>{swipe=null},{passive:true});
 // Keep a focused link steady and suspend work while the hero is off screen.
 all('.pitch .btn',root).forEach(link=>{
   listen(link,'focus',()=>{linkFocus=true;schedule()});
   listen(link,'blur',()=>{linkFocus=false;schedule()});
   listen(link,'pointerenter',e=>{if(e.pointerType==='mouse'){linkHover=true;schedule()}});
   listen(link,'pointerleave',()=>{if(linkHover){linkHover=false;schedule()}});
 });
 listen(reduce,'change',event=>{if(event.matches){manualPause=true;schedule()}});
 listen(document,'visibilitychange',schedule);
 listen(window,'pageshow',e=>{if(e.persisted)schedule()});
 if('IntersectionObserver' in window){
   const visibility=new IntersectionObserver(([entry])=>{
     const hidden=!entry.isIntersecting;
     if(hidden!==offscreen){offscreen=hidden;schedule()}
   });
   visibility.observe(root);
   cleanup(()=>visibility.disconnect());
 }
 const layers=new MutationObserver(schedule);
 layers.observe(document.body,{attributes:true,attributeFilter:['class']});
 all('dialog').forEach(el=>layers.observe(el,{attributes:true,attributeFilter:['open']}));
 cleanup(()=>{disposed=true;clearTimeout(timer);layers.disconnect()});
 schedule();
}
startPresentation(new AbortController().signal);

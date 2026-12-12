document.addEventListener('DOMContentLoaded',()=>{
// Перелинковка главной страницы управляется одной настройкой.
// true — ссылки работают, false — переходы на внутренние страницы заблокированы.
const HOME_LINKS_ENABLED=false;
const disableHomeNavigation=()=>{
 if(document.body.dataset.page!=='home'||HOME_LINKS_ENABLED)return;
 document.querySelectorAll('a[href]').forEach(link=>{
  const href=link.getAttribute('href')||'';
  if(href.startsWith('/')){
   link.setAttribute('aria-disabled','true');
   link.classList.add('is-link-disabled');
  }
 });
 document.addEventListener('click',event=>{
  const link=event.target.closest('a[href]');
  const href=link?.getAttribute('href')||'';
  if(link&&href.startsWith('/')){event.preventDefault();event.stopPropagation();}
 },true);
};

const header=document.querySelector('.site-header');const menu=document.querySelector('.menu-toggle');const drawer=header?.querySelector('.mobile-drawer');const compactHeader=window.matchMedia('(max-width:1180px)');const syncDrawer=()=>{const hidden=compactHeader.matches&&!!header&&!header.classList.contains('is-open');drawer?.setAttribute('aria-hidden',String(hidden));if(drawer)drawer.inert=hidden};const closeMenu=()=>{header?.classList.remove('is-open');menu?.setAttribute('aria-expanded','false');document.body.classList.remove('menu-open');syncDrawer()};const openMenu=()=>{header?.classList.add('is-open');menu?.setAttribute('aria-expanded','true');document.body.classList.add('menu-open');syncDrawer()};
disableHomeNavigation();syncDrawer();compactHeader.addEventListener('change',syncDrawer);menu?.addEventListener('click',()=>header.classList.contains('is-open')?closeMenu():openMenu());header?.querySelector('.drawer-close')?.addEventListener('click',closeMenu);
header?.addEventListener('click',event=>{if(event.target===header&&header.classList.contains('is-open'))closeMenu()});document.addEventListener('keydown',event=>{if(event.key==='Escape'&&header?.classList.contains('is-open'))closeMenu()});
header?.querySelectorAll('.mobile-drawer a').forEach(a=>a.addEventListener('click',closeMenu));

const quiz=document.querySelector('[data-quiz]');
if(quiz){let step=1;const answers={};const count=quiz.querySelector('.quiz-count'),bar=quiz.querySelector('.progress i'),next=quiz.querySelector('.quiz-next'),back=quiz.querySelector('.quiz-back'),result=quiz.querySelector('.quiz-result');
 const show=()=>{quiz.querySelectorAll('.quiz-step').forEach(el=>el.classList.toggle('is-active',Number(el.dataset.step)===step));count.textContent=`Шаг ${step} из 4`;bar.style.width=`${step*25}%`;back.hidden=step===1;next.innerHTML=step===4?'Показать расчет <span>→</span>':'Далее <span>→</span>';next.disabled=step<4&&!answers[step];if(step===4)next.disabled=false};
 quiz.querySelectorAll('.option-grid').forEach((grid,i)=>grid.querySelectorAll('button').forEach(btn=>btn.addEventListener('click',()=>{if(i===1){btn.classList.toggle('is-selected');answers[i+1]=[...grid.querySelectorAll('.is-selected')].map(x=>x.dataset.value);next.disabled=!answers[i+1].length}else{grid.querySelectorAll('button').forEach(x=>x.classList.remove('is-selected'));btn.classList.add('is-selected');answers[i+1]=btn.dataset.value;next.disabled=false}})));
 next.addEventListener('click',()=>{if(step<4){step++;show();return}quiz.querySelectorAll('.quiz-step,.quiz-controls').forEach(x=>x.hidden=true);result.hidden=false;count.textContent='Расчет готов';bar.style.width='100%';if(answers[3]==='no'||answers[3]==='unknown'){result.querySelector('h3').innerHTML='4 камеры<br>с 4G-роутером';result.querySelector('strong').textContent='89 900 ₽';result.querySelector('.btn-dark').innerHTML='Посмотреть 4G-решение <span>→</span>'}});back.addEventListener('click',()=>{if(step>1){step--;show()}});show()}

const zoneData={entrance:['Камера 01','Вход в дом','Узнать человека до того, как он позвонит','Лицо в деталях','до 4 метров'],gate:['Камера 02','Ворота\nи въезд','Зафиксировать автомобиль и номер','Номер автомобиля','до 12 метров'],parking:['Камера 03','Парковка','Контролировать машину днем и ночью','Автомобиль целиком','ночная подсветка'],yard:['Камера 04','Двор','Видеть детей, животных и хозяйственную зону','Общий сценарий','широкий угол'],perimeter:['Камера 05','Периметр','Замечать движение вдоль забора','Движение у границы','уведомление']};
document.querySelectorAll('.hotspot').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('.hotspot').forEach(x=>x.classList.remove('is-active'));btn.classList.add('is-active');const d=zoneData[btn.dataset.zone],box=document.querySelector('.zone-info');box.querySelector('.zone-number').textContent=d[0];box.querySelector('h3').textContent=d[1];box.querySelector('p').textContent=d[2];box.querySelector('.zone-mini b').textContent=d[3];box.querySelector('.zone-mini small').textContent=d[4]}));

document.querySelectorAll('.problem-list details,.faq-list details,.price-note').forEach(item=>item.addEventListener('toggle',()=>{const list=item.parentElement;if(item.open){[...list.children].filter(x=>x!==item&&x.tagName==='DETAILS').forEach(x=>x.open=false)}list.querySelectorAll('details').forEach(x=>{const icon=x.matches('.price-note')?x.querySelector('summary span'):x.querySelector('summary i');if(icon)icon.textContent=x.open?'−':'+'})}));
document.querySelectorAll('[data-lead-form]').forEach(form=>form.addEventListener('submit',e=>{e.preventDefault();const status=form.querySelector('.lead-form-status');if(status){status.textContent='Отправка заявки пока не подключена. Свяжитесь с нами по телефону.';status.hidden=false}}));

const mobileTypography=window.matchMedia('(max-width:760px)');
const originalText=new WeakMap();
const prepositionPattern=/(^|[^\p{L}\p{N}])((?:в|во|к|ко|с|со|у|о|об|обо|на|по|из|изо|за|до|от|ото|для|над|под|без|при|перед|между|через|около|вокруг|возле|после|кроме|среди|вдоль|вне|внутри|против|ради|согласно|благодаря|несмотря|вследствие|посредством|ввиду|вместо|наперекор|касательно|насч[её]т))\s+(?=[\p{L}\p{N}])/giu;
const syncTextNode=node=>{if(!originalText.has(node))originalText.set(node,node.data);const source=originalText.get(node);const next=mobileTypography.matches?source.replace(prepositionPattern,(_,prefix,word)=>`${prefix}${word}\u00a0`):source;if(node.data!==next)node.data=next};
const scanText=root=>{const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:node=>node.parentElement?.closest('script,style,noscript,textarea')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});while(walker.nextNode())syncTextNode(walker.currentNode)};
scanText(document.body);
mobileTypography.addEventListener('change',()=>scanText(document.body));
new MutationObserver(records=>records.forEach(record=>{if(record.type==='characterData')syncTextNode(record.target);record.addedNodes?.forEach(node=>{if(node.nodeType===Node.TEXT_NODE)syncTextNode(node);else if(node.nodeType===Node.ELEMENT_NODE)scanText(node)})})).observe(document.body,{childList:true,characterData:true,subtree:true});


const revealTargets=document.querySelectorAll('main > .section > *, .hero-copy, .hero-trust');
if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
 revealTargets.forEach((element,index)=>{element.dataset.reveal='';element.style.setProperty('--reveal-delay',`${Math.min(index%3,2)*70}ms`)});
 const revealObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');revealObserver.unobserve(entry.target)}}),{threshold:.12,rootMargin:'0px 0px -8% 0px'});
 revealTargets.forEach(element=>revealObserver.observe(element));
}else revealTargets.forEach(element=>element.classList.add('is-visible'));

});

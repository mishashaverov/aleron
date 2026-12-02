document.addEventListener('DOMContentLoaded',()=>{
 const header=document.querySelector('.site-header'),menu=document.querySelector('.menu-toggle');
 header?.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>{header.classList.remove('is-open');menu?.setAttribute('aria-expanded','false');document.body.classList.remove('menu-open')}));
 document.querySelectorAll('[data-filters]').forEach(filters=>filters.addEventListener('click',event=>{const button=event.target.closest('[data-filter]');if(!button)return;filters.querySelectorAll('[data-filter]').forEach(item=>{item.setAttribute('aria-pressed',String(item===button));item.classList.toggle('active',item===button)});const wanted=button.dataset.filter;document.querySelectorAll('[data-category]').forEach(card=>{const tags=card.dataset.category.split(/\s+/);card.hidden=wanted!=='all'&&!tags.includes(wanted)})}));
 document.querySelectorAll('[data-gallery]').forEach(gallery=>{const sources=['project-house.webp','project-intercom.webp','project-build.webp','finished-house.webp','hero-house.webp','hero-reference.png'];let index=0;const image=gallery.querySelector('[data-gallery-image]'),count=gallery.querySelector('[data-gallery-count]');const show=n=>{index=(n+sources.length)%sources.length;image.src=new URL(sources[index],image.src).href;image.alt=['Общий вид дома в Осиново','Камера у входа','Камера у ворот','Дневной кадр входной группы','Ночной кадр парковки','Экран архива в приложении'][index];count.textContent=`${index+1} / ${sources.length}`;gallery.querySelectorAll('[data-gallery-thumb]').forEach((b,i)=>b.setAttribute('aria-current',String(i===index)))};gallery.querySelector('[data-gallery-prev]')?.addEventListener('click',()=>show(index-1));gallery.querySelector('[data-gallery-next]')?.addEventListener('click',()=>show(index+1));gallery.querySelectorAll('[data-gallery-thumb]').forEach(b=>b.addEventListener('click',()=>show(Number(b.dataset.galleryThumb))));gallery.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')show(index-1);if(e.key==='ArrowRight')show(index+1)});let x=0;gallery.addEventListener('touchstart',e=>x=e.changedTouches[0].clientX,{passive:true});gallery.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>45)show(index+(dx<0?1:-1))},{passive:true})});
 document.querySelectorAll('[data-calculator]').forEach(form=>{
  const output=form.querySelector('[data-calculator-result]'),priceOutput=form.querySelector('[data-calculator-price]'),cameraOutput=form.querySelector('[data-camera-value]'),archiveOutput=form.querySelector('[data-archive-value]'),breakdown=form.querySelector('[data-calculator-breakdown]');
  const cameraPrices={2:42900,3:58900,4:74900,5:87900,6:99900,7:114900,8:129900};
  const money=value=>`${value.toLocaleString('ru-RU')} ₽`;
  const cameraWord=count=>count===1?'камера':count>=2&&count<=4?'камеры':'камер';
  const setRangeProgress=input=>{const progress=(Number(input.value)-Number(input.min))/(Number(input.max)-Number(input.min))*100;input.style.setProperty('--progress',`${progress}%`)};
  const update=()=>{
   const v=Object.fromEntries(new FormData(form));
   const cameraCount=Number(v.cameras),archiveDays=Number(v.archive);
   const typeAdjustment=v.type==='Внутренние'?-4000:v.type==='Смешанные'?-2000:0;
   const internetAdjustment=v.internet==='Нужен 4G'?15000:0;
   const archiveAdjustment=Math.round((archiveDays-14)*600/100)*100;
   const heightAdjustment=v.height==='Да'?cameraCount*2000:0;
   const base=cameraPrices[cameraCount];
   const price=Math.max(29900,base+typeAdjustment+internetAdjustment+archiveAdjustment+heightAdjustment);
   const kind=v.type==='Внутренние'?'внутренних':v.type==='Смешанные'?'смешанных':'уличных';
   cameraOutput.textContent=`${cameraCount} ${cameraWord(cameraCount)}`;
   archiveOutput.textContent=`${archiveDays} дней`;
   priceOutput.textContent=money(price);
   output.textContent=`${v.object}, ${cameraCount} ${kind} IP-камер, архив ${archiveDays} дней, ${v.internet==='Есть'?'проводной интернет':'подключение через 4G'}${v.height==='Да'?', высотный монтаж':''}.`;
   const rows=[
    ['Система и монтаж',money(base+typeAdjustment)],
    ['Архив',archiveAdjustment===0?'14 дней включено':`${archiveAdjustment>0?'+':''}${money(archiveAdjustment)}`],
    ['Подключение',internetAdjustment?`+${money(internetAdjustment)}`:'включено'],
    ['Высотные работы',heightAdjustment?`+${money(heightAdjustment)}`:'не требуются']
   ];
   breakdown.innerHTML=rows.map(([label,value])=>`<span><i>${label}</i><b>${value}</b></span>`).join('');
   form.querySelectorAll('input[type="range"]').forEach(setRangeProgress);
  };
  form.addEventListener('input',update);form.addEventListener('change',update);update();
 });
 document.querySelectorAll('.faq-list details').forEach(detail=>{const summary=detail.querySelector('summary');summary?.setAttribute('aria-expanded',String(detail.open));detail.addEventListener('toggle',()=>summary?.setAttribute('aria-expanded',String(detail.open)))});
 document.querySelectorAll('input[type="tel"]').forEach(input=>input.addEventListener('input',()=>{let digits=input.value.replace(/\D/g,'');if(digits.startsWith('8')||digits.startsWith('7'))digits=digits.slice(1);digits=digits.slice(0,10);const a=digits.slice(0,3),b=digits.slice(3,6),c=digits.slice(6,8),d=digits.slice(8,10);input.value=`+7${a?` (${a}${a.length===3?')':''}`:''}${b?` ${b}`:''}${c?`-${c}`:''}${d?`-${d}`:''}`}));
 document.querySelectorAll('form.lead-form').forEach(form=>form.addEventListener('submit',event=>{event.preventDefault();if(!form.reportValidity())return;const status=form.querySelector('.form-status');if(status)status.textContent='Cпасибо! Заявка отправлена, сяжемся с вами в рабочее время и уточним детали.'}));
});

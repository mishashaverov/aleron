document.addEventListener('DOMContentLoaded',()=>{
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

});

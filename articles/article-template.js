document.addEventListener('DOMContentLoaded',()=>{
 const share=document.querySelector('[data-native-share]');
 share?.addEventListener('click',async()=>{const url=document.querySelector('link[rel=canonical]').href,title=document.querySelector('h1').textContent,status=document.querySelector('.at-share-status');try{if(navigator.share){await navigator.share({title,url})}else if(navigator.clipboard){await navigator.clipboard.writeText(url);status.textContent='Ссылка скопирована'}else status.textContent=url}catch(error){if(error.name!=='AbortError')status.textContent='Не удалось поделиться ссылкой'}});
});

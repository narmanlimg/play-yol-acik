'use strict';
addEventListener('hashchange',()=>location.reload());
(async function launch(){
  const status=document.getElementById('statusText'),title=document.getElementById('label');
  const secret=location.hash.slice(1);
  if(!/^[A-Za-z0-9_-]{43}$/.test(secret))return;
  if(!window.crypto?.subtle){
    status.textContent='Güncel bir tarayıcıyla güvenli bağlantıyı açın.';return;
  }
  title.textContent='Açılıyor…';status.textContent='Lütfen bekleyin.';
  let bytes, pack;
  try {
    const response=await fetch('./bundle.bin',{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error();
    bytes=new Uint8Array(await response.arrayBuffer());
  }catch{
    title.textContent='Yüklenemedi';status.textContent='İnternet bağlantınızı kontrol edip sayfayı yenileyin.';return;
  }
  try {
    const raw=Uint8Array.from(atob(secret.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0));
    const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
    const buf=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.subarray(12));
    pack=JSON.parse(new TextDecoder().decode(buf));
  }catch{
    title.textContent='Bağlantı geçersiz';status.textContent='Size gönderilen bağlantıyı eksiksiz açtığınızdan emin olun.';return;
  }
  try {
    const urls=Object.create(null);
    for(const [file,source] of pack.modules){
      const js=source.replace(/(\bfrom\s*['"])\.\/([^'"]+)(['"])/g,(_,prefix,dep,quote)=>{
        const local=file.slice(0,file.lastIndexOf('/')+1)+dep;
        if(!urls[local])throw Error();
        return prefix+urls[local]+quote;
      });
      urls[file]=URL.createObjectURL(new Blob([js],{type:'text/javascript'}));
    }
    const t=document.createElement('template');
    t.innerHTML=pack.body;
    document.title=pack.title;
    document.getElementById('icon').href=pack.icon;
    document.getElementById('skin').textContent=pack.css;
    document.body.replaceChildren(t.content);
    await import(urls['game.js']);
  }catch{
    document.body.textContent='Oyun açılamadı. WebGL 2 destekleyen güncel bir tarayıcıyla tekrar deneyin.';
  }
})();

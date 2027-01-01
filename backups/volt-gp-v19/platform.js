'use strict';
// Storefront edition. No platform identity, URL signatures or account data
// are consumed. Never copy a signed frame URL to another player.
globalThis.portEdition=true;
const frameEdition=location.pathname.endsWith('/vkplay.html');
const platformQuery=new URLSearchParams(location.search);
const platformId=platformQuery.get('appid');
function platformInvite(mode,link){
 if(frameEdition&&/^\d{1,12}$/.test(platformId||''))return 'https://vkplay.ru/app/'+platformId+'?'+mode+'='+link;
 return location.origin+location.pathname+'#'+mode+'='+link
}
for(const mode of ['drive','duel']){
 const id=platformQuery.get(mode);
 if(!location.hash&&/^[0-9a-f]{32}$/.test(id||''))history.replaceState(null,'',location.pathname+'#'+mode+'='+id)
}
['Rosso 19','Nero 5','Lampo E','Gravity E','Verde E','Vento 55','Silver 77','Fiamma R','Papaya 4','Bolide X'].forEach((name,j)=>{
 cars[8+j][0]=name;cars[8+j][9]='VOLT GP'
});
function platformStart(go){
 if(!frameEdition){go();return}
 $('fullscreen').hidden=true;
 const unavailable=()=>{
   $('loading').hidden=true;
   openDialog('busy','VOLT GP','<p>Игра открыта в другой вкладке. Закройте её и попробуйте снова.</p>',[['Повторить',()=>location.reload()]])
 };
 if(navigator.locks?.request){
   navigator.locks.request('volt-vento-frame',{ifAvailable:true},lock=>{
     if(!lock){unavailable();return}
     go();
     return new Promise(resolve=>window.addEventListener('pagehide',()=>resolve(),{once:true}))
   });
   window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
   return
 }
 if(typeof BroadcastChannel==='undefined'){go();return}
 const tab=new BroadcastChannel('volt-vento-frame'),self=token();
 let open=false,busy=false;
 tab.onmessage=e=>{
   if(e.data?.wants&&(open||self<e.data.wants))tab.postMessage({deny:e.data.wants});
   if(e.data?.deny===self)busy=true
 };
 tab.postMessage({wants:self});
 setTimeout(()=>{if(busy){tab.close();unavailable()}else{open=true;go()}},250)
}

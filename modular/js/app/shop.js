"use strict";
function renderProfile(){
 $("player-name").textContent=wallet.profile.nickname;
 const badge=BADGES.find(item=>item.id===wallet.profile.badge)||BADGES[0];
 $("player-badge").replaceChildren(makeBadgeMedal(badge));
 $("player-badge").title=badge.title;
 const identity=$("profile-identity");identity.classList.remove("gold-frame","blue-frame","neon-frame");
 if(wallet.profile.frame!=="basic")identity.classList.add(wallet.profile.frame+"-frame");
 updateFrameButton();recordLocalTop();
}
function updateFrameButton(){
 const active=FRAMES.find(frame=>frame.id===wallet.profile.frame)||FRAMES[0];
 $("frame-btn").textContent=`${tr(active.title)} · ${tr("Магазин")} ↗`;
}
$("frame-btn").addEventListener("click",()=>{
 showPage("shop",{scroll:false});requestAnimationFrame(()=>$('frames-title').scrollIntoView({behavior:reducedMotion.matches?"instant":"smooth",block:"start"}));
});
function makeBadgeMedal(item){
 const medal=document.createElement("span");medal.className="badge-medal tier-"+item.id;
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 32 32");svg.setAttribute("aria-hidden","true");
 const use=document.createElementNS("http://www.w3.org/2000/svg","use");use.setAttribute("href","#badge-"+item.id);svg.append(use);medal.append(svg);
 return medal;
}
function makeShopCard(kind,item){
 const owned=kind==="badge"?wallet.profile.badges.includes(item.id):wallet.profile.combos.includes(item.id);
 const card=document.createElement("article");card.className="shop-card"+(owned?" owned":"");card.dataset.item=kind+"-"+item.id;
 const icon=document.createElement("span");icon.className="item-icon"+(kind==="combo"?" combo-icon":"");icon.setAttribute("aria-hidden","true");if(kind==="badge")icon.append(makeBadgeMedal(item));else icon.textContent="✦";
 const title=document.createElement("strong");title.className="item-title";title.textContent=kind==="badge"?item.title:COMBOS.find(c=>c.id===item.id).title;
 const detail=document.createElement("span");detail.className="item-detail";detail.textContent=kind==="badge"?"Значок возле ника":`${COMBOS.find(c=>c.id===item.id).pattern} · +${format(COMBOS.find(c=>c.id===item.id).score)} очков`;
 const price=document.createElement("span");price.className="price";price.textContent=kind==="badge"?(item.price?`$${format(item.price)}${owned?" · куплено":""}`:"Бесплатно"):(owned?"Куплено":`$${format(item.price)}`);
 const button=document.createElement("button");button.type="button";button.className="plain-btn";
 if(owned){
  button.textContent=kind==="badge"?(wallet.profile.badge===item.id?"Надет":"Надеть"):"Открыто";
  button.disabled=kind==="combo"||wallet.profile.badge===item.id;
  if(!button.disabled)button.addEventListener("click",()=>{wallet.equipBadge(item.id);renderProfile();renderShop();$("shop-message").textContent=`Значок «${item.title}» теперь рядом с ником.`;});
 }else{
  button.textContent=wallet.balance>=item.price?"Купить":`Не хватает $${format(item.price-wallet.balance)}`;
  button.disabled=wallet.balance<item.price;
  if(!button.disabled)button.addEventListener("click",()=>buyItem(kind,item.id));
 }
 card.append(icon,title,detail,price,button);return card;
}
function makeFrameCard(item){
 const owned=wallet.profile.frames.includes(item.id),active=wallet.profile.frame===item.id;
 const card=document.createElement("article");card.className="shop-card frame-card"+(owned?" owned":"");card.dataset.item="frame-"+item.id;
 const sample=document.createElement("span");sample.className="frame-sample "+item.id+"-sample";sample.textContent="Lucky ✦";sample.setAttribute("aria-hidden","true");
 const title=document.createElement("strong");title.className="item-title";title.textContent=item.title;
 const detail=document.createElement("span");detail.className="item-detail";detail.textContent="Оформление ника в профиле";
 const price=document.createElement("span");price.className="price";price.textContent=item.price?"$"+format(item.price):"Бесплатно";
 const button=document.createElement("button");button.className="plain-btn";button.type="button";
 button.textContent=active?"Надета":owned?"Надеть":wallet.balance>=item.price?"Купить":`Не хватает $${format(item.price-wallet.balance)}`;
 button.disabled=active||(!owned&&wallet.balance<item.price);
 button.addEventListener("click",()=>{
  if(owned){wallet.equipFrame(item.id);renderProfile();renderShop();$("shop-message").textContent=`${item.title} надета.`;}
  else buyItem("frame",item.id);
 });
 card.append(sample,title,detail,price,button);return card;
}
let selectedPreviewSkin=wallet.profile.skin,previewToken=0,previewAnimations=[];
function sizeSkinPreview(){
 const motion=$("skin-preview-stage").querySelector(".die-motion");
 if(motion&&motion.clientWidth)motion.querySelector(".die")?.style.setProperty("--half",motion.clientWidth/2+"px");
}
window.addEventListener("resize",sizeSkinPreview);
function stopSkinPreview(){
 previewToken++;previewAnimations.forEach(animation=>animation.cancel());previewAnimations=[];
 $("skin-preview-stage").querySelectorAll(".skin-aura,.skin-flash,.skin-theme,.roll-fx,.skin-mini-cube").forEach(effect=>effect.remove());
}
function showSkinPreview(id){
 const item=id==="classic"?{id:"classic",title:"Классика",top:"#fffef7",side:"#d6d9ce",pip:"#294d40"}:DICE_SKINS.find(skin=>skin.id===id);
 if(!item)return;
 stopSkinPreview();selectedPreviewSkin=id;
 const tray=$("skin-preview-tray"),stage=$("skin-preview-stage"),motion=document.createElement("span"),shadow=document.createElement("span"),die=diceElements[0].cloneNode(true);
 motion.className="die-motion";shadow.className="die-shadow";die.classList.remove("selected");die.dataset.skin=id;die.dataset.value="6";
 die.removeAttribute("role");die.setAttribute("aria-hidden","true");die.style.transform=cubeTransform(6,-8);
 for(const [key,value] of [["--skin-top",item.top],["--skin-side",item.side],["--skin-pip",item.pip]])die.style.setProperty(key,value);
 die.style.setProperty("--half","50px");motion.append(die);stage.replaceChildren(shadow,motion);tray.dataset.skin=id;sizeSkinPreview();
 $("skin-preview-title").textContent=tr(item.title);
 $("skin-preview-button").setAttribute("aria-label",tr("Запустить анимацию скина")+": "+tr(item.title));
 $("shop-skins").querySelectorAll(".skin-card").forEach(card=>card.classList.toggle("previewing",card.dataset.item==="skin-"+id));
}
function animateSkinPreview(){
 const stage=$("skin-preview-stage"),motion=stage.querySelector(".die-motion"),die=stage.querySelector(".die"),shadow=stage.querySelector(".die-shadow");
 if(!die||reducedMotion.matches||typeof die.animate!=="function")return;
 stopSkinPreview();const token=previewToken,duration=1650,options={duration,easing:"cubic-bezier(.24,.62,.34,1)",fill:"both"};
 previewAnimations=[
  die.animate([{transform:cubeTransform(6,-8)},{offset:.35,transform:cubeTransform(6,-8,450,360,0)},{offset:.72,transform:cubeTransform(6,-8,630,540,18)},{transform:cubeTransform(6,-8,720,720)}],options),
  motion.animate([{transform:"translateY(0) scale(1)"},{offset:.27,transform:"translateY(-42px) scale(1.13)"},{offset:.65,transform:"translateY(-19px) scale(1.04)"},{offset:.84,transform:"translateY(5px) scale(.97)"},{transform:"translateY(0) scale(1)"}],options),
  shadow.animate([{opacity:.27,transform:"scale(1)"},{offset:.27,opacity:.08,transform:"scale(1.5)"},{offset:.84,opacity:.35,transform:"scale(.9)"},{opacity:.27,transform:"scale(1)"}],options)
 ];
 const effects=emitSkinEffects(stage,selectedPreviewSkin,duration);
 Promise.all(previewAnimations.map(animation=>animation.finished.catch(()=>{}))).then(()=>{
  if(token!==previewToken)return;
  previewAnimations=[];setTimeout(()=>{if(token===previewToken)effects.forEach(effect=>effect.remove());},900);
 });
}
$("skin-preview-button").addEventListener("click",animateSkinPreview);
function renderShop(){
 $("shop-balance").textContent="$"+format(wallet.balance);
 $("shop-badges").replaceChildren(...[...BADGES].sort((a,b)=>a.price-b.price).map(item=>makeShopCard("badge",item)));
 $("shop-frames").replaceChildren(...FRAMES.map(makeFrameCard));
 $("shop-skins").replaceChildren(...[{id:"classic",title:"Классика",price:0,top:"#fffef7",side:"#d6d9ce",pip:"#294d40"},...DICE_SKINS].map(item=>{
  const owned=wallet.profile.skins.includes(item.id),card=document.createElement("article"),swatch=document.createElement("button"),title=document.createElement("strong"),detail=document.createElement("span"),price=document.createElement("span"),button=document.createElement("button");
  card.className="shop-card skin-card"+(owned?" owned":"")+(selectedPreviewSkin===item.id?" previewing":"");card.dataset.item="skin-"+item.id;
  swatch.className="skin-swatch";swatch.type="button";swatch.textContent="⚄";swatch.setAttribute("aria-label",tr("Посмотреть скин")+" "+tr(item.title));swatch.style.setProperty("--skin-top",item.top);swatch.style.setProperty("--skin-side",item.side);swatch.style.setProperty("--skin-pip",item.pip);swatch.addEventListener("click",()=>{showSkinPreview(item.id);$("skin-preview-panel").scrollIntoView({behavior:reducedMotion.matches?"instant":"smooth",block:"center"});$("skin-preview-button").focus({preventScroll:true});});
  title.className="item-title";title.textContent=item.title;detail.className="item-detail";detail.textContent=({classic:"Без дополнительных эффектов",amber:"Искры при броске",ocean:"Пузырьки воды",rose:"Лепестки роз",forest:"Лесные листья",frost:"Снежинки и иней",ruby:"Огненные искры",violet:"Магические руны",obsidian:"Теневой след",galaxy:"Разлетающиеся звёзды",royal:"Золотые вспышки"})[item.id];price.className="price";price.textContent=owned?"Куплено":"$"+format(item.price);
  button.className="plain-btn";button.type="button";button.textContent=owned?(wallet.profile.skin===item.id?"Надет":"Надеть"):(wallet.balance>=item.price?"Купить":`Не хватает $${format(item.price-wallet.balance)}`);button.disabled=owned?wallet.profile.skin===item.id:wallet.balance<item.price;
  button.addEventListener("click",()=>{if(owned){wallet.equipSkin(item.id);applyDiceSkin();renderShop();$("shop-message").textContent=`Скин «${item.title}» надет на кубики.`;}else buyItem("skin",item.id);});
  card.append(swatch,title,detail,price,button);return card;
 }));
 $("shop-combos").replaceChildren(...PREMIUM_COMBOS.map(item=>makeShopCard("combo",item)));
 $("shop-abilities").replaceChildren(...ABILITIES.map(item=>{
  const card=document.createElement("article"),icon=document.createElement("span"),title=document.createElement("strong"),detail=document.createElement("span"),price=document.createElement("span"),button=document.createElement("button");
  card.className="shop-card";card.dataset.item="ability-"+item.id;icon.className="item-icon";icon.textContent="✧";title.className="item-title";title.textContent=item.title;detail.className="item-detail";detail.textContent=item.detail;price.className="price";price.textContent=`$${format(item.price)} · зарядов: ${wallet.profile.abilities[item.id]||0}`;
  button.type="button";button.className="plain-btn";button.disabled=wallet.balance<item.price;button.textContent=button.disabled?`Не хватает $${format(item.price-wallet.balance)}`:"Купить заряд";button.addEventListener("click",()=>buyItem("ability",item.id));card.append(icon,title,detail,price,button);return card;
 }));
}
let purchaseToastTimer=null;
function animatePurchase(kind,id,item){
 const section=kind==="badge"?$("shop-badges"):kind==="combo"?$("shop-combos"):kind==="ability"?$("shop-abilities"):kind==="skin"?$("shop-skins"):kind==="frame"?$("shop-frames"):null;
 const card=section?.querySelector(`[data-item="${kind}-${id}"]`)||(kind==="theme"?$("theme-control"):null);
 const toast=$("purchase-toast");
 const title=item.title||COMBOS.find(c=>c.id===id)?.title||"Комбо";
 $("purchase-toast-text").textContent=`Открыто: ${title}`;
 clearTimeout(purchaseToastTimer);toast.hidden=false;toast.style.animation="none";void toast.offsetWidth;toast.style.animation="";
 purchaseToastTimer=setTimeout(()=>{toast.hidden=true;},2400);
 if(!card||reducedMotion.matches||typeof card.animate!=="function")return;
 card.classList.add("purchase-reveal");
 if(kind==="ability"){
  for(let i=0;i<2;i++){const ring=document.createElement("span");ring.className="upgrade-halo";ring.style.animationDelay=i*140+"ms";ring.setAttribute("aria-hidden","true");card.append(ring);setTimeout(()=>ring.remove(),1250);}
 }
 const animation=card.animate([{transform:"scale(.93) rotate(-2deg)",filter:"brightness(1)"},{offset:.35,transform:"scale(1.09) rotate(2deg)",filter:"brightness(1.25)"},{offset:.7,transform:"scale(.98) rotate(-1deg)",filter:"brightness(1.1)"},{transform:"scale(1) rotate(0)",filter:"brightness(1)"}],{duration:860,easing:"cubic-bezier(.16,1,.3,1)"});
 animation.finished.then(()=>card.classList.remove("purchase-reveal"),()=>card.classList.remove("purchase-reveal"));
 const count=kind==="ability"?18:10;
 for(let i=0;i<count;i++){
  const spark=document.createElement("span");spark.className="purchase-particle";spark.style.setProperty("--angle",i*360/count+"deg");spark.setAttribute("aria-hidden","true");card.append(spark);
  setTimeout(()=>spark.remove(),1050);
 }
 const rect=card.getBoundingClientRect(),spent=document.createElement("span");spent.className="spend-pop";spent.textContent=`−$${format(item.price)}`;spent.setAttribute("aria-hidden","true");
 spent.style.left=rect.left+rect.width/2+"px";spent.style.top=rect.top+rect.height/2+"px";document.body.append(spent);setTimeout(()=>spent.remove(),1350);
}
function buyItem(kind,id){
 const item=kind==="badge"?BADGES.find(b=>b.id===id):kind==="combo"?PREMIUM_COMBOS.find(c=>c.id===id):kind==="theme"?THEME_SHOP.find(t=>t.id===id):kind==="frame"?FRAMES.find(frame=>frame.id===id&&frame.price>0):kind==="skin"?DICE_SKINS.find(s=>s.id===id):kind==="ability"?ABILITIES.find(a=>a.id===id):null;
 if(!item||!wallet.buy(kind,id))return;
 
 let readyToClaim=false;
 if(kind==="combo"){
  game.unlockedCombos.add(id);
  if(game.phase==="choosing")game.options=availableCombos(game.dice).filter(c=>!PREMIUM_PRICES.has(c.id)||game.unlockedCombos.has(c.id));
  readyToClaim=game.phase==="choosing"&&game.options.some(c=>c.id===id);
  renderTable();updateControls();
 }
 updateWallet(true);renderProfile();if(kind==="theme")setTheme(id);if(kind==="skin")applyDiceSkin();renderAbilities();animatePurchase(kind,id,item);unlockAchievements(game.score,false);
 const title=item.title||COMBOS.find(c=>c.id===id)?.title||"Комбо";
 $("shop-message").textContent=kind==="ability"?`Куплен заряд «${title}».`:`${title} куплено и открыто.`;
 
 if(readyToClaim){
  setTimeout(()=>{if(game.phase!=="choosing")return;showPage("game");const choice=$("combo-table").querySelector(`[data-combo="${id}"] .combo-pick`);choice?.scrollIntoView({behavior:reducedMotion.matches?"instant":"smooth",block:"center"});choice?.focus({preventScroll:true});},reducedMotion.matches?0:900);
 }else if(kind==="theme")$("theme-select").focus({preventScroll:true});
 else $(kind==="badge"?"shop-badges":kind==="ability"?"shop-abilities":kind==="skin"?"shop-skins":kind==="frame"?"shop-frames":"shop-combos").querySelector(`[data-item="${kind}-${id}"] button`)?.focus({preventScroll:true});
}
let nicknameFlightToken=0,activeNicknameFlight=null;
function shineProfile(){
 if(reducedMotion.matches)return;
 const sheen=document.createElement("span"),streak=document.createElement("i");sheen.className="profile-shimmer";sheen.setAttribute("aria-hidden","true");sheen.append(streak);
 $("profile-identity").append(sheen);setTimeout(()=>sheen.remove(),950);
}
function transferNickname(sourceRect){
 nicknameFlightToken++;const token=nicknameFlightToken;
 activeNicknameFlight?.cancel();document.querySelectorAll(".name-flight,.profile-shimmer").forEach(el=>el.remove());
 const input=$("name-input"),identity=$("profile-identity"),target=$("player-name"),dest=target.getBoundingClientRect();
 if(reducedMotion.matches||typeof target.animate!=="function"){input.classList.remove("name-sending");identity.classList.remove("name-in-flight");return;}
 const text=document.createElement("span");text.className="name-flight";text.textContent=wallet.profile.nickname;
 text.style.left=sourceRect.left+12+"px";text.style.top=sourceRect.top+(sourceRect.height-24)/2+"px";
 text.style.color=getComputedStyle(target).color;document.body.append(text);
 input.classList.add("name-sending");identity.classList.add("name-in-flight");
 const dx=dest.left-(sourceRect.left+12),dy=dest.top+(dest.height-24)/2-(sourceRect.top+(sourceRect.height-24)/2);
 activeNicknameFlight=text.animate([
  {offset:0,transform:"translate3d(0,0,0) scale(1)",opacity:1},
  {offset:.56,transform:`translate3d(${dx*.62}px,${dy*.62-9}px,0) scale(1.09)`,opacity:1},
  {offset:1,transform:`translate3d(${dx}px,${dy}px,0) scale(1.2)`,opacity:1}
 ],{duration:900,easing:"cubic-bezier(.22,.68,.28,1)",fill:"forwards"});
 activeNicknameFlight.finished.then(()=>{
  if(token!==nicknameFlightToken)return;
  text.remove();input.classList.remove("name-sending");identity.classList.remove("name-in-flight");activeNicknameFlight=null;shineProfile();
 },()=>{});
}
$("name-form").addEventListener("submit",event=>{
 event.preventDefault();const input=$("name-input"),name=input.value.trim(),sourceRect=input.getBoundingClientRect();
 if(!wallet.setNickname(name)){$("profile-message").textContent="Введи ник перед сохранением.";input.focus();return;}
 input.value=wallet.profile.nickname;renderProfile();$("profile-message").textContent=wallet.persistent?"Ник сохранён.":"Ник изменён, но браузер не разрешил постоянное сохранение.";
 transferNickname(sourceRect);
});

"use strict";
function updateSeries(){
 const q=wallet.series;$("series-bank").textContent=format(q.bank+(q.phase==="playing"?q.roundScore:0));
 $("series-rule").textContent=q.lost?"Результат ниже предыдущего: банк серии сгорел. Общий баланс сохранён.":q.previous!==null?`Прошлая партия: $${format(q.previous)}. При продолжении нужно не меньше, иначе весь банк серии сгорит.`:"Выигрыш поступает в общий баланс только после вывода.";
 $("series-actions").hidden=q.phase!=="settled"||q.bank===0;
 $("result-bank-value").textContent="$"+format(q.bank);
 $("result-risk").textContent=q.lost?"Банк серии сгорел. Общий баланс не затронут.":q.phase==="idle"?"Выигрыш выведен в общий баланс.":`Играть ещё бесплатно: набери минимум $${format(q.previous||0)}, чтобы сохранить банк.`;
 $("result-withdraw").disabled=q.phase!=="settled"||q.bank<=0;
 $("result-withdraw").textContent=q.phase==="idle"?"Выведено":"Вывести $"+format(q.bank);
 $("result-replay-btn").textContent=q.phase==="settled"&&q.bank>0?"Продолжить серию · рискнуть банком":"Новая серия · платный вход";
}
function animateBalanceGain(amount,from,count=5){
 const target=$("wallet-anchor"),to=target.getBoundingClientRect();
 if(!reducedMotion.matches&&typeof target.animate==="function"){
  const dx=to.left+to.width/2-from.left-from.width/2,dy=to.top+to.height/2-from.top-from.height/2;
  for(let i=0;i<count;i++){
   const coin=document.createElement("span");coin.className="coin-flight";coin.textContent="$";coin.setAttribute("aria-hidden","true");
   coin.style.left=from.left+from.width/2-17+"px";coin.style.top=from.top+from.height/2-17+"px";document.body.append(coin);
   const swing=(i-(count-1)/2)*18;
   const animation=coin.animate([{opacity:0,transform:"translate(0,0) scale(.5)"},{offset:.2,opacity:1,transform:`translate(${dx*.2+swing}px,${dy*.2-35}px) scale(1.2)`},{offset:.7,opacity:1,transform:`translate(${dx*.7+swing}px,${dy*.7-42}px) scale(1)`},{opacity:0,transform:`translate(${dx}px,${dy}px) scale(.4)`}],{duration:800+i*70,delay:i*85,easing:"cubic-bezier(.15,.7,.25,1)"});
   animation.finished.then(()=>coin.remove(),()=>coin.remove());
  }
 }
 setTimeout(()=>{target.classList.remove("wallet-pulse");void target.offsetWidth;if(!reducedMotion.matches)target.classList.add("wallet-pulse");celebratePoints(amount,"wallet-anchor");},reducedMotion.matches?0:900);
}
function withdraw(){
 const from=($("result-dialog").open?$("result-withdraw"):$("series-anchor")).getBoundingClientRect();
 const amount=wallet.cashout();if(!amount)return;
 
 carryReady=false;updateStats();if($("result-dialog").open)$("result-dialog").close();
 $("wallet-anchor").scrollIntoView({behavior:"instant",block:"center"});updateWallet();updateSeries();updateControls();animateBalanceGain(amount,from);
}
function replay(){if(!["ready","finished","stopped"].includes(game.phase))return;showPage("game");resetGame(wallet.series.phase==="settled"&&wallet.series.bank>0);}
function settleSeries(){wallet.activeGame=null;if(wallet.settle()){if(!achievementGameCounted){unlockAchievements(game.score,game.phase==="finished");achievementGameCounted=true;}updateSeries();}}
const achievementQueue=[];let achievementShowing=false;
function achievementText(a){
 return ({score:`${format(a.target)} очков за партию`,games:`Завершить игр: ${a.target}`,visits:`Открыть игру ${a.target} раз`,streak:`Заходить ${a.target} дня подряд в этом браузере`,badges:`Собрать ${a.target} значка`,premium:`Открыть ${a.target} редких комбо`,comboTurns:`Комбо в ${a.target} ходах одной завершённой партии`})[a.kind];
}
function renderAchievements(){
 $("achievements-grid").replaceChildren();$("achievements-count").textContent=`${achievementBook.unlocked.length} / ${ACHIEVEMENTS.length}`;
 ACHIEVEMENTS.forEach(a=>{const open=achievementBook.unlocked.includes(a.id),value=achievementBook.progress(a.kind);
  const card=document.createElement("div");card.className="achievement-card"+(open?" unlocked":"");
  const emblem=document.createElement("span");emblem.className="achievement-emblem";emblem.textContent=a.symbol;emblem.setAttribute("aria-hidden","true");
  const body=document.createElement("div"),title=document.createElement("strong"),desc=document.createElement("small");title.textContent=a.title;desc.textContent=achievementText(a);
  const progress=document.createElement("progress");progress.max=a.target;progress.value=Math.min(value,a.target);progress.setAttribute("aria-label",a.title);
  const status=document.createElement("span");status.className="achievement-state";status.textContent=open?"✦ Получено":`${format(Math.min(value,a.target))} / ${format(a.target)}`;
  body.append(title,desc,progress,status);card.append(emblem,body);$("achievements-grid").append(card);
 });
}
function unlockAchievements(score,finished){
 const progress={badges:wallet.profile.badges.length,premium:wallet.profile.combos.length};
 if(finished)progress.comboTurns=game.history.filter(entry=>entry.combo).length;
 const fresh=achievementBook.check(score,finished,progress);renderAchievements();achievementQueue.push(...fresh);showAchievement();
}
function showAchievement(){
 if(achievementShowing||!achievementQueue.length)return;achievementShowing=true;
 const a=achievementQueue.shift(),toast=$("achievement-toast");toast.replaceChildren();toast.classList.remove("leaving");
 const icon=document.createElement("div");icon.className="achievement-medal";icon.textContent=a.symbol;
 for(let i=0;i<8;i++){const spark=document.createElement("i");const angle=i*Math.PI/4;spark.style.setProperty("--sx",Math.cos(angle)*65+"px");spark.style.setProperty("--sy",Math.sin(angle)*65+"px");icon.append(spark);}
 const body=document.createElement("div"),label=document.createElement("small"),title=document.createElement("strong"),desc=document.createElement("span");label.textContent="ДОСТИЖЕНИЕ ОТКРЫТО";title.textContent=a.title;desc.textContent=achievementText(a);body.append(label,title,desc);toast.append(icon,body);
 if($("result-dialog").open)$("result-dialog").append(toast);else document.body.append(toast);
 toast.hidden=false;
 setTimeout(()=>{toast.classList.add("leaving");setTimeout(()=>{toast.hidden=true;achievementShowing=false;showAchievement();},350);},3200);
}
const THEMES=["light","dark","neon","black","vip"];
function updateThemeChoice(){
 const id=$("theme-select").value,item=THEME_SHOP.find(t=>t.id===id),owned=wallet.profile.themes.includes(id),btn=$("theme-buy-btn");
 btn.hidden=!item||owned;btn.disabled=Boolean(item)&&wallet.balance<item.price;
 if(item&&!owned){btn.textContent=btn.disabled?`Не хватает $${format(item.price-wallet.balance)}`:`Купить за $${format(item.price)}`;$("theme-status").textContent=`${item.title} ещё не куплена.`;}
 else $("theme-status").textContent=id===document.documentElement.dataset.theme?"Тема активна":"Тема доступна";
}
function setTheme(theme){
 const chosen=THEMES.includes(theme)&&wallet.profile.themes.includes(theme)?theme:"light";
 document.documentElement.dataset.theme=chosen;$("theme-select").value=chosen;
 document.querySelector('meta[name="theme-color"]').content=({light:"#183b34",dark:"#0e1519",neon:"#080719",black:"#000000",vip:"#120b1a"})[chosen];
 try{localStorage.setItem("kubomania.theme",chosen);}catch{}
 updateThemeChoice();
}
let theme="light";try{theme=localStorage.getItem("kubomania.theme")||(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");}catch{}
setTheme(theme);
$("theme-select").addEventListener("change",event=>{if(wallet.profile.themes.includes(event.target.value))setTheme(event.target.value);else updateThemeChoice();});
$("theme-buy-btn").addEventListener("click",()=>buyItem("theme",$("theme-select").value));

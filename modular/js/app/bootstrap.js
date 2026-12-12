"use strict";
$("stop-btn").addEventListener("click",()=>stopGame(true));
$("roll-btn").addEventListener("click",roll);
$("total-turns").addEventListener("change",()=>{if(game.phase==="ready") resetGame();});
$("rules-btn").addEventListener("click",()=>$("rules-dialog").showModal());
$("close-rules-btn").addEventListener("click",()=>$("rules-dialog").close());
$("restart-btn").addEventListener("click",()=>{showPage("game");if(["ready","finished","stopped"].includes(game.phase)) resetGame(); else $("reset-dialog").showModal();});
$("cancel-reset-btn").addEventListener("click",()=>$("reset-dialog").close());
$("confirm-reset-btn").addEventListener("click",()=>{$("reset-dialog").close();stopGame(true);});
$("play-again-btn").addEventListener("click",replay);
$("result-replay-btn").addEventListener("click",replay);
$("result-withdraw").addEventListener("click",withdraw);
$("series-withdraw").addEventListener("click",withdraw);
$("series-replay").addEventListener("click",replay);
$("result-btn").addEventListener("click",()=>showResult(false));
$("result-close-x").addEventListener("click",()=>$("result-dialog").close());
$("close-result-btn").addEventListener("click",()=>{$("result-dialog").close();showPage("achievements");$("results-section").scrollIntoView({behavior:reducedMotion.matches?"instant":"smooth",block:"start"});});
$("result-dialog").addEventListener("close",()=>{document.body.append($("achievement-toast"));if(game.phase==="finished")resultDismissed=true;stopFireworks();resultAnimator.stop();$("result-dialog").classList.remove("celebrating");});
function openSettings(){if($("pause-dialog").open)$("pause-dialog").close();$("settings-dialog").showModal();$("language-select").focus({preventScroll:true});}
$("settings-btn").addEventListener("click",openSettings);
$("pause-settings").addEventListener("click",openSettings);
$("settings-close").addEventListener("click",()=>$("settings-dialog").close());
$("pause-resume").addEventListener("click",()=>$("pause-dialog").close());
$("pause-save").addEventListener("click",()=>{if(wallet.series.phase==="playing"&&game.phase!=="rolling"&&!comboBusy)saveGameState();else wallet.save();saveGuess();$("pause-message").textContent=tr("Игра сохранена.");});
$("language-select").value=prefs.language;
$("language-select").addEventListener("change",event=>{prefs.language=event.target.value;savePrefs();applyLanguage();});
document.addEventListener("keydown",event=>{
 if(event.key!=="Escape")return;
 if(!$("intro-splash").hidden){event.preventDefault();closeIntro(true);return;}
 if(!$("starter-gift").hidden)return;
 if($("settings-dialog").open){event.preventDefault();$("settings-dialog").close();return;}
 if($("pause-dialog").open){event.preventDefault();$("pause-dialog").close();return;}
 if(document.querySelector("dialog[open]"))return;
 event.preventDefault();$("pause-message").textContent="";$("pause-dialog").showModal();
});
function emitChestTreasure(chest,opened=false){
 if(reducedMotion.matches)return;
 const rect=chest.getBoundingClientRect(),x=rect.left+rect.width/2,y=rect.top+rect.height*.44;
 const sparkCount=opened?32:7;
 for(let i=0;i<sparkCount;i++){
  const spark=document.createElement("span"),angle=i*2*Math.PI/sparkCount+(Math.random()-.5)*.24,reach=(opened?85:24)+Math.random()*(opened?225:38);
  spark.className=opened?"gift-spark":"gift-hit-spark";spark.setAttribute("aria-hidden","true");spark.style.left=x+"px";spark.style.top=y+"px";spark.style.setProperty("--dx",Math.cos(angle)*reach+"px");spark.style.setProperty("--dy",Math.sin(angle)*reach-35+"px");spark.style.animationDelay=(opened?i%5*35:0)+"ms";document.body.append(spark);setTimeout(()=>spark.remove(),opened?2100:750);
 }
 if(!opened)return;
 for(let i=0;i<18;i++){
  const coin=document.createElement("span"),dx=(i-8.5)*13+(Math.random()-.5)*35;
  coin.className="treasure-coin";coin.textContent="$";coin.setAttribute("aria-hidden","true");coin.style.left=x-17+"px";coin.style.top=y+"px";coin.style.setProperty("--dx",dx*1.35+"px");coin.style.setProperty("--fall",Math.max(180,window.innerHeight-y+45)+"px");coin.style.animationDelay=220+i*27+"ms";document.body.append(coin);setTimeout(()=>coin.remove(),2500);
 }
}
let giftTaps=0;
$("gift-chest").addEventListener("click",()=>{
 if(wallet.starterClaimed)return;
 
 giftTaps++;const chest=$("gift-chest"),remaining=5-giftTaps;
 chest.classList.remove("tap");void chest.offsetWidth;chest.classList.add("tap");
 emitChestTreasure(chest,remaining===0);
 $("gift-progress").style.width=giftTaps*20+"%";
 if(remaining){$("gift-hint").textContent=`Ещё ${remaining} ${remaining===1?"нажатие":remaining<5?"нажатия":"нажатий"} — и сундук раскроется!`;chest.setAttribute("aria-label",tr("Открой кубический сундук")+" · "+remaining);return;}
 if(!wallet.claimStarter())return;
 chest.disabled=true;chest.classList.add("open");$("gift-hint").textContent="Сундук открыт! $5 000 летят в общий баланс.";
 const burst=document.createElement("span");burst.className="gift-open-burst";burst.setAttribute("aria-hidden","true");$("starter-gift").append(burst);setTimeout(()=>burst.remove(),2200);
 const from=chest.getBoundingClientRect();
 setTimeout(()=>{
  $("starter-gift").classList.add("claimed");document.body.classList.add("gift-opening");
  setTimeout(()=>animateBalanceGain(STARTER_GIFT,from,12),reducedMotion.matches?0:420);
  setTimeout(()=>{updateWallet(true);updateControls();$("gift-hint").textContent="$5 000 получены! Можно начинать первую партию.";$("starter-gift").hidden=true;document.querySelector("main").inert=false;$("roll-btn").focus({preventScroll:true});setTimeout(()=>document.body.classList.remove("gift-opening"),900);},reducedMotion.matches?0:1350);
 },reducedMotion.matches?0:2050);
});
let introTimer=null;
function closeIntro(focusGame=false){
 const splash=$("intro-splash");if(splash.hidden||splash.classList.contains("out"))return;
 clearTimeout(introTimer);splash.classList.add("out");document.querySelector("main").inert=!wallet.starterClaimed;
 if(!wallet.starterClaimed){const chest=$("gift-chest");chest.classList.add("entering");setTimeout(()=>chest.classList.remove("entering"),1300);}
 setTimeout(()=>{splash.hidden=true;splash.classList.remove("out");},240);
 if(focusGame)$(wallet.starterClaimed?"roll-btn":"gift-chest").focus({preventScroll:true});
}
function startIntro(){
 if(reducedMotion.matches){document.querySelector("main").inert=!wallet.starterClaimed;if(!wallet.starterClaimed)$("gift-chest").focus({preventScroll:true});return;}
 $("intro-splash").hidden=false;document.querySelector("main").inert=true;
 $("intro-splash").focus({preventScroll:true});introTimer=setTimeout(()=>closeIntro(true),2300);
}
document.addEventListener("keydown",event=>{
 if(event.code!=="Space" || document.body.dataset.view!=="game" || event.repeat || event.altKey || event.ctrlKey || event.metaKey || document.querySelector("dialog[open]") || event.target.closest("input,select,textarea,button,[contenteditable]")) return;
 if(["ready","resolved"].includes(game.phase)) {event.preventDefault();roll();}
});
const GUESS_KEY="lucky-cubes.guess.v1",GUESS_FEE=500,GUESS_PRIZES={3:1400,5:2600};
const GUESS_KEYS=["subtitle","balance","mode","start","ready","choose","won","lost","withdraw","rounds","wins","need","pending","three","five","withdrawn"];
const GUESS_COPY={
 ru:["Найди спрятанное число и забери приз.","Общий баланс","Сколько чисел?","Начать · $500","Выбери режим и начни попытку.","Выбери число","Верно! Приз: {prize}.","Не угадал. Было число {number}.","Вывести приз","попыток","побед","Не хватает $500 для попытки.","Приз ждёт вывода.","3 числа","5 чисел","Приз выведен в общий баланс."],
 en:["Find the hidden number and claim the prize.","Total balance","How many numbers?","Start · $500","Choose a mode and start.","Choose a number","Correct! Prize: {prize}.","Not quite. The number was {number}.","Withdraw prize","attempts","wins","You need $500 to play.","The prize awaits withdrawal.","3 numbers","5 numbers","Prize added to your balance."],
 zh:["找出隐藏的数字并领取奖励。","总余额","几个数字？","开始 · $500","选择模式并开始。","选择数字","答对了！奖励：{prize}。","没猜中，正确数字是 {number}。","提取奖励","次尝试","次获胜","需要 $500 才能开始。","奖励等待提取。","3 个数字","5 个数字","奖励已加入余额。"],
 tt:["Яшерен санны тап һәм бүләкне ал.","Гомуми баланс","Ничә сан?","Башларга · $500","Режимны сайлап башла.","Санны сайла","Дөрес! Бүләк: {prize}.","Тапмадың. Сан {number} иде.","Бүләкне чыгарырга","омтылыш","җиңү","Уйнау өчен $500 кирәк.","Бүләк чыгаруны көтә.","3 сан","5 сан","Бүләк баланска күчте."],
 pl:["Odgadnij ukrytą liczbę i odbierz nagrodę.","Saldo ogólne","Ile liczb?","Start · $500","Wybierz tryb i zacznij.","Wybierz liczbę","Dobrze! Nagroda: {prize}.","Niestety. To była liczba {number}.","Wypłać nagrodę","prób","wygranych","Potrzebujesz $500 na próbę.","Nagroda czeka na wypłatę.","3 liczby","5 liczb","Nagroda trafiła na saldo."],
 es:["Encuentra el número oculto y cobra el premio.","Saldo total","¿Cuántos números?","Empezar · $500","Elige un modo y empieza.","Elige un número","¡Correcto! Premio: {prize}.","No acertaste. Era el {number}.","Cobrar premio","intentos","victorias","Necesitas $500 para jugar.","El premio espera a ser cobrado.","3 números","5 números","Premio añadido al saldo."],
 fr:["Trouve le nombre caché et récupère le prix.","Solde total","Combien de nombres ?","Commencer · $500","Choisis un mode et commence.","Choisis un nombre","Bravo ! Prix : {prize}.","Raté. C'était le {number}.","Récupérer le prix","essais","victoires","Il faut $500 pour jouer.","Le prix attend d'être récupéré.","3 nombres","5 nombres","Prix ajouté au solde."],
 de:["Finde die versteckte Zahl und hol dir den Gewinn.","Gesamtguthaben","Wie viele Zahlen?","Starten · $500","Wähle einen Modus und starte.","Wähle eine Zahl","Richtig! Gewinn: {prize}.","Leider falsch. Es war {number}.","Gewinn auszahlen","Versuche","Siege","Du brauchst $500 zum Spielen.","Der Gewinn wartet auf die Auszahlung.","3 Zahlen","5 Zahlen","Gewinn zum Guthaben hinzugefügt."],
 it:["Trova il numero nascosto e ritira il premio.","Saldo totale","Quanti numeri?","Inizia · $500","Scegli una modalità e inizia.","Scegli un numero","Esatto! Premio: {prize}.","Non hai indovinato. Era {number}.","Ritira il premio","tentativi","vittorie","Servono $500 per giocare.","Il premio attende il ritiro.","3 numeri","5 numeri","Premio aggiunto al saldo."],
 pt:["Encontre o número escondido e receba o prêmio.","Saldo total","Quantos números?","Começar · $500","Escolha um modo e comece.","Escolha um número","Acertou! Prêmio: {prize}.","Não acertou. Era {number}.","Retirar prêmio","tentativas","vitórias","Você precisa de $500 para jogar.","O prêmio aguarda retirada.","3 números","5 números","Prêmio adicionado ao saldo."],
 tr:["Gizli sayıyı bul ve ödülü al.","Toplam bakiye","Kaç sayı?","Başla · $500","Mod seç ve başla.","Bir sayı seç","Doğru! Ödül: {prize}.","Bilemedin. Sayı {number} idi.","Ödülü çek","deneme","galibiyet","Oynamak için $500 gerekiyor.","Ödül çekilmeyi bekliyor.","3 sayı","5 sayı","Ödül bakiyene eklendi."],
 ja:["隠れた数字を当てて賞金を受け取ろう。","合計残高","数字はいくつ？","開始 · $500","モードを選んで開始。","数字を選ぶ","正解！賞金：{prize}。","残念。正解は {number} でした。","賞金を受け取る","挑戦","勝利","プレイには $500 必要です。","賞金を受け取れます。","3 つの数字","5 つの数字","賞金を残高に追加しました。"],
 ko:["숨겨진 숫자를 맞히고 상금을 받으세요.","전체 잔액","숫자 개수","시작 · $500","모드를 선택하고 시작하세요.","숫자 선택","정답! 상금: {prize}.","틀렸어요. 정답은 {number}입니다.","상금 받기","시도","승리","플레이하려면 $500가 필요해요.","상금을 받을 수 있어요.","3개 숫자","5개 숫자","상금이 잔액에 추가됐어요."],
 ar:["اعثر على الرقم المخفي واحصل على الجائزة.","الرصيد الكلي","كم عدد الأرقام؟","ابدأ · $500","اختر الوضع وابدأ.","اختر رقمًا","صحيح! الجائزة: {prize}.","لم تصب. الرقم كان {number}.","اسحب الجائزة","محاولات","انتصارات","تحتاج إلى $500 للعب.","الجائزة بانتظار السحب.","3 أرقام","5 أرقام","أضيفت الجائزة إلى رصيدك."],
 hi:["छिपी संख्या पहचानो और इनाम पाओ।","कुल बैलेंस","कितनी संख्याएँ?","शुरू · $500","मोड चुनकर शुरू करो।","संख्या चुनो","सही! इनाम: {prize}।","गलत। संख्या {number} थी।","इनाम निकालो","प्रयास","जीत","खेलने के लिए $500 चाहिए।","इनाम निकालना बाकी है।","3 संख्याएँ","5 संख्याएँ","इनाम बैलेंस में जुड़ गया।"]
};
function guessText(key,vars={}){
 const i=GUESS_KEYS.indexOf(key),line=(GUESS_COPY[prefs.language]||GUESS_COPY.en)[i]||GUESS_COPY.en[i];
 return line.replace(/\{(\w+)\}/g,(_,name)=>vars[name]??"");
}
function loadGuess(){
 const fresh={mode:3,phase:"ready",secret:null,selected:null,roundId:"",rounds:0,wins:0};
 try{
  const value=JSON.parse(resultStorage?.getItem(GUESS_KEY)||"null");if(!value||![3,5].includes(value.mode)||!["ready","choosing","won","lost"].includes(value.phase))return fresh;
  if(!Number.isSafeInteger(value.rounds)||value.rounds<0||!Number.isSafeInteger(value.wins)||value.wins<0||value.wins>value.rounds)return fresh;
  if(value.phase!=="ready"&&(!Number.isInteger(value.secret)||value.secret<1||value.secret>value.mode||typeof value.roundId!=="string"||!value.roundId))return fresh;
  return {...fresh,mode:value.mode,phase:value.phase,secret:value.phase==="ready"?null:value.secret,selected:Number.isInteger(value.selected)?value.selected:null,roundId:value.roundId||"",rounds:value.rounds,wins:value.wins};
 }catch{return fresh;}
}
let guessState=loadGuess(),guessNotice="";
function saveGuess(){try{resultStorage?.setItem(GUESS_KEY,JSON.stringify(guessState));}catch{}}
function renderGuess(){
 const q=guessState,mode=q.mode,prize="$"+format(GUESS_PRIZES[mode]),active=q.phase==="choosing",pending=q.phase==="won";
 $("guess-title").textContent=GUESS_TITLES[prefs.language]||"Угадай число";
 $("guess-eyebrow").textContent=prefs.language==="ru"?"НОВАЯ ИГРА":"NEW GAME";
 $("guess-subtitle").textContent=guessText("subtitle");$("guess-balance-label").textContent=guessText("balance");$("guess-balance").textContent="$"+format(wallet.balance);
 $("guess-mode-label").textContent=guessText("mode");$("guess-mode").value=String(mode);$("guess-mode").disabled=active||pending;
 $("guess-mode").options[0].textContent=guessText("three")+" · $500 → $"+format(GUESS_PRIZES[3]);$("guess-mode").options[1].textContent=guessText("five")+" · $500 → $"+format(GUESS_PRIZES[5]);
 $("guess-start").textContent=guessText("start");$("guess-start").hidden=active||pending;$("guess-start").disabled=wallet.balance<GUESS_FEE;
 $("guess-info").textContent=active?guessText("choose"):pending?guessText("pending"):guessText("ready");
 $("guess-cube").textContent=q.phase==="won"||q.phase==="lost"?String(q.secret):"?";$("guess-cube").classList.toggle("revealed",q.phase==="won"||q.phase==="lost");
 $("guess-choices").setAttribute("aria-label",guessText("choose"));$("guess-choices").replaceChildren();
 if(q.phase!=="ready")for(let n=1;n<=mode;n++){
  const button=document.createElement("button");button.type="button";button.textContent=String(n);button.disabled=!active;
  if(!active&&n===q.secret)button.classList.add("correct");else if(!active&&n===q.selected)button.classList.add("wrong");
  button.addEventListener("click",()=>chooseGuess(n));$("guess-choices").append(button);
 }
 $("guess-result").textContent=q.phase==="won"?guessText("won",{prize}):q.phase==="lost"?guessText("lost",{number:q.secret}):guessNotice;
 $("guess-withdraw").hidden=!pending;$("guess-withdraw").textContent=guessText("withdraw")+" "+prize;
 $("guess-rounds").textContent=String(q.rounds);$("guess-wins").textContent=String(q.wins);$("guess-rounds-label").textContent=guessText("rounds");$("guess-wins-label").textContent=guessText("wins");
}
function startGuess(){
 if(["choosing","won"].includes(guessState.phase))return;
 if(!wallet.spend(GUESS_FEE)){$("guess-result").textContent=guessText("need");return;}
 guessNotice="";guessState.mode=Number($("guess-mode").value)===5?5:3;
 guessState.phase="choosing";guessState.secret=1+Math.floor(Math.random()*guessState.mode);guessState.selected=null;
 guessState.roundId=Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);guessState.rounds++;
 saveGuess();updateWallet(false);renderGuess();$("guess-choices").querySelector("button")?.focus({preventScroll:true});
}
function celebrateGuess(){
 if(reducedMotion.matches)return;
 $("guess-board").querySelector(".guess-victory")?.remove();
 const burst=document.createElement("div");burst.className="guess-victory";burst.setAttribute("aria-hidden","true");
 for(let i=0;i<24;i++){
  const spark=document.createElement("i"),angle=i*Math.PI*2/24,speed=110+(i%4)*19;
  spark.style.setProperty("--gx",Math.cos(angle)*speed+"px");spark.style.setProperty("--gy",Math.sin(angle)*speed+"px");spark.style.setProperty("--gd",i%5*60+"ms");spark.style.setProperty("--gc",["#ffe797","#9af6d5","#fca8cb","#b9d1ff"][i%4]);burst.append(spark);
 }
 $("guess-board").append(burst);$("guess-cube").classList.remove("victory");void $("guess-cube").offsetWidth;$("guess-cube").classList.add("victory");
 setTimeout(()=>{burst.remove();$("guess-cube").classList.remove("victory");},2900);
}
function chooseGuess(number){
 if(guessState.phase!=="choosing"||!Number.isInteger(number)||number<1||number>guessState.mode)return;
 guessState.selected=number;guessState.phase=number===guessState.secret?"won":"lost";
 if(guessState.phase==="won")guessState.wins++;
 saveGuess();renderGuess();if(guessState.phase==="won")celebrateGuess();$(guessState.phase==="won"?"guess-withdraw":"guess-start").focus({preventScroll:true});
}
function withdrawGuess(){
 if(guessState.phase!=="won")return;
 const awarded=wallet.claimGuess(GUESS_PRIZES[guessState.mode],guessState.roundId);
 if(!awarded&&!wallet.guessClaims.includes(guessState.roundId))return;
 guessState.phase="ready";guessState.secret=null;guessState.selected=null;guessState.roundId="";saveGuess();
 guessNotice=guessText("withdrawn");updateWallet(true);renderGuess();
 const balance=$("guess-balance");balance.classList.remove("wallet-pulse");void balance.offsetWidth;if(!reducedMotion.matches)balance.classList.add("wallet-pulse");
 $("guess-start").focus({preventScroll:true});
}
$("guess-start").addEventListener("click",startGuess);
$("guess-withdraw").addEventListener("click",withdrawGuess);
$("guess-mode").addEventListener("change",event=>{
 if(["choosing","won"].includes(guessState.phase))return;
 guessState.mode=Number(event.target.value)===5?5:3;guessState.phase="ready";guessState.secret=null;guessState.selected=null;guessNotice="";saveGuess();renderGuess();
});
const savedGame=wallet.activeGame;
resetGame(false,!savedGame);
if(savedGame)restoreSavedGame(savedGame);
$("starter-gift").hidden=wallet.starterClaimed;
$("name-input").value=wallet.profile.nickname==="Игрок"?"":wallet.profile.nickname;
renderProfile();applyLanguage();startIntro();
const visitUnlocks=achievementBook.initialUnlocks.filter(a=>a.kind==="visits"||a.kind==="streak");
if(visitUnlocks.length){achievementQueue.push(...visitUnlocks);setTimeout(showAchievement,reducedMotion.matches?0:4750);}

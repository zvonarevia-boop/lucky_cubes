"use strict";
function renderTable() {
 $("combo-table").replaceChildren();
 const canChoose = game.phase === "choosing";
 const allowed = new Set(canChoose ? game.options.map(c=>c.id) : []);
 const rolled = new Set(canChoose ? availableCombos(game.dice).map(c=>c.id) : []);
 const sections=[
  {label:"Обычные комбо",kind:"ordinary",items:COMBOS.filter(c=>!PREMIUM_PRICES.has(c.id))},
  {label:"Редкие · ещё в магазине",kind:"premium-locked",items:COMBOS.filter(c=>PREMIUM_PRICES.has(c.id)&&!game.unlockedCombos.has(c.id))},
  {label:"Редкие · уже куплены",kind:"premium-owned",items:COMBOS.filter(c=>PREMIUM_PRICES.has(c.id)&&game.unlockedCombos.has(c.id))}
 ];
 sections.forEach(section=>{
  const heading=document.createElement("tr");heading.className="combo-group-heading "+section.kind;
  const headingCell=document.createElement("th");headingCell.colSpan=3;headingCell.textContent=section.label;
  const count=document.createElement("span");count.className="group-count";count.textContent=String(section.items.length);headingCell.append(count);heading.append(headingCell);$("combo-table").append(heading);
  if(!section.items.length){const empty=document.createElement("tr"),cell=document.createElement("td");empty.className="combo-group-empty";cell.colSpan=3;cell.textContent="Открой редкое комбо в магазине — оно появится здесь.";empty.append(cell);$("combo-table").append(empty);return;}
  const ordered=[...section.items].sort((a,b)=>Number(allowed.has(b.id))-Number(allowed.has(a.id)) || Number(rolled.has(b.id))-Number(rolled.has(a.id)) || (allowed.has(a.id)?b.score-a.score:0) || a.id-b.id);
  ordered.forEach(combo => {
  const available = canChoose && game.options.some(option => option.id === combo.id);
  const locked = canChoose && rolled.has(combo.id) && PREMIUM_PRICES.has(combo.id) && !game.unlockedCombos.has(combo.id);
  const chosen = selectedId === combo.id;
  const row = document.createElement("tr"); row.className="combo-row "+section.kind+(available?" available":"")+(locked?" locked":"")+(chosen?" chosen":""); row.dataset.combo=combo.id;
  const idCell = document.createElement("td"), number = document.createElement("span"); number.className="combo-id"; number.textContent=combo.id; idCell.append(number);
  const button = document.createElement("button"); button.type="button"; button.className="combo-pick"; button.disabled=!(available||locked); button.setAttribute("aria-label",locked?`Комбо ${combo.id}: ${combo.title} закрыто, открыть в магазине за ${PREMIUM_PRICES.get(combo.id)}`:`Забрать комбо ${combo.id}: ${combo.title}, ${combo.score} очков`);
  const titleCell = document.createElement("td"), title = document.createElement("span"), pattern=document.createElement("span"); title.className="combo-title"; title.textContent=combo.title;
  if(combo.super) {const badge=document.createElement("span"); badge.className="super-mark"; badge.textContent="СУПЕР"; title.append(badge);}
  if(PREMIUM_PRICES.has(combo.id)&&!game.unlockedCombos.has(combo.id)){const badge=document.createElement("span");badge.className="lock-mark";badge.textContent=`🔒 $${format(PREMIUM_PRICES.get(combo.id))}`;title.append(badge);}
  pattern.className="combo-pattern"; pattern.textContent=combo.pattern; button.append(title,pattern);titleCell.append(button);
  const scoreCell=document.createElement("td"); scoreCell.textContent="+"+format(combo.score);
  row.append(idCell,titleCell,scoreCell); row.addEventListener("click",()=>{if(available)takeCombo(combo.id);else if(locked){showPage("shop");$("shop-combos").scrollIntoView({behavior:reducedMotion.matches?"instant":"smooth",block:"center"});$("shop-message").textContent=`Открой «${combo.title}» в магазине, затем забери его в этом ходу.`;}}); $("combo-table").append(row);
  });
 });
 $("combo-count").textContent=canChoose ? `Доступно: ${game.options.length}` : `${COMBOS.length} комбинаций`;
 $("combo-count").classList.toggle("active",canChoose);
 $("combo-hint").textContent=canChoose ? "В каждой зоне выпавшие комбо подняты наверх. Замок ведёт в магазин." : "Обычные доступны сразу. Редкие открываются в магазине и переходят в купленные.";
}
function updateStats() {
 const scoreDone=scoreAnimator.to(game.score,{animate:!reducedMotion.matches && game.phase!=="ready"});
 $("turn").textContent=game.turn; $("turn-total").textContent=game.total;
 $("history-count").textContent=`${game.history.length} из ${game.total} ходов`;
 $("turn-label").textContent=["finished","stopped"].includes(game.phase) ? "Партия завершена" : game.turn===game.total ? "Последний шанс!" : game.turn===1 && game.phase==="ready" ? "Всё только начинается" : `Завершено: ${game.history.length}`;
 $("total-turns").disabled=game.phase!=="ready"||carryReady||wallet.series.bank>0;
 $("best-label").textContent=`За партию в ${game.total} ходов`;
 return scoreDone;
}
function updateControls() {
 const choosing=game.phase==="choosing", finished=["finished","stopped"].includes(game.phase), rolling=game.phase==="rolling";
 $("choice-form").hidden=!choosing; $("roll-btn").hidden=choosing||finished; $("roll-btn").disabled=rolling || (game.phase==="ready" && !carryReady && (wallet.balance<ENTRY_FEES[game.total]||wallet.series.bank>0));
 $("stop-btn").disabled=!["rolling","choosing","resolved"].includes(game.phase);
 $("finished-actions").hidden=!finished; $("input-error").hidden=!choosing||!$("input-error").textContent;
 $("roll-text").textContent=rolling ? "Кубики в полёте…" : game.phase==="resolved" ? "Следующий ход" : carryReady?"Продолжить серию":wallet.series.bank>0?"Сначала выбери: вывести или рискнуть":wallet.balance<ENTRY_FEES[game.total]?"Недостаточно денег":`Начать за $${format(ENTRY_FEES[game.total])}`;
 $("phase-label").textContent=({ready:"В ожидании удачи",rolling:"Кубики в полёте",choosing:"Выбери комбо",resolved:"Ход завершён",finished:"Партия завершена",stopped:"Партия остановлена"})[game.phase];
 $("choice-help").textContent=choosing ? "Нажми на комбо в таблице или введи номер и Enter" : finished ? "Каждая новая партия — новый шанс на рекорд" : rolling ? "Шесть кубиков — тысячи возможностей" : "Пробел — бросить кубики";
 $("save-note").textContent=wallet.persistent?"✦ Партия сохраняется автоматически в этом браузере.":"Автосохранение недоступно: хранилище браузера отключено.";
 renderAbilities();
}
function renderAbilities(){
 const ready=game.phase==="choosing"&&!comboBusy;
 $("ability-count").textContent=`${Object.values(wallet.profile.abilities).reduce((sum,n)=>sum+n,0)} зарядов`;
 $("ability-inventory").replaceChildren(...ABILITIES.map(item=>{
  const card=document.createElement("div"),title=document.createElement("strong"),button=document.createElement("button"),count=wallet.profile.abilities[item.id]||0;
  card.className="ability-chip"+(armedAbilities.has(item.id)||abilityMode===item.id?" armed":"");title.textContent=`${item.title} · ${count}`;
  button.type="button";button.className="plain-btn";button.disabled=!ready||!count;
  button.textContent=armedAbilities.has(item.id)?"Отменить":abilityMode===item.id?"Выбрано":"Применить";
  button.addEventListener("click",()=>activateAbility(item.id));card.append(title,button);return card;
 }));
 $("ability-target").hidden=!abilityMode;$("ability-face-wrap").hidden=abilityMode!=="replace";
 if(abilityMode){const dieSelect=$("ability-die"),current=dieSelect.value;dieSelect.replaceChildren(...game.dice.map((v,i)=>{const option=document.createElement("option");option.value=String(i);option.textContent=`${i+1} · ${v}`;return option;}));dieSelect.value=current&&Number(current)<6?current:"0";}
}
function armedBonus(){return (armedAbilities.has("bonus")?1000:0)+(armedAbilities.has("small-bonus")?100:0);}
function activateAbility(id){
 if(game.phase!=="choosing"||comboBusy||!(wallet.profile.abilities[id]>0))return;
 if(id==="double"||id==="bonus"||id==="small-bonus"){
  if(armedAbilities.has(id))armedAbilities.delete(id);else armedAbilities.add(id);
  $("ability-message").textContent=armedAbilities.has(id)?`${ABILITIES.find(a=>a.id===id).title} сработает при выборе комбо.`:"Способность снята — заряд сохранён.";
  const selected=game.options.find(c=>c.id===selectedId);
  if(selected)$("claim-btn").textContent=`Забрать +${format(selected.score*(armedAbilities.has("double")?2:1)+armedBonus())}`;
  renderAbilities();return;
 }
 if(id==="extra-roll"){
  applyAbilityDice(randomDice(),"Все кубики переброшены.",id);return;
 }
 if(id==="gentle-reroll"){
  const next=[...game.dice],index=Math.floor(Math.random()*6),other=[1,2,3,4,5,6].filter(v=>v!==next[index]);next[index]=other[Math.floor(Math.random()*other.length)];
  applyAbilityDice(next,`Искра удачи перебросила кубик ${index+1}.`,id);return;
 }
 abilityMode=abilityMode===id?null:id;$("ability-message").textContent=abilityMode?"Выбери кубик и нажми «Применить».":"Выбор способности отменён.";renderAbilities();if(abilityMode)$("ability-die").focus({preventScroll:true});
}
$("ability-confirm").addEventListener("click",()=>{
 if(!abilityMode||game.phase!=="choosing"||comboBusy)return;
 const index=Number($("ability-die").value),face=Number($("ability-face").value);
 if(!Number.isInteger(index)||index<0||index>=6||abilityMode==="replace"&&(!Number.isInteger(face)||face<1||face>6))return;
 const next=[...game.dice],mode=abilityMode;
 if(mode==="reroll-one"){const other=[1,2,3,4,5,6].filter(v=>v!==next[index]);next[index]=other[Math.floor(Math.random()*other.length)];}
 else next[index]=face;
 abilityMode=null;applyAbilityDice(next,mode==="replace"?"Число на кубике изменено.":"Кубик переброшен.",mode);
});
$("ability-cancel").addEventListener("click",()=>{abilityMode=null;renderAbilities();});
function applyAbilityDice(values,message,id){
 if(!wallet.profile.abilities[id]||game.phase!=="choosing")return;
 saveGameState(values);if(!wallet.useAbility(id))return;
 comboBusy=true;renderAbilities();$("dice-tray").setAttribute("aria-busy","true");
 const token=++generation;
 animateDice(values).then(()=>{
  if(token!==generation)return;
  activeAnimations.forEach(a=>a.cancel());activeAnimations=[];paintDice(values);$("dice-tray").setAttribute("aria-busy","false");$("dice-tray").setAttribute("aria-label","Результат броска: "+values.join(", "));
  game.changeDice(values);saveGameState();selectedId=null;clearHighlight();comboBusy=false;
  if(game.phase==="choosing"){setStatus(message,`Доступно комбо: ${game.options.length}. Выбери одно из них.`,"success","✦");renderTable();updateControls();}
  else onResolved();
 });
}
function renderHistory() {
 $("history-empty").hidden=game.history.length>0; $("history-list").hidden=!game.history.length; $("history-list").replaceChildren(); $("history-list").start=game.history.length;
 [...game.history].reverse().forEach(entry => {
  const li=document.createElement("li"), number=document.createElement("span"), detail=document.createElement("div"), title=document.createElement("strong"), dice=document.createElement("small"), points=document.createElement("span");
  number.className="history-num"; number.textContent=String(entry.turn).padStart(2,"0"); detail.className="history-detail"; title.textContent=entry.combo?entry.combo.title:"Фейл — пропуск хода"; dice.textContent=entry.dice.join(" · "); dice.setAttribute("aria-label","Кубики: "+entry.dice.join(", ")); detail.append(title,dice); points.className="history-score"+(entry.combo?"":" fail"); points.textContent="+"+format(entry.points); li.append(number,detail,points); $("history-list").append(li);
 });
}
function showResult(celebrate=false) {
 if(!["finished","stopped"].includes(game.phase))return;
 $("result-combos").textContent=game.history.filter(e=>e.combo).length; $("result-fails").textContent=game.history.filter(e=>!e.combo).length;
 $("result-title").textContent=wallet.series.lost?"Банк серии сгорел":game.phase==="stopped"?"Партия остановлена":newRecord?"Вот это результат!":game.score>0?"Хорошая партия!":"Удача ещё улыбнётся!"; $("new-record").hidden=!newRecord;
 $("result-saved").textContent=archive.persistent?"Партия сохранена в истории результатов.":"Результат добавлен в историю этой сессии.";
 updateSeries();if(!$("result-dialog").open) {$("result-dialog").showModal();startFireworks();}$("result-dialog").append($("achievement-toast"));
 if(celebrate && !finishCelebrated && !wallet.series.lost){
  finishCelebrated=true;$("result-dialog").classList.add("celebrating");
  resultAnimator.to(0,{animate:false});resultAnimator.to(game.score,{animate:!reducedMotion.matches,duration:1400});
 } else resultAnimator.to(game.score,{animate:false});
}
function onResolved() {
 saveGameState();
 const last=game.history.at(-1);
 if(last.combo) {
  selectedId=last.combo.id; highlight(last.combo.indices);
  setStatus(`+${format(last.points)} очков. Отличный выбор!`,`${last.combo.title} — очки в банке серии, до вывода.` ,"success","✓");
  pulseScore(last.points);
  celebratePoints(last.points);
  $("arena-caption").textContent="Подсвеченные кубики принесли тебе очки";
 } else {
  setStatus("Разнобой. Фейл!","Все шесть чисел разные: пропуск хода, +0 очков.","fail","×"); $("arena-caption").textContent="Нет ни одной пары — удача ждёт в следующем броске";
  
 }
 const scoreDone=updateStats(); renderHistory(); renderTable(); updateControls();
 if(game.phase==="finished") {
  
  settleSeries();saveBest();saveCompletedGame();const token=generation;
  scoreDone.then(()=>{if(token===generation && game.phase==="finished" && !resultDismissed)showResult(true);});
 }
}
function randomDice() {
 const dice=Array.from({length:6},()=>Math.floor(Math.random()*6)+1);
 // У 5% бросков один кубик мягко подталкивается к уже встречающемуся числу.
 if(Math.random()<.05){
  const counts=Array.from({length:7},(_,face)=>dice.filter(v=>v===face).length),best=Math.max(...counts.slice(1));
  const faces=[1,2,3,4,5,6].filter(face=>counts[face]===best),face=faces[Math.floor(Math.random()*faces.length)];
  const other=dice.map((v,i)=>v===face?-1:i).filter(i=>i>=0);
  if(other.length){
   const index=other[Math.floor(Math.random()*other.length)],usable=d=>availableCombos(d).filter(c=>!PREMIUM_PRICES.has(c.id)||game.unlockedCombos.has(c.id)),current=Math.max(0,...usable(dice).map(c=>c.score));
   const nudged=[...dice];nudged[index]=face;
   if(Math.max(0,...usable(nudged).map(c=>c.score))>=current)dice[index]=face;
  }
 }
 return dice;
}
let activeSuperCinematic=null;
function clearSuperCinematic(){
 if(!activeSuperCinematic)return;
 const {animation,exitAnimation,layer,resolve}=activeSuperCinematic;activeSuperCinematic=null;
 animation.cancel();if(exitAnimation)exitAnimation.cancel();layer.remove();resolve();
}
function revealSuperCombo(combo,row,points){
 // Сцена начинается только после успешного выбора суперкомбо.
 if(!combo.super||!row||reducedMotion.matches||typeof row.animate!=="function")return Promise.resolve();
 clearSuperCinematic();
 const layer=document.createElement("div"),aura=document.createElement("div"),rays=document.createElement("div");
 layer.className="super-cinematic";layer.setAttribute("aria-hidden","true");aura.className="super-aura";rays.className="super-rays";layer.append(aura,rays);
 for(let i=0;i<2;i++){const ring=document.createElement("div");ring.className="super-ring"+(i?" second":"");layer.append(ring);}
 for(let i=0;i<28;i++){
  const spark=document.createElement("i");spark.className="super-spark";
  spark.style.setProperty("--angle",i*360/28+"deg");spark.style.setProperty("--reach",Math.min(window.innerWidth*.36,300)+"px");spark.style.animationDelay=i%4*60+"ms";layer.append(spark);
 }
 const flight=document.createElement("div"),eyebrow=document.createElement("small"),title=document.createElement("span"),score=document.createElement("b"),skipHint=document.createElement("div");
 flight.className="rare-flight";eyebrow.textContent="✦ СУПЕР КОМБО ✦";title.textContent=combo.title;score.textContent=`+${format(points)} очков`;
 flight.append(eyebrow,title,score);flight.style.left="50%";flight.style.top="50%";skipHint.className="super-skip";skipHint.textContent=tr("Нажми, чтобы пропустить");layer.append(flight,skipHint);document.body.append(layer);
 const animation=flight.animate([
  {offset:0,opacity:0,filter:"blur(12px) brightness(1.6)",transform:"translate(-50%,-50%) scale(.7) rotate(-24deg)"},
  {offset:.2,opacity:1,filter:"blur(0) brightness(1.3)",transform:"translate(-50%,-50%) scale(1.08) rotate(5deg)"},
  {offset:.38,opacity:1,filter:"blur(0) brightness(1)",transform:"translate(-50%,-50%) scale(1) rotate(-3deg)"},
  {offset:.7,opacity:1,filter:"blur(0) brightness(1.12)",transform:"translate(-50%,-50%) scale(1.03) rotate(2deg)"},
  {offset:1,opacity:0,filter:"blur(8px) brightness(1.5)",transform:"translate(-50%,-50%) scale(1.13) rotate(14deg)"}
 ],{duration:3800,easing:"cubic-bezier(.2,.75,.22,1)"});
 const finished=new Promise(resolve=>{activeSuperCinematic={animation,layer,exitAnimation:null,resolve};});
 const endEarly=()=>{
  const scene=activeSuperCinematic;if(!scene||scene.animation!==animation||scene.exitAnimation)return;
  animation.pause();scene.exitAnimation=layer.animate([{opacity:1},{opacity:0}],{duration:360,easing:"cubic-bezier(.2,.7,.25,1)",fill:"forwards"});
  scene.exitAnimation.finished.then(()=>{if(activeSuperCinematic===scene)clearSuperCinematic();},()=>{});
 };
 layer.addEventListener("pointerdown",endEarly);layer.addEventListener("click",endEarly);
 animation.finished.then(()=>{if(activeSuperCinematic?.animation===animation)clearSuperCinematic();},()=>{});
 return finished;
}
function roll() {
 if(comboBusy || document.querySelector("dialog[open]") || !["ready","resolved"].includes(game.phase))return;
 if(game.phase==="ready"){
  const fee=ENTRY_FEES[game.total];
  if(!wallet.begin(game.total,carryReady)){setStatus("Недостаточно денег",`Нужно $${format(fee)}, на балансе $${format(wallet.balance)}. Выбери более короткую партию, если хватает средств.`,"fail","×");updateWallet();updateControls();return;}
  game.entryFee=carryReady?0:fee;carryReady=false;updateWallet(false);updateSeries();
 }
 if(!game.beginRoll())return;
 
 selectedId=null; clearHighlight();diceWrappers.forEach(w=>w.classList.remove("combo-hit")); $("combo-input").value=""; $("input-error").textContent=""; $("combo-input").removeAttribute("aria-invalid"); $("score-pop").hidden=true; $("claim-btn").textContent="Забрать очки";
 setStatus("Лови момент…","Сейчас узнаем, что приготовили кубики."); $("arena-caption").textContent="Смешиваем удачу и немного случайности";
 updateStats(); renderTable(); updateControls(); $("dice-tray").setAttribute("aria-busy","true");
 const token=++generation, result=randomDice(),openingRoll=game.turn===1&&game.history.length===0;
 saveGameState(result);
 const finish=()=>{
  if(token!==generation) return;
  paintDice(result); activeAnimations.forEach(animation=>animation.cancel()); activeAnimations=[];
  $("dice-tray").setAttribute("aria-busy","false"); $("dice-tray").setAttribute("aria-label","Результат броска: "+result.join(", "));
  game.finishRoll(result);
  
  saveGameState();
  if(game.phase==="choosing") {
   setStatus("Комбо есть. Выбор за тобой!",`Доступно: ${game.options.length}. Нажми комбо в таблице, чтобы забрать очки.` ,"success","✓");
   $("arena-caption").textContent="Нажми на комбо — очки сразу твои"; renderTable(); updateControls(); $("combo-scroll").scrollTop=0;
   if(window.matchMedia("(pointer:fine)").matches && !document.querySelector("dialog[open]")) $("combo-table").querySelector(".combo-pick:not(:disabled)")?.focus({preventScroll:true});
  } else onResolved();
 };
 animateDice(result,openingRoll).then(finish);
}
function selectCombo(id,fromInput=false) {
 if(game.phase!=="choosing") return;
 const combo=game.options.find(option=>option.id===id);
 selectedId=combo?combo.id:null;
 if(!fromInput) $("combo-input").value=String(id);
 $("input-error").textContent=""; $("input-error").hidden=true; $("combo-input").removeAttribute("aria-invalid");
 if(combo) {highlight(combo.indices); $("claim-btn").textContent=`Забрать +${format(combo.score*(armedAbilities.has("double")?2:1)+armedBonus())}`; $("arena-caption").textContent=`${combo.title}: ${combo.pattern}`;}
 else {clearHighlight(); $("claim-btn").textContent="Забрать очки"; $("arena-caption").textContent="Выбери доступное комбо из таблицы";}
 renderTable();
 if(!fromInput) $("claim-btn").focus({preventScroll:true});
}
function takeCombo(id) {
 const picked=game.options.find(option=>option.id===id);
 const multiplier=armedAbilities.has("double")?2:1,bonus=armedBonus();
 if(comboBusy || !picked || !game.claim(id,{multiplier,bonus}))return false;
 
 if(multiplier===2)wallet.useAbility("double");if(armedAbilities.has("bonus"))wallet.useAbility("bonus");if(armedAbilities.has("small-bonus"))wallet.useAbility("small-bonus");armedAbilities.clear();abilityMode=null;
 comboBusy=true;$("stop-btn").disabled=true;
 wallet.activeGame=makeGameSnapshot();wallet.earn(game.history.at(-1).points);if(game.phase==="finished")wallet.activeGame=null;wallet.save();updateSeries();unlockAchievements(game.score,false);
 const token=generation;
 renderAbilities();
 $("input-error").textContent="";$("combo-input").removeAttribute("aria-invalid");
 const finish=()=>{if(token!==generation)return;comboBusy=false;onResolved();if(game.phase!=="finished")$("roll-btn").focus({preventScroll:true});};
 const row=$("combo-table").querySelector(`[data-combo="${id}"]`);
 const cinematic=revealSuperCombo(picked,row,game.history.at(-1).points);
 let rowDone=Promise.resolve();
 if(row&&!reducedMotion.matches&&typeof row.animate==="function"){
  row.classList.add("claiming");
  picked.indices.forEach(i=>diceWrappers[i].classList.add("combo-hit"));
  setTimeout(()=>{diceWrappers.forEach(w=>w.classList.remove("combo-hit"));},660);
  const animation=row.animate([{transform:"translateY(0) scale(1)",filter:"brightness(1)"},{offset:.3,transform:"translateY(-12px) scale(1.025)",filter:"brightness(1.12)"},{offset:.65,transform:"translateY(3px) scale(.99)",filter:"brightness(1.05)"},{transform:"translateY(0) scale(1)",filter:"brightness(1)"}],{duration:620,easing:"cubic-bezier(.2,.8,.25,1)"});
  rowDone=animation.finished.catch(()=>{});
 }
 Promise.all([rowDone,cinematic]).then(finish);
 return true;
}
$("choice-form").addEventListener("submit",event=>{
 event.preventDefault(); if(game.phase!=="choosing") return;
 const raw=$("combo-input").value.trim(), id=Number(raw);
 if(!raw || !Number.isInteger(id) || id<1 || id>COMBOS.length || !takeCombo(id)) {
  $("input-error").textContent=!raw ? "Введи номер комбо или нажми на него в таблице." : !Number.isInteger(id)||id<1||id>COMBOS.length ? `Нужен целый номер от 1 до ${COMBOS.length}.` : "Это комбо не выпало. Выбери подсвеченное в таблице.";
  $("input-error").hidden=false; $("combo-input").setAttribute("aria-invalid","true"); $("combo-input").focus({preventScroll:true}); return;
 }
});
$("combo-input").addEventListener("input",()=>selectCombo(Number($("combo-input").value),true));
function resetGame(carry=false,forgetSaved=true) {
 carry=carry===true;
 if(wallet.series.bank>0&&!carry&&["finished","stopped"].includes(game.phase)){showResult(false);return;}
 carryReady=carry;achievementGameCounted=false;comboBusy=false;abilityMode=null;armedAbilities.clear();
 if(carry)$("total-turns").value=String(wallet.series.total);
 generation++;clearSuperCinematic(); activeAnimations.forEach(animation=>animation.cancel()); activeAnimations=[];
 scoreAnimator.to(0,{animate:false});resultAnimator.to(0,{animate:false});clearScoreEffects();stopFireworks();
 document.querySelectorAll("dialog[open]").forEach(dialog=>dialog.close());
 game.reset(Number($("total-turns").value));game.entryFee=0; selectedId=null; newRecord=false;resultSaved=false;finishCelebrated=false;resultDismissed=false;
 if(forgetSaved){wallet.activeGame=null;wallet.save();}
 $("result-dialog").classList.remove("celebrating");
 clearHighlight(); paintDice([3,5,2,6,1,4]);applyDiceSkin(); diceLabels.forEach((label,i)=>label.textContent="КУБИК "+(i+1));
 $("combo-input").max=COMBOS.length; $("combo-input").placeholder=`1–${COMBOS.length}`; $("combo-scroll").scrollTop=0;
 $("dice-tray").setAttribute("aria-busy","false"); $("dice-tray").setAttribute("aria-label","Перед первым броском кубики показывают пример"); $("arena-caption").textContent="Каждый бросок — новая возможность";
 $("combo-input").value=""; $("combo-input").removeAttribute("aria-invalid"); $("input-error").textContent=""; $("score-pop").hidden=true; $("claim-btn").textContent="Забрать очки";
 setStatus("Ну что, испытаем удачу?","Брось все шесть кубиков и найди своё комбо."); readBest(); updateWallet(false);updateSeries();renderAchievements();updateStats(); renderTable(); renderHistory(); renderResults(); updateControls();
}
function restoreSavedGame(snapshot){
 if(!snapshot||wallet.series.phase!=="playing")return;
 $("total-turns").value=String(snapshot.total);game.reset(snapshot.total);
 game.turn=snapshot.turn;game.score=snapshot.score;game.history=snapshot.history;game.dice=snapshot.dice;game.phase=snapshot.phase;game.entryFee=snapshot.entryFee;
 if(game.phase==="rolling")game.finishRoll(snapshot.pendingDice);
 else if(game.phase==="choosing"){
  game.options=availableCombos(game.dice).filter(c=>!PREMIUM_PRICES.has(c.id)||game.unlockedCombos.has(c.id));
  if(snapshot.pendingDice)game.changeDice(snapshot.pendingDice);
  else if(!game.options.length)game.record(null);
 }
 saveGameState();readBest();paintDice(game.dice);applyDiceSkin();
 if(game.phase==="choosing")setStatus("Партия восстановлена",`Ход ${game.turn}: выбери комбо из ${game.options.length} доступных.`,"success","✦");
 else setStatus("Партия восстановлена",`Ход ${game.turn} завершён. Брось кубики для следующего хода.`,"success","✦");
 $("arena-caption").textContent="Твой прогресс сохранён в этом браузере";
 updateWallet(false);updateSeries();updateStats();renderTable();renderHistory();updateControls();
 if(game.phase==="finished")onResolved();
}

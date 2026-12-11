"use strict";
function stopGame(show=true){
 if(!["rolling","choosing","resolved"].includes(game.phase))return;
 generation++;clearSuperCinematic();activeAnimations.forEach(animation=>animation.cancel());activeAnimations=[];
 game.phase="stopped";game.options=[];newRecord=false;clearHighlight();
 wallet.activeGame=null;wallet.save();
 $("dice-tray").setAttribute("aria-busy","false");
 if(game.dice.length)paintDice(game.dice);
 setStatus("Партия остановлена",`На балансе $${format(wallet.balance)}. Взнос за вход не возвращается.`);
 settleSeries();updateStats();renderTable();updateControls();saveCompletedGame();
 if(show)showResult(false);
}

const tilts = [-8,5,-4,7,-6,5];
const diceElements = [];
const diceMotion = [], diceShadows = [], diceLabels = [], diceWrappers = [];
const pipPositions = {1:[5],2:[1,9],3:[1,5,9],4:[1,3,7,9],5:[1,3,5,7,9],6:[1,3,4,6,7,9]};
// Противоположные грани настоящего кубика в сумме дают 7.
const faceAngles = {1:[0,0],2:[-90,0],3:[0,-90],4:[0,90],5:[90,0],6:[0,180]};
function cubeTransform(value,tilt,spinX=0,spinY=0,spinZ=0) {
 const [x,y] = faceAngles[value];
 return `rotateX(-14deg) rotateY(18deg) rotateZ(${tilt+spinZ}deg) rotateX(${x+spinX}deg) rotateY(${y+spinY}deg)`;
}
for (let i=0;i<6;i++) {
 const wrapper = document.createElement("div"); wrapper.className = "die-wrap";
 const stage = document.createElement("div"); stage.className = "die-stage";
 const motion = document.createElement("div"); motion.className = "die-motion";
 const shadow = document.createElement("div"); shadow.className = "die-shadow"; shadow.setAttribute("aria-hidden","true");
 const die = document.createElement("div"); die.className = "die"; die.setAttribute("role","img");
 for(let face=1;face<=6;face++) {
  const side=document.createElement("div"); side.className="die-face"; side.dataset.value=face; side.setAttribute("aria-hidden","true");
  for(let p=1;p<=9;p++) {const pip=document.createElement("span");pip.className="pip"+(pipPositions[face].includes(p)?" visible":"");side.append(pip);}
  die.append(side);
 }
 const label = document.createElement("div"); label.className = "die-caption"; label.textContent = "КУБИК "+(i+1); label.setAttribute("aria-hidden","true");
 motion.append(die); stage.append(shadow,motion); wrapper.append(stage,label); $("dice-tray").append(wrapper);
 diceElements.push(die); diceMotion.push(motion); diceShadows.push(shadow); diceLabels.push(label); diceWrappers.push(wrapper);
}
function sizeDice() {diceElements.forEach((die,i)=>die.style.setProperty("--half",diceMotion[i].clientWidth/2+"px"));}
function applyDiceSkin(){
 const skin=DICE_SKINS.find(item=>item.id===wallet.profile.skin);
 $("dice-tray").dataset.skin=skin?.id||"classic";
 diceElements.forEach(die=>{die.dataset.skin=skin?.id||"classic";if(skin){die.style.setProperty("--skin-top",skin.top);die.style.setProperty("--skin-side",skin.side);die.style.setProperty("--skin-pip",skin.pip);}});
}
if(typeof ResizeObserver!=="undefined") {const observer=new ResizeObserver(sizeDice);diceMotion.forEach(el=>observer.observe(el));}
window.addEventListener("resize",sizeDice);
function paintDice(values) {
 sizeDice();
 diceElements.forEach((die,i) => {die.dataset.value=values[i]; die.style.transform=cubeTransform(values[i],tilts[i]); die.setAttribute("aria-label",`Кубик ${i+1}: ${values[i]}`);diceLabels[i].textContent=`${i+1} · Выпало ${values[i]}`;});
}
function clearHighlight() {diceElements.forEach((die,i) => {die.classList.remove("selected");diceWrappers[i].classList.remove("dimmed");});}
function highlight(indices) {diceElements.forEach((die,i) => {die.classList.toggle("selected",indices.includes(i)); diceWrappers[i].classList.toggle("dimmed",!indices.includes(i));});}
const SKIN_EFFECT_GLYPHS={amber:["✧","✨","✦"],ocean:["💦","🌊","🫧","🐟"],rose:["🌸","❀","💮"],forest:["🌲","🍃","🦊","🐿️","🌳"],frost:["❄️","🧊","✧"],ruby:["🔥","✹","♦"],violet:["🔮","✧","◇"],obsidian:["⬛","◼","◆"],galaxy:["🌟","✶","⭐"],royal:["👑","✦","⚜"]};
const SKIN_THEME_ICONS={amber:"✦ ✧ ✦",ocean:"🌊 💦 🌊",rose:"🌹 🌸 🌹",forest:"🌲 🦊 🌳",frost:"❄️ 🧊 ❄️",ruby:"🔥 ♦ 🔥",violet:"🔮 ✧ 🔮",obsidian:"⬛ ◆ ⬛",galaxy:"🌟 ✶ 🌟",royal:"👑 ⚜ 👑"};
function emitSkinEffects(stage,skin,duration,delay=0){
 const glyphs=SKIN_EFFECT_GLYPHS[skin],decorations=[];if(!glyphs)return decorations;
 const aura=document.createElement("span"),flash=document.createElement("span"),scene=document.createElement("span");
 aura.className="skin-aura";flash.className="skin-flash";scene.className="skin-theme";scene.textContent=SKIN_THEME_ICONS[skin];
 for(const effect of [aura,flash,scene])effect.setAttribute("aria-hidden","true");
 aura.style.setProperty("--fx-delay",delay+"ms");flash.style.setProperty("--fx-delay",delay+duration*.65+"ms");scene.style.setProperty("--fx-delay",delay+duration*.18+"ms");stage.append(aura,flash,scene);decorations.push(aura,flash,scene);
 for(let n=0;n<8;n++){
  const effect=document.createElement("span");effect.className="roll-fx";effect.textContent=glyphs[n%glyphs.length];effect.setAttribute("aria-hidden","true");
  effect.style.setProperty("--fx-delay",delay+duration*(.14+n*.085)+"ms");effect.style.setProperty("--fx-x",(n-3.5)*25+"px");effect.style.setProperty("--fx-y",(n%2?94:-92)+"px");
  effect.style.setProperty("--fx-scale",(.8+n%3*.25).toString());stage.append(effect);decorations.push(effect);
 }
 if(skin==="obsidian")for(let n=0;n<5;n++){
  const cube=document.createElement("span");cube.className="skin-mini-cube";cube.setAttribute("aria-hidden","true");
  cube.style.setProperty("--fx-delay",delay+duration*(.28+n*.14)+"ms");cube.style.setProperty("--fx-x",(n-1.5)*47+"px");cube.style.setProperty("--fx-y",(n%2?70:-65)+"px");stage.append(cube);decorations.push(cube);
 }
 return decorations;
}
function animateDice(values,opening=false) {
 if(reducedMotion.matches || typeof diceElements[0].animate!=="function") return Promise.resolve();
 sizeDice();const skin=wallet.profile.skin,decorations=[],rollGeneration=generation;
 diceElements.forEach((die,i)=>{
  const duration=(opening?2700:1510)+Math.random()*110, delay=i*(opening?72:38), lift=32+Math.random()*18, drift=(Math.random()-.5)*12;
  const spinX=360*(opening?1:2+Math.floor(Math.random()*2)), spinY=360*(opening?1:2+Math.floor(Math.random()*2)), spinZ=360*(Math.random()<.5?1:-1);
  const options={duration,delay,fill:"both",easing:opening?"cubic-bezier(.32,.08,.28,1)":"cubic-bezier(.36,.03,.22,1)"};
  const rotation=[{offset:0,transform:die.style.transform},...[.22,.50,.66,.80,.92,1].map((offset,j)=>{
   const fraction=[.34,.73,.90,.97,1.003,1][j];
   return {offset,transform:cubeTransform(values[i],tilts[i],spinX*fraction,spinY*fraction,spinZ*fraction)};
  })];
  const regularFlight=[
   {offset:0,transform:"translate3d(0,0,0)",easing:"cubic-bezier(.15,.55,.45,1)"},
   {offset:.22,transform:`translate3d(${-drift}px,${-lift}px,0)`,easing:"cubic-bezier(.55,0,.85,.5)"},
   {offset:.50,transform:`translate3d(${drift*.5}px,0,0)`,easing:"ease-out"},
   {offset:.66,transform:`translate3d(${drift}px,${-lift*.32}px,0)`,easing:"ease-in"},
   {offset:.80,transform:`translate3d(${drift*.6}px,0,0)`,easing:"ease-out"},
   {offset:.87,transform:`translate3d(${drift*.3}px,${-lift*.08}px,0)`,easing:"ease-in"},
   {offset:.94,transform:"translate3d(0,0,0)"},
   {offset:1,transform:"translate3d(0,0,0)"}
  ];
  const drop=Math.min(window.innerHeight*.7,620);
  const flight=opening?[
   {offset:0,transform:`translate3d(${(i-2.5)*7}px,${-drop-i*12}px,0) scale(.84)`,easing:"cubic-bezier(.36,.03,.65,.55)"},
   {offset:.42,transform:`translate3d(${drift*.55}px,${-lift*1.6}px,0) scale(.96)`,easing:"cubic-bezier(.3,.5,.52,1)"},
   {offset:.72,transform:"translate3d(0,2px,0) scale(1)",easing:"cubic-bezier(.23,.72,.4,1)"},
   {offset:.86,transform:`translate3d(0,${-lift*.09}px,0) scale(1.008)`,easing:"ease-in-out"},
   {offset:.95,transform:"translate3d(0,1px,0) scale(.998)",easing:"ease-out"},
   {offset:1,transform:"translate3d(0,0,0) scale(1)"}
  ]:regularFlight;
  const shadows=opening?[
   {offset:0,opacity:0,filter:"blur(9px)",transform:"scale(1.5)"},
   {offset:.42,opacity:.08,filter:"blur(7px)",transform:"scale(1.3)"},
   {offset:.72,opacity:.29,filter:"blur(2px)",transform:"scale(.96)"},
   {offset:.86,opacity:.22,filter:"blur(4px)",transform:"scale(1.05)"},
   {offset:1,opacity:.27,filter:"blur(3px)",transform:"scale(1)"}
  ]:[
   {offset:0,opacity:opening?0:.27,filter:"blur(3px)",transform:"scale(1)"},
   {offset:.22,opacity:.10,filter:"blur(8px)",transform:"scale(1.35)"},
   {offset:.50,opacity:.32,filter:"blur(2px)",transform:"scale(.94)"},
   {offset:.66,opacity:.18,filter:"blur(5px)",transform:"scale(1.15)"},
   {offset:.80,opacity:.30,filter:"blur(2px)",transform:"scale(.98)"},
   {offset:.87,opacity:.23,filter:"blur(4px)",transform:"scale(1.05)"},
   {offset:1,opacity:.27,filter:"blur(3px)",transform:"scale(1)"}
  ];
  activeAnimations.push(die.animate(rotation,options),diceMotion[i].animate(flight,options),diceShadows[i].animate(shadows,options));
  decorations.push(...emitSkinEffects(diceWrappers[i].querySelector(".die-stage"),skin,duration,delay));
  if(opening)setTimeout(()=>{
   if(rollGeneration!==generation)return;
   const dust=document.createElement("span");dust.className="landing-dust";dust.setAttribute("aria-hidden","true");diceWrappers[i].querySelector(".die-stage").append(dust);setTimeout(()=>dust.remove(),700);
  },delay+duration*.72);
 });
 return Promise.all(activeAnimations.map(animation=>animation.finished.catch(()=>{}))).finally(()=>{if(rollGeneration!==generation)decorations.forEach(effect=>effect.remove());else setTimeout(()=>decorations.forEach(effect=>effect.remove()),900);});
}
function playScoreEffect(element,frames,options,cleanup=()=>{}) {
 if(typeof element.animate!=="function"){cleanup();return;}
 const animation=element.animate(frames,options), effect={animation,cleanup};scoreEffects.add(effect);
 const finish=()=>{scoreEffects.delete(effect);cleanup();};
 animation.finished.then(finish,finish);
}
function clearScoreEffects() {scoreEffects.forEach(effect=>{effect.animation.cancel();effect.cleanup();});scoreEffects.clear();}
function celebratePoints(points,anchor="series-anchor") {
 const label=document.createElement("span");label.className="wallet-gain";label.textContent="+$"+format(points);label.setAttribute("aria-hidden","true");$(anchor).append(label);
 if(reducedMotion.matches){setTimeout(()=>label.remove(),1000);return;}
 playScoreEffect(label,[{opacity:0,transform:"translate(-50%,0) scale(.8)"},{offset:.2,opacity:1,transform:"translate(-50%,-16px) scale(1.05)"},{offset:.65,opacity:1,transform:"translate(-50%,-43px) scale(1)"},{opacity:0,transform:"translate(-50%,-70px) scale(.95)"}],{duration:1400,easing:"ease-out"},()=>label.remove());
}
function pulseScore(points){
 const pop=$("score-pop");pop.textContent="+"+format(points);pop.hidden=false;pop.classList.remove("is-scoring");
 if(!reducedMotion.matches){void pop.offsetWidth;pop.classList.add("is-scoring");}
 const token=generation;setTimeout(()=>{if(token===generation){pop.hidden=true;pop.classList.remove("is-scoring");}},reducedMotion.matches?950:1200);
}

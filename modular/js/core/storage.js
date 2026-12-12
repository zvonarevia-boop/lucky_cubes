"use strict";
const RESULTS_KEY = "kubomania.results.v2";
const RESULTS_LIMIT = 50;
function validResult(value) {
 if(!value || typeof value!=="object" || typeof value.id!=="string" || !value.id || value.id.length>100) return null;
 const {total,score,combos,fails,finishedAt}=value;
 if(![5,10,15].includes(total) || !Number.isSafeInteger(score) || score<0 || score>total*16000) return null;
 if(!Number.isInteger(combos) || !Number.isInteger(fails) || combos<0 || fails<0 || (value.stopped===true?combos+fails>total:combos+fails!==total) || score<combos*95 || score>combos*16000) return null;
 if(typeof finishedAt!=="string" || !Number.isFinite(Date.parse(finishedAt))) return null;
 return {id:value.id,finishedAt:new Date(finishedAt).toISOString(),total,score,combos,fails,record:value.record===true,stopped:value.stopped===true,entryFee:Number.isSafeInteger(value.entryFee)&&value.entryFee>=0?value.entryFee:0};
}
function completedResult(game,id,finishedAt=new Date().toISOString(),record=false) {
 if(!["finished","stopped"].includes(game.phase) || (game.phase==="finished" && game.history.length!==game.total)) throw new Error("Сохраняются только завершённые партии.");
 const combos=game.history.filter(turn=>turn.combo).length;
 return validResult({id,finishedAt,total:game.total,score:game.score,combos,fails:game.history.length-combos,record,stopped:game.phase==="stopped",entryFee:game.entryFee||0});
}
class ResultsArchive {
 constructor(storage) {this.storage=storage;this.persistent=Boolean(storage);this.entries=this.normalize(this.read());}
 normalize(values) {
  if(!Array.isArray(values)) return [];
  const unique=new Map();
  values.forEach(value=>{const entry=validResult(value);if(entry && !unique.has(entry.id))unique.set(entry.id,entry);});
  return [...unique.values()].sort((a,b)=>b.finishedAt.localeCompare(a.finishedAt)).slice(0,RESULTS_LIMIT);
 }
 read() {
  if(!this.storage) return [];
  try {const raw=this.storage.getItem(RESULTS_KEY);return raw?JSON.parse(raw):[];}
  catch {this.persistent=false;return [];}
 }
 add(value) {
  const entry=validResult(value);if(!entry)throw new Error("Некорректный результат партии.");
  this.entries=this.normalize([entry,...this.entries,...this.normalize(this.read())]);
  try {if(!this.storage)throw new Error("Хранилище недоступно");this.storage.setItem(RESULTS_KEY,JSON.stringify(this.entries));this.persistent=true;}
  catch {this.persistent=false;}
  return entry;
 }
}
const ENTRY_FEES={5:3500,10:7000,15:10000};
const STARTER_GIFT=5000;
const validDice=dice=>Array.isArray(dice)&&dice.length===6&&dice.every(v=>Number.isInteger(v)&&v>=1&&v<=6);
function validGameSnapshot(s,series){
 if(!s||series.phase!=="playing"||![5,10,15].includes(s.total)||s.total!==series.total||!["rolling","choosing","resolved"].includes(s.phase)||!Array.isArray(s.history)||s.history.length>=s.total)return null;
 if(!Number.isInteger(s.turn)||s.turn!==s.history.length+(s.phase==="resolved"?0:1)||!Number.isSafeInteger(s.score)||s.score<0||s.score>30000*s.total)return null;
 if(![0,ENTRY_FEES[s.total]].includes(s.entryFee)||!Array.isArray(s.dice)||!(s.dice.length===0||validDice(s.dice))||((s.phase==="choosing"||s.phase==="resolved")&&!validDice(s.dice)))return null;
 if(s.pendingDice!==null&&s.pendingDice!==undefined&&!validDice(s.pendingDice))return null;
 if(s.phase==="rolling"&&!validDice(s.pendingDice))return null;
 let sum=0;const history=[];
 for(let i=0;i<s.history.length;i++){
  const h=s.history[i];if(!h||h.turn!==i+1||!validDice(h.dice)||!Number.isSafeInteger(h.points)||h.points<0||h.points>30000)return null;
  const base=h.combo&&COMBOS.find(c=>c.id===h.combo.id);
  if((h.combo&&!base)||(!h.combo&&h.points!==0)||(base&&h.points<95))return null;
  sum+=h.points;history.push({turn:h.turn,dice:[...h.dice],combo:base?{...base,indices:Array.isArray(h.combo.indices)?h.combo.indices.filter(n=>Number.isInteger(n)&&n>=0&&n<6):[]}:null,points:h.points});
 }
 if(sum!==s.score||sum!==series.roundScore)return null;
 return {total:s.total,turn:s.turn,score:s.score,phase:s.phase,dice:[...s.dice],history,entryFee:s.entryFee,pendingDice:s.pendingDice?[...s.pendingDice]:null};
}
class GameWallet {
 constructor(storage){
  this.storage=storage;this.key="kubomania.wallet.v1";this.balance=0;this.starterClaimed=false;this.activeGame=null;this.guessClaims=[];this.persistent=Boolean(storage);
  this.series={phase:"idle",bank:0,previous:null,roundScore:0,total:5,lost:false,rounds:0};
  this.profile={nickname:"Игрок",badge:"dice",badges:["dice"],combos:[],themes:["light","dark"],frame:"basic",frames:["basic"],skin:"classic",skins:["classic"],abilities:{}};
  try {const raw=storage?.getItem(this.key);if(raw!==null && raw!==undefined){const value=JSON.parse(raw);this.balance=Number.isSafeInteger(value.balance)&&value.balance>=0?value.balance:0;this.starterClaimed=value.starterClaimed!==false;
   const q=value.series;if(q&&["idle","playing","settled"].includes(q.phase)&&[5,10,15].includes(q.total)&&Number.isSafeInteger(q.bank)&&q.bank>=0&&Number.isSafeInteger(q.roundScore)&&q.roundScore>=0&&(q.previous===null||Number.isSafeInteger(q.previous)&&q.previous>=0))this.series={...this.series,...q};
   const p=value.profile;if(p&&typeof p==="object"){
    const badges=Array.isArray(p.badges)?["dice",...p.badges.filter(id=>BADGES.some(b=>b.id===id))]:["dice"];
    this.profile.badges=[...new Set(badges)];
    this.profile.combos=Array.isArray(p.combos)?[...new Set(p.combos.filter(id=>PREMIUM_PRICES.has(id)))]:[];
    this.profile.themes=["light","dark",...new Set((Array.isArray(p.themes)?p.themes:[]).filter(id=>THEME_SHOP.some(item=>item.id===id)))];
    this.profile.frames=["basic",...new Set((Array.isArray(p.frames)?p.frames:[]).filter(id=>id!=="basic"&&FRAMES.some(frame=>frame.id===id)))];
    if(this.profile.frames.includes(p.frame))this.profile.frame=p.frame;
    this.profile.skins=["classic",...new Set((Array.isArray(p.skins)?p.skins:[]).filter(id=>DICE_SKINS.some(s=>s.id===id)))];
    if(this.profile.skins.includes(p.skin))this.profile.skin=p.skin;
    if(p.abilities&&typeof p.abilities==="object")for(const item of ABILITIES){const count=p.abilities[item.id];if(Number.isSafeInteger(count)&&count>0&&count<=100)this.profile.abilities[item.id]=count;}
    if(typeof p.nickname==="string"&&p.nickname.trim())this.profile.nickname=p.nickname.trim().slice(0,20);
    if(this.profile.badges.includes(p.badge))this.profile.badge=p.badge;
   }
   this.activeGame=validGameSnapshot(value.activeGame,this.series);
   this.guessClaims=Array.isArray(value.guessClaims)?value.guessClaims.filter(id=>typeof id==="string"&&id.length<80).slice(-50):[];
  }}catch{this.persistent=false;}
  // Старые партии без снимка завершаются по прежнему правилу; новые восстанавливаются.
  if(this.series.phase==="playing"&&!this.activeGame)this.settle();
  this.save();
 }
 save(){try{if(!this.storage)throw Error();this.storage.setItem(this.key,JSON.stringify({balance:this.balance,starterClaimed:this.starterClaimed,rulesVersion:3,series:this.series,profile:this.profile,activeGame:this.activeGame,guessClaims:this.guessClaims}));this.persistent=true;}catch{this.persistent=false;}}
 claimStarter(){if(this.starterClaimed)return false;this.starterClaimed=true;this.balance+=STARTER_GIFT;this.save();return true;}
 setNickname(name){if(typeof name!=="string"||!name.trim())return false;this.profile.nickname=name.trim().slice(0,20);this.save();return true;}
 equipBadge(id){if(!this.profile.badges.includes(id))return false;this.profile.badge=id;this.save();return true;}
 equipFrame(id){if(!this.profile.frames.includes(id))return false;this.profile.frame=id;this.save();return true;}
 equipSkin(id){if(!this.profile.skins.includes(id))return false;this.profile.skin=id;this.save();return true;}
 useAbility(id){if(!ABILITIES.some(a=>a.id===id)||!this.profile.abilities[id])return false;this.profile.abilities[id]--;this.save();return true;}
 buy(kind,id){
  const item=kind==="badge"?BADGES.find(b=>b.id===id):kind==="combo"?PREMIUM_COMBOS.find(c=>c.id===id):kind==="theme"?THEME_SHOP.find(t=>t.id===id):kind==="frame"?FRAMES.find(frame=>frame.id===id&&frame.price>0):kind==="skin"?DICE_SKINS.find(s=>s.id===id):kind==="ability"?ABILITIES.find(a=>a.id===id):null;
  if(!item||this.balance<item.price)return false;
  const owned=kind==="badge"?this.profile.badges:kind==="combo"?this.profile.combos:kind==="theme"?this.profile.themes:kind==="frame"?this.profile.frames:kind==="skin"?this.profile.skins:null;
  if(owned?.includes(id))return false;
  this.balance-=item.price;if(owned)owned.push(id);
  if(kind==="badge")this.profile.badge=id;
  if(kind==="frame")this.profile.frame=id;
  if(kind==="skin")this.profile.skin=id;
  if(kind==="ability")this.profile.abilities[id]=(this.profile.abilities[id]||0)+1;
  this.save();return true;
 }
 spend(amount){if(!Number.isSafeInteger(amount)||amount<0||this.balance<amount)return false;this.balance-=amount;this.save();return true;}
 claimGuess(amount,id){if(!Number.isSafeInteger(amount)||amount<=0||typeof id!=="string"||!id||this.guessClaims.includes(id)||!Number.isSafeInteger(this.balance+amount))return false;this.balance+=amount;this.guessClaims.push(id);this.guessClaims=this.guessClaims.slice(-50);this.save();return true;}
 begin(total,carry=false){
  if(![5,10,15].includes(total)||this.series.phase==="playing")return false;
  if(carry){if(this.series.phase!=="settled"||this.series.bank<=0||this.series.lost||total!==this.series.total)return false;this.series.phase="playing";this.series.roundScore=0;}
  else {if(this.series.bank>0||this.balance<ENTRY_FEES[total])return false;this.balance-=ENTRY_FEES[total];this.series={phase:"playing",bank:0,previous:null,roundScore:0,total,lost:false,rounds:0};}
  this.save();return true;
 }
 earn(points){if(this.series.phase!=="playing"||!Number.isSafeInteger(points)||points<0)return false;this.series.roundScore+=points;this.save();return true;}
 settle(){
  if(this.series.phase!=="playing")return false;
  const q=this.series;q.lost=q.previous!==null && q.roundScore<q.previous;
  q.bank=q.lost?0:q.bank+q.roundScore;q.previous=q.roundScore;q.phase="settled";q.rounds++;this.save();return true;
 }
 cashout(){if(this.series.phase!=="settled"||this.series.bank<=0)return 0;const amount=this.series.bank;this.balance+=amount;this.series.bank=0;this.series.phase="idle";this.series.previous=null;this.save();return amount;}
}

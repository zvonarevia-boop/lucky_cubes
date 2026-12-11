"use strict";
function availableCombos(dice) {
 if (!Array.isArray(dice) || dice.length !== 6 || dice.some(v => !Number.isInteger(v) || v < 1 || v > 6)) throw new Error("Нужно ровно шесть кубиков со значениями от 1 до 6.");
 const groups = Array.from({length:7}, () => []);
 dice.forEach((value,index) => groups[value].push(index));
 return COMBOS.flatMap(combo => {
  let indices = [];
  if (combo.kind === "pairs" && groups.filter(g => g.length === 2).length === 3) indices = [0,1,2,3,4,5];
  else if (combo.kind === "two-triples" && groups.filter(g => g.length === 3).length === 2) indices = [0,1,2,3,4,5];
  else if (combo.kind === "full-house" || combo.kind === "four-pair") {
   const needed = combo.kind === "full-house" ? 3 : 4;
   for(let face=1;face<=6;face++) {
    if(groups[face].length < needed) continue;
    const pair = groups.find((g,other) => other !== face && g.length >= 2);
    if(pair) {indices = [...groups[face].slice(0,needed),...pair.slice(0,2)]; break;}
   }
  }
  else if (combo.face && groups[combo.face].length >= combo.count) indices = groups[combo.face].slice(0,combo.count);
  else if (!combo.face && combo.count) {const group = groups.find(g => g.length >= combo.count); if (group) indices = group.slice(0,combo.count);}
  return indices.length ? [{...combo,indices}] : [];
 });
}
class DiceGame {
 constructor(total = 10) {this.unlockedCombos=new Set();this.reset(total);}
 reset(total = this.total) {
  if (![5,10,15].includes(total)) throw new Error("Выбери 5, 10 или 15 ходов.");
  this.total = total; this.turn = 1; this.score = 0; this.dice = []; this.options = []; this.history = []; this.phase = "ready";
 }
 beginRoll() {
  if (!["ready","resolved"].includes(this.phase)) return false;
  if (this.phase === "resolved") this.turn++;
  this.phase = "rolling"; this.options = []; return true;
 }
 finishRoll(dice) {
  if (this.phase !== "rolling") return false;
  const options = availableCombos(dice).filter(combo=>!PREMIUM_PRICES.has(combo.id)||this.unlockedCombos.has(combo.id));
  this.dice = [...dice]; this.options = options;
  if (options.length) {this.phase = "choosing"; return true;}
  this.record(null); return true;
 }
 changeDice(dice) {
  if(this.phase!=="choosing")return false;
  const options=availableCombos(dice).filter(c=>!PREMIUM_PRICES.has(c.id)||this.unlockedCombos.has(c.id));
  this.dice=[...dice];this.options=options;
  if(!options.length)this.record(null);
  return true;
 }
 claim(id,{multiplier=1,bonus=0}={}) {
  if (this.phase !== "choosing") return false;
  const combo = this.options.find(c => c.id === id);
 if (!combo || ![1,2].includes(multiplier) || ![0,100,1000,1100].includes(bonus)) return false;
  this.record(combo,combo.score*multiplier+bonus); return true;
 }
 record(combo,points=combo?combo.score:0) {
  this.score += points;
  this.history.push({turn:this.turn,dice:[...this.dice],combo:combo ? {...combo,indices:[...combo.indices]} : null,points});
  this.phase = this.turn === this.total ? "finished" : "resolved";
 }
}
// Записи завершённых партий отделены от текущей игры и переживают её сброс.

"use strict";
const ACHIEVEMENTS=[
 ...[2000,5000,10000,20000,50000].map((target,i)=>({id:"score-"+target,kind:"score",target,title:["Первые искры","Золотая рука","Большая десятка","Мастер кубиков","Легенда удачи"][i],symbol:["✦","◆","♛","✧","★"][i]})),
 ...[1,5,10,25,50,100].map((target,i)=>({id:"games-"+target,kind:"games",target,title:["Первый финиш","Вошёл во вкус","Опытный игрок","На своей волне","Ветеран стола","100 игр — легенда"][i],symbol:["⚑","✦","◆","♛","✧","★"][i]})),
 {id:"visits-5",kind:"visits",target:5,title:"Свой человек",symbol:"⌂"},
 {id:"streak-2",kind:"streak",target:2,title:"Два дня подряд",symbol:"☼"},
 {id:"badges-3",kind:"badges",target:3,title:"Коллекционер значков",symbol:"◇"},
 {id:"premium-3",kind:"premium",target:3,title:"Охотник за редкостями",symbol:"✶"},
 {id:"combo-turns-5",kind:"comboTurns",target:5,title:"Безупречная партия",symbol:"♣"}
];
class AchievementBook {
 constructor(storage,history=[],profile={badges:["dice"],combos:[]},today=new Date()){
  this.storage=storage;this.key="kubomania.achievements.v1";
  this.best=Math.max(0,...history.map(e=>e.score));this.games=history.filter(e=>!e.stopped).length;
  this.comboTurns=Math.max(0,...history.filter(e=>!e.stopped).map(e=>e.combos));
  this.badges=profile.badges?.length||1;this.premium=profile.combos?.length||0;
  this.visits=0;this.lastVisitDay=null;this.visitStreak=0;this.bestStreak=0;this.unlocked=[];
  const valid=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  try{const q=JSON.parse(storage?.getItem(this.key)||"null");if(q){
   this.best=Math.max(this.best,valid(q.best));this.games=Math.max(this.games,valid(q.games));this.comboTurns=Math.max(this.comboTurns,valid(q.comboTurns));
   this.badges=Math.max(this.badges,valid(q.badges));this.premium=Math.max(this.premium,valid(q.premium));
   this.visits=valid(q.visits);this.lastVisitDay=Number.isSafeInteger(q.lastVisitDay)?q.lastVisitDay:null;
   this.visitStreak=valid(q.visitStreak);this.bestStreak=valid(q.bestStreak);
   this.unlocked=Array.isArray(q.unlocked)?q.unlocked.filter(id=>ACHIEVEMENTS.some(a=>a.id===id)):[];
  }}catch{}
  this.visits++;
  const day=Math.floor(Date.UTC(today.getFullYear(),today.getMonth(),today.getDate())/86400000);
  if(this.lastVisitDay===null||day>this.lastVisitDay){this.visitStreak=day===this.lastVisitDay+1?this.visitStreak+1:1;this.lastVisitDay=day;}
  this.bestStreak=Math.max(this.bestStreak,this.visitStreak);
  this.initialUnlocks=this.check(this.best);
 }
 progress(kind){return ({score:this.best,games:this.games,visits:this.visits,streak:this.bestStreak,badges:this.badges,premium:this.premium,comboTurns:this.comboTurns})[kind]||0;}
 check(score,finished=false,progress={}){
  if(Number.isSafeInteger(score)&&score>=0)this.best=Math.max(this.best,score);
  if(finished)this.games++;
  for(const kind of ["badges","premium","comboTurns"])if(Number.isSafeInteger(progress[kind])&&progress[kind]>=0)this[kind]=Math.max(this[kind],progress[kind]);
  const fresh=ACHIEVEMENTS.filter(a=>!this.unlocked.includes(a.id)&&this.progress(a.kind)>=a.target);
  this.unlocked.push(...fresh.map(a=>a.id));
  try{this.storage?.setItem(this.key,JSON.stringify({best:this.best,games:this.games,comboTurns:this.comboTurns,badges:this.badges,premium:this.premium,visits:this.visits,lastVisitDay:this.lastVisitDay,visitStreak:this.visitStreak,bestStreak:this.bestStreak,unlocked:this.unlocked}));}catch{}
  return fresh;
 }
}

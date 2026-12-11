"use strict";
// Анимация меняет только отображение. Настоящие очки уже записаны в DiceGame.
class NumberAnimator {
 constructor(render,clock) {this.render=render;this.clock=clock;this.value=0;this.target=0;this.frame=null;this.revision=0;this.resolve=null;this.pending=Promise.resolve(true);}
 stop() {
  this.revision++;
  if(this.frame!==null)this.clock.cancel(this.frame);
  this.frame=null;
  if(this.resolve)this.resolve(false);
  this.resolve=null;
 }
 to(target,{animate=true,duration=850}={}) {
  if(!Number.isSafeInteger(target) || target<0)throw new Error("Счёт должен быть неотрицательным целым числом.");
  if(animate && target===this.target)return this.pending;
  this.stop();this.target=target;
  if(!animate || duration<=0 || this.value===target) {this.value=target;this.render(target);this.pending=Promise.resolve(true);return this.pending;}
  const start=this.clock.now(), from=this.value, token=this.revision;
  this.pending=new Promise(resolve=>{this.resolve=resolve;});
  const tick=now=>{
   if(token!==this.revision)return;
   const progress=Math.max(0,Math.min(1,(now-start)/duration));
   this.value=Math.round(from+(target-from)*(1-Math.pow(1-progress,3)));this.render(this.value);
   if(progress<1)this.frame=this.clock.request(tick);
   else {this.frame=null;const done=this.resolve;this.resolve=null;if(done)done(true);}
  };
  this.frame=this.clock.request(tick);
  return this.pending;
 }
}

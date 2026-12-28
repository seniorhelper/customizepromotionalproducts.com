/* Home hero: blank products that take on whatever name or logo you give them */
(function(){
"use strict";
var root=document.getElementById("hero");if(!root||!window.CPPMock)return;
var A=window.CPPArt,cv=root.querySelector("canvas"),still=root.querySelector(".hero-still"),inp=root.querySelector("#hero-name"),file=root.querySelector("#hero-file"),note=root.querySelector(".hero-note"),go=root.querySelector("#hero-go"),pause=root.querySelector("#hero-pause");
var calm=matchMedia("(prefers-reduced-motion:reduce)").matches,small=matchMedia("(max-width:1000px)").matches,M=window.CPP_HERO[small?"mobile":"wide"],mock,ids,raf=0,t0=0,out=0,next=null,auto=!calm,timer=0,user=false,vis=true;
var DEMO=[{t:"YOUR LOGO",icon:"burst",color:"#1D0F45",a:"#ff2f7e",b:"#ffd21f",tint:{}},{t:"YOUR TEAM",icon:"bolt",color:"#0b3bd1",a:"#0b3bd1",b:null,tint:{7:"#0b3bd1",6:"#0b3bd1"}},{t:"YOUR TRAIL CLUB",icon:"peak",color:"#0d6b4a",a:"#0d6b4a",b:null,tint:{8:"#0d6b4a",2:"#0d6b4a",4:"#0d6b4a"}},{t:"YOUR DOG",icon:"paw",color:"#e0245e",a:"#e0245e",b:"#e0245e",tint:{1:"#e0245e",5:"#ffd0e0",7:"#e0245e"}}],di=0;
function lightInk(h){var n=parseInt(h.slice(1),16),l=(n>>16)*.3+((n>>8)&255)*.59+(n&255)*.11;return l<140;}
function apply(d){var c=d.canvas||A.wordmark(d.t,d);mock.setArt(c).fitAll(.98);ids.forEach(function(i){var h=(d.tint||{})[i];mock.setTint(i,h||null);mock.setInk(i,h&&lightInk(h)?"#ffffff":null);});}
var order=[1,7,2,8,5,6,4,9,3];
function frame(now){if(!t0)t0=now;var t=(now-t0)/1000,busy=false;order.forEach(function(id,k){var p=Math.max(0,Math.min(1,(t-k*.13)/.42));if(p<1)busy=true;mock.setProg(id,p);});mock.draw();if(busy)raf=requestAnimationFrame(frame);else raf=0;}
function show(d){cancelAnimationFrame(raf);t0=0;apply(d);if(calm||mock.soft){order.forEach(function(i){mock.setProg(i,1);});mock.draw();}else{order.forEach(function(i){mock.setProg(i,0);});raf=requestAnimationFrame(frame);}}
function tick(){if(!auto||!vis||document.hidden)return;di=(di+1)%DEMO.length;show(DEMO[di]);}
function stop(){auto=false;clearInterval(timer);if(pause)pause.hidden=true;}
function start(){
 mock=new window.CPPMock(cv,M.src,M.meta);
 mock.load.then(function(){return document.fonts?document.fonts.load('900 60px Gabarito','YOUR LOGO').catch(function(){}):0;}).then(function(){
  ids=Object.keys(M.meta).map(function(k){return M.meta[k].id;});order=order.filter(function(i){return ids.indexOf(i)>=0;});
  root.classList.add("live");var s=A.get(),q=new URLSearchParams(location.search).get("text");
  if(q){inp.value=q.slice(0,40);typed();}
  else if(s&&s.src){A.img(s.src).then(function(i){user=true;stop();show({canvas:A.toCanvas(i,false,1400)});});}
  else if(s&&s.text){inp.value=s.text;typed();}
  else{show(DEMO[0]);if(auto)timer=setInterval(tick,4200);else if(pause)pause.hidden=true;}
 }).catch(function(){root.classList.add("flat");});}
var tid;function typed(){clearTimeout(tid);tid=setTimeout(function(){var v=inp.value.trim();if(!v)return;user=true;stop();A.set({text:v});show({t:v,icon:"none",color:"#1D0F45",tint:{7:"#ff2f7e",2:"#1D0F45"}});go.textContent="Design it free";note.textContent="That is "+(v.length>18?"your name":"\u201c"+v+"\u201d")+" on everything. Pick a product to fine tune it.";},220);}
inp.addEventListener("input",typed);
file.addEventListener("change",function(){var f=file.files[0];if(!f)return;note.textContent="Putting your logo on everything...";A.readFile(f).then(function(r){return A.img(r.src).then(function(i){var c=A.toCanvas(i,r.vector,2000),b=A.boxed(c);if(b)c=A.knock(c,b);c=A.trim(c);user=true;stop();A.set({src:c.toDataURL("image/png"),vector:r.vector,name:r.name});show({canvas:c});note.textContent="There you go. Pick a product to fine tune it.";});}).catch(function(e){note.textContent=e.message;});});
if(pause)pause.addEventListener("click",function(){auto=!auto;pause.setAttribute("aria-pressed",String(!auto));pause.textContent=auto?"Pause":"Play";});
if("IntersectionObserver" in window)new IntersectionObserver(function(e){vis=e[0].isIntersecting;}).observe(root);
if("requestIdleCallback" in window)requestIdleCallback(start,{timeout:900});else setTimeout(start,200);
})();

/* Menu, reveal, product shelf and the quote form */
(function(){
"use strict";
document.documentElement.classList.add("js");
function ready(f){if(document.readyState==="complete")f();else document.addEventListener("DOMContentLoaded",f);}
ready(function(){
 var b=document.querySelector(".burger"),n=document.getElementById("nav");
 if(b&&n){b.addEventListener("click",function(){var o=n.classList.toggle("open");b.setAttribute("aria-expanded",String(o));});document.addEventListener("keydown",function(e){if(e.key==="Escape"&&n.classList.contains("open")){n.classList.remove("open");b.setAttribute("aria-expanded","false");b.focus();}});document.addEventListener("click",function(e){if(!n.contains(e.target)&&!b.contains(e.target)){n.classList.remove("open");b.setAttribute("aria-expanded","false");}});}
 var r=document.querySelectorAll(".rv");if("IntersectionObserver" in window&&r.length){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("on");io.unobserve(e.target);}});},{rootMargin:"0px 0px -6% 0px"});r.forEach(function(x){io.observe(x);});}else r.forEach(function(x){x.classList.add("on");});
 document.addEventListener("click",function(e){var a=e.target.closest('a[href^="tel:"]');if(a&&window.gtag)window.gtag("event","phone_click",{page:location.pathname});});
 shelf();
});
/* one logo, whole shelf: redraw every card with the visitor's art */
function shelf(){var cards=[].slice.call(document.querySelectorAll(".shelf [data-slug]"));if(!cards.length||!window.CPPMock||!window.CPPArt)return;var A=window.CPPArt,run=0;
 function paint(){var s=A.get();if(!s)return;var my=++run,h=document.querySelector("[data-shelf-title]");
  (s.src?A.img(s.src).then(function(i){return A.toCanvas(i,false,1200);}):Promise.resolve(A.wordmark(s.text,{icon:"none"}))).then(function(art){
   if(h)h.textContent="Your logo, whole shelf";var q=cards.slice();
   (function next(){var c=q.shift();if(!c||my!==run)return;var p=window.CPP_PRODUCTS[c.dataset.slug],cv=document.createElement("canvas"),m={};m[p.k]={id:p.id,a:p.w/p.h,w:420};
    var k=new window.CPPMock(cv,{base:"/img/p-"+p.k+".webp",uv:"/img/p-"+p.k+"-uv.png",mask:"/img/p-"+p.k+"-mask.png"},m);
    k.load.then(function(){k.setArt(!s.src&&p.w/p.h>2?A.wordmark(s.text,{icon:"none",wide:true}):art).fitAll(.92).setProg(p.id,1).draw();var o=c.querySelector("canvas")||document.createElement("canvas");o.width=o.height=480;var g=o.getContext("2d");g.imageSmoothingQuality="high";g.drawImage(cv,0,0,480,480);c.querySelector(".pic").appendChild(o);var x=k.gl&&k.gl.getExtension("WEBGL_lose_context");if(x)x.loseContext();setTimeout(next,30);}).catch(function(){});})();});}
 var t,seen=false,want=!!A.get();function ask(){clearTimeout(t);t=setTimeout(function(){want=true;if(seen)paint();},900);}
 var set=A.set;A.set=function(o){set(o);ask();};
 if("IntersectionObserver" in window)new IntersectionObserver(function(e){seen=e[0].isIntersecting;if(seen&&want){want=false;paint();}},{rootMargin:"200px"}).observe(cards[0].closest(".shelf"));
}
})();

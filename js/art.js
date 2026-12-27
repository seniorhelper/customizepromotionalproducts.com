/* Shared artwork helpers. Art stays in this browser until the visitor chooses to send it. */
(function(){
"use strict";
var KEY="cpp-art";
function get(){try{return JSON.parse(sessionStorage.getItem(KEY)||"null");}catch(e){return null;}}
function set(o){try{sessionStorage.setItem(KEY,JSON.stringify(o));}catch(e){/* too large to remember, still works on this page */}}
function img(src){return new Promise(function(ok,no){var i=new Image();i.onload=function(){ok(i);};i.onerror=function(){no(new Error("That picture could not be opened."));};i.src=src;});}
function readFile(f){return new Promise(function(ok,no){
 var svg=/svg/.test(f.type)||/\.svg$/i.test(f.name),okType=svg||/^image\/(png|jpeg|webp|gif)$/.test(f.type);
 if(!okType)return no(new Error("Use a PNG, JPG, WEBP or SVG here. Have a PDF or AI file? Send it with the quote form and we will open it for you."));
 if(f.size>15*1048576)return no(new Error("That file is over 15 MB. Try a smaller copy."));
 var r=new FileReader();r.onerror=function(){no(new Error("That file could not be read."));};r.onload=function(){ok({src:r.result,vector:svg,name:f.name});};r.readAsDataURL(f);});}
function toCanvas(i,vector,max){var w=i.naturalWidth||800,h=i.naturalHeight||800,k=vector?Math.min(8,2400/Math.max(w,h)):Math.min(1,(max||3000)/Math.max(w,h));var c=document.createElement("canvas");c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));var g=c.getContext("2d",{willReadFrequently:true});g.imageSmoothingQuality="high";g.drawImage(i,0,0,c.width,c.height);return c;}
/* is there a solid box? compare the outer ring */
function boxed(c){var g=c.getContext("2d"),w=c.width,h=c.height,d=g.getImageData(0,0,w,h).data,n=0,same=0,r0=null,st=Math.max(1,Math.floor((w+h)/300));
 function t(x,y){var i=(y*w+x)*4;n++;if(d[i+3]<200)return;if(!r0){r0=[d[i],d[i+1],d[i+2]];}if(Math.abs(d[i]-r0[0])+Math.abs(d[i+1]-r0[1])+Math.abs(d[i+2]-r0[2])<42)same++;}
 for(var x=0;x<w;x+=st){t(x,0);t(x,h-1);}for(var y=0;y<h;y+=st){t(0,y);t(w-1,y);}return n&&same/n>.9?r0:null;}
/* flood fill from the edges so matching colors inside the logo stay put */
function knock(c,ref){var g=c.getContext("2d"),w=c.width,h=c.height,D=g.getImageData(0,0,w,h),d=D.data,seen=new Uint8Array(w*h),st=[],T=70;
 function dist(i){return Math.abs(d[i*4]-ref[0])+Math.abs(d[i*4+1]-ref[1])+Math.abs(d[i*4+2]-ref[2]);}
 function push(i){if(!seen[i]&&(d[i*4+3]<20||dist(i)<T)){seen[i]=1;st.push(i);}}
 for(var x=0;x<w;x++){push(x);push((h-1)*w+x);}for(var y=0;y<h;y++){push(y*w);push(y*w+w-1);}
 while(st.length){var i=st.pop(),X=i%w;if(X)push(i-1);if(X<w-1)push(i+1);if(i>=w)push(i-w);if(i<w*(h-1))push(i+w);}
 for(i=0;i<w*h;i++)if(seen[i])d[i*4+3]=0;
 for(y=1;y<h-1;y++)for(x=1;x<w-1;x++){i=y*w+x;if(!seen[i]&&(seen[i-1]||seen[i+1]||seen[i-w]||seen[i+w])){var a=Math.min(1,dist(i)/260);d[i*4+3]=Math.round(d[i*4+3]*Math.max(.15,a));}}
 g.putImageData(D,0,0);return c;}
function trim(c){var g=c.getContext("2d"),w=c.width,h=c.height,d=g.getImageData(0,0,w,h).data,x0=w,y0=h,x1=-1,y1=-1;for(var y=0;y<h;y++)for(var x=0;x<w;x++)if(d[(y*w+x)*4+3]>12){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
 if(x1<0)return c;if(!x0&&!y0&&x1===w-1&&y1===h-1)return c;var o=document.createElement("canvas");o.width=x1-x0+1;o.height=y1-y0+1;o.getContext("2d").drawImage(c,-x0,-y0);return o;}
function tintAll(c,hex){var o=document.createElement("canvas");o.width=c.width;o.height=c.height;var g=o.getContext("2d");g.drawImage(c,0,0);g.globalCompositeOperation="source-in";g.fillStyle=hex;g.fillRect(0,0,o.width,o.height);return o;}
/* word mark from plain text, with a simple original icon */
function icon(g,k,x,y,r,a,b){g.save();g.translate(x,y);g.fillStyle=a;g.beginPath();var i;function hole(){if(b)g.fillStyle=b;else{g.globalCompositeOperation="destination-out";g.fillStyle="#000";}}
 if(k==="burst"){for(i=0;i<32;i++){var q=i*Math.PI/16,z=i%2?r*.72:r;g.lineTo(Math.cos(q)*z,Math.sin(q)*z);}g.fill();hole();g.beginPath();g.arc(0,0,r*.38,0,7);g.fill();}
 else if(k==="bolt"){g.arc(0,0,r,0,7);g.fill();hole();g.beginPath();[[.18,-.72],[-.48,.12],[-.06,.12],[-.2,.72],[.5,-.16],[.06,-.16]].forEach(function(p){g.lineTo(p[0]*r,p[1]*r);});g.fill();}
 else if(k==="peak"){g.moveTo(-r,r*.7);g.lineTo(-r*.2,-r*.75);g.lineTo(r*.2,-r*.05);g.lineTo(r*.42,-r*.38);g.lineTo(r,r*.7);g.fill();hole();g.beginPath();g.arc(r*.62,-r*.68,r*.24,0,7);g.fill();}
 else if(k==="paw"){g.ellipse(0,r*.32,r*.56,r*.47,0,0,7);g.fill();[[-.7,-.12],[-.27,-.6],[.27,-.6],[.7,-.12]].forEach(function(p){g.beginPath();g.ellipse(p[0]*r,p[1]*r,r*.2,r*.28,p[0]*.5,0,7);g.fill();});}
 g.restore();}
function wordmark(t,o){o=o||{};t=(t||"").trim().slice(0,40)||"YOUR LOGO";var S=o.size||1024,c=document.createElement("canvas");c.width=c.height=S;var g=c.getContext("2d"),f=o.font||'900 100px Gabarito, "Arial Black", sans-serif',W=t.split(/\s+/),L=[],cur="",maxLen=o.wide?99:Math.max(9,Math.ceil(t.length/3));
 W.forEach(function(w){if(cur&&(cur+" "+w).length>maxLen){L.push(cur);cur=w;}else cur=cur?cur+" "+w:w;});if(cur)L.push(cur);if(L.length>4)L=L.slice(0,3).concat(L.slice(3).join(" "));
 var ic=o.icon!==null&&o.icon!=="none",top=ic?S*.42:S*.06,avail=S*(ic?.56:.88);g.font=f;var ws=Math.max.apply(null,L.map(function(l){return g.measureText(l).width;})),fs=Math.min(S*.96/ws*100,avail/L.length/.92);
 g.font=f.replace("100px",fs+"px");g.textAlign="center";g.textBaseline="alphabetic";g.fillStyle=o.color||"#1D0F45";var hh=fs*.9,y=top+(avail-hh*L.length)/2+fs*.76;L.forEach(function(l,i){g.fillText(l,S/2,y+i*hh);});
 if(ic)icon(g,o.icon||"burst",S/2,S*.21+(avail-hh*L.length)*.22,S*.19,o.a||"#ff3f8e",o.b===null?null:(o.b||"#ffd21f"));return ic?c:trim(c);}
window.CPPArt={get:get,set:set,img:img,readFile:readFile,toCanvas:toCanvas,boxed:boxed,knock:knock,trim:trim,tintAll:tintAll,wordmark:wordmark};
})();

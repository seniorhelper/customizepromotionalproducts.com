/* Will it print? A guide that looks at the artwork at real size. It never promises a result. */
(function(){
"use strict";
var RULES={print:{line:.014,dpiGood:150,dpiMin:100},wrap:{line:.014,dpiGood:220,dpiMin:120},stitch:{line:.05,dpiGood:120,dpiMin:60},engrave:{line:.012,dpiGood:200,dpiMin:100}};
function lin(v){v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);}
function lum(r,g,b){return .2126*lin(r)+.7152*lin(g)+.0722*lin(b);}
function box(src,w,h,r,max){ /* square dilate (max) or erode, separable, van Herk style kept simple with counts */
 var tmp=new Uint8Array(w*h),out=new Uint8Array(w*h),n=2*r+1,x,y,c;
 for(y=0;y<h;y++){c=0;for(x=-r;x<w;x++){if(x+r<w)c+=src[y*w+x+r];if(x-r-1>=0)c-=src[y*w+x-r-1];if(x>=0)tmp[y*w+x]=max?(c>0?1:0):(c===n?1:0);}}
 for(x=0;x<w;x++){c=0;for(y=-r;y<h;y++){if(y+r<h)c+=tmp[(y+r)*w+x];if(y-r-1>=0)c-=tmp[(y-r-1)*w+x];if(y>=0)out[y*w+x]=max?(c>0?1:0):(c===n?1:0);}}
 return out;}
/* o: {canvas (art at board shape, clear background), wIn, method, productHex, imgs:[{natural px across, inches across, vector, boxed}], cropped, minTextIn} */
function check(o){
 var R=RULES[o.method]||RULES.print,res=[],W=Math.round(Math.min(900,Math.max(360,o.wIn*150))),H=Math.max(24,Math.round(W*o.canvas.height/o.canvas.width));
 var ppi=W/o.wIn,c=document.createElement("canvas");c.width=W;c.height=H;var g=c.getContext("2d",{willReadFrequently:true});g.imageSmoothingQuality="high";g.drawImage(o.canvas,0,0,W,H);
 var d=g.getImageData(0,0,W,H).data,m=new Uint8Array(W*H),ink=0,semi=0,low=0,edge=0,i,cols={},P=o.productHex.replace("#",""),pr=parseInt(P.substr(0,2),16),pg=parseInt(P.substr(2,2),16),pb=parseInt(P.substr(4,2),16),pl=lum(pr,pg,pb);
 for(i=0;i<W*H;i++){var a=d[i*4+3];if(a>40){ink++;if(a>127)m[i]=1;if(a<215)semi++;var r=d[i*4],gg=d[i*4+1],b=d[i*4+2],l=lum(r,gg,b),cr=(Math.max(l,pl)+.05)/(Math.min(l,pl)+.05);if(cr<1.6)low++;if(a>200){var k=(r>>5)+","+(gg>>5)+","+(b>>5);cols[k]=(cols[k]||0)+1;}}}
 if(ink<W*H*.0004)return{verdict:"empty",notes:[],items:[{s:"fail",t:"Nothing to print yet",d:"Add a logo or some text to start."}]};
 (o.imgs||[]).forEach(function(im){
  if(im.vector){res.push({s:"pass",k:"size",t:"Sharp at any size",d:"This is a vector file, so it stays crisp."});return;}
  var dpi=Math.round(im.px/im.inches);
  if(dpi<R.dpiMin)res.push({s:"fail",k:"size",t:"Too blurry at this size",d:"Your picture has about "+dpi+" dots per inch here. It needs at least "+R.dpiMin+", and "+R.dpiGood+" or more looks best. Make it smaller or upload a bigger file."});
  else if(dpi<R.dpiGood)res.push({s:"warn",k:"size",t:"A little soft at this size",d:"About "+dpi+" dots per inch. "+R.dpiGood+" or more is safer. A larger file will look sharper."});
  else res.push({s:"pass",k:"size",t:"Sharp enough",d:"About "+dpi+" dots per inch at this size."});
  if(im.boxed)res.push({s:"warn",k:"box",t:"Your logo has a solid box behind it",d:"That box will print too. Tap Remove background if you do not want it."});
 });
 /* thin parts: what disappears when lines under the limit are removed */
 var rad=Math.max(1,Math.floor((R.line*ppi-1)/2+.35)),need=R.line*ppi;
 var scale=1,mm=m,w2=W,h2=H;
 if(need<2.6){scale=Math.ceil(2.6/need*1.001);var c2=document.createElement("canvas");w2=Math.min(2200,W*scale);h2=Math.round(w2*H/W);c2.width=w2;c2.height=h2;var g2=c2.getContext("2d",{willReadFrequently:true});g2.imageSmoothingQuality="high";g2.drawImage(o.canvas,0,0,w2,h2);var d2=g2.getImageData(0,0,w2,h2).data;mm=new Uint8Array(w2*h2);for(i=0;i<w2*h2;i++)mm[i]=d2[i*4+3]>127?1:0;need=R.line*w2/o.wIn;rad=Math.max(1,Math.floor((need-1)/2));}
 var op=box(box(mm,w2,h2,rad,false),w2,h2,rad+1,true),tot=0,lost=0;for(i=0;i<mm.length;i++)if(mm[i]){tot++;if(!op[i])lost++;}
 var thin=tot?lost/tot:0,what=o.method==="stitch"?"stitch":o.method==="engrave"?"engrave":"print";
 if(thin>(o.method==="stitch"?.35:.45))res.push({s:"fail",k:"thin",t:"Lines are too thin to "+what,d:"Most of this art is thinner than "+R.line+" inch. Make it bigger or use a bolder version."});
 else if(thin>.004)res.push({s:"warn",k:"thin",t:"Some thin lines may drop out",d:"Parts are thinner than about "+R.line+" inch. Bigger or bolder is safer."});
 else res.push({s:"pass",k:"thin",t:"Lines are thick enough",d:"Nothing important is under about "+R.line+" inch."});
 var tmin=o.method==="stitch"?.25:.1;
 if(o.minTextIn&&o.minTextIn<tmin)res.push({s:o.method==="stitch"?"fail":"warn",k:"text",t:"Some text is very small",d:"Letters are about "+o.minTextIn.toFixed(2)+" inch tall. Aim for "+tmin+" inch or more."});
 if(o.method!=="engrave"){var lo=low/ink;
  if(lo>.7)res.push({s:"fail",k:"color",t:"Your art will be hard to see",d:"The art is almost the same color as the product. Change the product color, or use One color."});
  else if(lo>.01)res.push({s:"warn",k:"color",t:"Part of your art blends in",d:"Some colors are close to the product color and may vanish."});
  else res.push({s:"pass",k:"color",t:"Easy to see",d:"Your colors stand out from the product."});}
 else res.push({s:"warn",k:"color",t:"Engraving has no color",d:"The laser marks the metal. Your colors will not show, so shapes need to work on their own."});
 if(o.cropped)res.push({s:"warn",k:"edge",t:"Art runs past the print area",d:"Anything outside the dashed line is cut off. Make it smaller or move it in."});
 if(o.method==="stitch"){var n=Object.keys(cols).filter(function(k){return cols[k]>ink*.012;}).length;if(n>6)res.push({s:"warn",k:"thread",t:"Too many colors for thread",d:"Stitched art uses up to 6 thread colors. Photos and fades do not work. Try One color."});else res.push({s:"pass",k:"thread",t:"Color count works for thread",d:"Up to 6 thread colors can be used."});}
 else if(semi>ink*.12&&o.method==="print")res.push({s:"warn",k:"fade",t:"Soft or see-through edges",d:"Glows, shadows and fades can print rough on fabric."});
 var v=res.some(function(x){return x.s==="fail";})?"fail":res.some(function(x){return x.s==="warn";})?"warn":"pass";
 var ord={fail:0,warn:1,pass:2};res.sort(function(a,b){return ord[a.s]-ord[b.s];});
 return{verdict:v,items:res,notes:res.filter(function(x){return x.s!=="pass";}).map(function(x){return x.t+". "+x.d;}).slice(0,20)};
}
window.CPPCheck=check;
})();

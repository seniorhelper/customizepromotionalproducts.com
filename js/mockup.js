/* Live product mockups. A photo-style render plus a map of the print area lets any artwork wrap onto the product. */
(function(){
"use strict";
var VS="#version 300 es\nin vec2 p;out vec2 t;void main(){t=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
var FS=`#version 300 es
precision highp float;precision highp int;
in vec2 t;out vec4 o;
uniform sampler2D base,uvm,msk,mskn,art;uniform vec2 sz;
uniform vec4 tint[16];uniform vec4 fit[16];uniform vec4 ink[16];uniform float prog[16];uniform vec4 xf[16];
bool uvAt(ivec2 q,out vec2 uv){q=clamp(q,ivec2(0),ivec2(sz)-1);vec4 m=texelFetch(mskn,q,0);if(m.r<.004)return false;ivec3 c=ivec3(texelFetch(uvm,q,0).rgb*255.+.5);uv=vec2(float(c.r*16+(c.b>>4)),float(c.g*16+(c.b&15)))/4095.;return true;}
void main(){
 vec3 b=texture(base,t).rgb;vec4 m=texture(msk,t);vec2 px=t*sz-.5;ivec2 i0=ivec2(floor(px));vec2 f=fract(px);
 int id=int(texelFetch(mskn,clamp(i0+ivec2(f+.5),ivec2(0),ivec2(sz)-1),0).b*255./16.+.5);
 vec3 T=tint[id].rgb;float lum=dot(b,vec3(.3,.59,.11));
 vec3 dark=b*T+vec3(.055)*(1.-dot(T,vec3(.333)))*lum;
 vec3 c=mix(b,dark,m.g*tint[id].a);
 if(m.r>.002&&prog[id]>0.){
  vec2 s=vec2(0.);float w=0.;int pid=id;
  for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 u;ivec2 q=i0+ivec2(x,y);if(uvAt(q,u)){int k=int(texelFetch(mskn,clamp(q,ivec2(0),ivec2(sz)-1),0).b*255./16.+.5);float g=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y)+1e-4;if(w>0.&&k!=pid)continue;pid=k;s+=u*g;w+=g;}}
  if(w>0.){
   s/=w;float P=prog[pid];float e=1.-pow(1.-clamp(P,0.,1.),3.);
   vec2 q=s-.5;vec4 X=xf[pid];q=vec2(q.x*X.x+q.y*X.y,q.x*X.z+q.y*X.w);
   q=q*fit[pid].xy/mix(1.45,1.,e)+.5;
   vec4 a=vec4(0.);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)a=textureLod(art,q,fit[pid].z);
   vec3 col=a.a>.001?a.rgb/a.a:vec3(0.);col=mix(col,ink[pid].rgb,ink[pid].a);
   float sh=clamp(lum*1.06,0.,1.12);
   c=mix(c,col*sh+pow(lum,14.)*.05,a.a*m.r*smoothstep(0.,.35,P));
  }}
 o=vec4(c,1.);}`;
function load(src){return new Promise(function(ok,no){var i=new Image();i.decoding="async";i.onload=function(){ok(i);};i.onerror=no;i.src=src;});}
function hex(h){h=h.replace("#","");return[0,2,4].map(function(k){return parseInt(h.substr(k,2),16)/255;});}
function Mock(cv,src,meta){
 this.out=cv;cv=this.cv=document.createElement("canvas");this.meta=meta;this.ready=false;var self=this;
 var gl=cv.getContext("webgl2",{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:"low-power"});
 if(!gl){this.soft=true;this.state();this.load=this.loadSoft(src);return;}
 this.gl=gl;function sh(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x;}
 var p=this.p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);gl.useProgram(p);
 var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.bindAttribLocation(p,0,"p");var l=gl.getAttribLocation(p,"p");gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
 this.u=function(n){return gl.getUniformLocation(p,n);};
 this.state();
 this.tx=function(unit,img,nearest,mip,pre){var t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!!pre);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);var f=nearest?gl.NEAREST:gl.LINEAR;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(mip)gl.generateMipmap(gl.TEXTURE_2D);return t;};
 this.load=Promise.all([load(src.base),load(src.uv),load(src.mask)]).then(function(r){
  cv.width=r[1].naturalWidth;cv.height=r[1].naturalHeight;gl.viewport(0,0,cv.width,cv.height);
  self.tx(0,r[0],false);self.tx(1,r[1],true);self.tx(2,r[2],false);self.tx(3,r[2],true);
  ["base","uvm","msk","mskn","art"].forEach(function(n,k){gl.uniform1i(self.u(n),k);});gl.uniform2f(self.u("sz"),cv.width,cv.height);self.out.width=cv.width;self.out.height=cv.height;self.o2=self.out.getContext("2d",{alpha:false});self.ready=true;return self;});
}
Mock.prototype.state=function(){
 this.tint=new Float32Array(64);this.fit=new Float32Array(64);this.ink=new Float32Array(64);this.prog=new Float32Array(16);this.xf=new Float32Array(64);
 for(var i=0;i<16;i++){this.tint.set([1,1,1,0],i*4);this.fit.set([1,1,0,0],i*4);this.xf.set([1,0,0,1],i*4);}
 this.xf.set([0,-1,1,0],12); /* pen reads along the barrel */
};
/* no 3D graphics? do the same math on the processor, one finished picture at a time */
Mock.prototype.loadSoft=function(src){var self=this;return Promise.all([load(src.base),load(src.uv),load(src.mask)]).then(function(r){
 var w=r[1].naturalWidth,h=r[1].naturalHeight;function px(i){var c=document.createElement("canvas");c.width=w;c.height=h;var g=c.getContext("2d",{willReadFrequently:true});g.drawImage(i,0,0,w,h);return g.getImageData(0,0,w,h).data;}
 self.cv.width=self.out.width=w;self.cv.height=self.out.height=h;self.b=px(r[0]);self.uvd=px(r[1]);self.mk=px(r[2]);self.o2=self.out.getContext("2d");self.ready=true;return self;});};
Mock.prototype.drawSoft=function(){var w=this.cv.width,h=this.cv.height,g=this.cv.getContext("2d"),im=g.createImageData(w,h),d=im.data,B=this.b,U=this.uvd,M=this.mk,A={},src=this.artSrc,self=this,T=this.tint,F=this.fit,I=this.ink,X=this.xf;
 function art(id){if(A[id])return A[id];var k=1/Math.pow(2,F[id*4+2]||0),c=document.createElement("canvas");c.width=Math.max(4,Math.round(src.width*k));c.height=Math.max(4,Math.round(src.height*k));var q=c.getContext("2d",{willReadFrequently:true});q.imageSmoothingQuality="high";q.drawImage(src,0,0,c.width,c.height);return A[id]={w:c.width,h:c.height,d:q.getImageData(0,0,c.width,c.height).data};}
 for(var i=0,n=w*h*4;i<n;i+=4){var id=Math.round(M[i+2]/16),t=id*4,r=B[i],gg=B[i+1],b=B[i+2],lum=r*.3+gg*.59+b*.11,mg=M[i+1]/255*T[t+3];
  if(mg>0){var lift=.055*(1-(T[t]+T[t+1]+T[t+2])/3)*lum;r+=(r*T[t]+lift-r)*mg;gg+=(gg*T[t+1]+lift-gg)*mg;b+=(b*T[t+2]+lift-b)*mg;}
  if(M[i]>0&&self.prog[id]>0){var u=(U[i]*16+(U[i+2]>>4))/4095-.5,v=(U[i+1]*16+(U[i+2]&15))/4095-.5,x=(u*X[t]+v*X[t+1])*F[t]+.5,y=(u*X[t+2]+v*X[t+3])*F[t+1]+.5;
   if(x>0&&x<1&&y>0&&y<1){var a=art(id),fx=x*a.w-.5,fy=y*a.h-.5,x0=Math.floor(fx),y0=Math.floor(fy),wx=fx-x0,wy=fy-y0,R=0,G=0,L=0,Al=0;
    for(var q=0;q<4;q++){var ax=x0+(q&1),ay=y0+(q>>1);if(ax<0||ay<0||ax>=a.w||ay>=a.h)continue;var j=(ay*a.w+ax)*4,wt=((q&1)?wx:1-wx)*((q>>1)?wy:1-wy)*a.d[j+3]/255;R+=a.d[j]*wt;G+=a.d[j+1]*wt;L+=a.d[j+2]*wt;Al+=wt;}
    if(Al>.002){R/=Al;G/=Al;L/=Al;var ik=I[t+3];R+=(I[t]*255-R)*ik;G+=(I[t+1]*255-G)*ik;L+=(I[t+2]*255-L)*ik;var sh=Math.min(1.12,lum/255*1.06),k2=Al*M[i]/255,sp=Math.pow(lum/255,14)*12.75;r+=(R*sh+sp-r)*k2;gg+=(G*sh+sp-gg)*k2;b+=(L*sh+sp-b)*k2;}}}
  d[i]=r;d[i+1]=gg;d[i+2]=b;d[i+3]=255;}
 g.putImageData(im,0,0);this.o2.drawImage(this.cv,0,0);return this;};
Mock.prototype.setArt=function(c){if(this.soft){this.artSrc=c;this.artTex=1;this.artAspect=c.width/c.height;this.artPx=c.width;return this;}var gl=this.gl;if(this.artTex)gl.deleteTexture(this.artTex);this.artTex=this.tx(4,c,false,true,true);this.artAspect=c.width/c.height;this.artPx=c.width;return this;};
/* contain-fit the art in every print area. pw = width of that area in screen pixels, used to pick a sharp mip level */
Mock.prototype.fitAll=function(scale){for(var k in this.meta){var m=this.meta[k],a=(m.a)/(this.artAspect),s=scale||1,x=1,y=1;if(a>1)x=a;else y=1/a;this.fit.set([x/s,y/s,Math.max(0,Math.log2(this.artPx*Math.max(x,.0001)/(m.w||400))-.6),0],m.id*4);}return this;};
Mock.prototype.fill=function(){for(var k in this.meta){var m=this.meta[k];this.fit.set([1,1,Math.max(0,Math.log2(this.artPx/(m.w||500))-.7),0],m.id*4);}return this;};
Mock.prototype.setTint=function(id,h){this.tint.set(h?hex(h).concat(1):[1,1,1,0],id*4);return this;};
Mock.prototype.setInk=function(id,h){this.ink.set(h?hex(h).concat(1):[0,0,0,0],id*4);return this;};
Mock.prototype.setProg=function(id,v){this.prog[id]=v;return this;};
Mock.prototype.draw=function(){if(!this.ready||!this.artTex)return this;if(this.soft)return this.drawSoft();var gl=this.gl,u=this.u;gl.uniform4fv(u("tint"),this.tint);gl.uniform4fv(u("fit"),this.fit);gl.uniform4fv(u("ink"),this.ink);gl.uniform4fv(u("xf"),this.xf);gl.uniform1fv(u("prog"),this.prog);gl.drawArrays(gl.TRIANGLES,0,3);this.o2.drawImage(this.cv,0,0);return this;};
window.CPPMock=Mock;
})();

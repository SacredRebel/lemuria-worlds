import{D as Le,C as j,N as Ne}from"./index-DNP4UIZt.js";/*!
fflate - fast JavaScript compression/decompression
<https://101arrowz.github.io/fflate>
Licensed under MIT. https://github.com/101arrowz/fflate/blob/master/LICENSE
version 0.8.2
*/var E=Uint8Array,R=Uint16Array,pe=Int32Array,ge=new E([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),de=new E([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),ye=new E([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),Ue=function(e,r){for(var t=new R(31),n=0;n<31;++n)t[n]=r+=1<<e[n-1];for(var o=new pe(t[30]),n=1;n<30;++n)for(var a=t[n];a<t[n+1];++a)o[a]=a-t[n]<<5|n;return{b:t,r:o}},Pe=Ue(ge,2),be=Pe.b,fe=Pe.r;be[28]=258,fe[258]=28;var Be=Ue(de,0),me=Be.r,le=new R(32768);for(var M=0;M<32768;++M){var B=(M&43690)>>1|(M&21845)<<1;B=(B&52428)>>2|(B&13107)<<2,B=(B&61680)>>4|(B&3855)<<4,le[M]=((B&65280)>>8|(B&255)<<8)>>1}var Q=function(e,r,t){for(var n=e.length,o=0,a=new R(r);o<n;++o)e[o]&&++a[e[o]-1];var s=new R(r);for(o=1;o<r;++o)s[o]=s[o-1]+a[o-1]<<1;var f;if(t){f=new R(1<<r);var u=15-r;for(o=0;o<n;++o)if(e[o])for(var c=o<<4|e[o],i=r-e[o],l=s[e[o]-1]++<<i,h=l|(1<<i)-1;l<=h;++l)f[le[l]>>u]=c}else for(f=new R(n),o=0;o<n;++o)e[o]&&(f[o]=le[s[e[o]-1]++]>>15-e[o]);return f},V=new E(288);for(var M=0;M<144;++M)V[M]=8;for(var M=144;M<256;++M)V[M]=9;for(var M=256;M<280;++M)V[M]=7;for(var M=280;M<288;++M)V[M]=8;var re=new E(32);for(var M=0;M<32;++M)re[M]=5;var Ve=Q(V,9,0),We=Q(re,5,0),ke=function(e){return(e+7)/8|0},Re=function(e,r,t){return(t==null||t>e.length)&&(t=e.length),new E(e.subarray(r,t))},Ge=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],te=function(e,r,t){var n=new Error(r||Ge[e]);if(n.code=e,Error.captureStackTrace&&Error.captureStackTrace(n,te),!t)throw n;return n},N=function(e,r,t){t<<=r&7;var n=r/8|0;e[n]|=t,e[n+1]|=t>>8},J=function(e,r,t){t<<=r&7;var n=r/8|0;e[n]|=t,e[n+1]|=t>>8,e[n+2]|=t>>16},ue=function(e,r){for(var t=[],n=0;n<e.length;++n)e[n]&&t.push({s:n,f:e[n]});var o=t.length,a=t.slice();if(!o)return{t:De,l:0};if(o==1){var s=new E(t[0].s+1);return s[t[0].s]=1,{t:s,l:1}}t.sort(function(C,U){return C.f-U.f}),t.push({s:-1,f:25001});var f=t[0],u=t[1],c=0,i=1,l=2;for(t[0]={s:-1,f:f.f+u.f,l:f,r:u};i!=o-1;)f=t[t[c].f<t[l].f?c++:l++],u=t[c!=i&&t[c].f<t[l].f?c++:l++],t[i++]={s:-1,f:f.f+u.f,l:f,r:u};for(var h=a[0].s,n=1;n<o;++n)a[n].s>h&&(h=a[n].s);var v=new R(h+1),g=ce(t[i-1],v,0);if(g>r){var n=0,$=0,w=g-r,A=1<<w;for(a.sort(function(U,x){return v[x.s]-v[U.s]||U.f-x.f});n<o;++n){var O=a[n].s;if(v[O]>r)$+=A-(1<<g-v[O]),v[O]=r;else break}for($>>=w;$>0;){var z=a[n].s;v[z]<r?$-=1<<r-v[z]++-1:++n}for(;n>=0&&$;--n){var y=a[n].s;v[y]==r&&(--v[y],++$)}g=r}return{t:new E(v),l:g}},ce=function(e,r,t){return e.s==-1?Math.max(ce(e.l,r,t+1),ce(e.r,r,t+1)):r[e.s]=t},Se=function(e){for(var r=e.length;r&&!e[--r];);for(var t=new R(++r),n=0,o=e[0],a=1,s=function(u){t[n++]=u},f=1;f<=r;++f)if(e[f]==o&&f!=r)++a;else{if(!o&&a>2){for(;a>138;a-=138)s(32754);a>2&&(s(a>10?a-11<<5|28690:a-3<<5|12305),a=0)}else if(a>3){for(s(o),--a;a>6;a-=6)s(8304);a>2&&(s(a-3<<5|8208),a=0)}for(;a--;)s(o);a=1,o=e[f]}return{c:t.subarray(0,n),n:r}},K=function(e,r){for(var t=0,n=0;n<r.length;++n)t+=e[n]*r[n];return t},Oe=function(e,r,t){var n=t.length,o=ke(r+2);e[o]=n&255,e[o+1]=n>>8,e[o+2]=e[o]^255,e[o+3]=e[o+1]^255;for(var a=0;a<n;++a)e[o+a+4]=t[a];return(o+4+n)*8},_e=function(e,r,t,n,o,a,s,f,u,c,i){N(r,i++,t),++o[256];for(var l=ue(o,15),h=l.t,v=l.l,g=ue(a,15),$=g.t,w=g.l,A=Se(h),O=A.c,z=A.n,y=Se($),C=y.c,U=y.n,x=new R(19),d=0;d<O.length;++d)++x[O[d]&31];for(var d=0;d<C.length;++d)++x[C[d]&31];for(var p=ue(x,7),P=p.t,W=p.l,k=19;k>4&&!P[ye[k-1]];--k);var G=c+5<<3,D=K(o,V)+K(a,re)+s,I=K(o,h)+K(a,$)+s+14+3*k+K(x,P)+2*x[16]+3*x[17]+7*x[18];if(u>=0&&G<=D&&G<=I)return Oe(r,i,e.subarray(u,u+c));var H,m,F,b;if(N(r,i,1+(I<D)),i+=2,I<D){H=Q(h,v,0),m=h,F=Q($,w,0),b=$;var oe=Q(P,W,0);N(r,i,z-257),N(r,i+5,U-1),N(r,i+10,k-4),i+=14;for(var d=0;d<k;++d)N(r,i+3*d,P[ye[d]]);i+=3*k;for(var Z=[O,C],q=0;q<2;++q)for(var X=Z[q],d=0;d<X.length;++d){var L=X[d]&31;N(r,i,oe[L]),i+=P[L],L>15&&(N(r,i,X[d]>>5&127),i+=X[d]>>12)}}else H=Ve,m=V,F=We,b=re;for(var d=0;d<f;++d){var _=n[d];if(_>255){var L=_>>18&31;J(r,i,H[L+257]),i+=m[L+257],L>7&&(N(r,i,_>>23&31),i+=ge[L]);var Y=_&31;J(r,i,F[Y]),i+=b[Y],Y>3&&(J(r,i,_>>5&8191),i+=de[Y])}else J(r,i,H[_]),i+=m[_]}return J(r,i,H[256]),i+m[256]},Xe=new pe([65540,131080,131088,131104,262176,1048704,1048832,2114560,2117632]),De=new E(0),Ye=function(e,r,t,n,o,a){var s=a.z||e.length,f=new E(n+s+5*(1+Math.ceil(s/7e3))+o),u=f.subarray(n,f.length-o),c=a.l,i=(a.r||0)&7;if(r){i&&(u[0]=a.r>>3);for(var l=Xe[r-1],h=l>>13,v=l&8191,g=(1<<t)-1,$=a.p||new R(32768),w=a.h||new R(g+1),A=Math.ceil(t/3),O=2*A,z=function(ie){return(e[ie]^e[ie+1]<<A^e[ie+2]<<O)&g},y=new pe(25e3),C=new R(288),U=new R(32),x=0,d=0,p=a.i||0,P=0,W=a.w||0,k=0;p+2<s;++p){var G=z(p),D=p&32767,I=w[G];if($[D]=I,w[G]=D,W<=p){var H=s-p;if((x>7e3||P>24576)&&(H>423||!c)){i=_e(e,u,0,y,C,U,d,P,k,p-k,i),P=x=d=0,k=p;for(var m=0;m<286;++m)C[m]=0;for(var m=0;m<30;++m)U[m]=0}var F=2,b=0,oe=v,Z=D-I&32767;if(H>2&&G==z(p-Z))for(var q=Math.min(h,H)-1,X=Math.min(32767,p),L=Math.min(258,H);Z<=X&&--oe&&D!=I;){if(e[p+F]==e[p+F-Z]){for(var _=0;_<L&&e[p+_]==e[p+_-Z];++_);if(_>F){if(F=_,b=Z,_>q)break;for(var Y=Math.min(Z,_-2),$e=0,m=0;m<Y;++m){var ae=p-Z+m&32767,Ze=$[ae],Me=ae-Ze&32767;Me>$e&&($e=Me,I=ae)}}}D=I,I=$[D],Z+=D-I&32767}if(b){y[P++]=268435456|fe[F]<<18|me[b];var xe=fe[F]&31,we=me[b]&31;d+=ge[xe]+de[we],++C[257+xe],++U[we],W=p+F,++x}else y[P++]=e[p],++C[e[p]]}}for(p=Math.max(p,W);p<s;++p)y[P++]=e[p],++C[e[p]];i=_e(e,u,c,y,C,U,d,P,k,p-k,i),c||(a.r=i&7|u[i/8|0]<<3,i-=7,a.h=w,a.p=$,a.i=p,a.w=W)}else{for(var p=a.w||0;p<s+c;p+=65535){var se=p+65535;se>=s&&(u[i/8|0]=c,se=s),i=Oe(u,i+1,e.subarray(p,se))}a.i=s}return Re(f,0,n+ke(i)+o)},je=function(){for(var e=new Int32Array(256),r=0;r<256;++r){for(var t=r,n=9;--n;)t=(t&1&&-306674912)^t>>>1;e[r]=t}return e}(),qe=function(){var e=-1;return{p:function(r){for(var t=e,n=0;n<r.length;++n)t=je[t&255^r[n]]^t>>>8;e=t},d:function(){return~e}}},Je=function(e,r,t,n,o){if(!o&&(o={l:1},r.dictionary)){var a=r.dictionary.subarray(-32768),s=new E(a.length+e.length);s.set(a),s.set(e,a.length),e=s,o.w=a.length}return Ye(e,r.level==null?6:r.level,r.mem==null?o.l?Math.ceil(Math.max(8,Math.min(13,Math.log(e.length)))*1.5):20:12+r.mem,t,n,o)},Ie=function(e,r){var t={};for(var n in e)t[n]=e[n];for(var n in r)t[n]=r[n];return t},S=function(e,r,t){for(;t;++r)e[r]=t,t>>>=8};function Ke(e,r){return Je(e,r||{},0,0)}var Fe=function(e,r,t,n){for(var o in e){var a=e[o],s=r+o,f=n;Array.isArray(a)&&(f=Ie(n,a[1]),a=a[0]),a instanceof E?t[s]=[a,f]:(t[s+="/"]=[new E(0),f],Fe(a,s,t,n))}},Te=typeof TextEncoder<"u"&&new TextEncoder,Qe=typeof TextDecoder<"u"&&new TextDecoder,er=0;try{Qe.decode(De,{stream:!0}),er=1}catch{}function ne(e,r){var t;if(Te)return Te.encode(e);for(var n=e.length,o=new E(e.length+(e.length>>1)),a=0,s=function(c){o[a++]=c},t=0;t<n;++t){if(a+5>o.length){var f=new E(a+8+(n-t<<1));f.set(o),o=f}var u=e.charCodeAt(t);u<128||r?s(u):u<2048?(s(192|u>>6),s(128|u&63)):u>55295&&u<57344?(u=65536+(u&1047552)|e.charCodeAt(++t)&1023,s(240|u>>18),s(128|u>>12&63),s(128|u>>6&63),s(128|u&63)):(s(224|u>>12),s(128|u>>6&63),s(128|u&63))}return Re(o,0,a)}var ve=function(e){var r=0;if(e)for(var t in e){var n=e[t].length;n>65535&&te(9),r+=n+4}return r},Ee=function(e,r,t,n,o,a,s,f){var u=n.length,c=t.extra,i=f&&f.length,l=ve(c);S(e,r,s!=null?33639248:67324752),r+=4,s!=null&&(e[r++]=20,e[r++]=t.os),e[r]=20,r+=2,e[r++]=t.flag<<1|(a<0&&8),e[r++]=o&&8,e[r++]=t.compression&255,e[r++]=t.compression>>8;var h=new Date(t.mtime==null?Date.now():t.mtime),v=h.getFullYear()-1980;if((v<0||v>119)&&te(10),S(e,r,v<<25|h.getMonth()+1<<21|h.getDate()<<16|h.getHours()<<11|h.getMinutes()<<5|h.getSeconds()>>1),r+=4,a!=-1&&(S(e,r,t.crc),S(e,r+4,a<0?-a-2:a),S(e,r+8,t.size)),S(e,r+12,u),S(e,r+14,l),r+=16,s!=null&&(S(e,r,i),S(e,r+6,t.attrs),S(e,r+10,s),r+=14),e.set(n,r),r+=u,l)for(var g in c){var $=c[g],w=$.length;S(e,r,+g),S(e,r+2,w),e.set($,r+4),r+=4+w}return i&&(e.set(f,r),r+=i),r},rr=function(e,r,t,n,o){S(e,r,101010256),S(e,r+8,t),S(e,r+10,t),S(e,r+12,n),S(e,r+16,o)};function nr(e,r){r||(r={});var t={},n=[];Fe(e,"",t,r);var o=0,a=0;for(var s in t){var f=t[s],u=f[0],c=f[1],i=c.level==0?0:8,l=ne(s),h=l.length,v=c.comment,g=v&&ne(v),$=g&&g.length,w=ve(c.extra);h>65535&&te(11);var A=i?Ke(u,c):u,O=A.length,z=qe();z.p(u),n.push(Ie(c,{size:u.length,crc:z.d(),c:A,f:l,m:g,u:h!=s.length||g&&v.length!=$,o,compression:i})),o+=30+h+w+O,a+=76+2*(h+w)+($||0)+O}for(var y=new E(a+22),C=o,U=a-o,x=0;x<n.length;++x){var l=n[x];Ee(y,l.o,l,l.f,l.u,l.c.length);var d=30+l.f.length+ve(l.extra);y.set(l.c,l.o+d),Ee(y,o,l,l.f,l.u,l.c.length,l.o,l.m),o+=16+d+(l.m?l.m.length:0)}return rr(y,o,n.length,U,C),y}class xr{constructor(){this.textureUtils=null}setTextureUtils(r){this.textureUtils=r}parse(r,t,n,o){this.parseAsync(r,o).then(t).catch(n)}async parseAsync(r,t={}){t=Object.assign({ar:{anchoring:{type:"plane"},planeAnchoring:{alignment:"horizontal"}},includeAnchoringProperties:!0,quickLookCompatible:!1,maxTextureSize:1024},t);const n={},o="model.usda";n[o]=null;let a=ze();a+=or(t);const s={},f={};r.traverseVisible(c=>{if(c.isMesh){const i=c.geometry,l=c.material;if(l.isMeshStandardMaterial){const h="geometries/Geometry_"+i.id+".usda";if(!(h in n)){const v=ur(i);n[h]=sr(v)}l.uuid in s||(s[l.uuid]=l),a+=ir(c,i,s[l.uuid])}else console.warn("THREE.USDZExporter: Unsupported material type (USDZ only supports MeshStandardMaterial)",c)}else c.isCamera&&(a+=$r(c))}),a+=ar(),a+=pr(s,f,t.quickLookCompatible),n[o]=ne(a),a=null;for(const c in f){let i=f[c];if(i.isCompressedTexture===!0){if(this.textureUtils===null)throw new Error("THREE.USDZExporter: setTextureUtils() must be called to process compressed textures.");i=await this.textureUtils.decompress(i)}const l=tr(i.image,i.flipY,t.maxTextureSize),h=await new Promise(v=>l.toBlob(v,"image/png",1));n[`textures/Texture_${c}.png`]=new Uint8Array(await h.arrayBuffer())}let u=0;for(const c in n){const i=n[c],l=34+c.length;u+=l;const h=u&63;if(h!==4){const v=64-h,g=new Uint8Array(v);n[c]=[i,{extra:{12345:g}}]}u=i.length}return nr(n,{level:0})}}function tr(e,r,t){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof OffscreenCanvas<"u"&&e instanceof OffscreenCanvas||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){const n=t/Math.max(e.width,e.height),o=document.createElement("canvas");o.width=e.width*Math.min(1,n),o.height=e.height*Math.min(1,n);const a=o.getContext("2d");return r===!0&&(a.translate(0,o.height),a.scale(1,-1)),a.drawImage(e,0,0,o.width,o.height),o}else throw new Error("THREE.USDZExporter: No valid image data found. Unable to process texture.")}const T=7;function ze(){return`#usda 1.0
(
	customLayerData = {
		string creator = "Three.js USDZExporter"
	}
	defaultPrim = "Root"
	metersPerUnit = 1
	upAxis = "Y"
)

`}function or(e){return`def Xform "Root"
{
	def Scope "Scenes" (
		kind = "sceneLibrary"
	)
	{
		def Xform "Scene" (
			customData = {
				bool preliminary_collidesWithEnvironment = 0
				string sceneName = "Scene"
			}
			sceneName = "Scene"
		)
		{${e.includeAnchoringProperties===!0?`
		token preliminary:anchoring:type = "${e.ar.anchoring.type}"
		token preliminary:planeAnchoring:alignment = "${e.ar.planeAnchoring.alignment}"
	`:""}
`}function ar(){return`
		}
	}
}

`}function sr(e){let r=ze();return r+=e,ne(r)}function ir(e,r,t){const n="Object_"+e.id,o=He(e.matrixWorld);return e.matrixWorld.determinant()<0&&console.warn("THREE.USDZExporter: USDZ does not support negative scales",e),`def Xform "${n}" (
	prepend references = @./geometries/Geometry_${r.id}.usda@</Geometry>
	prepend apiSchemas = ["MaterialBindingAPI"]
)
{
	matrix4d xformOp:transform = ${o}
	uniform token[] xformOpOrder = ["xformOp:transform"]

	rel material:binding = </Materials/Material_${t.id}>
}

`}function He(e){const r=e.elements;return`( ${ee(r,0)}, ${ee(r,4)}, ${ee(r,8)}, ${ee(r,12)} )`}function ee(e,r){return`(${e[r+0]}, ${e[r+1]}, ${e[r+2]}, ${e[r+3]})`}function ur(e){return`
def "Geometry"
{
${fr(e)}
}
`}function fr(e){const r="Geometry",t=e.attributes,n=t.position.count;return`
	def Mesh "${r}"
	{
		int[] faceVertexCounts = [${lr(e)}]
		int[] faceVertexIndices = [${cr(e)}]
		normal3f[] normals = [${he(t.normal,n)}] (
			interpolation = "vertex"
		)
		point3f[] points = [${he(t.position,n)}]
${hr(t)}
		uniform token subdivisionScheme = "none"
	}
`}function lr(e){const r=e.index!==null?e.index.count:e.attributes.position.count;return Array(r/3).fill(3).join(", ")}function cr(e){const r=e.index,t=[];if(r!==null)for(let n=0;n<r.count;n++)t.push(r.getX(n));else{const n=e.attributes.position.count;for(let o=0;o<n;o++)t.push(o)}return t.join(", ")}function he(e,r){if(e===void 0)return console.warn("USDZExporter: Normals missing."),Array(r).fill("(0, 0, 0)").join(", ");const t=[];for(let n=0;n<e.count;n++){const o=e.getX(n),a=e.getY(n),s=e.getZ(n);t.push(`(${o.toPrecision(T)}, ${a.toPrecision(T)}, ${s.toPrecision(T)})`)}return t.join(", ")}function vr(e){const r=[];for(let t=0;t<e.count;t++){const n=e.getX(t),o=e.getY(t);r.push(`(${n.toPrecision(T)}, ${1-o.toPrecision(T)})`)}return r.join(", ")}function hr(e){let r="";for(let n=0;n<4;n++){const o=n>0?n:"",a=e["uv"+o];a!==void 0&&(r+=`
		texCoord2f[] primvars:st${o} = [${vr(a)}] (
			interpolation = "vertex"
		)`)}const t=e.color;if(t!==void 0){const n=t.count;r+=`
	color3f[] primvars:displayColor = [${he(t,n)}] (
		interpolation = "vertex"
		)`}return r}function pr(e,r,t=!1){const n=[];for(const o in e){const a=e[o];n.push(gr(a,r,t))}return`def "Materials"
{
${n.join("")}
}

`}function gr(e,r,t=!1){const n="			",o=[],a=[];function s(f,u,c){const i=f.source.id+"_"+f.flipY;r[i]=f;const l=f.channel>0?"st"+f.channel:"st",h={1e3:"repeat",1001:"clamp",1002:"mirror"},v=f.repeat.clone(),g=f.offset.clone(),$=f.rotation,w=Math.sin($),A=Math.cos($);return g.y=1-g.y-v.y,t?(g.x=g.x/v.x,g.y=g.y/v.y,g.x+=w/v.x,g.y+=A-1):(g.x+=w*v.x,g.y+=(1-A)*v.y),`
		def Shader "PrimvarReader_${u}"
		{
			uniform token info:id = "UsdPrimvarReader_float2"
			float2 inputs:fallback = (0.0, 0.0)
			token inputs:varname = "${l}"
			float2 outputs:result
		}

		def Shader "Transform2d_${u}"
		{
			uniform token info:id = "UsdTransform2d"
			token inputs:in.connect = </Materials/Material_${e.id}/PrimvarReader_${u}.outputs:result>
			float inputs:rotation = ${($*(180/Math.PI)).toFixed(T)}
			float2 inputs:scale = ${Ae(v)}
			float2 inputs:translation = ${Ae(g)}
			float2 outputs:result
		}

		def Shader "Texture_${f.id}_${u}"
		{
			uniform token info:id = "UsdUVTexture"
			asset inputs:file = @textures/Texture_${i}.png@
			float2 inputs:st.connect = </Materials/Material_${e.id}/Transform2d_${u}.outputs:result>
			${c!==void 0?"float4 inputs:scale = "+dr(c):""}
			token inputs:sourceColorSpace = "${f.colorSpace===Ne?"raw":"sRGB"}"
			token inputs:wrapS = "${h[f.wrapS]}"
			token inputs:wrapT = "${h[f.wrapT]}"
			float outputs:r
			float outputs:g
			float outputs:b
			float3 outputs:rgb
			${e.transparent||e.alphaTest>0?"float outputs:a":""}
		}`}return e.side===Le&&console.warn("THREE.USDZExporter: USDZ does not support double sided materials",e),e.map!==null?(o.push(`${n}color3f inputs:diffuseColor.connect = </Materials/Material_${e.id}/Texture_${e.map.id}_diffuse.outputs:rgb>`),e.transparent?o.push(`${n}float inputs:opacity.connect = </Materials/Material_${e.id}/Texture_${e.map.id}_diffuse.outputs:a>`):e.alphaTest>0&&(o.push(`${n}float inputs:opacity.connect = </Materials/Material_${e.id}/Texture_${e.map.id}_diffuse.outputs:a>`),o.push(`${n}float inputs:opacityThreshold = ${e.alphaTest}`)),a.push(s(e.map,"diffuse",e.color))):o.push(`${n}color3f inputs:diffuseColor = ${Ce(e.color)}`),e.emissiveMap!==null?(o.push(`${n}color3f inputs:emissiveColor.connect = </Materials/Material_${e.id}/Texture_${e.emissiveMap.id}_emissive.outputs:rgb>`),a.push(s(e.emissiveMap,"emissive",new j(e.emissive.r*e.emissiveIntensity,e.emissive.g*e.emissiveIntensity,e.emissive.b*e.emissiveIntensity)))):e.emissive.getHex()>0&&o.push(`${n}color3f inputs:emissiveColor = ${Ce(e.emissive)}`),e.normalMap!==null&&(o.push(`${n}normal3f inputs:normal.connect = </Materials/Material_${e.id}/Texture_${e.normalMap.id}_normal.outputs:rgb>`),a.push(s(e.normalMap,"normal"))),e.aoMap!==null&&(o.push(`${n}float inputs:occlusion.connect = </Materials/Material_${e.id}/Texture_${e.aoMap.id}_occlusion.outputs:r>`),a.push(s(e.aoMap,"occlusion",new j(e.aoMapIntensity,e.aoMapIntensity,e.aoMapIntensity)))),e.roughnessMap!==null?(o.push(`${n}float inputs:roughness.connect = </Materials/Material_${e.id}/Texture_${e.roughnessMap.id}_roughness.outputs:g>`),a.push(s(e.roughnessMap,"roughness",new j(e.roughness,e.roughness,e.roughness)))):o.push(`${n}float inputs:roughness = ${e.roughness}`),e.metalnessMap!==null?(o.push(`${n}float inputs:metallic.connect = </Materials/Material_${e.id}/Texture_${e.metalnessMap.id}_metallic.outputs:b>`),a.push(s(e.metalnessMap,"metallic",new j(e.metalness,e.metalness,e.metalness)))):o.push(`${n}float inputs:metallic = ${e.metalness}`),e.alphaMap!==null?(o.push(`${n}float inputs:opacity.connect = </Materials/Material_${e.id}/Texture_${e.alphaMap.id}_opacity.outputs:r>`),o.push(`${n}float inputs:opacityThreshold = 0.0001`),a.push(s(e.alphaMap,"opacity"))):o.push(`${n}float inputs:opacity = ${e.opacity}`),e.isMeshPhysicalMaterial&&(e.clearcoatMap!==null?(o.push(`${n}float inputs:clearcoat.connect = </Materials/Material_${e.id}/Texture_${e.clearcoatMap.id}_clearcoat.outputs:r>`),a.push(s(e.clearcoatMap,"clearcoat",new j(e.clearcoat,e.clearcoat,e.clearcoat)))):o.push(`${n}float inputs:clearcoat = ${e.clearcoat}`),e.clearcoatRoughnessMap!==null?(o.push(`${n}float inputs:clearcoatRoughness.connect = </Materials/Material_${e.id}/Texture_${e.clearcoatRoughnessMap.id}_clearcoatRoughness.outputs:g>`),a.push(s(e.clearcoatRoughnessMap,"clearcoatRoughness",new j(e.clearcoatRoughness,e.clearcoatRoughness,e.clearcoatRoughness)))):o.push(`${n}float inputs:clearcoatRoughness = ${e.clearcoatRoughness}`),o.push(`${n}float inputs:ior = ${e.ior}`)),`
	def Material "Material_${e.id}"
	{
		def Shader "PreviewSurface"
		{
			uniform token info:id = "UsdPreviewSurface"
${o.join(`
`)}
			int inputs:useSpecularWorkflow = 0
			token outputs:surface
		}

		token outputs:surface.connect = </Materials/Material_${e.id}/PreviewSurface.outputs:surface>

${a.join(`
`)}

	}
`}function Ce(e){return`(${e.r}, ${e.g}, ${e.b})`}function dr(e){return`(${e.r}, ${e.g}, ${e.b}, 1.0)`}function Ae(e){return`(${e.x}, ${e.y})`}function $r(e){const r=e.name?e.name:"Camera_"+e.id,t=He(e.matrixWorld);return e.matrixWorld.determinant()<0&&console.warn("THREE.USDZExporter: USDZ does not support negative scales",e),e.isOrthographicCamera?`def Camera "${r}"
		{
			matrix4d xformOp:transform = ${t}
			uniform token[] xformOpOrder = ["xformOp:transform"]

			float2 clippingRange = (${e.near.toPrecision(T)}, ${e.far.toPrecision(T)})
			float horizontalAperture = ${((Math.abs(e.left)+Math.abs(e.right))*10).toPrecision(T)}
			float verticalAperture = ${((Math.abs(e.top)+Math.abs(e.bottom))*10).toPrecision(T)}
			token projection = "orthographic"
		}

	`:`def Camera "${r}"
		{
			matrix4d xformOp:transform = ${t}
			uniform token[] xformOpOrder = ["xformOp:transform"]

			float2 clippingRange = (${e.near.toPrecision(T)}, ${e.far.toPrecision(T)})
			float focalLength = ${e.getFocalLength().toPrecision(T)}
			float focusDistance = ${e.focus.toPrecision(T)}
			float horizontalAperture = ${e.getFilmWidth().toPrecision(T)}
			token projection = "perspective"
			float verticalAperture = ${e.getFilmHeight().toPrecision(T)}
		}

	`}export{xr as USDZExporter};

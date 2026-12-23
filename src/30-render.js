// ───────────────────────────── renderer, shared uniforms, materials, glass, post ─────────────────────────────
const canvas = $('#view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 1);
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// Soft shadow edges need sixteen looks at the shadow map, but most of a picture is plainly in the light or plainly out of it.
// Six looks settle those; only the edges pay for all sixteen, with exactly the same result.
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \)[\s\S]*?(?=#elif defined\( SHADOWMAP_TYPE_VSM \))/, `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
  vec2 tx=1./shadowMapSize,uv=shadowCoord.xy,f=fract(uv*shadowMapSize+.5);uv-=f*tx;float z=shadowCoord.z;vec2 X=vec2(tx.x,0.),Y=vec2(0.,tx.y);
  float a=texture2DCompare(shadowMap,uv-tx,z),b=texture2DCompare(shadowMap,uv+2.*X-Y,z),c=texture2DCompare(shadowMap,uv-X+2.*Y,z),d=texture2DCompare(shadowMap,uv+2.*tx,z),m=texture2DCompare(shadowMap,uv,z),n=texture2DCompare(shadowMap,uv+tx,z),t=a+b+c+d+m+n;
  if(t<.5)shadow=0.;else if(t>5.5)shadow=1.;else shadow=(m+n+texture2DCompare(shadowMap,uv+X,z)+texture2DCompare(shadowMap,uv+Y,z)
    +mix(texture2DCompare(shadowMap,uv-X,z),texture2DCompare(shadowMap,uv+2.*X,z),f.x)+mix(texture2DCompare(shadowMap,uv-X+Y,z),texture2DCompare(shadowMap,uv+2.*X+Y,z),f.x)
    +mix(texture2DCompare(shadowMap,uv-Y,z),texture2DCompare(shadowMap,uv+2.*Y,z),f.y)+mix(texture2DCompare(shadowMap,uv+X-Y,z),texture2DCompare(shadowMap,uv+X+2.*Y,z),f.y)
    +mix(mix(a,b,f.x),mix(c,d,f.x),f.y))/9.;
`);
const scene = new THREE.Scene(), glassScene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(26, 1, .5, 80);

const canvasTex = (w, h, fill) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = fill; g.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.flipY = false;
  return { c, g, t, worn: 0 };   // worn: how much there is left to mend
};
const snowMask = canvasTex(256, 256, '#fff');            // top-down: white = snow still lying there
const fogMask = canvasTex(1024, 320, '#fff');            // around the glass: white = still misted
fogMask.t.wrapS = THREE.RepeatWrapping;

// 256 x 256 random values; each texel also carries its right, upper and diagonal neighbour
const noiseTex = (() => { const n = 256, r = rng(90210), v = Uint8Array.from({ length: n * n }, () => r() * 256), d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, X = (x + 1) & 255, Y = (y + 1) & 255; d[i] = v[y * n + x]; d[i + 1] = v[y * n + X]; d[i + 2] = v[Y * n + x]; d[i + 3] = v[Y * n + X]; } const t = new THREE.DataTexture(d, n, n); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const U = {
  tNz: { value: noiseTex },
  uTime: { value: 0 }, uWind: { value: .2 }, uSnow: { value: 0 }, uWet: { value: 0 }, uHaze: { value: 0 }, uNight: { value: 0 }, uFlash: { value: 0 },
  uLevel: { value: -.04 }, uIce: { value: 0 }, uRain: { value: 0 }, uDist: { value: 16 },
  uSnowTex: { value: snowMask.t }, uHeightTex: { value: null },
  uTop: { value: pal[0] }, uMid: { value: pal[1] }, uHor: { value: pal[2] }, uKey: { value: pal[3] }, uAmb: { value: pal[4] }, uGrd: { value: pal[5] },
  uSunDir: { value: V(.4, .8, .4) }, uMoss: { value: 1 }, uPart: { value: new THREE.Vector4(0, 0, 0, 1) }, uPartK: { value: 0 }, uPartN: { value: 0 },
  uTA: { value: new THREE.Color() }, uTB: { value: new THREE.Color() }, uTC: { value: new THREE.Color() }, uTS: { value: new THREE.Color() },
  uS0: { value: new THREE.Color() }, uS1: { value: new THREE.Color() }, uS2: { value: new THREE.Color() }, uS3: { value: new THREE.Color() },
};

const BUMP = `
// value noise with its exact slope, so relief stays smooth at any distance: x = height, yzw = gradient
vec4 slope3(vec3 p){vec3 i=floor(p),f=p-i,u=f*f*(3.-2.*f),du=6.*f*(1.-f);ivec3 q3=ivec3(i);ivec2 q=q3.xy+q3.z*ivec2(37,17);vec4 lo=texelFetch(tNz,q&255,0),hi=texelFetch(tNz,(q+ivec2(37,17))&255,0);float a=lo.x,b=lo.y,c=lo.z,d=lo.w,e=hi.x,g=hi.y,h=hi.z,k=hi.w;
  float k1=b-a,k2=c-a,k3=e-a,k4=a-b-c+d,k5=a-c-e+h,k6=a-b-e+g,k7=-a+b+c-d+e-g-h+k;return vec4(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z,du*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y));}
vec3 tiltN(vec3 n,vec3 g){return normalize(n-(g-dot(g,n)*n));}`;
const NOISE = `
float hash11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float hash21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float hash31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
uniform highp sampler2D tNz;
// tNz holds the four random corners of a cell in one texel, so a lookup replaces four hashes (eight in 3D) and stays exact
float vnoise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec4 h=texelFetch(tNz,ivec2(i)&255,0);vec2 m=mix(h.xz,h.yw,f.x);return mix(m.x,m.y,f.y);}
float noise3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);ivec3 c=ivec3(i);ivec2 q=c.xy+c.z*ivec2(37,17);vec4 h=mix(texelFetch(tNz,q&255,0),texelFetch(tNz,(q+ivec2(37,17))&255,0),f.z);vec2 m=mix(h.xz,h.yw,f.x);return mix(m.x,m.y,f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vnoise(p);p=p*2.03+17.1;a*=.5;}return s;}
float fbm3(vec3 p){return noise3(p)*.55+noise3(p*2.1+7.)*.28+noise3(p*4.3+3.)*.17;}
`;
// final look: soft shoulder so authored colours survive, a touch of saturation, then sRGB
const TONE = `
vec3 shoulder(vec3 x){vec3 a=vec3(.62);vec3 y=max(x-a,0.);return mix(x,a+(1.-a)*(1.-exp(-y/(1.-a))),step(a,x));}
vec3 toDisplay(vec3 c){float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,1.12),0.);c=shoulder(c);return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));}
`;
const WORLD_U = 'uniform float uTime,uWind,uSnow,uWet,uHaze,uNight,uFlash,uLevel,uIce,uRain,uDist;uniform sampler2D uSnowTex;uniform vec3 uTop,uMid,uHor,uKey,uAmb,uGrd,uSunDir,uTA,uTB,uTC,uTS,uS0,uS1,uS2,uS3;';

const EXTRA_GLSL = {
  rock: 'uniform float uMoss;', plant: 'uniform mat3 normalMatrix;', creature: 'uniform mat3 normalMatrix;',
  soil: 'const vec2 NEST[7]=vec2[7](vec2(-.08,.3),vec2(.02,-.1),vec2(.3,-.27),vec2(-.02,-.44),vec2(-.34,-.36),vec2(.62,-.4),vec2(.86,-.24));',
};
// Give a standard material the pocket weather: sway, settling snow, wetness, haze and a rim of sky light.
// kind: 'plant' | 'terrain' | 'soil' | 'solid' | 'creature'
function weather(mat, kind = 'solid') {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    const sway = kind === 'plant';
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${WORLD_U}\n${NOISE}\nvarying vec3 vW,vL;${sway ? 'attribute float sway;uniform vec4 uPart;uniform float uPartK,uPartN;' : ''}${kind === 'soil' ? 'attribute float topY;varying float vTop;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vL=position;
        ${sway ? `
        #ifdef USE_INSTANCING
          vec3 org=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;transformed*=1.-uSnow*.5;float pr_=.24,pt_=1.;
        #else
          vec3 org=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;float pr_=.36*length(modelMatrix[0].xyz);vec2 po_=org.xz-uPart.xy;float pt_=smoothstep(mix(.1,-.14,uPartN),mix(.24,-.02,uPartN),dot(po_,uPart.zw));
        #endif
        if(uPartK>.001){vec2 pd_=org.xz-uPart.xy;float al_=clamp(dot(pd_,uPart.zw),0.,2.6);transformed*=1.-uPartK*pt_*.93*smoothstep(pr_+.1,pr_*.7,length(pd_-uPart.zw*al_));}
        float gust=vnoise(org.xz*.7-vec2(uTime*(.5+uWind*1.6),uTime*.3));
        float w1=sin(uTime*(1.1+uWind*2.2)+org.x*2.3+org.z*1.7+position.y*1.5);
        transformed.x+=sway*(uWind*(.35+.9*gust)*.55+w1*(.03+.09*uWind));
        transformed.z+=sway*(cos(uTime*1.3+org.z*2.1)*(.025+.06*uWind));
        transformed.y-=sway*uSnow*.05;` : ''}
        ${kind === 'terrain' ? 'transformed.y+=uSnow*texture2D(uSnowTex,position.xz/6.4+.5).r*.11;' : ''}
        ${kind === 'soil' ? 'vTop=topY+uSnow*.11;if(uv.y>.5)transformed.y+=uSnow*texture2D(uSnowTex,position.xz/6.4+.5).r*.11;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wp_=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wp_=instanceMatrix*wp_;
        #endif
        vW=(modelMatrix*wp_).xyz;`);
    const surf = {
      terrain: `
        float n1=fbm(vW.xz*1.25),n2=vnoise(vW.xz*8.),n3=fbm(vW.xz*2.2+9.);
        vec3 g=mix(uTA,uTB,smoothstep(.32,.66,n1));g=mix(g,uTC,smoothstep(.5,.74,n3)*.75);
        float n4=vnoise(vW.xz*27.),n5=fbm(vW.xz*15.);
        g*=.8+.22*n2+.2*n5;g=mix(g,uTB*1.12,smoothstep(.72,.86,n4)*.4);
        vec2 li=floor(vW.xz*15.),lf=fract(vW.xz*15.)-.5;float lh=hash21(li);lf-=(vec2(hash21(li+2.),hash21(li+5.))-.5)*.6;float la=lh*6.28;lf=mat2(cos(la),sin(la),-sin(la),cos(la))*lf;
        g=mix(g,mix(uS1*1.35,uTS,hash21(li+8.)),smoothstep(.2,.13,length(lf*vec2(1.,2.1)))*step(.8,lh)*.7);
        g=mix(g,uS1*1.15,smoothstep(.62,.74,fbm(vW.xz*3.1+21.))*.45);
        float hh=vW.y-uLevel;
        g=mix(g,uTS*(.9+.2*n2),smoothstep(.17,.03,hh+(n1-.5)*.14));
        float peb=vnoise(vW.xz*21.);g=mix(g,uS3*(.7+.6*peb),smoothstep(.6,.72,peb)*smoothstep(.13,.02,hh)*.8*smoothstep(.6,.85,wn_.y));
        g=mix(g,uTS*.42,smoothstep(.02,-.3,hh));
        diffuseColor.rgb=g;
        vec4 t1=slope3(vW*13.),t2=slope3(vW*31.);normal=tiltN(normal,(viewMatrix*vec4(t1.yzw*.42+t2.yzw*.26,0.)).xyz*(1.-uSnow*.75));`,
      soil: `
        float wob=(noise3(vW*1.3)-.5)*.2+(noise3(vW*5.)-.5)*.05,y=vW.y+wob;
        vec3 c=uS0;
        c=mix(c,uS1,smoothstep(-.2,-.23,y));c=mix(c,uS2,smoothstep(-.52,-.54,y));c=mix(c,uS3,smoothstep(-.86,-.88,y));
        float ang=atan(vW.x,vW.z)*19.;vec2 gp=vec2(ang,vW.y*6.2);vec2 ip=floor(gp),fp=fract(gp);float md=9.,mid=0.;vec2 mq=vec2(0.);
        if(y<-.8)for(int i=-1;i<=1;i++)for(int k=-1;k<=1;k++){vec2 o=vec2(float(i),float(k)),hc=ip+o;vec2 q=o+vec2(hash21(hc),hash21(hc+5.3))-fp;float d=dot(q,q);if(d<md){md=d;mq=q;mid=hash21(hc+1.7);}}
        float peb=smoothstep(-.84,-.9,y);
        c*=mix(.86+.3*noise3(vW*22.),(.68+.55*mid)*smoothstep(.62,.1,md)+.22,peb);
        c*=mix(1.,.55+.45*smoothstep(.0,.3,md),step(-.52,y)*0.);
        vec2 s2=vec2(atan(vW.x,vW.z)*3.,vW.y);
        float small=vnoise(s2*vec2(17.,21.));c*=1.-.22*smoothstep(.7,.8,small)*step(-.52,y);vec2 sg=s2*vec2(3.4,4.6),si=floor(sg),sf=fract(sg)-.5;float sh=hash21(si+2.),sa=hash21(si+7.)*3.1416;sf-=(vec2(hash21(si+4.),hash21(si+9.))-.5)*.5;sf=mat2(cos(sa),sin(sa),-sin(sa),cos(sa))*sf*vec2(1.,1.5);float sr=length(sf)*(1.+.25*(vnoise(sg*5.)-.5));float pebs=smoothstep(.2,.16,sr/(.5+hash21(si+3.)*.7))*step(.62,sh)*step(-.5,y);c=mix(c,uS3*(.6+.5*hash21(si+12.))*(1.25-sr*2.2),pebs);
        float rt=abs(vnoise(vec2(s2.x*5.+sin(s2.y*9.)*.35,s2.y*1.7))-.5);c=mix(c,uTS*.82,smoothstep(.035,.008,rt)*smoothstep(-.62,-.1,vW.y)*.62);
        vec2 fc=vec2(floor(s2.x/2.35+.5),0.);vec2 fp2=vec2(s2.x-fc.x*2.35-(hash21(fc)-.5)*1.1,s2.y+.71-(hash21(fc+3.)-.5)*.1);float fr2=length(fp2);float fa=atan(fp2.y,fp2.x);float sp2=fract(log(max(fr2,.004))*1.75-fa/6.2831853);
        float foss=smoothstep(.115,.1,fr2);c=mix(c,mix(uTS*1.02,uS1*.72,smoothstep(.16,.03,abs(sp2-.5))+.35*smoothstep(.75,1.,sin(fa*16.+log(max(fr2,.01))*9.))),foss*.92);
        float tun=9.,ant=0.;float cell=floor(s2.x/4.7+.5);vec2 ap=vec2(s2.x-cell*4.7-.8,s2.y);
        if(ap.x>-.7&&ap.x<1.2){for(int i=0;i<6;i++){vec2 A=NEST[i],B=NEST[i+1];if(i==4){A=NEST[2];}vec2 pa=ap-A,ba=B-A;float hh2=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);tun=min(tun,length(pa-ba*hh2)-.02-.007*vnoise(ap*30.));
          float at=fract(uTime*.05*(1.+float(i)*.13)+float(i)*.37);at=mod(float(i),2.)<.5?at:1.-at;vec2 ad=ap-mix(A,B,at);vec2 dn=normalize(ba);ad=vec2(dot(ad,dn),dot(ad,vec2(-dn.y,dn.x)));ant=max(ant,max(smoothstep(.0095,.006,length(ad)),max(smoothstep(.0085,.005,length(ad-vec2(.013,0.))),smoothstep(.011,.007,length((ad+vec2(.016,0.))*vec2(.8,1.))))));}
        for(int i=2;i<7;i+=2){vec2 q=(ap-NEST[i])*vec2(.62,1.);tun=min(tun,length(q)-.05);}}
        float hole=smoothstep(.006+fwidth(vW.y),-.004,tun);c=mix(c,uS0*.38,hole);c*=1.-.3*smoothstep(.03,.0,tun)*(1.-hole);c=mix(c,vec3(.035,.02,.018),ant*hole);
        vec3 tg=vec3(vW.z,0.,-vW.x)/3.;vec4 t1=slope3(vW*19.);normal=tiltN(normal,(viewMatrix*vec4(t1.yzw*.14*(1.-peb)-(tg*mq.x+vec3(0.,mq.y,0.))*peb*1.5,0.)).xyz);
        float moss=smoothstep(.16,.05,vTop-vW.y+wob*.5);c=mix(c,uTA*.92,moss);
        float damp_=smoothstep(uLevel+.05,uLevel-.4,vW.y)*.22;c*=1.-damp_;
        c=mix(c,vec3(.53,.59,.70),smoothstep(.12,.1,vTop-vW.y)*smoothstep(.3,.8,uSnow));
        diffuseColor.rgb=c;`,
      rock: `
        float r1=fbm3(vW*5.),r2=noise3(vW*26.),r3=abs(noise3(vW*vec3(7.,16.,7.)+3.)-.5);
        diffuseColor.rgb*=.62+.62*r1+.18*r2;diffuseColor.rgb*=1.-.45*smoothstep(.05,.0,r3);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.76,.6),smoothstep(.71,.76,noise3(vW*13.+8.))*.55);
        float ms=smoothstep(.42,.72,wn_.y*.6+r1*.62)*uMoss;diffuseColor.rgb=mix(diffuseColor.rgb,mix(uTA,uTB,r2)*(.7+.5*noise3(vW*40.)),ms);
        vec4 t1=slope3(vW*8.),t2=slope3(vW*24.);normal=tiltN(normal,(viewMatrix*vec4(t1.yzw*.4+t2.yzw*(.22+ms*.3),0.)).xyz);`,
      plant: `
        float g1=noise3(vL*vec3(38.,13.,38.)),g2=noise3(vL*7.);diffuseColor.rgb*=.8+.28*g1+.16*g2;
        float barky=smoothstep(.06,.0,diffuseColor.g-diffuseColor.r*1.02)*step(diffuseColor.r,.24)*step(diffuseColor.b,diffuseColor.r);
        vec4 t1=slope3(vL*vec3(46.,9.,46.));normal=tiltN(normal,normalMatrix*(t1.yzw*vec3(1.,.2,1.))*sign(t1.x-.5)*barky*.7);diffuseColor.rgb*=1.-barky*.35*smoothstep(.12,.0,abs(t1.x-.5));`,
      creature: `
        vec4 t1=slope3(vL*vec3(58.,58.,23.));float f1=t1.x,f2=noise3(vL*vec3(17.,17.,9.));float dk=step(.012,dot(diffuseColor.rgb,vec3(.33)));
        diffuseColor.rgb*=mix(1.,.84+.22*f1+.12*f2,dk);normal=tiltN(normal,normalMatrix*(t1.yzw*vec3(1.,1.,.4))*dk*.3);`,
    }[kind] || '';
    const snowy = kind === 'creature' ? '' : kind === 'soil' ? '' : `
        float up_=wn_.y*.78+(vnoise(vW.xz*4.3)-.5)*.5+(vnoise(vW.xz*17.)-.5)*.14;
        float ma_=${kind === 'terrain' ? 'texture2D(uSnowTex,vW.xz/6.4+.5).r*smoothstep(-.02,.04,vW.y-uLevel)' : '1.'};
        float th_=mix(1.35,${kind === 'terrain' ? '.02' : '.28'},uSnow);
        float sk_=smoothstep(th_,th_+.16,up_)*${kind === 'terrain' ? 'smoothstep(.25,.6,ma_)' : 'ma_'};
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.53,.59,.70)*(.9+.12*vnoise(vW.xz*9.)),sk_);roughnessFactor=mix(roughnessFactor,.82,sk_);
        ${kind === 'terrain' ? `vec2 e_=vec2(.0045,0.);vec2 t_=vW.xz/6.4+.5;vec2 gr_=vec2(texture2D(uSnowTex,t_+e_.xy).r-texture2D(uSnowTex,t_-e_.xy).r,texture2D(uSnowTex,t_+e_.yx).r-texture2D(uSnowTex,t_-e_.yx).r);
        normal=normalize(normal-(viewMatrix*vec4(gr_.x,0.,gr_.y,0.)).xyz*uSnow*.75);` : ''}`;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${WORLD_U}\n${NOISE}\n${BUMP}\nvarying vec3 vW,vL;${kind === 'soil' ? 'varying float vTop;' : ''}${EXTRA_GLSL[kind] || ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${kind === 'plant' ? 'normal=normalize(vNormal);' : ''}
        vec3 wn_=inverseTransformDirection(normal,viewMatrix);
        ${surf}
        diffuseColor.rgb*=1.-uWet*${kind === 'creature' ? '.05' : '.22'};
        roughnessFactor=mix(roughnessFactor,.32,uWet*smoothstep(.2,.9,wn_.y)*${kind === 'creature' ? '.3' : '.75'});
        ${snowy}`)
      .replace('#include <opaque_fragment>', `
        float rim_=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        outgoingLight+=rim_*mix(uAmb,uKey,.4)*(.3+.7*max(wn_.y,0.))*${{ creature: '.42', rock: '.16', plant: '.3', terrain: '.1', soil: '.05', solid: '.2' }[kind]}*(1.-uNight*.45);
        ${kind === 'plant' ? 'outgoingLight+=diffuseColor.rgb*uKey*pow(max(dot(-normalize(vViewPosition),(viewMatrix*vec4(uSunDir,0.)).xyz),0.),3.)*.35*(1.-uNight);' : ''}
        float hz_=smoothstep(uDist-3.4,uDist+3.2,length(vViewPosition))*uHaze;
        outgoingLight=mix(outgoingLight,mix(uHor,uMid,.4)*(1.-uNight*.25),hz_*.85);
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'wt-' + kind;
  return mat;
}
const MAT = {
  plant: weather(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, side: THREE.DoubleSide }), 'plant'),
  rock: weather(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }), 'rock'),
  solid: weather(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), 'solid'),
  terrain: weather(new THREE.MeshStandardMaterial({ roughness: .95 }), 'terrain'),
  soil: weather(new THREE.MeshStandardMaterial({ roughness: .9 }), 'soil'),
  creature: weather(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, side: THREE.DoubleSide }), 'creature'),
  metal: weather(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .65 }), 'creature'),
  plinth: new THREE.MeshStandardMaterial({ roughness: .55 }),
  brass: new THREE.MeshStandardMaterial({ color: '#dcb869', metalness: .85, roughness: .3 }),
};
// turned wood, stone or crackled glaze on the stand
const grainU = { uGrain: { value: 1 }, tNz: U.tNz };
MAT.plinth.onBeforeCompile = s => {
  Object.assign(s.uniforms, grainU); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vL;uniform mat3 normalMatrix;uniform float uGrain;${NOISE}\n${BUMP}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    if(uGrain<1.5){float w=fbm3(vL*vec3(.9,2.4,.9))*2.2;float rg=length(vL.xy*vec2(1.,3.2)+vec2(.8,7.))*3.1+w*1.6;float ln=abs(fract(rg)-.5)*2.;float pore=noise3(vL*vec3(9.,70.,9.));float g=smoothstep(.0,1.,ln)*.34+pore*.2;diffuseColor.rgb*=.66+g+.3*fbm3(vL*3.);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.42,.36),smoothstep(.86,1.,ln)*.55+smoothstep(.72,.85,pore)*.28);normal=tiltN(normal,normalMatrix*slope3(vL*vec3(9.,70.,9.)).yzw*vec3(.02,.09,.02));roughnessFactor+=pore*.12;}
    else if(uGrain<2.5){float a=fbm3(vL*vec3(2.,9.,2.)),b=noise3(vL*34.);diffuseColor.rgb*=.7+.5*a+.16*b;normal=tiltN(normal,normalMatrix*(slope3(vL*vec3(4.,16.,4.)).yzw*.3+slope3(vL*30.).yzw*.2));}
    else if(uGrain<3.5){float k=min(abs(noise3(vL*5.2)-.5),abs(noise3(vL*9.+4.)-.5));diffuseColor.rgb*=.9+.22*fbm3(vL*2.);diffuseColor.rgb*=1.-.32*smoothstep(.012,.0,k);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.35,smoothstep(.62,.85,noise3(vL*21.))*.35);}
    else{float b=noise3(vL*vec3(5.,60.,5.));roughnessFactor+=b*.16;diffuseColor.rgb*=.86+.2*b;}`); };

// ── lights ──
const key = new THREE.DirectionalLight('#fff', 3);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0006; key.shadow.normalBias = .025; key.shadow.radius = 5;
Object.assign(key.shadow.camera, { left: -4.3, right: 4.3, top: 4.6, bottom: -4.6, near: 1, far: 26 });
const hemi = new THREE.HemisphereLight('#fff', '#888', 1.5);
const lens = new THREE.PointLight('#ffd27a', 0, 3.2, 1.6);           // burning glass, lightning rod, fireflies share it
scene.add(key, key.target, hemi, lens);

// ── backdrop: an out-of-focus version of the same weather, beyond the glass ──
const fsTri = new THREE.BufferGeometry();
fsTri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
fsTri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
const FSV = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}';
const backU = { ...U, uAsp: { value: 1 }, uYaw: { value: 0 }, uSunUv: { value: new THREE.Vector2(.3, .8) }, uCloud: { value: .2 }, uSnowF: { value: 0 }, uAurora: { value: 0 }, uSunset: { value: 0 }, uHz: { value: .46 }, uMill: { value: 0 } };
const backMat = new THREE.ShaderMaterial({
  uniforms: backU, vertexShader: FSV, depthTest: false, depthWrite: false,
  fragmentShader: `varying vec2 vUv;${WORLD_U}uniform float uAsp,uYaw,uCloud,uSnowF,uAurora,uHz,uMill;uniform vec2 uSunUv;${NOISE}
  float bx(vec2 q,vec2 c,vec2 h,float e){vec2 d=abs(q-c)-h;return smoothstep(e,-e,max(d.x,d.y));}
  float hillA(float x){return uHz+.05+.075*(vnoise(vec2(x*2.3+1.,7.))-.5)+.02*(vnoise(vec2(x*7.,3.))-.5);}
  float trees(float x,float n,float s){float a=0.;for(int k=0;k<3;k++){float q=x*n+float(k)*.37,i=floor(q),h=hash21(vec2(i,s+float(k)*3.1));float w=abs(fract(q)-.5-(hash21(vec2(i,s+9.))-.5)*.3);float t=mix(max(0.,1.-w*3.4),sqrt(max(0.,1.-w*w*8.))*.72,step(.55,hash21(vec2(i,s+4.))));a=max(a,t*(.35+.65*h)*step(.34,h));n*=1.63;}return a;}
  vec4 cottage(vec2 q,float lit){float e=.05;vec3 k=mix(vec3(.93,.88,.78),uHor,.25)*(.94-.5*uNight);float a=bx(q,vec2(0.,.27),vec2(.52,.3),e);k*=.9+.1*smoothstep(-.5,.5,-q.x);
    float ch=bx(q,vec2(.27,.86),vec2(.07,.18),e*.8);k=mix(k,vec3(.55,.38,.32)*(1.-.5*uNight),ch);a=max(a,ch);
    float rf=smoothstep(e,-e,max(abs(q.x)-.66+(q.y-.52)*.62,max(.5-q.y,q.y-.98)));vec3 rc=mix(vec3(.62,.36,.27),uHor*1.05,uSnow*.8)*(1.-.5*uNight)*(.88+.12*step(.5,fract(q.y*9.)));k=mix(k,rc,rf);a=max(a,rf);
    float dr=bx(q,vec2(.02,.16),vec2(.075,.17),.03),w=bx(q,vec2(-.28,.29),vec2(.095,.09),.03)+bx(q,vec2(.3,.29),vec2(.095,.09),.03);k=mix(k,vec3(.3,.36,.34)*(1.-.4*uNight),dr);k=mix(k,mix(vec3(.38,.48,.52),vec3(1.9,1.25,.5),lit),clamp(w,0.,1.));k+=vec3(1.,.55,.18)*lit*uNight*.28*exp(-dot(q-vec2(0.,.28),q-vec2(0.,.28))*2.);return vec4(k,clamp(a,0.,1.));}
  vec4 mill(vec2 q,float lit){float e=.035;float tw=mix(.21,.125,clamp(q.y,0.,1.));float a=smoothstep(e,-e,max(abs(q.x)-tw,max(-q.y-.05,q.y-1.)));vec3 k=mix(vec3(.92,.88,.8),uHor,.25)*(.95-.5*uNight)*(.86+.2*smoothstep(.2,-.2,q.x));k=mix(k,k*.7,bx(q,vec2(0.,.72),vec2(.2,.02),.02));k=mix(k,mix(vec3(.38,.48,.52),vec3(1.9,1.25,.5),lit),bx(q,vec2(0.,.45),vec2(.04,.055),.02));k=mix(k,vec3(.35,.3,.27)*(1.-.4*uNight),bx(q,vec2(0.,.1),vec2(.06,.13),.025));
    float cp=smoothstep(e,-e,length((q-vec2(0.,1.))*vec2(1.,.9))-.15)*step(.98,q.y);k=mix(k,vec3(.52,.32,.26)*(1.-.45*uNight),cp);a=max(a,cp);vec2 r=q-vec2(0.,1.06);float cs=cos(uMill),sn=sin(uMill);r=mat2(cs,sn,-sn,cs)*r;if(abs(r.x)>abs(r.y))r=vec2(-r.y,r.x);r*=sign(r.y+1e-5);
    float sp=smoothstep(.02,.0,abs(r.x)-.012)*step(r.y,.92),sl=smoothstep(.02,.0,abs(r.x-.075)-.062)*smoothstep(.02,.0,abs(r.y-.55)-.34);sl*=.62+.38*step(.3,fract(r.y*13.));vec3 bc=mix(vec3(.97,.94,.86),uHor,.15)*(1.-.5*uNight);float bl=max(sl,sp);k=mix(k,mix(vec3(.4,.3,.24),bc,sl),bl);a=max(a,bl);return vec4(k,a);}
  float bokeh(vec2 p,float n,float r,float t){p.y+=t;vec2 i=floor(p*n),f=fract(p*n)-.5;float h=hash21(i);vec2 o=(vec2(hash21(i+3.),hash21(i+9.))-.5)*.28;r*=.55+.45*h;float d=length(f-o);return smoothstep(r,r*.72,d)*(.35+.65*smoothstep(r*.4,r,d))*step(.62,h)*h;}
  void main(){vec2 p=vec2((vUv.x-.5)*uAsp,vUv.y);float y=p.y;
    vec3 c=mix(uHor,uMid,smoothstep(.3,.62,y));c=mix(c,uTop,smoothstep(.52,1.08,y));
    vec2 sd=p-vec2((uSunUv.x-.5)*uAsp,uSunUv.y);float g=dot(sd,sd);
    c+=uKey*(exp(-g*7.)*.34+exp(-g*60.)*.3)*(1.-uCloud*.75)*(1.-uNight*.55);
    float x=p.x+uYaw*.55;
    float cl=fbm(vec2(x*1.5+uTime*.008*(1.+uWind*3.),y*3.1));
    c=mix(c,mix(uHor,uAmb,.4)*(1.04-.45*uNight),smoothstep(.42,.8,cl)*smoothstep(.34,.62,y)*uCloud*.62);
    if(uAurora>.01){float a=0.;for(int i=0;i<3;i++){float fi=float(i);float w=.62+fi*.1+.09*sin(x*2.2+uTime*.13+fi*2.)+.05*fbm(vec2(x*3.+uTime*.05,fi));a+=smoothstep(w-.01,w+.03,y)*exp(-(y-w)*(7.-fi))*(.55+.45*vnoise(vec2(x*13.+fi*9.,uTime*.35)));}
      c+=mix(vec3(.1,.95,.55),vec3(.45,.35,.95),smoothstep(.65,1.,y))*a*uAurora*.42;}
    float st=0.;vec2 sp=vec2(x,y)*26.;vec2 si=floor(sp);float sh=hash21(si);vec2 so=vec2(hash21(si+1.3),hash21(si+7.7))*.6+.2;
    st=smoothstep(.13,.0,length(fract(sp)-so))*step(.8,sh)*(.5+.5*sin(uTime*(1.+sh*2.)+sh*40.));
    c+=vec3(.75,.85,1.)*st*uNight*(1.-uCloud)*smoothstep(.45,.75,y)*.75;
    // the country beyond: far hills, fields, a cottage with a lit window and a windmill that turns with the real wind
    float day=(1.-uNight)*(1.-uSnow*.7);vec3 lit3=mix(vec3(.86),clamp(uKey,0.,1.3),.5)*mix(1.,.72,uCloud);vec3 far=mix(uHor,uTop,.2),land=mix(mix(uTop,uGrd,.55),uHor,.2);far=mix(far,vec3(.55,.68,.62)*lit3,day*.3);land=mix(land,vec3(.4,.56,.24)*lit3,day*.72);float dim=1.-uNight*.3;
    {float h=uHz+.1+.12*(fbm(vec2(x*1.7+3.,1.))-.5);vec3 hc=mix(far,mix(uTop,uHor,.45),.5)*mix(1.,.86,uNight);hc=mix(hc,uHor*1.08,uSnow*.5*smoothstep(h-.07,h,y+.02*vnoise(vec2(x*30.,2.))));c=mix(c,hc,smoothstep(h+.004,h-.004,y)*(1.-uHaze*.75)*.8);}
    {float h=hillA(x);float t=trees(x,26.,2.)*.02;vec3 hc=mix(land,far,.32);vec2 fd=vec2(x*5.+(h-y)*9.,(h-y)*26.);float fi=hash21(floor(fd));hc=mix(hc,mix(vec3(.8,.72,.34),vec3(.36,.56,.3),step(.4,fi))*lit3,day*.3*step(.45,fract(fi*7.)));hc*=.9+.2*fi;hc*=1.-.07*step(.55,fi)*smoothstep(.3,.5,abs(fract(fd.x*7.)-.5));hc=mix(hc,uHor*1.1,uSnow*.55);
      c=mix(c,hc*dim,smoothstep(h+.003,h-.003,y)*(1.-uHaze*.7));c=mix(c,mix(land*.72,far,.32)*dim,smoothstep(h+t+.003,h+t-.003,y)*smoothstep(h-.012,h-.002,y)*(1.-uHaze*.7));}
    {float px=p.x+uYaw*.3,vs=mix(.62,1.,smoothstep(.5,1.1,uAsp));vec2 b=vec2(-mix(.43,.385,smoothstep(.5,1.1,uAsp))*uAsp,0.);b.y=hillA(b.x-uYaw*.3+uYaw*.55)-.012;float lit=smoothstep(.25,.7,max(uNight,uCloud*.35));vec4 q=cottage((vec2(px,y)-b)/(.064*vs),lit);c=mix(c,q.rgb,q.a*(1.-uHaze*.65));
     q=cottage((vec2(px,y)-b-vec2(.085,-.012)*vs)/(.045*vs),lit*.8);c=mix(c,q.rgb,q.a*(1.-uHaze*.65));
     vec2 sq=(vec2(px,y)-b)/(.064*vs)-vec2(.27,1.0);float st=sq.y/2.6;float sx=sq.x-uWind*2.2*st*st-.16*sin(st*7.-uTime*.7)*st;float sw=.07+.3*st;c=mix(c,mix(uHor,vec3(1.),.45)*(1.-uNight*.5),exp(-sx*sx/(sw*sw))*smoothstep(0.,.06,st)*pow(max(0.,1.-st),1.4)*.5);
     vec2 m=vec2(mix(.4,.37,smoothstep(.5,1.1,uAsp))*uAsp,0.);m.y=hillA(m.x-uYaw*.3+uYaw*.55)-.008;q=mill((vec2(px,y)-m)/(.09*vs),lit);c=mix(c,q.rgb,q.a*(1.-uHaze*.65));}
    {float h=uHz+.012+.05*(vnoise(vec2(x*1.9+9.,3.))-.5);float t=trees(x+.3,11.,5.)*.055*smoothstep(.12,.5,abs(p.x)/uAsp+.12)*(1.-.75*exp(-pow(abs(p.x+.36*uAsp)*9.,4.)));vec3 hc=land*.86;hc*=.9+.2*fbm(vec2(x*16.,y*34.));hc=mix(hc,uHor*1.08,uSnow*.5);c=mix(c,hc*dim,smoothstep(h+.004,h-.004,y)*(1.-uHaze*.45));c=mix(c,mix(land*.6,uHor,.12+uSnow*.25)*dim*(.86+.3*vnoise(vec2(x*50.,y*50.))),smoothstep(h+t+.005,h+t-.005,y)*smoothstep(h-.02,h,y)*(1.-uHaze*.5));}
    vec3 tb=mix(uHor,uGrd,.3)*(1.-uNight*.12);c=mix(c,tb,smoothstep(uHz+.002,uHz-.07,y));
    {vec2 bp=vec2(mod(uTime*.0035*(1.+uWind*2.)+.62,1.5)-.75,.77+.012*sin(uTime*.21));vec2 q=(vec2(p.x/uAsp,y)-bp)*vec2(uAsp,1.)/.03;float r=length(q*vec2(1.,.92));float e=smoothstep(1.06,.96,r);vec3 k=mix(vec3(.86,.35,.28),vec3(.98,.88,.66),step(.0,sin(asin(clamp(q.x/sqrt(max(1.-q.y*q.y*.85,.05)),-1.,1.))*6.)));k*=.72+.36*smoothstep(-1.,1.,q.x*.4+q.y);
     float bk=smoothstep(.05,.0,abs(q.x)-.22)*smoothstep(.05,.0,abs(q.y+1.62)-.14),rp=smoothstep(.06,.0,abs(abs(q.x)-.22-(q.y+1.5)*.55))*step(-1.5,q.y)*step(q.y,-.75);float a=max(e,max(bk,rp*.7));c=mix(c,mix(mix(vec3(.45,.3,.2),k,e),uHor,.22)*(1.-uNight*.5),a*(1.-smoothstep(0.,.5,uNight))*smoothstep(.8,.35,uCloud)*(1.-uHaze));}
    float bk=bokeh(p+vec2(uYaw*.4,0.),5.,.34,uTime*.012*uSnowF)+bokeh(p*1.3+4.+vec2(uYaw*.5,0.),7.,.36,uTime*.02*uSnowF);
    c+=mix(uKey,vec3(1.),uSnowF)*bk*(.05+.1*uSnowF+.1*uNight)*smoothstep(.1,.5,y);
    c+=uFlash*vec3(.5,.52,.72)*(.35+.65*smoothstep(.3,1.,y));
    gl_FragColor=vec4(c,1.);}`,
});
// the view is painted into its own picture, at most every other frame, and hung behind everything that is solid
const backdrop = new THREE.Mesh(fsTri, new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: FSV, depthWrite: false, fragmentShader: `varying vec2 vUv;uniform sampler2D t;
  // a whisper of grain, finer than the picture can store, keeps the sky free of bands
  void main(){float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;gl_FragColor=vec4(texture2D(t,vUv).rgb*(1.+n*vec3(.014,.014,.028)),1.);}` }));
backdrop.frustumCulled = false; backdrop.renderOrder = 9; scene.add(backdrop);

// ── table and plinth ──
// the grain never changes, so it is drawn once and kept
const woodMat = new THREE.ShaderMaterial({ uniforms: { tNz: U.tNz }, vertexShader: FSV, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 vUv;${NOISE}
  void main(){vec2 lp=(vUv-.5)*vec2(20.,16.);vec3 b=vec3(1.);float pz=lp.y*.42+.13;float pid=floor(pz);float gx=lp.x*.7+hash11(pid+9.)*20.;float gr=fbm(vec2(gx,pz*17.))*.6+fbm(vec2(gx*3.,pz*60.))*.4;float kn=abs(fract((fbm(vec2(gx*.7,pz*5.))+pz)*5.)-.5)*2.;b*=.74+.34*gr+.12*kn+.12*(hash11(pid)-.5);{vec2 kq=vec2(gx*.42,pz);vec2 ki=floor(kq);if(hash21(ki+4.)>.72){vec2 kf=(fract(kq)-.5-(vec2(hash21(ki),hash21(ki+2.))-.5)*.4)*vec2(2.4,1.);float kr=length(kf);b*=1.-.38*smoothstep(.1,.03,kr)-.12*smoothstep(.4,1.,sin(kr*90.))*smoothstep(.3,.08,kr);}}b*=1.-.3*smoothstep(.035,.0,abs(fract(pz)-.0))-.3*smoothstep(.965,1.,fract(pz));gl_FragColor=vec4(b/1.7,1.);}` });
const table = new THREE.Mesh(new THREE.CircleGeometry(13, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  uniforms: { ...U, uSh: { value: 1 }, uTurn: { value: 0 }, tWood: { value: null }, uObj: { value: Array.from({ length: 8 }, () => new THREE.Vector4(99, 99, .1, 0)) } }, transparent: true, depthWrite: false,
  vertexShader: 'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
  fragmentShader: `varying vec3 vW;uniform float uTurn;uniform sampler2D tWood;uniform vec4 uObj[8];${WORLD_U}${NOISE}
  void main(){float r=length(vW.xz);float tc=cos(uTurn),ts=sin(uTurn);vec2 lp=vec2(vW.x*tc-vW.z*ts,vW.x*ts+vW.z*tc);vec3 b=mix(uHor,uGrd,.3)*(1.-uNight*.12);
    b*=texture2D(tWood,lp/vec2(20.,16.)+.5).r*1.7;
    vec2 sd=-uSunDir.xz/max(uSunDir.y,.35);float len=clamp(length(sd),.0,2.2);vec2 dir=normalize(sd+1e-4);
    float along=dot(vW.xz,dir),side=length(vW.xz-dir*along);float t=clamp(along/(1.5+len*2.6),0.,1.);
    float cone=smoothstep(3.9+t*.6,2.9-t*.4,side)*smoothstep(3.4+len*3.6,1.5,along)*smoothstep(-3.6,-2.6,along);
    float contact=smoothstep(4.4,3.2,r);
    float sh=max(contact*.55,cone*.34*(1.-uHaze*.6));b*=1.-sh;
    // whatever stands on the wood
    {vec2 dl=vec2(dir.x*tc-dir.y*ts,dir.x*ts+dir.y*tc);float os=0.;for(int i=0;i<8;i++){vec4 o=uObj[i];vec2 q=lp-o.xy;float L=o.w*min(len,1.25),a=clamp(dot(q,dl),0.,L),d=length(q-dl*a),k=a/max(L,.01);float w=o.z*(1.-.25*k);os=max(os,smoothstep(w*(1.12+.25*k),w*(.8-.3*k),d)*(1.-.55*k)*.62);os=max(os,smoothstep(o.z*1.35,o.z*.7,length(q))*.6);}b*=1.-os*(1.-sh)*(1.-uHaze*.4);}
    // light thrown through the glass onto the table
    float ca=pow(noise3(vec3(vW.xz*1.9,uTime*.12)),2.)*smoothstep(3.2,3.9,along)*smoothstep(1.9,.2,side)*smoothstep(8.,4.5,along);b+=uKey*ca*.5*(1.-uNight*.6)*(1.-uHaze);
    b+=uFlash*.12;
    gl_FragColor=vec4(b,smoothstep(12.5,5.2,r));}`,
}));
table.position.y = -2.32; table.renderOrder = -90; scene.add(table);

const plinth = new THREE.Group(); scene.add(plinth);
{
  const pts = [[0, -2.3], [3.42, -2.3], [3.52, -2.25], [3.54, -2.16], [3.46, -2.08], [3.3, -2.02], [3.26, -1.94], [3.3, -1.86], [3.5, -1.76], [3.56, -1.64], [3.54, -1.5], [3.46, -1.41], [3.34, -1.375], [3.24, -1.37], [3.22, -1.42], [2.9, -1.42]].map(p => new THREE.Vector2(...p));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 128), MAT.plinth);
  for (const [r, y, w] of [[3.28, -1.95, .022], [3.36, -1.39, .02], [3.53, -2.2, .014]]) { const b = new THREE.Mesh(new THREE.TorusGeometry(r, w, 10, 128).rotateX(Math.PI / 2), MAT.brass); b.position.y = y; plinth.add(b); }
  m.receiveShadow = true; m.castShadow = false; plinth.add(m);
}
// a small thermometer dial set in the plinth: the needle shows the real temperature
const dial = canvasTex(256, 256, '#fff'); dial.t.flipY = true; dial.t.colorSpace = THREE.SRGBColorSpace;
const dialG = new THREE.Group(), needle = new THREE.Mesh(new THREE.BoxGeometry(.022, .25, .012).translate(0, .09, 0), new THREE.MeshStandardMaterial({ color: '#c8402f', roughness: .4 }));
{
  const brass = MAT.brass;
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .785, s = new THREE.Mesh(new THREE.SphereGeometry(.022, 10, 8), brass); s.position.set(Math.cos(a) * .42, Math.sin(a) * .42, 0); dialG.add(s); }
  dialG.add(new THREE.Mesh(new THREE.CylinderGeometry(.46, .49, .07, 48).rotateX(Math.PI / 2).translate(0, 0, -.045), brass));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.36, .045, 14, 48), brass), face = new THREE.Mesh(new THREE.CircleGeometry(.35, 40), new THREE.MeshStandardMaterial({ map: dial.t, roughness: .6 }));
  const hub = new THREE.Mesh(new THREE.SphereGeometry(.035, 14, 10), brass);
  needle.position.z = .02; hub.position.z = .025; dialG.add(face, rim, needle, hub); dialG.position.set(0, -1.74, 3.6); dialG.rotation.x = -.06; plinth.add(dialG);
}
function drawDial(tempUnit) {
  const g = dial.g, f = tempUnit === 'F'; g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i <= 14; i++) {
    const t = -20 + i * 5, a = dialAngle(t); g.save(); g.rotate(-a); g.fillStyle = t <= 0 ? '#3f7fb0' : t >= 25 ? '#c8502f' : '#3a3632';
    g.fillRect(-2, -118, 4, i % 2 ? 12 : 20); if (!(i % 2)) { g.translate(0, -82); g.rotate(a); g.font = '600 27px "Averia Sans Libre", sans-serif'; g.fillText(f ? Math.round(t * 1.8 + 32) : t, 0, 0); } g.restore();
  }
  g.fillStyle = '#6b645a'; g.font = '400 25px "Averia Serif Libre", serif'; g.fillText(f ? '°F' : '°C', 0, 62); g.setTransform(1, 0, 0, 1, 0, 0); dial.t.needsUpdate = true;
}
const dialAngle = t => lerp(2.35, -2.35, clamp((t + 20) / 70));

// ── the glass ──
const vesselPts = [];
for (let i = 0; i <= 8; i++) vesselPts.push(new THREE.Vector2(GR, lerp(GY0, GY1, i / 8)));
for (let i = 1; i <= 36; i++) { const y = lerp(GY1, GY2, Math.sin(i / 36 * Math.PI / 2)); vesselPts.push(new THREE.Vector2(Math.max(domeR(y), .001), y)); }
const vesselGeo = new THREE.LatheGeometry(vesselPts, 112);
const glassV = 'varying vec3 vW,vN,vP;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;vN=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);vP=m.xyz;gl_Position=projectionMatrix*m;}';
const backGlass = new THREE.Mesh(vesselGeo, new THREE.ShaderMaterial({
  uniforms: U, vertexShader: glassV, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  fragmentShader: `varying vec3 vW,vN,vP;${WORLD_U}${NOISE}void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vP))),2.4);vec3 c=mix(uAmb,uHor,.5)*(1.-uNight*.4);float a=f*.22+uHaze*.2*smoothstep(3.6,-.2,vW.y);gl_FragColor=vec4(c*a+uFlash*.12*f,a);}`,
}));
backGlass.renderOrder = -10; scene.add(backGlass);

const glassU = { ...U, tBlur: { value: null }, tMask: { value: fogMask.t }, uRes: { value: new THREE.Vector2() }, uCond: { value: 0 }, uFrost: { value: 0 }, tFrost: { value: null } };
// feathers of ice, redrawn only while the cold is changing
const frostMat = new THREE.ShaderMaterial({ uniforms: { uFrost: glassU.uFrost, tNz: U.tNz }, vertexShader: FSV, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 vUv;uniform float uFrost;${NOISE}
  // frost feathers: a spine with barbs, taller as it gets colder
  float ferns(float a,float y,float N,float H,float sd){float o=0.;for(int k=-1;k<=1;k++){float id=floor(a*N)+float(k);float c=mod(id,N),h1=hash11(c+sd),h2=hash11(c*1.7+sd+3.);float h=H*(.35+.75*h1)*uFrost;float t=y/h;if(t<0.||t>1.)continue;float x=(a*N-id-.5+(h2-.5)*.7)*18.85/N-(h2-.5)*y*(.55+t*.4);float ax=abs(x),w=.21*h*sin(3.1416*pow(t*.93+.07,.55))*(1.-t*.35)+.004;
    float px=fwidth(y)*1.2;float b=y-ax*.95;float n=24./max(h,.25);float barb=smoothstep(.5+px*n,.12,abs(fract(b*n)-.5)*2.*(.55+.45*ax/w));float fe=smoothstep(w,w*.55,ax)*(.22+.78*barb);fe=max(fe,smoothstep(.007+px,.002,ax));o=max(o,fe*(1.-t*.6)*(.55+.45*h2));}return o;}
  void main(){float a=vUv.x,gy=vUv.y;float yb=gy*${(GY2 - GY0).toFixed(2)},yt=(gy-.985)*-5.6;float ft=max(max(ferns(a,yb,26.,2.3,1.),ferns(a,yb,43.,1.5,7.)*.85),ferns(a,yb,71.,.9,13.)*.75);ft=max(ft,smoothstep(.16,.0,yb)*.7);
      ft=max(ft,max(ferns(a,yt,13.,2.6,3.),ferns(a,yt,23.,1.7,17.)*.8)*smoothstep(-.1,.3,yt));gl_FragColor=vec4(ft,0.,0.,1.);}` });
const frontGlass = new THREE.Mesh(vesselGeo, new THREE.ShaderMaterial({
  uniforms: glassU, vertexShader: glassV, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  fragmentShader: `varying vec3 vW,vN,vP;${WORLD_U}uniform sampler2D tBlur,tMask;uniform vec2 uRes;uniform sampler2D tFrost;uniform float uCond,uFrost;${NOISE}${TONE}
  // running drops: a grid that wraps cleanly round the glass
  vec3 drops(float a,float y,float N,float sp,float amt,float sd){vec2 p=vec2(a*N,y*1.25);float c=mod(floor(p.x),N);float h=hash11(c+sd);p.y+=uTime*sp*(.25+h)+h*17.;vec2 id=vec2(c,floor(p.y)),f=fract(p)-.5;float r=hash21(id+sd);float x=(r-.5)*.55;float s=.07+.09*fract(r*7.3);
    vec2 d=(f-vec2(x,-.1+.2*sin(uTime*.3+r*20.)))*vec2(1.,.62);float on=step(r,amt),q=length(d);float m=smoothstep(s,s*.55,q)*on;float tr=smoothstep(s*.45,0.,abs(f.x-x))*smoothstep(-.1,.45,f.y)*smoothstep(.5,.3,f.y)*on*.35;return vec3(d/s*m,max(m,tr));}
  void main(){
    vec3 n=normalize(vN),v=normalize(-vP);float ndv=clamp(dot(n,v),0.,1.),fr=pow(1.-ndv,3.);
    vec2 suv=gl_FragCoord.xy/uRes;float a=atan(vW.x,vW.z)/6.2831853+.5;float gy=(vW.y-(${GY0.toFixed(2)}))/${(GY2 - GY0).toFixed(2)};
    float mask=texture2D(tMask,vec2(a,gy)).r;
    float beads=noise3(vW*34.),cn=fbm3(vW*1.4);
    float cond=smoothstep(.12,.62,uCond*(.72+.5*cn)+uCond*.3*smoothstep(.75,.1,gy)-.06)*mask*uCond;
    cond=clamp(cond*1.35,0.,.95)*(.86+.14*smoothstep(.35,.6,beads));
    float edge=smoothstep(.3,.75,mask)*(1.-smoothstep(.75,.98,mask))*uCond;
    vec3 dr=uRain>.02?drops(a,vW.y,46.,.42,uRain*.75,3.)+drops(a,vW.y,82.,.2,uRain*.7,11.)*.7:vec3(0.);
    dr.z=clamp(dr.z,0.,1.);
    vec3 bl=texture2D(tBlur,clamp(suv+n.xy*.012-dr.xy*.045,0.,1.)).rgb;
    vec3 mist=mix(bl,mix(uAmb,uHor,.6)*(1.-uNight*.55),.34)*1.02+.012;
    vec3 col=mist;float al=cond;
    col=mix(col,bl*1.12+dr.y*.12*uAmb,dr.z);al=mix(al,.8,dr.z*.85);
    if(uFrost>.01){float ft=texture2D(tFrost,vec2(a,gy)).r;ft*=smoothstep(0.,.35,uFrost)*mask;ft*=.8+.35*beads;
      vec3 fc=mix(uAmb,vec3(1.),.7)*(1.-uNight*.38);col=mix(col,fc,ft*.85);al=max(al,ft*.72);}
    vec3 rimc=mix(uAmb,uHor,.5)*(1.-uNight*.42);
    float ra=fr*.34;col=mix(col,rimc,ra/(ra+al+1e-3));al=al+ra*(1.-al);
    // a window reflected in the shoulder of the glass, and two long side lights
    vec2 r=n.xy;vec2 w=vec2(r.x*1.+r.y*.12+.52,r.y-.34)*vec2(5.6,4.4);vec2 aw=abs(w);
    float win=smoothstep(1.,.86,aw.x)*smoothstep(1.,.86,aw.y)*smoothstep(.02,.09,aw.x)*smoothstep(.02,.1,aw.y);
    float sideL=smoothstep(.72,.8,-r.x)*smoothstep(.93,.86,-r.x)*smoothstep(-.9,-.4,vW.y)*smoothstep(1.9,.9,vW.y);
    float sideR=smoothstep(.86,.9,r.x)*smoothstep(.97,.93,r.x)*smoothstep(-1.2,-.4,vW.y)*smoothstep(2.4,1.,vW.y);
    float lipB=smoothstep(.06,.0,abs(vW.y-(${(GY0 + .05).toFixed(2)})));
    vec3 hi=mix(uKey,vec3(1.),.4)*(win*(.17+.16*smoothstep(-1.,1.,w.y-w.x*.4))+sideL*.26+sideR*.17+lipB*.16)*(1.-uNight*.55)*(1.-cond*.6)+rimc*fr*.1+edge*.06*uKey+uFlash*(fr*.4+win*.3)+dr.z*max(dr.y,0.)*.3*uKey;
    gl_FragColor=vec4(toDisplay(col)*al+hi,al);}`,
}));
glassScene.add(frontGlass);
const knob = new THREE.Mesh(new THREE.SphereGeometry(.3, 32, 24).scale(1, .92, 1), new THREE.ShaderMaterial({
  uniforms: glassU, vertexShader: glassV, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  fragmentShader: `varying vec3 vW,vN,vP;${WORLD_U}uniform sampler2D tBlur;uniform vec2 uRes;${TONE}void main(){vec3 n=normalize(vN);float f=pow(1.-clamp(n.z,0.,1.),2.);vec2 uv=gl_FragCoord.xy/uRes;vec3 b=texture2D(tBlur,uv-n.xy*.09).rgb;vec3 c=b*1.05+mix(uAmb,uHor,.5)*f*.4*(1.-uNight*.4);float s=smoothstep(.93,.985,dot(n,normalize(vec3(-.45,.6,.66))));float k=smoothstep(.6,1.,dot(n,normalize(vec3(.3,-.75,.5))));gl_FragColor=vec4(toDisplay(c+s*1.2+k*.16*uKey),.94);}`,
}));
knob.position.y = GY2 + .2; glassScene.add(knob);

// ── post: soft bloom, miniature tilt-shift, grade ──
const HF = THREE.HalfFloatType, rt = (s = 0, depth = false) => new THREE.WebGLRenderTarget(4, 4, { type: HF, samples: s, depthBuffer: depth, stencilBuffer: false });
const RT = { ao: rt(), ao2: rt(), scene: rt(4, true), half: rt(), q1: rt(), q2: rt(), b1: rt(), b2: rt(), e1: rt(), e2: rt() };
Object.assign(RT, { bg: rt(), wood: new THREE.WebGLRenderTarget(2048, 1536, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping, anisotropy: 8 }), frost: new THREE.WebGLRenderTarget(3072, 512, { depthBuffer: false, wrapS: THREE.RepeatWrapping }) });
backdrop.material.uniforms.t.value = RT.bg.texture; glassU.tFrost.value = RT.frost.texture;
const COARSE = matchMedia('(pointer: coarse)').matches;
RT.scene.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
// phones: the scene is kept in a format half the size, with the same range of light, where the graphics chip can draw into it
if (COARSE) { const gl = renderer.getContext(), f = gl.R11F_G11F_B10F; let n = 0; try { gl.getExtension('EXT_color_buffer_float'); n = Math.max(0, ...(gl.getInternalformatParameter(gl.RENDERBUFFER, f, gl.SAMPLES) || [])); gl.getError(); } catch {} if (n >= 4) { const t = RT.scene.texture; t.format = THREE.RGBFormat; t.internalFormat = 'R11F_G11F_B10F'; } }
const pass = (fs, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: FSV, fragmentShader: fs, depthTest: false, depthWrite: false });
const fsScene = new THREE.Scene(), fsMesh = new THREE.Mesh(fsTri), fsCam = new THREE.Camera(); fsMesh.frustumCulled = false; fsScene.add(fsMesh);
const mDown = pass(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,vUv+px*vec2(-.5,-.5)).rgb+texture2D(t,vUv+px*vec2(.5,-.5)).rgb+texture2D(t,vUv+px*vec2(-.5,.5)).rgb+texture2D(t,vUv+px*vec2(.5,.5)).rgb;gl_FragColor=vec4(min(c*.25,vec3(8.)),1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() } });
const mBright = pass(`varying vec2 vUv;uniform sampler2D t;uniform float th;void main(){vec3 c=texture2D(t,vUv).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,th+.7,l),1.);}`, { t: { value: null }, th: { value: 1. } });
const mBlur = pass(`varying vec2 vUv;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,vUv).rgb*.1964;c+=(texture2D(t,vUv+d*1.41).rgb+texture2D(t,vUv-d*1.41).rgb)*.2969;c+=(texture2D(t,vUv+d*3.29).rgb+texture2D(t,vUv-d*3.29).rgb)*.0945;c+=(texture2D(t,vUv+d*5.18).rgb+texture2D(t,vUv-d*5.18).rgb)*.0104;gl_FragColor=vec4(c,1.);}`, { t: { value: null }, d: { value: new THREE.Vector2() } });
// contact shading from the depth buffer, at half size
const mAO = pass(`const int N=${COARSE ? 8 : 12};varying vec2 vUv;uniform sampler2D tD;uniform vec2 px;uniform vec4 pj;uniform float nr,fa;
  float lin(vec2 u){float z=texture2D(tD,u).r*2.-1.;return 2.*nr*fa/(fa+nr-z*(fa-nr));}
  vec3 pos(vec2 u){float z=lin(u);return vec3(((u*2.-1.)+pj.zw)*pj.xy*z,-z);}
  float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  void main(){vec3 p=pos(vUv);if(-p.z>60.){gl_FragColor=vec4(1.);return;}vec3 a=pos(vUv+vec2(px.x,0.))-p,a2=p-pos(vUv-vec2(px.x,0.)),b=pos(vUv+vec2(0.,px.y))-p,b2=p-pos(vUv-vec2(0.,px.y));vec3 dx=abs(a.z)<abs(a2.z)?a:a2,dy=abs(b.z)<abs(b2.z)?b:b2;vec3 n=normalize(cross(dx,dy));
    float an=ign(gl_FragCoord.xy)*6.2831853,o=0.;for(int i=0;i<N;i++){float k=(float(i)+.5)/float(N);float q=float(i)*2.39996+an;float R=mix(.05,.42,k*k);vec2 u=vUv+vec2(cos(q),sin(q))*R/(-p.z)/pj.xy*.5;vec3 v=pos(u)-p;float d=length(v);o+=max(0.,dot(n,v)/(d+1e-4)-.12)*smoothstep(.62,.1,d);}
    gl_FragColor=vec4(clamp(1.-o/float(N)*2.5,0.,1.),-p.z*.02,0.,1.);}`, { tD: { value: null }, px: { value: new THREE.Vector2() }, pj: { value: new THREE.Vector4() }, nr: { value: .5 }, fa: { value: 80 } });
const mAOb = pass(`varying vec2 vUv;uniform sampler2D t;uniform vec2 d;void main(){vec2 c=texture2D(t,vUv).rg;float s=c.r*.3,w=.3;for(int i=1;i<4;i++){float g=i==1?.24:i==2?.16:.08;for(int k=-1;k<2;k+=2){vec2 q=texture2D(t,vUv+d*float(i*k)).rg;float e=g*smoothstep(.006,.0,abs(q.g-c.g));s+=q.r*e;w+=e;}}gl_FragColor=vec4(s/w,c.g,0.,1.);}`, { t: { value: null }, d: { value: new THREE.Vector2() } });
const mFinal = pass(`varying vec2 vUv;uniform sampler2D tS,tH,tQ,tB,tE,tA;uniform vec3 uAoC;uniform float uFocus,uTilt,uT,uN,uAo,uSharp;${TONE}
  float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
  void main(){vec3 s=texture2D(tS,vUv).rgb;s=max(s+(s-texture2D(tH,vUv).rgb)*uSharp,0.);float ao=mix(1.,texture2D(tA,vUv).r,uAo);s*=mix(uAoC,vec3(1.),ao);float d=abs(vUv.y-uFocus);float k=smoothstep(.2,.62,d)*uTilt;vec3 b=mix(texture2D(tH,vUv).rgb,texture2D(tQ,vUv).rgb,smoothstep(.25,.8,k));vec3 c=mix(s,b,smoothstep(0.,.35,k));
    c+=texture2D(tB,vUv).rgb*.5+texture2D(tE,vUv).rgb*.55;
    vec2 q=vUv-.5;c*=1.-dot(q,q)*.36;c=toDisplay(c);c+=(h(vUv+uT)-.5)*.013;gl_FragColor=vec4(c,1.);}`,
  { tS: { value: null }, tH: { value: null }, tQ: { value: null }, tB: { value: null }, tE: { value: null }, uFocus: { value: .47 }, uTilt: { value: 1 }, uT: { value: 0 }, uN: { value: 0 }, tA: { value: null }, uAo: { value: .9 }, uSharp: { value: .55 }, uAoC: { value: new THREE.Color('#1d2338') } });

const view = { w: 1, h: 1, dpr: 1, q: 1, ao: true };
function resize() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2) * view.q;
  Object.assign(view, { w, h, dpr });
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
  const W2 = Math.round(w * dpr), H2 = Math.round(h * dpr);
  RT.scene.setSize(W2, H2);
  const s = (a, k) => a.forEach(t => t.setSize(Math.max(2, W2 / k | 0), Math.max(2, H2 / k | 0)));
  s([RT.half, RT.ao, RT.ao2], 2); s([RT.q1, RT.q2, RT.b1, RT.b2], 4); s([RT.e1, RT.e2], 12); const bk = Math.max(1, dpr); RT.bg.setSize(Math.round(W2 / bk), Math.round(H2 / bk)); still.yaw = 9; still.full = true;
  glassU.uRes.value.set(W2, H2); camera.aspect = w / h; camera.updateProjectionMatrix(); backU.uAsp.value = w / h;
}
// every pass covers its whole target, so a phone need not fetch what was there before
const COL0 = [renderer.getContext().COLOR_ATTACHMENT0];
function run(mat, target) { fsMesh.material = mat; renderer.setRenderTarget(target); if (target && COARSE) { const gl = renderer.getContext(); gl.invalidateFramebuffer(gl.FRAMEBUFFER, COL0); } renderer.render(fsScene, fsCam); }
function down(src, dst) { mDown.uniforms.t.value = src.texture; mDown.uniforms.px.value.set(1 / src.width, 1 / src.height); run(mDown, dst); }
function blur(a, b) { const u = mBlur.uniforms; u.t.value = a.texture; u.d.value.set(1 / a.width, 0); run(mBlur, b); u.t.value = b.texture; u.d.value.set(0, 1 / a.height); run(mBlur, a); }
// What can be carried over from the last frame is. On a phone the work is split between odd and even frames:
// the view outside and contact shading on one, shadows and the soft glow on the other. A moving camera refreshes what would lag.
const still = { n: 0, yaw: 9, hz: 9, frost: -1, wood: false, full: true, cam: V() };
renderer.shadowMap.autoUpdate = false;
function renderFrame() {
  const b = backU, n = still.n++, full = still.full || !COARSE, even = !(n & 1), moved = still.cam.distanceToSquared(camera.position) > 2e-5; still.cam.copy(camera.position); still.full = false; if (!still.wood) { run(woodMat, RT.wood); table.material.uniforms.tWood.value = RT.wood.texture; still.wood = true; }
  if (even || still.yaw === 9 || Math.abs(b.uYaw.value - still.yaw) > .0015 || Math.abs(b.uHz.value - still.hz) > .0015 || U.uFlash.value > .02) { still.yaw = b.uYaw.value; still.hz = b.uHz.value; run(backMat, RT.bg); }
  if (glassU.uFrost.value > .01 && (still.frost < 0 || !(n % 6)) && Math.abs(glassU.uFrost.value - still.frost) > .008) { still.frost = glassU.uFrost.value; run(frostMat, RT.frost); }
  const ao = view.ao && (full || even || moved), soft = full || !even || moved; RT.scene.resolveDepthBuffer = ao; renderer.shadowMap.needsUpdate = full || !even;
  renderer.setRenderTarget(RT.scene); renderer.clear(); renderer.render(scene, camera);
  down(RT.scene, RT.half);
  if (soft) { down(RT.half, RT.q1); mBright.uniforms.t.value = RT.q1.texture; run(mBright, RT.b1); blur(RT.q1, RT.q2); blur(RT.b1, RT.b2); down(RT.b1, RT.e1); blur(RT.e1, RT.e2); blur(RT.e1, RT.e2); }
  if (ao) {
    const a = mAO.uniforms, e = camera.projectionMatrix.elements; a.tD.value = RT.scene.depthTexture; a.px.value.set(1 / RT.ao.width, 1 / RT.ao.height); a.pj.value.set(1 / e[0], 1 / e[5], e[8], e[9]); a.nr.value = camera.near; a.fa.value = camera.far; run(mAO, RT.ao);
    const q = mAOb.uniforms; q.t.value = RT.ao.texture; q.d.value.set(1 / RT.ao.width, 0); run(mAOb, RT.ao2); q.t.value = RT.ao2.texture; q.d.value.set(0, 1 / RT.ao.height); run(mAOb, RT.ao);
  }
  mFinal.uniforms.tA.value = RT.ao.texture; mFinal.uniforms.uAo.value = view.ao ? .92 * (1 - U.uHaze.value * .6) : 0;
  const u = mFinal.uniforms; u.tS.value = RT.scene.texture; u.tH.value = RT.half.texture; u.tQ.value = RT.q1.texture; u.tB.value = RT.b1.texture; u.tE.value = RT.e1.texture; u.uT.value = U.uTime.value % 1;
  run(mFinal, null);
  glassU.tBlur.value = RT.q1.texture; renderer.render(glassScene, camera);
}

// environment reflections follow the sky, refreshed only when it has visibly changed
const pmrem = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene();
envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: U, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;${WORLD_U}void main(){vec3 d=normalize(p);vec3 c=mix(uHor,uTop,smoothstep(0.,.8,d.y));c=mix(c,uGrd*.6,smoothstep(.05,-.3,d.y));c+=uKey*pow(max(dot(d,uSunDir),0.),24.)*3.*(1.-uNight*.7);float w=smoothstep(.75,.85,dot(d,normalize(vec3(-.7,.5,.5))));c+=w*uKey*.8*(1.-uNight*.8);gl_FragColor=vec4(c,1.);}` })));
let envRT = null, envStamp = [0, 0, 0], envAt = -1e9;
function refreshEnv(now) {
  const c = pal[0], d = Math.abs(c.r - envStamp[0]) + Math.abs(c.g - envStamp[1]) + Math.abs(c.b - envStamp[2]);
  if (envRT && (d < (COARSE ? .07 : .035) || now - envAt < (COARSE ? 6000 : 3500))) return;
  const old = envRT; envRT = pmrem.fromScene(envScene, .03, .1, 40); scene.environment = envRT.texture; old?.dispose(); envStamp = [c.r, c.g, c.b]; envAt = now;
}
scene.environmentIntensity = .42;

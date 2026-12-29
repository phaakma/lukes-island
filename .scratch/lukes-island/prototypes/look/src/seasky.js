// PROTOTYPE. Three kinds of sea and sky. One flat sea; its colours and foam come from a picture of the sea floor's depth, not a mirror.
import * as THREE from 'three';
const NOISE = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}`;
export { NOISE };

const SIZE = 512, STEP = 2.1, X0 = -400, Z0 = -525; // covers both islands
export function depthPicture(w) {
  const d = new Uint16Array(SIZE * SIZE);
  for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) d[j * SIZE + i] = THREE.DataUtils.toHalfFloat(Math.max(-9, Math.min(4, w.ground(X0 + (i + 0.5) * STEP, Z0 + (j + 0.5) * STEP))));
  const t = new THREE.DataTexture(d, SIZE, SIZE, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
const BODY = {
  crisp: `
  // Flat triangles, about 2 m across, each with its own tilt and colour.
  mat2 M=mat2(1.,0.,-.57735,1.1547)/2.2;vec2 g=M*w.xz,i=floor(g),f=g-i;float up=step(f.x+f.y,1.);
  vec2 a=mix(i+1.,i,up),b=i+vec2(1,0),c=i+vec2(0,1),mid=(a+b+c)/3.;mat2 I=inverse(M);
  float ha=wave(I*a),hb=wave(I*b),hc=wave(I*c);vec2 gr=mix(vec2(ha-hc,ha-hb),vec2(hb-ha,hc-ha),up);
  float k=1./(1.+dist*.012);vec3 N=normalize(vec3(-gr.x*.55*k,1.,-gr.y*.55*k));
  float d=depth(I*mid)*.75+here*.25,fr=pow(1.-max(dot(N,v),0.),4.);
  vec3 col=mix(shallow,middle,smoothstep(.2,2.2,d));col=mix(col,deep,smoothstep(2.,7.5,d));
  col*=1.+(hash(mid*3.)-.5)*.1*k;col+=dot(N.xz,sun.xz)*.55*mix(shallow,vec3(1),.3)*k;
  col=mix(col,sky,clamp(fr,0.,.62));col+=vec3(1.,.97,.9)*pow(max(dot(reflect(-v,N),sun),0.),60.)*.7;
  float edge=.13+.07*sin(t*.9+w.x*.12+w.z*.09)+(hash(mid)-.5)*.16;float foam=1.-step(edge,here);
  float line=step(abs(here-.62-.18*sin(t*.5+w.z*.07)-(hash(mid+7.)-.5)*.3),.045)*step(.35,hash(mid+3.));
  alpha=clear(.4);col=mix(col,vec3(1),max(foam,line*.8*step(dist,160.)));alpha=max(alpha,max(foam,line)*.95);`,
  golden: `
  // Smooth ripples, sun sparkle, and foam that slides up and down the sand.
  float k=1./(1.+dist*.018);vec2 p=w.xz*.55;float e=.12;
  #define R(q) (vn(q+vec2(t*.35,t*.2))+vn(q*2.1-vec2(t*.4,t*.55)+9.)*.5+vn(q*4.7+vec2(-t*.7,t*.5))*.22)
  float r=R(p);vec2 gr=vec2(R(p+vec2(e,0.))-r,R(p+vec2(0.,e))-r)/e;vec3 N=normalize(vec3(-gr.x*.2*k,1.,-gr.y*.2*k));
  float d=max(here,0.),fr=pow(1.-max(dot(N,v),0.),3.6);
  vec3 col=mix(shallow,middle,smoothstep(0.,1.9,d));col=mix(col,deep,smoothstep(1.4,8.,d));
  col=mix(col,mix(sky,vec3(.62,.74,.8),.45),clamp(fr*.9,0.,.72));
  float s=pow(max(dot(reflect(-v,N),sun),0.),140.);col+=vec3(1.,.82,.55)*s*1.3;
  float lap=.16+.12*sin(t*.55+vn(w.xz*.12)*5.),n=vn(w.xz*1.6+t*.1)*.6+vn(w.xz*4.2-t*.15)*.4;
  float foam=smoothstep(lap+.1,lap-.08,here+(n-.5)*.2)*.9;foam+=smoothstep(.16,0.,abs(here-lap*2.2-.35))*smoothstep(.5,.75,n)*.55;
  alpha=clear(.22);col=mix(col,vec3(1.,.97,.91),clamp(foam,0.,1.));alpha=max(alpha,foam);`,
  storybook: `
  // Bands of flat colour, a white rim along the beach, and little drawn waves that come and go.
  float wob=(vn(w.xz*.09+t*.05)-.5)*1.1+(vn(w.xz*.3-t*.08)-.5)*.35,d=here+wob*smoothstep(.2,1.4,here);
  float aa=.02+dist*.0012;vec3 col=mix(shallow,middle,smoothstep(1.35-aa,1.35+aa,d));col=mix(col,deep,smoothstep(4.6-aa*3.,4.6+aa*3.,d));
  float rim=.17+.08*sin(t*.8+w.z*.1)+(vn(w.xz*.7)-.5)*.16,foam=1.-smoothstep(rim-aa,rim+aa,here);
  float q=.66+.22*sin(t*.45+vn(w.xz*.05)*6.);foam=max(foam,(1.-smoothstep(.05,.05+aa,abs(here+(vn(w.xz*.5)-.5)*.3-q)))*step(.32,vn(w.xz*.22+3.)));
  vec2 g=vec2(w.x+w.z*.25,w.z)/vec2(9.,5.5),i=floor(g);g=(fract(g)-.5)*vec2(9.,5.5);float h1=hash(i),h2=hash(i+31.);
  g+=(vec2(h1,h2)-.5)*vec2(3.5,2.2);float life=sin(t*.7+h2*40.),len=.55+h1*.8;
  float arc=abs(g.y-.28*cos(g.x*3.6))-.07*life;float dash=step(.45,h1)*step(0.,life)*step(1.2,here)*step(abs(g.x),len)*(1.-smoothstep(0.,aa,arc))*(1.-smoothstep(70.,130.,dist));
  col=mix(col,sky,smoothstep(.90,1.,1.-v.y)*.35);foam=max(foam,dash*.9);
  alpha=clear(.6);col=mix(col,vec3(1.,1.,.97),foam);alpha=max(alpha,foam);`,
};
export function makeSea(kind, c, tex) {
  const u = { t: { value: 0 }, D: { value: tex }, sun: { value: new THREE.Vector3(...c.sunDir).normalize() }, far: { value: new THREE.Vector2(...c.fog) } };
  for (const k of ['shallow', 'middle', 'deep']) u[k] = { value: new THREE.Color(c.sea[k]) };
  u.sky = { value: new THREE.Color(c.horizon) };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, uniforms: u,
    vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `precision highp float;uniform float t;uniform vec2 far;uniform sampler2D D;uniform vec3 sun,shallow,middle,deep,sky;varying vec3 w;${NOISE}
    float depth(vec2 p){vec2 q=(p-vec2(${X0}.,${Z0}.))/${(SIZE * STEP).toFixed(1)};vec2 o=step(abs(q-.5),vec2(.499));return -mix(-9.,texture2D(D,q).r,o.x*o.y);}
    // How much water the line of sight passes through, so low angles never show the edge of the sea floor.
    #define clear(low) mix(low,1.,1.-exp(-max(here,0.)/max(v.y,.03)*.5))
    float wave(vec2 p){return sin(p.x*.5+t*1.1)*.5+sin(p.y*.63-t*.9+p.x*.2)*.5+sin(p.x*1.3-p.y*1.1+t*1.6)*.35;}
    void main(){vec3 v=cameraPosition-w;float dist=length(v),alpha=1.,here=depth(w.xz);v/=dist;${BODY[kind]}
    float haze=smoothstep(far.x,far.y,dist);gl_FragColor=vec4(mix(col,sky,haze),max(alpha,haze));
    #include <colorspace_fragment>
    }` }));
  m.renderOrder = 1; m.frustumCulled = false; return m;
}
export function makeSky(kind, c) {
  const clouds = kind === 'golden' ? `vec2 p=d.xz/(max(d.y,0.)+.16)*1.1;mat2 R=mat2(.8,.6,-.6,.8)*2.05;p=p*vec2(.8,1.5)+t*.005;float n=0.,a=.5;for(int i=0;i<5;i++){n+=vn(p)*a;p=R*p+3.7;a*=.5;}
    col=mix(col,mix(vec3(1.,.93,.82),vec3(1.,.8,.62),smoothstep(.55,.85,n)*.5),smoothstep(.48,.74,n)*smoothstep(.02,.22,d.y)*.75);` : '';
  const disc = { crisp: 'col+=vec3(1.,.96,.8)*(step(.9988,s)*.8+pow(max(s,0.),300.)*.25);', golden: 'col+=vec3(1.,.72,.38)*(pow(max(s,0.),900.)*1.2+pow(max(s,0.),14.)*.22);', storybook: 'col=mix(col,vec3(1.,.93,.55),step(.9955,s));col=mix(col,vec3(1.,.98,.84),step(.9972,s));' }[kind];
  const m = new THREE.Mesh(new THREE.SphereGeometry(3300, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    uniforms: { t: { value: 0 }, top: { value: new THREE.Color(c.skyTop) }, low: { value: new THREE.Color(c.horizon) }, sun: { value: new THREE.Vector3(...c.sunDir).normalize() } },
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `precision highp float;uniform float t;uniform vec3 top,low,sun;varying vec3 p;${NOISE}
    void main(){vec3 d=normalize(p);float s=dot(d,sun);vec3 col=mix(low,top,pow(clamp(d.y*${kind === 'golden' ? '1.25' : '1.7'},0.,1.),${kind === 'storybook' ? '.6' : '.75'}));${clouds}${disc}gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
    }` }));
  m.renderOrder = -1; m.frustumCulled = false; return m;
}

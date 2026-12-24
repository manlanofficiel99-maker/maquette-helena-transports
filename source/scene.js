// Monde 3D : un seul trajet continu, piloté par « k » (0 siège à l'aube, 1–2 cabine, 2–3 route vers Batié, 4+ nuit).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createBusFactory, createCabin, BLUE } from './bus.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const rng = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
export const STOPS = ['Ouagadougou', 'Boromo', 'Pâ', 'Dano', 'Diébougou', 'Gaoua', 'Batié'];
const stopK = i => 2.1 + i * .135, distOf = k => k < .45 ? 0 : k < 1 ? 46 * ss(.45, 1.35, k) : k < 2 ? 46 * ss(.45, 1.35, k) + (k - 1) * 14 : 60 + (Math.min(k, 3) - 2) * 620;

const LOOK = { // ciel haut, horizon, soleil (couleur, intensité, élévation, azimut), ambiance, sol, nuit
  dawn: ['#1458ab', '#ffc48c', '#ffb777', 2.6, .13, .5, '#9fc0ec', '#d8a884', 1.15, '#c47a4e', .55],
  studio: ['#031230', '#0c4a94', '#9cc4ff', 1.1, .9, .4, '#5e88cc', '#22406e', .75, '#34405c', .7],
  day: ['#1f7ad0', '#cfe7f5', '#fff1dc', 3.2, .95, .6, '#cfe4fb', '#c99a72', 1.35, '#c8794a', 0],
  gold: ['#24509e', '#ffae60', '#ff9d52', 3.0, .13, -.35, '#a9b8de', '#d79a62', 1.0, '#b77a48', .25],
  night: ['#030818', '#153566', '#8fb0ff', .5, .7, .6, '#2f4d8c', '#1a1f33', .55, '#4a3a3c', 1],
};
for (const l of Object.values(LOOK)) [0, 1, 2, 6, 7, 9].forEach(i => l[i] = new THREE.Color(l[i]));
const LOOK_K = [[0, 'dawn'], [.55, 'dawn'], [1.02, 'studio'], [1.86, 'studio'], [2.12, 'day'], [2.6, 'day'], [2.95, 'gold'], [3.4, 'gold'], [4, 'night'], [9, 'night']];

// k, position, cible, fov, décalage écran x (ordi), y (mobile)
const CAM = [
  [0, [14.5, 1.75, 9.6], [-.6, 2.35, -.6], 33, .15, .2], [.6, [12.4, 2.3, 11.6], [0, 2.0, 0], 33, .15, .2],
  [1.0, [2.2, 2.9, 20.5], [0, 1.9, 0], 34, .2, .16], [1.22, [4.4, 6.2, 17.4], [0, 1.8, 0], 34, .21, .16],
  [1.42, [8.6, 9.6, 11.6], [-.2, 1.6, 0], 33, .2, .16], [1.62, [4.6, 5.2, 6.6], [1.4, 1.7, 0], 35, .24, .15], [1.8, [-10.4, 8.8, 10.6], [.2, 1.7, 0], 33, .2, .16],
  [2.02, [-13.5, 4.6, 8.4], [2, 1.9, 0], 36, .1, .1], [2.2, [-15.5, 4.2, 6.6], [6, 1.9, 1], 40, .06, .1], [2.5, [-1.5, 2.0, 15], [2, 2.3, 0], 40, .0, .1], [2.78, [12.6, 1.5, 8.2], [.6, 2.3, 0], 38, .1, .1], [3.02, [17, 4.4, 9.4], [0, 2, 0], 34, .12, .1],
  [4, [15.5, 1.7, 7.4], [-1, 2.6, 0], 34, .13, -.2], [5, [13.2, 2.5, 9.8], [-1, 2.4, 0], 34, .13, -.2],
];

export function createWorld(canvas, { reduced, onLabel }) {
  const mobile = matchMedia('(max-width: 820px), (pointer: coarse)').matches, hq = !mobile;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let dpr = Math.min(devicePixelRatio || 1, 1.5); renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02; renderer.localClippingEnabled = true;
  if (hq) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; }
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, .3, 700); scene.fog = new THREE.Fog('#fff', 70, 300);
  const aniso = renderer.capabilities.getMaxAnisotropy();

  // ciel
  const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, dir: { value: new THREE.Vector3() }, night: { value: 0 }, t: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 top,hor,sun,dir;uniform float night,t;
    float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.54);}
    void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,top,pow(smoothstep(.0,.36,y),.72));
    float s=max(dot(n,dir),0.);c+=sun*(pow(s,14.)*.16+pow(s,160.)*.4+smoothstep(.99955,.9998,s)*1.4)*(1.-night*.75);
    vec3 g=floor(n*300.);float r=h(g);float st=step(.9982,r)*smoothstep(.55,.1,length(fract(n*300.)-.5))*(.6+.4*sin(t*2.+r*900.));c+=vec3(.85,.92,1.)*st*night*smoothstep(.05,.3,y);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }` })); scene.add(sky); sky.material.toneMapped = false;

  // reflets
  const envS = new THREE.Scene(); envS.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){float y=normalize(d).y;vec3 c=mix(vec3(1.1,.95,.8),vec3(.35,.6,1.),smoothstep(0.,.6,y));c=mix(c,vec3(.3,.18,.11),smoothstep(.02,-.05,y));gl_FragColor=vec4(c,1.);}' })));
  const strip = new THREE.Mesh(new THREE.BoxGeometry(14, .3, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5, 5) })); strip.position.set(0, 9, 6); envS.add(strip);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(envS, .02).texture;

  const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(); scene.add(hemi, sun, sun.target);
  if (hq) { sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -26, right: 20, top: 20, bottom: -16, near: 1, far: 140 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; }

  // sol et route
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const R = rng(77);
  const dirt = cv(512, 512, (g, w) => { g.fillStyle = '#efefef'; g.fillRect(0, 0, w, w); for (let i = 0; i < 5200; i++) { const r = R() * R() * 16 + .6, v = R(); g.fillStyle = v < .5 ? `rgba(110,70,45,${.05 + R() * .1})` : `rgba(255,250,240,${.05 + R() * .12})`; const x = R() * w, y = R() * w; for (const dx of [-w, 0, w]) for (const dy of [-w, 0, w]) if (x + dx > -20 && x + dx < w + 20 && y + dy > -20 && y + dy < w + 20) { g.beginPath(); g.ellipse(x + dx, y + dy, r * 1.6, r, 0, 0, 7); g.fill(); } } });
  dirt.repeat.set(40, 24);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(640, 384).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: dirt, roughness: 1, envMapIntensity: .2 })); ground.position.y = -.03; ground.receiveShadow = true; scene.add(ground);
  const tar = cv(1024, 512, (g, w, h) => { g.fillStyle = '#4b4f57'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 55 + R() * 70 | 0; g.fillStyle = `rgba(${v},${v},${v + 6},.35)`; g.fillRect(R() * w, R() * h, 2, 2); } g.fillStyle = '#e9e6dc'; g.fillRect(0, h * .5 - 4, w * .42, 9); g.fillRect(0, 20, w, 8); g.fillRect(0, h - 28, w, 8); const e = g.createLinearGradient(0, 0, 0, h); e.addColorStop(0, 'rgba(170,100,62,.8)'); e.addColorStop(.035, 'rgba(170,100,62,0)'); e.addColorStop(.965, 'rgba(170,100,62,0)'); e.addColorStop(1, 'rgba(170,100,62,.8)'); g.fillStyle = e; g.fillRect(0, 0, w, h); });
  tar.repeat.set(640 / 9, 1); // circulation à droite
  const road = new THREE.Mesh(new THREE.PlaneGeometry(640, 11).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tar, roughness: .88, envMapIntensity: .35 })); road.position.set(0, 0, 0); road.receiveShadow = true; scene.add(road);

  // décor savane en tronçons
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, envMapIntensity: .3, flatShading: true, ...o });
  const leaf = std('#5d7a34'), leaf2 = std('#3f6a35'), bark = std('#8a6f5c'), grassM = std('#c7a458'), mud = std('#b7734a'), thatch = std('#c79f5b'), termite = std('#a9583a');
  const jitter = (g, a, s) => { const r = rng(s), p = g.attributes.position, seen = {}; for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(2) + p.getY(i).toFixed(2) + p.getZ(i).toFixed(2); const o = seen[k] ??= [r() - .5, r() - .5, r() - .5]; p.setXYZ(i, p.getX(i) + o[0] * a, p.getY(i) + o[1] * a, p.getZ(i) + o[2] * a); } g.computeVertexNormals(); return g; };
  const N = g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g; };
  const blob = (r, x, y, z, s, sy = .7) => N(jitter(new THREE.IcosahedronGeometry(r, 1), r * .35, s).scale(1, sy, 1).translate(x, y, z));
  const limb = (a, b, r0, r1) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), g = new THREE.CylinderGeometry(r1, r0, L, 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); const m = A.add(B).multiplyScalar(.5); return N(g.translate(m.x, m.y, m.z)); };
  const baoT = mergeGeometries([limb([0, 0, 0], [0, 5, 0], 1.25, .85), ...[[2.6, 7.6, .6], [-2.4, 7.9, .9], [.7, 8.3, -2.4], [-.6, 8.1, 2.5], [1.5, 8.8, 1.4]].flatMap(t => [limb([0, 4.6, 0], t, .5, .18), limb([t[0] * .7, 4.6 + (t[1] - 4.6) * .7, t[2] * .7], [t[0] * 1.5, t[1] + .6, t[2] * 1.1], .16, .05)])]);
  const baoL = mergeGeometries([[2.9, 8.1, .6], [-2.7, 8.4, 1], [.8, 8.8, -2.7], [-.7, 8.6, 2.8], [3.7, 8.6, .7], [-3.4, 8.6, 1.2]].map((p, i) => blob(1.05, ...p, 40 + i, .55)));
  const treeT = limb([0, 0, 0], [0, 2.6, 0], .22, .14), treeL = mergeGeometries([blob(1.7, 0, 3.7, 0, 5), blob(1.2, 1.1, 3.3, .5, 6), blob(1.2, -1, 3.4, -.5, 7), blob(1.1, .1, 4.6, .2, 8)]);
  const tuft = mergeGeometries([0, 1, 2, 3, 4].map(i => N(new THREE.ConeGeometry(.05, .75, 3).translate(0, .36, 0).rotateZ((i - 2) * .2).rotateY(i * 1.3))));
  const hutW = N(new THREE.CylinderGeometry(1.7, 1.8, 2, 14).translate(0, 1, 0)), hutR = N(jitter(new THREE.ConeGeometry(2.5, 2, 14, 3), .12, 3).translate(0, 2.9, 0));
  const termG = N(jitter(new THREE.ConeGeometry(.8, 2.4, 7, 3), .4, 9).translate(0, 1.1, 0));
  const lampG = mergeGeometries([limb([0, 0, 0], [0, 7.4, 0], .09, .06), limb([0, 6.7, 0], [0, 7.3, 1.7], .04, .04), N(new THREE.BoxGeometry(1.7, .06, 1.1).rotateX(-.28).translate(0, 7.55, -.1)), N(new THREE.BoxGeometry(.3, .07, .7).translate(0, 7.3, 1.9))]);
  const lampM = std('#2b3340', { roughness: .6, metalness: .3 });
  const glowT = cv(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const add = (c, o = {}) => new THREE.MeshBasicMaterial({ map: glowT, color: c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, ...o });
  const poolM = add('#cfe0ff'), haloM = new THREE.SpriteMaterial({ map: glowT, color: '#e3edff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const CL = 110, CN = 4, chunks = [];
  for (let c = 0; c < CN; c++) {
    const G = new THREE.Group(), r = rng(900 + c * 131), put = (geoms, n, f) => { const ms = geoms.map(([g, m]) => { const x = new THREE.InstancedMesh(g, m, n); x.frustumCulled = false; G.add(x); return x; }); const o = new THREE.Object3D(); for (let i = 0; i < n; i++) { f(o, i); o.updateMatrix(); ms.forEach(x => x.setMatrixAt(i, o.matrix)); } };
    const X = () => (r() - .5) * CL, side = near => (r() < .5 ? -1 : 1) * near, free = c === 0;
    const Z = (a, b) => { const s = free ? (r() < .75 ? 1 : -1) : r() < .5 ? -1 : 1; return s < 0 && free ? -(58 + r() * 60) : s * (a + r() * r() * (b - a)); };
    const far = z => z > 0 ? Math.max(z, 20) : z; // rien entre la caméra et le car
    put([[baoT, bark], [baoL, leaf]], 3, o => { o.position.set(X(), 0, far(Z(26, 90))); o.rotation.y = r() * 6; o.scale.setScalar(.8 + r() * .7); });
    put([[treeT, bark], [treeL, leaf2]], mobile ? 12 : 20, o => { o.position.set(X(), 0, far(Z(20, 120))); o.rotation.y = r() * 6; o.scale.setScalar(.8 + r() * .8); });
    put([[tuft, grassM]], mobile ? 160 : 340, o => { const z = Z(8, 46); o.position.set(X(), 0, z); o.rotation.y = r() * 6; o.scale.setScalar(z > 0 && z < 18 ? .35 + r() * .35 : .7 + r() * 1.1); });
    put([[termG, termite]], 4, o => { o.position.set(X(), 0, Z(17, 50)); o.rotation.y = r() * 6; o.scale.setScalar(.6 + r() * .9); });
    if (c % 2) put([[hutW, mud], [hutR, thatch]], 6, (o, i) => { o.position.set(-14 + (i % 3) * 7 + r() * 2, 0, -30 - (i / 3 | 0) * 7 - r() * 2); o.rotation.y = r() * 6; o.scale.setScalar(.85 + r() * .35); });
    put([[lampG, lampM]], 4, (o, i) => { o.position.set(-CL / 2 + 13.75 + i * 27.5, 0, -8.2); o.rotation.set(0, 0, 0); o.scale.setScalar(1); });
    for (let i = 0; i < 4; i++) { const x = -CL / 2 + 13.75 + i * 27.5, p = new THREE.Mesh(new THREE.PlaneGeometry(17, 13).rotateX(-Math.PI / 2), poolM); p.position.set(x, .03, -4.5); const h = new THREE.Sprite(haloM); h.position.set(x, 7.2, -6.3); h.scale.setScalar(3.4); G.add(p, h); }
    scene.add(G); chunks.push(G);
  }

  // siège de Balkuy
  const facade = cv(1024, 1024, (g, w, h) => { // aile : 13 m × 13 m
    g.fillStyle = '#f1f4f7'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,70,110,.18)'; g.lineWidth = 2; for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let x = 0; x < w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let f = 0; f < 3; f++) { const y = 70 + f * 250; g.fillStyle = '#1450b8'; g.fillRect(0, y - 26, w, 26); for (let i = 0; i < 4; i++) { const gr = g.createLinearGradient(0, y, 0, y + 170); gr.addColorStop(0, '#7fb2dc'); gr.addColorStop(1, '#2d5d93'); g.fillStyle = gr; g.fillRect(40 + i * 246, y + 16, 200, 160); g.strokeStyle = '#1450b8'; g.lineWidth = 10; g.strokeRect(40 + i * 246, y + 16, 200, 160); g.beginPath(); g.moveTo(140 + i * 246, y + 16); g.lineTo(140 + i * 246, y + 176); g.stroke(); } }
    g.fillStyle = '#fff'; g.fillRect(0, 800, w, 100); g.fillStyle = '#1747b5'; g.font = '900 78px Archivo'; g.textAlign = 'center'; g.fillText('HÉLÈNA TRANSPORTS', w / 2, 878); g.fillStyle = '#1450b8'; g.fillRect(0, 900, w, 124); });
  const tower = cv(512, 1280, (g, w, h) => { g.fillStyle = '#f1f4f7'; g.fillRect(0, 0, w, h); g.fillStyle = '#1450b8'; g.fillRect(0, 0, w, 96); g.fillRect(0, 0, 40, h); g.fillRect(w - 40, 0, 40, h); g.fillStyle = '#fff'; g.font = '800 54px Archivo'; g.textAlign = 'center'; g.fillText('Hélèna Transport', w / 2, 66);
    for (let y = 0; y < 11; y++) for (let x = 0; x < 4; x++) { const v = R(); g.fillStyle = `rgb(${90 + v * 70 | 0},${150 + v * 50 | 0},${200 + v * 40 | 0})`; g.fillRect(74 + x * 92, 130 + y * 76, 86, 70); } g.fillStyle = '#1450b8'; g.fillRect(0, 984, w, 60); g.fillStyle = '#1b2430'; g.fillRect(90, 1070, 330, 210); });
  const home = new THREE.Group(), plainM = c => new THREE.MeshStandardMaterial({ color: c, roughness: .7 }), bx = (w, h, d, x, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, h / 2, z); home.add(b); return b; };
  const white = plainM('#e9eef3'), hqBlue = plainM('#1450b8'), fm = t => [white, white, white, white, new THREE.MeshStandardMaterial({ map: t, roughness: .5 }), white];
  bx(6.8, 17, 9, 0, 0, fm(tower)); bx(13, 13, 8, 9.9, -.8, fm(facade)); bx(7, .5, 9.4, 0, 0, hqBlue).position.y = 17.1; bx(13.2, .45, 8.3, 9.9, -.8, hqBlue).position.y = 13.1;
  const gate = bx(11, 3, .3, 22, 3.6, hqBlue); gate.position.y = 1.5; bx(26, 2.6, .4, -16.5, 3.6, white); bx(26, .4, .5, -16.5, 3.6, hqBlue).position.y = 2.8;
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(74, 17).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8b8580', roughness: 1, map: dirt.clone(), envMapIntensity: .2 })); apron.material.map.repeat.set(9, 2); apron.position.set(2, -.01, 12.6); apron.receiveShadow = true; home.add(apron);
  scene.add(home);

  // flotte
  const make = createBusFactory(hq), bus = make(true), cabin = createCabin(); scene.add(bus.root); bus.root.position.z = 2.2; bus.chassis.add(cabin.group);
  const clip = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 20), new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.3)];
  // Le car principal a ses propres matières pour pouvoir être « ouvert » ; la flotte garde les siennes.
  const heroMats = bus.mats.map(m => { const n = m.clone(); n.clippingPlanes = clip; n.clipIntersection = true; n.clipShadows = false; return n; });
  bus.shell.material = heroMats; for (const e of bus.extras) { e.material = e.material.clone(); e.material.clippingPlanes = clip; e.material.clipIntersection = true; }
  const fleet = [[-2.6, -2.1], [-5.2, -6.4], [-7.8, -10.7]].map(([x, z]) => { const b = make(false); b.x0 = x; b.root.position.set(x, 0, z); scene.add(b.root); return b; });
  // cadre lumineux du scanner
  const fr = new THREE.Shape(); fr.moveTo(-1.42, 1.25); fr.lineTo(-1.42, 3.4); fr.quadraticCurveTo(-1.42, 3.78, -1.05, 3.78); fr.lineTo(1.05, 3.78); fr.quadraticCurveTo(1.42, 3.78, 1.42, 3.4); fr.lineTo(1.42, 1.25); fr.closePath();
  const ring = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fr.getSpacedPoints(90).map(p => new THREE.Vector3(0, p.y, p.x)), true), 140, .022, 6, true), new THREE.MeshBasicMaterial({ color: '#ffcf4a', transparent: true, toneMapped: false })); bus.root.add(ring);
  const veil = new THREE.Mesh(new THREE.ShapeGeometry(fr).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffc93c', transparent: true, opacity: .1, side: THREE.DoubleSide, depthWrite: false })); bus.root.add(veil);
  // ombre de contact + phares
  const blobSh = new THREE.Mesh(new THREE.PlaneGeometry(15.5, 5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: cv(256, 128, (g, w, h) => { g.filter = 'blur(12px)'; g.fillStyle = '#000'; g.fillRect(28, 36, w - 56, h - 72); }), transparent: true, opacity: .62, depthWrite: false })); blobSh.position.y = .02; bus.root.add(blobSh);
  fleet.forEach(f => { const s = blobSh.clone(); f.root.add(s); });
  const beamM = add('#ffe9bd'), beam = new THREE.Mesh(new THREE.PlaneGeometry(26, 9).rotateX(-Math.PI / 2), beamM); beam.position.set(17.5, .04, 0); bus.root.add(beam);
  const flareM = new THREE.SpriteMaterial({ map: glowT, color: '#fff0cf', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }); for (const b of [bus, ...fleet]) for (const s of [-1, 1]) { const f = new THREE.Sprite(flareM); f.scale.setScalar(1.5); f.position.set(6.25, 1.0, s * .9); b.root.add(f); }

  // panneaux d'entrée de ville
  const signs = STOPS.map((n, i) => { const t = cv(1024, 320, (g, w, h) => { g.fillStyle = '#c8232c'; g.beginPath(); g.roundRect(0, 0, w, h, 34); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(22, 22, w - 44, h - 44, 22); g.fill(); g.fillStyle = '#10131a'; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = 170; do { g.font = `800 ${z}px Archivo`; z -= 6; } while (g.measureText(n).width > w - 120); g.fillText(n, w / 2, h / 2 + 8); });
    const G = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(.08, 1.45, 4.6), [new THREE.MeshStandardMaterial({ map: t, roughness: .6 }), new THREE.MeshStandardMaterial({ map: t, roughness: .6 }), white, white, white, white]); b.position.y = 3.3; const post = new THREE.CylinderGeometry(.06, .06, 3.9, 8); for (const z of [-1.5, 1.5]) { const p = new THREE.Mesh(post, lampM); p.position.set(0, 1.95, z); G.add(p); } G.add(b); G.rotation.y = -.35; scene.add(G); G.dist = distOf(stopK(i)); return G; });

  // poussière
  const DN = mobile ? 120 : 260, dp = new Float32Array(DN * 3); for (let i = 0; i < DN; i++) { dp[i * 3] = (Math.random() - .5) * 60; dp[i * 3 + 1] = Math.random() * 9; dp[i * 3 + 2] = (Math.random() - .5) * 40; }
  const dg = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dp, 3)), dustM = new THREE.PointsMaterial({ map: glowT, size: .06, color: '#ffe2bd', transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending }); const dust = new THREE.Points(dg, dustM); scene.add(dust);

  const L = LOOK.dawn.map(v => v.isColor ? v.clone() : v), V = new THREE.Vector3(), P = new THREE.Vector3(), T = new THREE.Vector3(), base = '#fff';
  let k = 0, kt = 0, idle = 0, prevD = 0, roll = 0, intro = reduced ? 1 : 0, last = 0, W = 1, HH = 1, mx = 0, my = 0, cx = 0, cy = 0, slow = 0, frames = 0;
  const greenA = new THREE.Color('#7d8138'), greenB = new THREE.Color('#3f7a34'), gA = new THREE.Color('#d0ab5c'), gB = new THREE.Color('#8ca04a');

  function resize() { W = canvas.clientWidth; HH = canvas.clientHeight; renderer.setSize(W, HH, false); cam.aspect = W / HH; }
  addEventListener('resize', resize); resize();
  if (!mobile && !reduced) addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });

  const anchors = { air: [-1, 2.86, .58], usb: [1.54, 1.95, .5], cams: [-1.6, 3.02, 0], crew: [4.95, 2.4, .72] };
  function frame(now) {
    const raw = (now - last) / 1000, dt = Math.min(.05, Math.max(.001, raw || .016)); last = now; const t = now / 1000;
    if (Math.abs(kt - k) > 1.3 || (kt >= 4) !== (k >= 4)) k = kt; else k += (kt - k) * (reduced ? 1 : 1 - Math.exp(-dt * 7));
    if (Math.abs(kt - k) < .0004) k = kt;
    intro = Math.min(1, intro + dt / 3); const ie = 1 - Math.pow(1 - intro, 3.2);
    const night = k >= 4; if (night && !reduced) idle += dt * 15;
    const D = night ? 9000 + idle : distOf(k), dd = D - prevD; prevD = D;
    const arrive = (1 - ie) * -46; roll += (Math.abs(dd) < 40 ? dd : 0) / .52; const spin = -(roll + arrive / .52);
    bus.root.position.x = arrive; bus.wheels.forEach(w => w.children[1].rotation.z = w.position.z < 0 ? -spin : spin); bus.wheels.forEach(w => w.children[0].rotation.z = spin);
    const mv = clamp(Math.abs(dd / dt) / 14); bus.chassis.position.y = reduced ? 0 : Math.sin(t * 9) * .006 + Math.sin(t * 13.7) * .012 * mv; bus.chassis.rotation.x = reduced ? 0 : Math.sin(t * 2.3) * .005 * mv; bus.chassis.rotation.z = (intro < 1 ? Math.sin(ie * 9) * .008 * (1 - ie) : 0);
    // monde
    ground.material.map.offset.x = (D / 16) % 1; road.material.map.offset.x = (D / 9) % 1;
    chunks.forEach((c, i) => { const span = CL * CN; let x = ((i * CL - D) % span + span * 1.5) % span - span / 2; c.position.x = x; });
    const near = !night && D < 230; home.visible = near; home.position.set(-22 - D, 0, -27); fleet.forEach(f => { f.root.visible = near; f.root.position.x = f.x0 - D; });
    chunks[0].visible = true; signs.forEach(s => { const x = s.dist - D + 7; s.visible = !night && x > -120 && x < 260; s.position.set(x, 0, -7.6); });
    // lumière du moment
    let a = LOOK_K[0], b = a; for (let i = 0; i < LOOK_K.length - 1; i++) if (k >= LOOK_K[i][0]) { a = LOOK_K[i]; b = LOOK_K[i + 1]; } const lt = ss(a[0], b[0], k), A = LOOK[a[1]], B = LOOK[b[1]];
    for (let i = 0; i < A.length; i++) if (A[i].isColor) L[i].copy(A[i]).lerp(B[i], lt); else L[i] = lerp(A[i], B[i], lt);
    const n = L[10]; skyU.top.value.copy(L[0]); skyU.hor.value.copy(L[1]); skyU.sun.value.copy(L[2]); skyU.dir.value.set(-Math.cos(L[5]) , L[4], -Math.sin(L[5])).normalize(); skyU.night.value = ss(.7, 1, n); skyU.t.value = t; scene.fog.color.copy(L[1]);
    sun.color.copy(L[2]); sun.intensity = L[3]; V.set(night ? .3 : .55, Math.max(L[4], .42), night ? .8 : .75).normalize(); sun.position.copy(V).multiplyScalar(60); hemi.color.copy(L[6]); hemi.groundColor.copy(L[7]); hemi.intensity = L[8]; ground.material.color.copy(L[9]); scene.environmentIntensity = lerp(.62, .13, ss(.5, 1, n));
    const south = night ? .5 : ss(2.2, 2.9, k); leaf.color.copy(greenA).lerp(greenB, south); grassM.color.copy(gA).lerp(gB, south);
    poolM.opacity = n * .28; haloM.opacity = ss(.3, .9, n) * .75; beamM.opacity = n * .5; flareM.opacity = .18 + n * .7; dustM.opacity = .1 + n * .4;
    for (const m of [heroMats, bus.mats]) { m[0].emissiveIntensity = m[1].emissiveIntensity = n * .9; m[2].emissiveIntensity = .9 + n * 1.3; m[3].emissiveIntensity = .3 + n; }
    dust.position.x = reduced ? 0 : -((D + t * .6) % 30) + 15;
    // ouverture de la cabine
    const open = ss(1.02, 1.24, k) * (1 - ss(1.86, 2.04, k)), sx = lerp(6.6, -6.6, open), scan = open > .001 && open < .999;
    clip[0].constant = bus.root.position.x + sx; ring.visible = veil.visible = scan; ring.position.x = veil.position.x = sx; veil.material.opacity = .1 + Math.sin(t * 20) * .02; cabin.group.visible = k > .95 && k < 2.1;
    if (cabin.group.visible) { const f = (c, w) => clamp(1 - Math.abs(k - c) / w) ** .5 || 0, air = f(1.4, .13), usb = f(1.6, .11), cams = f(1.79, .11);
      cabin.airM.uniforms.t.value = t; cabin.airM.uniforms.o.value = air; cabin.airM.uniforms.s.value = dpr * HH / 900 * 1.2; cabin.coneM.opacity = cams * .2; cabin.usb.material.opacity = .25 + usb * .75; cabin.waves.forEach((w, i) => { const q = reduced ? i / 3 : (t * .45 + i / 3) % 1; w.scale.setScalar(.2 + q * 2.6); w.material.opacity = usb * (1 - q) * .8; }); cabin.glow.intensity = cabin.glow2.intensity = open * 11; }
    // caméra
    let i = 0; while (i < CAM.length - 2 && k >= CAM[i + 1][0]) i++; const c0 = CAM[i], c1 = CAM[i + 1], q = clamp((k - c0[0]) / (c1[0] - c0[0])), e = q * q * (3 - 2 * q), mix = (a, b, o) => o.set(lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e));
    mix(c0[1], c1[1], P); mix(c0[2], c1[2], T); const asp = cam.aspect, far = asp < 1 ? lerp(1.95, 1.3, clamp((asp - .45) / .55)) : asp < 1.5 ? lerp(1.3, 1, (asp - 1) / .5) : 1; P.sub(T).multiplyScalar(far); P.add(T); P.y = Math.max(P.y, .7); T.z += 2.2; P.z += 2.2;
    cx += (mx - cx) * .05; cy += (my - cy) * .05; P.x += cx * 1.6; P.y += -cy * .7; if (intro < 1) { P.x += (1 - ie) * 7; P.y += (1 - ie) * 3.5; } if (!reduced) P.y += Math.sin(t * .5) * .05;
    cam.fov = lerp(c0[3], c1[3], e); const wide = asp > 1.05, ox = wide ? lerp(c0[4], c1[4], e) : 0, oy = wide ? .02 : lerp(c0[5], c1[5], e); cam.setViewOffset(W, HH, -ox * W, -oy * HH, W, HH); cam.position.copy(P); cam.lookAt(T); cam.updateProjectionMatrix(); sky.position.copy(P);
    renderer.render(scene, cam);
    if (onLabel) { const key = k > 1.27 && k < 1.5 ? 'air' : k >= 1.5 && k < 1.7 ? 'usb' : k >= 1.7 && k < 1.86 ? 'cams' : null; if (key) { V.set(...anchors[key]); V.x += bus.root.position.x; V.z += 2.2; V.project(cam); onLabel(key, (V.x * .5 + .5) * W, (-V.y * .5 + .5) * HH); } else onLabel(null); }
    // garde-fou de fluidité
    if (raw < .2 && ++frames > 25) { slow = lerp(slow, raw, .08); if (slow > .0225 && frames % 30 === 0) { if (dpr > 1) { dpr = Math.max(1, dpr * .82); renderer.setPixelRatio(dpr); resize(); } else if (sun.castShadow) sun.castShadow = false; } }
  }
  return { frame, set: v => { kt = v; }, jump: v => { k = kt = v; }, get k() { return k; }, info: () => ({ dpr, slow, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }), skip: () => { intro = 1; }, stopK };
}

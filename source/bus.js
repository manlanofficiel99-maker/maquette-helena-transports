// Car Hélèna Transports modélisé d'après les photos de la flotte (livrée, calandre, rétroviseurs, pare-buffle).
import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const H = 3.57, X0 = -6.1, LEN = 12.2, HALF = 1.275;
export const BLUE = '#0b78cc', LIGHT = '#46aee8', NAVY = '#07162f';

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

function sideArt(flip) {
  const S = 168, w = Math.round(LEN * S), h = Math.round(H * S);
  const [c, g] = canvas(w, h), [e, ge] = canvas(w, h);
  const X = m => (m - X0) * S, Y = m => (H - m) * S;
  ge.fillStyle = '#000'; ge.fillRect(0, 0, w, h);
  g.save(); ge.save();
  if (flip) { g.translate(w, 0); g.scale(-1, 1); ge.translate(w, 0); ge.scale(-1, 1); }
  g.fillStyle = '#eef3f6'; g.fillRect(0, 0, w, h);
  const sweep = (col, a, b) => { g.fillStyle = col; g.beginPath(); g.moveTo(...a[0]); for (const q of a.slice(1)) g.bezierCurveTo(...q); g.lineTo(...b[0]); for (const q of b.slice(1)) g.bezierCurveTo(...q); g.closePath(); g.fill(); };
  // grande nappe bleue avant
  const front = g.createLinearGradient(X(-3), 0, X(6), 0); front.addColorStop(0, '#2f9de0'); front.addColorStop(1, BLUE);
  g.fillStyle = front; g.beginPath(); g.moveTo(X(6.1), Y(1.98)); g.lineTo(X(2.4), Y(1.98)); g.bezierCurveTo(X(1), Y(1.8), X(0.4), Y(1.0), X(-2.2), Y(0.95)); g.lineTo(X(-2.2), Y(0.2)); g.lineTo(X(6.1), Y(0.2)); g.fill();
  // vagues arrière
  sweep(BLUE, [[X(2.6), Y(1.98)], [X(.6), Y(1.7), X(-1.2), Y(1.02), X(-6.1), Y(1.36)]], [[X(-6.1), Y(1.14)], [X(-1.6), Y(.74), X(.2), Y(1.1), X(2.9), Y(1.8)]]);
  sweep(LIGHT, [[X(1.4), Y(1.98)], [X(-.4), Y(1.86), X(-2), Y(1.36), X(-6.1), Y(1.74)]], [[X(-6.1), Y(1.56)], [X(-2), Y(1.18), X(-.6), Y(1.6), X(2.3), Y(1.95)]]);
  sweep('#8fd0f4', [[X(5.4), Y(1.9)], [X(3), Y(1.75), X(1.4), Y(1.2), X(-.6), Y(1.0)]], [[X(-.6), Y(.93)], [X(1.6), Y(1.06), X(3.2), Y(1.6), X(5.4), Y(1.82)]]);
  sweep(BLUE, [[X(0), Y(.72)], [X(-2), Y(.8), X(-4), Y(.78), X(-6.1), Y(.95)]], [[X(-6.1), Y(.2)], [X(-4), Y(.2), X(-2), Y(.2), X(0), Y(.2)]]);
  // trappes
  g.strokeStyle = 'rgba(5,25,60,.28)'; g.lineWidth = 2;
  for (const x of [-1.9, -.4, 1.1, 2.6]) { g.beginPath(); g.moveTo(X(x), Y(1.14)); g.lineTo(X(x), Y(.42)); g.stroke(); }
  g.beginPath(); g.moveTo(X(-6), Y(1.16)); g.lineTo(X(6), Y(1.16)); g.stroke();
  // toit bleu + bandeau vitré
  g.fillStyle = '#d9e3ea'; g.fillRect(0, Y(H), w, Y(3.2) - Y(H));
  g.fillStyle = BLUE; g.fillRect(X(4.6), Y(H), X(6.1) - X(4.6), Y(2) - Y(H));
  g.fillStyle = '#0a1220'; g.beginPath(); g.roundRect(X(-5.55), Y(3.12), X(5.25) - X(-5.55), Y(2.02) - Y(3.12), 26); g.fill();
  const xs = [-5.42, -4.05, -2.68, -1.31, .06, 1.43, 2.8];
  for (const x of xs) {
    const gr = g.createLinearGradient(0, Y(3.05), 0, Y(2.1)); gr.addColorStop(0, '#26435f'); gr.addColorStop(.5, '#132539'); gr.addColorStop(1, '#0c1828');
    g.fillStyle = gr; g.beginPath(); g.roundRect(X(x), Y(3.04), 1.27 * S, .94 * S, 14); g.fill();
    g.fillStyle = 'rgba(190,225,250,.13)'; g.beginPath(); g.moveTo(X(x + .15), Y(3.04)); g.lineTo(X(x + .6), Y(3.04)); g.lineTo(X(x + .25), Y(2.1)); g.lineTo(X(x), Y(2.1)); g.fill();
    const l = ge.createLinearGradient(0, Y(3.05), 0, Y(2.1)); l.addColorStop(0, '#9db4ff'); l.addColorStop(.35, '#3b55c8'); l.addColorStop(1, '#101a48');
    ge.fillStyle = l; ge.beginPath(); ge.roundRect(X(x), Y(3.04), 1.27 * S, .94 * S, 14); ge.fill();
    ge.fillStyle = '#04081c'; for (const s of [.15, .72]) { ge.beginPath(); ge.roundRect(X(x + s), Y(2.56), .42 * S, .5 * S, 10); ge.fill(); }
  }
  g.fillStyle = '#14273b'; g.beginPath(); g.roundRect(X(4.22), Y(3.04), .95 * S, .94 * S, 14); g.fill();
  // catadioptres
  for (const x of [-5, -1, 2, 5]) { g.fillStyle = '#ff9d2e'; g.fillRect(X(x), Y(.62), 20, 8); ge.fillStyle = '#ff8a1e'; ge.fillRect(X(x), Y(.62), 20, 8); }
  g.restore(); ge.restore();
  // lettrages (jamais inversés)
  const TX = m => flip ? w - X(m) : X(m);
  g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.textAlign = 'center';
  g.font = '900 100px Archivo'; g.fontStretch = 'normal'; g.fillText('HÉLÈNA', TX(1.45), Y(.93));
  g.font = '500 44px Archivo'; g.letterSpacing = '6px'; g.fillText('TRANSPORTS', TX(1.45), Y(.57)); g.letterSpacing = '0px';
  g.font = '800 40px Archivo'; g.fillStyle = '#fff'; g.fillText('HÉLÈNA TRANSPORTS', TX(4.0), Y(1.55));
  return [tex(c), tex(e)];
}

function frontArt() {
  const S = 290, w = Math.round(HALF * 2 * S), h = Math.round(H * S), Y = m => (H - m) * S, Z = m => w / 2 + m * S;
  const [c, g] = canvas(w, h), [e, ge] = canvas(w, h);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, w, h);
  g.fillStyle = BLUE; g.fillRect(0, 0, w, h);
  g.fillStyle = '#060b14'; g.beginPath(); g.roundRect(Z(-1.13), Y(3.34), 2.26 * S, 2.2 * S, [50, 50, 10, 10]); g.fill();
  const gl = g.createLinearGradient(0, Y(3.2), w, Y(1.5)); gl.addColorStop(0, '#22384f'); gl.addColorStop(.45, '#0e1a2a'); gl.addColorStop(1, '#1a2d42');
  g.fillStyle = gl; for (const s of [-1, 1]) { g.beginPath(); g.roundRect(s < 0 ? Z(-1.07) : Z(.015), Y(2.98), 1.055 * S, 1.36 * S, 16); g.fill(); }
  g.fillStyle = 'rgba(180,215,245,.12)'; g.beginPath(); g.moveTo(Z(-.9), Y(2.98)); g.lineTo(Z(-.35), Y(2.98)); g.lineTo(Z(-.8), Y(1.62)); g.lineTo(Z(-1.07), Y(1.62)); g.fill();
  // girouette LED rouge
  g.fillStyle = '#02040a'; g.fillRect(Z(-1.02), Y(3.27), 1.0 * S, .27 * S);
  const [lc, lg] = canvas(w, h); lg.fillStyle = '#ff3a22'; lg.font = '800 60px Archivo'; lg.textAlign = 'center'; lg.textBaseline = 'middle'; lg.fillText('HÉLÈNA', Z(-.52), Y(3.13));
  lg.globalCompositeOperation = 'destination-out'; for (let i = 0; i < w; i += 6) lg.fillRect(i, 0, 1.6, h * .2); for (let i = 0; i < h * .2; i += 6) lg.fillRect(0, i, w, 1.6);
  g.drawImage(lc, 0, 0); ge.drawImage(lc, 0, 0);
  // essuie-glaces
  g.strokeStyle = '#000'; g.lineWidth = 9; g.beginPath(); g.moveTo(Z(-.2), Y(1.6)); g.lineTo(Z(-.62), Y(2.3)); g.moveTo(Z(.2), Y(1.6)); g.lineTo(Z(.62), Y(2.3)); g.stroke();
  g.fillStyle = '#fff'; g.font = '800 88px Archivo'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HÉLÈNA', w / 2, Y(1.36));
  // calandre
  g.fillStyle = '#0a101a'; g.beginPath(); g.moveTo(Z(-1.13), Y(1.16)); g.lineTo(Z(1.13), Y(1.16)); g.lineTo(Z(.95), Y(.78)); g.lineTo(Z(-.95), Y(.78)); g.fill();
  g.strokeStyle = '#aab6c2'; g.lineWidth = 5; for (let i = 0; i < 5; i++) { const y = Y(1.1 - i * .065); g.beginPath(); g.moveTo(Z(-.55 + i * .03), y); g.lineTo(Z(.55 - i * .03), y); g.stroke(); }
  g.fillStyle = '#d5dde4'; g.beginPath(); g.ellipse(w / 2, Y(.98), 34, 24, 0, 0, 7); g.fill();
  for (const s of [-1, 1]) for (const k of [g, ge]) {
    k.fillStyle = k === g ? '#dff0ff' : '#fff6df'; k.beginPath(); k.moveTo(Z(s * 1.16), Y(1.13)); k.lineTo(Z(s * .62), Y(1.0)); k.lineTo(Z(s * .68), Y(.86)); k.lineTo(Z(s * 1.1), Y(.92)); k.fill();
    k.fillStyle = '#ff9d2e'; k.beginPath(); k.moveTo(Z(s * 1.17), Y(1.2)); k.lineTo(Z(s * .6), Y(1.05)); k.lineTo(Z(s * .6), Y(1.02)); k.lineTo(Z(s * 1.17), Y(1.15)); k.fill();
  }
  g.fillStyle = BLUE; g.fillRect(0, Y(.76), w, h); g.fillStyle = '#06182f'; g.beginPath(); g.roundRect(Z(-.7), Y(.66), 1.4 * S, .2 * S, 12); g.fill();
  g.fillStyle = '#f4f4ee'; g.fillRect(Z(-.26), Y(.63), .52 * S, .13 * S);
  return [tex(c), tex(e)];
}

function rearArt() {
  const S = 180, w = Math.round(HALF * 2 * S), h = Math.round(H * S), Y = m => (H - m) * S;
  const [c, g] = canvas(w, h), [e, ge] = canvas(w, h);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, w, h);
  g.fillStyle = '#eef3f6'; g.fillRect(0, 0, w, h);
  g.fillStyle = BLUE; g.beginPath(); g.moveTo(0, Y(1.36)); g.bezierCurveTo(w * .3, Y(1.1), w * .7, Y(1.6), w, Y(1.36)); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  g.fillStyle = LIGHT; g.beginPath(); g.moveTo(0, Y(1.74)); g.bezierCurveTo(w * .3, Y(1.5), w * .7, Y(1.95), w, Y(1.74)); g.lineTo(w, Y(1.58)); g.bezierCurveTo(w * .7, Y(1.8), w * .3, Y(1.35), 0, Y(1.58)); g.fill();
  g.fillStyle = '#0c1828'; g.beginPath(); g.roundRect(w * .1, Y(3.15), w * .8, 1.0 * S, 24); g.fill();
  g.fillStyle = '#fff'; g.font = '900 70px Archivo'; g.textAlign = 'center'; g.fillText('HÉLÈNA', w / 2, Y(.95)); g.font = '500 28px Archivo'; g.fillText('TRANSPORTS', w / 2, Y(.74));
  for (const s of [.03, .87]) for (const k of [g, ge]) { k.fillStyle = '#ff2a2a'; k.beginPath(); k.roundRect(w * s, Y(1.35), w * .1, .55 * S, 12); k.fill(); k.fillStyle = '#ffae3a'; k.fillRect(w * s + 6, Y(1.2), w * .1 - 12, 18); }
  return [tex(c), tex(e)];
}

function shellGeometry() {
  const s = new THREE.Shape(), b = .42;
  s.moveTo(-5.95, .5); s.lineTo(-6.02, 3.0); s.quadraticCurveTo(-6.02, 3.5, -5.6, 3.5);
  s.lineTo(5.1, 3.5); s.quadraticCurveTo(5.66, 3.48, 5.76, 3.05); s.bezierCurveTo(5.95, 2.2, 6.04, 1.6, 6.05, 1.2); s.lineTo(6.0, .55); s.quadraticCurveTo(5.98, b, 5.85, b);
  for (const cx of [3.65, -3.35]) { s.lineTo(cx + .66, b); s.absarc(cx, b + .08, .66, 0, Math.PI, false); s.lineTo(cx - .66, b); }
  s.lineTo(-5.85, b); s.quadraticCurveTo(-5.95, b, -5.95, .5);
  let g = new THREE.ExtrudeGeometry(s, { depth: HALF * 2 - .3, bevelEnabled: true, bevelThickness: .15, bevelSize: .15, bevelOffset: -.15, bevelSegments: 4, curveSegments: 14 });
  g.translate(0, 0, -(HALF - .15)); g = toCreasedNormals(g, .7);
  const p = g.attributes.position, uv = g.attributes.uv, buckets = [[], [], [], [], [], []];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1); C.fromBufferAttribute(p, i + 2);
    n.copy(B).sub(A).cross(C.clone().sub(A)).normalize();
    const cx = (A.x + B.x + C.x) / 3, cy = (A.y + B.y + C.y) / 3;
    const arch = cy < 1.3 && Math.min(Math.abs(cx - 3.65), Math.abs(cx + 3.35)) < .7;
    const m = Math.abs(n.z) > .5 ? (n.z > 0 ? 0 : 1) : arch ? 5 : n.x > .45 ? 2 : n.x < -.45 ? 3 : 4;
    buckets[m].push(i);
    for (let k = 0; k < 3; k++) { const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k), v = y / H;
      const u = m === 0 ? (x - X0) / LEN : m === 1 ? 1 - (x - X0) / LEN : m === 2 ? (HALF - z) / (2 * HALF) : (z + HALF) / (2 * HALF); uv.setXY(i + k, u, v); }
  }
  const idx = []; g.clearGroups(); buckets.forEach((t, m) => { g.addGroup(idx.length, t.length * 3, m); for (const i of t) idx.push(i, i + 1, i + 2); }); g.setIndex(idx);
  return g;
}

export function createBusFactory(hq) {
  const geo = shellGeometry(), [sr, sre] = sideArt(false), [sl, sle] = sideArt(true), [fr, fre] = frontArt(), [rr, rre] = rearArt();
  const M = hq ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial, pp = hq ? { clearcoat: 1, clearcoatRoughness: .08 } : {};
  const body = (map, em) => new M({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, roughness: .32, metalness: .12, side: THREE.DoubleSide, ...pp });
  const plain = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, metalness: .1, ...o });
  const shellMats = [body(sr, sre), body(sl, sle), body(fr, fre), body(rr, rre), new M({ color: '#dfe8ee', roughness: .35, metalness: .1, side: THREE.DoubleSide, ...pp }), plain('#0a0f18', { side: THREE.DoubleSide })];
  const tyre = plain('#14161a', { roughness: .92 }), rim = plain('#c9d1d8', { metalness: .85, roughness: .28 }), dark = plain('#0b0f16'), blue = plain(BLUE, { roughness: .3 }), amber = new THREE.MeshStandardMaterial({ color: '#ff9a2e', emissive: '#ff7a10', emissiveIntensity: .6 });
  const tyreG = new THREE.CylinderGeometry(.52, .52, .34, 36).rotateX(Math.PI / 2);
  const rimG = mergeGeometries([new THREE.TorusGeometry(.29, .035, 8, 32).translate(0, 0, .18).toNonIndexed(), new THREE.CylinderGeometry(.29, .2, .1, 28).rotateX(Math.PI / 2).translate(0, 0, .13).toNonIndexed(), new THREE.CylinderGeometry(.1, .12, .1, 16).rotateX(Math.PI / 2).translate(0, 0, .2).toNonIndexed(),
    ...Array.from({ length: 8 }, (_, i) => new THREE.CylinderGeometry(.018, .018, .05, 6).rotateX(Math.PI / 2).translate(Math.cos(i * .785) * .155, Math.sin(i * .785) * .155, .19).toNonIndexed())]);
  const mirrorG = s => { const cv = new THREE.CatmullRomCurve3([[5.45, 3.3, 1.1], [6.0, 3.38, 1.38], [6.3, 3.2, 1.5], [6.32, 2.95, 1.52]].map(a => new THREE.Vector3(a[0], a[1], a[2] * s)));
    return mergeGeometries([new THREE.TubeGeometry(cv, 16, .055, 8).toNonIndexed(), new RoundedBoxGeometry(.2, .62, .3, 3, .08).translate(6.32, 2.72, 1.52 * s).toNonIndexed()]); };
  const guardG = mergeGeometries([[.62], [.86], [1.12]].map(([y]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[5.75, y, -1.4], [6.28, y, -1.12], [6.34, y, 0], [6.28, y, 1.12], [5.75, y, 1.4]].map(a => new THREE.Vector3(...a))), 30, .024, 6).toNonIndexed())
    .concat([-1.05, -.35, .35, 1.05].map(z => new THREE.CylinderGeometry(.022, .022, .56, 6).translate(6.31, .88, z).toNonIndexed())));
  const roofG = mergeGeometries([new RoundedBoxGeometry(2.7, .24, 1.7, 3, .1).translate(-.6, 3.58, 0).toNonIndexed(), new RoundedBoxGeometry(1.0, .12, .9, 3, .05).translate(-4.2, 3.54, 0).toNonIndexed()]);
  const beacG = mergeGeometries([-1, 1].map(s => new THREE.CylinderGeometry(.05, .06, .12, 12).translate(5.0, 3.55, s * .95).toNonIndexed()));

  return function make(hero) {
    const root = new THREE.Group(), chassis = new THREE.Group(); root.add(chassis);
    const mats = hero ? shellMats : shellMats;
    const shell = new THREE.Mesh(geo, mats); chassis.add(shell); shell.castShadow = hq;
    const extras = [new THREE.Mesh(mirrorG(1), blue), new THREE.Mesh(mirrorG(-1), blue), new THREE.Mesh(roofG, shellMats[4]), new THREE.Mesh(beacG, amber)]; chassis.add(...extras, new THREE.Mesh(guardG, dark));
    const wheels = [];
    for (const x of [3.65, -3.35]) for (const s of [1, -1]) { const w = new THREE.Group(), t = new THREE.Mesh(tyreG, tyre), r = new THREE.Mesh(rimG, rim); w.add(t, r); w.position.set(x, .52, s * 1.06); if (s < 0) r.rotation.y = Math.PI; wheels.push(w); root.add(w); }
    const under = new THREE.Mesh(new THREE.BoxGeometry(11, .3, 2.1), dark); under.position.y = .62; chassis.add(under);
    return { root, chassis, shell, wheels, extras, mats: shellMats, amber };
  };
}

// Cabine : 55 sièges, LED, écrans, prises USB, caméras.
export function createCabin() {
  const g = new THREE.Group(), std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .62, ...o });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(11.5, .1, 2.36), std('#8d96a3')); floor.position.y = 1.16; g.add(floor);
  const aisle = new THREE.Mesh(new THREE.BoxGeometry(10.9, .02, .44), std('#5d6675')); aisle.position.y = 1.22; g.add(aisle);
  const edge = [-.24, .24].map(z => { const m = new THREE.Mesh(new THREE.BoxGeometry(10.9, .025, .02), new THREE.MeshBasicMaterial({ color: '#7db4ff' })); m.position.set(0, 1.235, z); return m; }); g.add(...edge);
  const seatG = mergeGeometries([new RoundedBoxGeometry(.46, .16, .46, 2, .06).translate(.02, .42, 0), new RoundedBoxGeometry(.15, .74, .46, 2, .06).rotateZ(.16).translate(-.27, .78, 0), new RoundedBoxGeometry(.13, .22, .3, 2, .05).rotateZ(.16).translate(-.36, 1.2, 0)].map(x => x.toNonIndexed()));
  const legG = mergeGeometries([new THREE.BoxGeometry(.3, .32, .06).translate(0, .16, 0), new RoundedBoxGeometry(.4, .06, .05, 2, .02).translate(.0, .62, .25)].map(x => x.toNonIndexed()));
  const pos = [];
  for (let r = 0; r < 13; r++) for (const z of [-.97, -.5]) pos.push([4.1 - r * .73, z]);
  for (let r = 0; r < 12; r++) for (const z of [.5, .97]) pos.push([4.1 - .73 - r * .73, z]);
  for (let i = 0; i < 5; i++) pos.push([-5.42, -.94 + i * .47]); // 26 + 24 + 5 = 55
  const seats = new THREE.InstancedMesh(seatG, std('#2c5cb0', { roughness: .55 }), pos.length), legs = new THREE.InstancedMesh(legG, std('#c8d2df', { metalness: .3 }), pos.length), usb = new THREE.InstancedMesh(new THREE.BoxGeometry(.03, .07, .12), new THREE.MeshBasicMaterial({ color: '#ffc93c', transparent: true }), pos.length);
  const m = new THREE.Matrix4(); pos.forEach(([x, z], i) => { m.makeTranslation(x, 1.2, z); seats.setMatrixAt(i, m); legs.setMatrixAt(i, m); m.makeTranslation(x - .37, 1.92, z); usb.setMatrixAt(i, m); }); g.add(seats, legs, usb);
  const crew = new THREE.InstancedMesh(seatG, std('#d9a21b'), 2); [[4.95, -.7], [4.95, .72]].forEach(([x, z], i) => { m.makeTranslation(x, 1.2, z); crew.setMatrixAt(i, m); }); g.add(crew);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(.23, .025, 8, 28), std('#10141c')); wheel.position.set(5.42, 1.95, -.7); wheel.rotation.set(0, Math.PI / 2, 0); wheel.rotateX(-.9); g.add(wheel);
  const dash = new THREE.Mesh(new RoundedBoxGeometry(.35, .5, 2.1, 3, .08), std('#10192a')); dash.position.set(5.6, 1.5, 0); g.add(dash);
  const led = new THREE.MeshBasicMaterial({ color: '#cfe0ff' }), rack = std('#dbe6f5', { transparent: true, opacity: .28 });
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(9.6, .03, .05), led); l.position.set(-.5, 2.86, s * .58); const r = new THREE.Mesh(new THREE.BoxGeometry(9.6, .05, .5), rack); r.position.set(-.5, 2.92, s * .85); g.add(l, r); }
  const scr = new THREE.Mesh(new THREE.BoxGeometry(.04, .34, .56), new THREE.MeshBasicMaterial({ color: '#2d8cff' })); scr.position.set(4.35, 2.72, 0); g.add(scr);
  // 6 caméras
  const cams = new THREE.Group(), camM = std('#0a0f18'), coneM = new THREE.MeshBasicMaterial({ color: '#ffc93c', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  [[5.3, 2.95, .9, -1], [5.3, 2.95, -.9, -1], [1.6, 3.02, 0, -1], [-1.6, 3.02, 0, 1], [-5.4, 2.95, .8, 1], [-5.4, 2.95, -.8, 1]].forEach(([x, y, z, d]) => { const s = new THREE.Mesh(new THREE.SphereGeometry(.08, 14, 10), camM); s.position.set(x, y, z); const c = new THREE.Mesh(new THREE.ConeGeometry(.75, 2.3, 24, 1, true).translate(0, -1.15, 0), coneM); c.position.copy(s.position); c.rotation.z = -d * -.95; cams.add(s, c); }); g.add(cams);
  // souffle de climatisation
  const N = 260, ap = new Float32Array(N * 3), seed = new Float32Array(N); for (let i = 0; i < N; i++) { ap[i * 3] = -5 + Math.random() * 9.6; ap[i * 3 + 1] = 0; ap[i * 3 + 2] = (Math.random() < .5 ? -1 : 1) * (.35 + Math.random() * .75); seed[i] = Math.random(); }
  const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(ap, 3)); ag.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const airM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, o: { value: 0 }, s: { value: 1 } },
    vertexShader: 'attribute float seed;uniform float t;uniform float s;varying float a;void main(){float k=fract(t*.32+seed);vec3 p=position;p.y=2.85-k*1.5;p.x+=sin(k*6.+seed*30.)*.12;a=sin(k*3.14);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=s*46./-m.z;}',
    fragmentShader: 'uniform float o;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.55,.88,1.,smoothstep(.5,0.,d)*a*o*.75);}' });
  const air = new THREE.Points(ag, airM); air.frustumCulled = false; g.add(air);
  // ondes Wi-Fi
  const waves = [0, 1, 2].map(() => { const w = new THREE.Mesh(new THREE.TorusGeometry(1, .012, 6, 60), new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, opacity: 0, depthWrite: false })); w.rotation.x = Math.PI / 2; w.position.set(.6, 2.6, 0); g.add(w); return w; });
  const glow = new THREE.PointLight('#7aa4ff', 0, 9, 1.4); glow.position.set(-1, 2.7, 0); const glow2 = glow.clone(); glow2.position.x = 3; g.add(glow, glow2);
  return { group: g, usb, coneM, airM, waves, glow, glow2, crew };
}

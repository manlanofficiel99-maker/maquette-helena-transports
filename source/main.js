import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createWorld, STOPS } from './scene.js';
import { LINES, AGENCY, price, findLine, groupsFor, fmt } from './data.js';
gsap.registerPlugin(ScrollTrigger);

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (t, cls, txt) => { const e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

/* ---------- Scène 3D ---------- */
const canvas = $('#scene'), stages = Object.fromEntries($$('[data-stage]').map(s => [s.dataset.stage, s]));
const steps = $$('.steps article').map(a => ({ a, r: a.dataset.k.split(',').map(Number) })), tag = $('#tag'), tagB = $('b', tag);
const TAGS = { air: 'Climatisation', usb: 'Port USB', cams: '1 des 6 caméras' };
let world, visible = true, townI = -1;
const rail = $('#rail'), town = $('#town'), fare = $('#fare'); STOPS.forEach(s => rail.append(el('li', '', s)));

function readK() {
  const vh = innerHeight, r = n => stages[n].getBoundingClientRect(), h = r('hero'), s = r('scan'), t = r('route'), o = r('outro');
  visible = t.bottom > 0 || o.top < vh; if (o.top < vh) return 4 + Math.min(1, Math.max(0, (vh - o.top) / (vh + o.height)));
  if (t.top <= 0) return 2 + Math.min(1, -t.top / (t.height - vh)); if (s.top <= 0) return 1 + Math.min(1, -s.top / s.height); return Math.min(1, Math.max(0, -h.top / h.height));
}
function overlay(k) {
  for (const { a, r } of steps) { a.classList.toggle('on', k >= r[0] && k < r[1]); a.classList.toggle('past', k >= r[1]); }
  const on = k > 2.09 && k < 3.2; $('.hud').classList.toggle('on', on);
  if (on) { let i = 0; STOPS.forEach((_, j) => { if (k >= world.stopK(j) - .03) i = j; }); const p = Math.min(1, Math.max(0, (k - world.stopK(0)) / (world.stopK(STOPS.length - 1) - world.stopK(0)))); rail.style.setProperty('--p', p.toFixed(4));
    if (i !== townI) { townI = i; town.textContent = STOPS[i]; town.classList.remove('sw'); void town.offsetWidth; town.classList.add('sw'); const c = i && price('Ouagadougou', STOPS[i]); fare.textContent = i === 0 ? 'Départ chaque jour, 05h15 à Balkuy' : c ? `${fmt(c)} depuis Ouaga` : ''; $$('li', rail).forEach((l, j) => l.classList.toggle('ok', j <= i)); } }
}
function start3D() {
  try { world = createWorld(canvas, { reduced, onLabel: (key, x, y) => { tag.classList.toggle('on', !!key); if (key) { tagB.textContent = TAGS[key]; tag.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } } }); }
  catch (e) { document.body.classList.add('no3d'); document.body.classList.remove('loading'); return; }
  world.jump(readK()); if (scrollY > 80) world.skip(); let first = true;
  const loop = now => { requestAnimationFrame(loop); world.set(readK()); if (!visible && !first) return; world.frame(now); overlay(world.k); if (first) { first = false; document.body.classList.remove('loading'); ScrollTrigger.refresh(); } };
  requestAnimationFrame(loop); window.helena = world;
}
Promise.race([Promise.all([document.fonts.load('800 60px Archivo', 'HÉLÈNA'), document.fonts.load('900 60px Archivo', 'HÉLÈNA')]), new Promise(r => setTimeout(r, 2500))]).finally(start3D);
setTimeout(() => document.body.classList.remove('loading'), 9000);

/* ---------- Horaires ---------- */
let line = 'bobo', back = false; const slots = $('#slots');
const flip = (t, txt) => { if (reduced) { t.textContent = txt; return; } const o = { v: 0 }; gsap.to(o, { v: txt.length, duration: .75, ease: 'none', onUpdate() { t.textContent = [...txt].map((c, i) => i < o.v - .5 || !/\d/.test(c) ? c : Math.random() * 10 | 0).join(''); }, onComplete() { t.textContent = txt; } }); };
function renderTimes() {
  const L = LINES[line], ends = back ? [L.stops.at(-1), L.stops[0]] : [L.stops[0], L.stops.at(-1)];
  $('#dir').textContent = `${ends[0]} → ${ends[1]}`; slots.replaceChildren(...L.times[back ? 1 : 0].map(g => { const d = el('div', 'slot-g'); d.append(el('h3', '', g.label)); g.at.forEach(([h, p]) => { const r = el('div', 'slot'), t = el('time', '', h); t.dateTime = h.replace('h', ':'); r.append(t, el('span', '', p)); d.append(r); flip(t, h); }); return d; }));
  $('#farehead').textContent = line === 'bobo' ? 'Tarifs Ouaga – Bobo' : 'Tarifs Ouaga – Batié'; $('#fares').replaceChildren(...L.fares.map(([n, v]) => { const d = el('div'); d.append(el('dt', '', n), el('dd', '', fmt(v))); return d; })); drawMap();
}
$$('[name=ligne]').forEach(i => i.addEventListener('change', () => { line = i.value; back = false; renderTimes(); })); $('#swap').addEventListener('click', () => { back = !back; renderTimes(); });
$('#bookline').addEventListener('click', () => { const s = LINES[line].stops; setTrip(back ? s.at(-1) : s[0], back ? s[0] : s.at(-1)); });

/* ---------- Carte des lignes (positions réelles des villes) ---------- */
const GEO = { Ouagadougou: [12.37, -1.52, -14, -20, 'end'], Boromo: [11.75, -2.93, 0, -22, 'middle'], Pâ: [11.55, -3.25, 16, 26, 'start'], Houndé: [11.5, -3.52, -4, -20, 'end'], 'Bobo-Dioulasso': [11.18, -4.29, -8, 40, 'start'], Dano: [11.15, -3.06, 20, 6, 'start'], Diébougou: [10.97, -3.25, 20, 14, 'start'], Gaoua: [10.32, -3.18, 20, 6, 'start'], Batié: [9.88, -2.92, 22, 8, 'start'] };
const NS = 'http://www.w3.org/2000/svg', sv = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; }, svg = $('#map'), XY = n => [(GEO[n][1] + 4.5) * 200, (12.62 - GEO[n][0]) * 194];
const path = s => { const p = s.map(XY); return p.map((q, i) => i ? `L${q}` : `M${q}`).join(''); };
for (const l of Object.values(LINES)) svg.append(sv('path', { d: path(l.stops), class: 'bg' })); const live = sv('path', { class: 'ln1' }), mover = sv('circle', { class: 'mv', r: 11 }); svg.append(live);
const nodes = {}; for (const n in GEO) { const [x, y] = XY(n), g = sv('g', {}), t = sv('text', { x: x + GEO[n][2], y: y + GEO[n][3], 'text-anchor': GEO[n][4] }); t.textContent = n; g.append(sv('circle', { cx: x, cy: y, r: 8 }), t); svg.append(g); nodes[n] = g; } svg.append(mover);
let mapT; function drawMap() {
  const s = back ? [...LINES[line].stops].reverse() : LINES[line].stops; live.setAttribute('d', path(s)); const len = live.getTotalLength(); for (const n in nodes) { nodes[n].classList.toggle('act', s.includes(n)); nodes[n].classList.toggle('end', n === s[0] || n === s.at(-1)); }
  mapT?.kill(); live.setAttribute('stroke-dasharray', len); const o = { p: 0 }, put = () => { const q = live.getPointAtLength(len * o.p); live.setAttribute('stroke-dashoffset', len * (1 - o.p)); mover.setAttribute('cx', q.x); mover.setAttribute('cy', q.y); };
  if (reduced) { o.p = 1; put(); return; } put(); mapT = gsap.to(o, { p: 1, duration: 2.6, ease: 'power2.inOut', onUpdate: put, scrollTrigger: { trigger: svg, start: 'top 85%' } });
}
renderTimes();

/* ---------- Prochain départ (heure du Burkina = UTC) ---------- */
function nextDeparture() {
  const now = new Date(); let best; for (let d = 0; d < 8 && !best; d++) { const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + d)); for (const l of Object.values(LINES)) for (const g of l.times[0]) if (g.days.includes(day.getUTCDay())) for (const [h, p] of g.at.slice(0, 1)) { const [a, b] = h.split('h').map(Number), t = new Date(+day + (a * 60 + b) * 6e4); if (t > now && (!best || t < best.t)) best = { t, h, p, to: l.stops.at(-1), d }; } }
  const j = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'][best.t.getUTCDay()]; $('#next').textContent = `Prochain départ de Ouaga : ${best.to}, ${best.d === 0 ? 'aujourd’hui' : best.d === 1 ? 'demain' : j} à ${best.h}`;
}
nextDeparture(); setInterval(nextDeparture, 6e4);

/* ---------- Réservation ---------- */
const F = $('#form'), from = $('#from'), to = $('#to'), date = $('#date'), slot = $('#slot'), nameI = $('#name'), ticket = $('#ticket'), iso = d => d.toISOString().slice(0, 10);
const TOWNS = [...new Set([...LINES.bobo.stops, ...LINES.batie.stops])]; for (const t of TOWNS) from.append(new Option(t)); date.min = iso(new Date()); date.value = iso(new Date(Date.now() + 864e5));
function fillTo(keep) { const ok = TOWNS.filter(t => findLine(from.value, t)); to.replaceChildren(...ok.map(t => new Option(t))); if (ok.includes(keep)) to.value = keep; }
function fillSlots() {
  setErr(slot, ''); const g = date.value ? groupsFor(from.value, to.value, new Date(date.value + 'T00:00Z').getUTCDay()) : [];
  slot.replaceChildren(...g.map(([h, p]) => new Option(p ? `${h}, ${p}` : h))); if (!g.length) { slot.append(new Option('Aucun départ ce jour', '')); if (date.value) setErr(slot, 'Pas de départ Ouaga – Bobo le samedi. Choisissez un autre jour.'); }
}
function setTrip(a, b) { showForm(); from.value = a; fillTo(b); fillSlots(); }
function setErr(i, m) { i.toggleAttribute('aria-invalid', !!m); if (m) i.setAttribute('aria-invalid', 'true'); $('#e-' + i.id).textContent = m; }
function showForm() { ticket.hidden = true; F.hidden = false; }
from.addEventListener('change', () => { fillTo(to.value); fillSlots(); }); to.addEventListener('change', fillSlots); date.addEventListener('change', () => { setErr(date, ''); fillSlots(); }); nameI.addEventListener('input', () => setErr(nameI, '')); setTrip('Ouagadougou', 'Bobo-Dioulasso');
F.addEventListener('submit', e => {
  e.preventDefault(); const bad = [], ck = (i, m) => { setErr(i, m); if (m) bad.push(i); };
  ck(date, !date.value ? 'Choisissez une date.' : date.value < date.min ? 'Cette date est déjà passée.' : ''); if (!slot.value) ck(slot, 'Aucun départ ce jour. Choisissez une autre date.'); ck(nameI, nameI.value.trim().length < 2 ? 'Indiquez votre nom pour le billet.' : ''); if (bad.length) { bad[0].focus(); return; }
  const n = +$('#seats').value, p = price(from.value, to.value), ag = AGENCY[from.value] || AGENCY.Ouagadougou, d = new Date(date.value + 'T00:00Z').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const put = (i, t) => { $('#t-' + i).textContent = t; }; put('from', from.value); put('to', to.value); put('date', d); put('slot', slot.value); put('name', `${nameI.value.trim()}, ${n} place${n > 1 ? 's' : ''}`); put('price', p ? fmt(p * n) : 'À confirmer');
  const msg = `Bonjour Hélèna Transports, je souhaite réserver ${n} place${n > 1 ? 's' : ''} ${from.value} - ${to.value}, ${d}, départ : ${slot.value}. Nom : ${nameI.value.trim()}. Merci de confirmer.`;
  $('#sms').href = `sms:${ag.tel}?body=${encodeURIComponent(msg)}`; $('#call').href = `tel:${ag.tel}`; $('#copy').dataset.msg = msg; put('n', `Agence de ${ag.name} : ${ag.show}. Votre place est réservée après sa confirmation.`); F.hidden = true; ticket.hidden = false; ticket.focus({ preventScroll: true }); ticket.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
});
$('#edit').addEventListener('click', () => { showForm(); from.focus({ preventScroll: true }); });
$('#copy').addEventListener('click', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(b.dataset.msg); b.textContent = 'Copié'; } catch { b.textContent = 'Copie refusée'; } setTimeout(() => { b.textContent = 'Copier'; }, 2200); });

/* ---------- Menu, en-tête, barre mobile ---------- */
const burger = $('.burger'), menu = $('#menu'), top = $('.top'), dock = $('#dock');
const setMenu = o => { menu.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); burger.setAttribute('aria-label', o ? 'Fermer le menu' : 'Ouvrir le menu'); document.documentElement.style.overflow = o ? 'hidden' : ''; if (o) setTimeout(() => $('a', menu).focus(), 60); };
burger.addEventListener('click', () => setMenu(!menu.classList.contains('open'))); $$('a', menu).forEach(a => a.addEventListener('click', () => menu.classList.contains('open') && setMenu(false)));
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); } });
const onScroll = () => { const h = $('#horaires').getBoundingClientRect(), o = stages.outro.getBoundingClientRect(); top.classList.toggle('stuck', (h.top < 60 && o.top > 60) || o.top < -40); dock.classList.toggle('on', scrollY > innerHeight * .7 && o.top > innerHeight * .75);
  let cur; for (const id of ['car', 'horaires', 'colis', 'agences']) if (document.getElementById(id).getBoundingClientRect().top < innerHeight * .4) cur = id; if (o.top < innerHeight * .4) cur = 0; $$('a[href^="#"]', menu).forEach(a => a.hash === '#' + cur ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')); };
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* ---------- Vidéos : chargées et lues seulement à l'écran ---------- */
const vio = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: on }) => { if (on && !v.src) v.src = v.dataset.src; if (on && !v.dataset.off) v.play().catch(() => {}); else v.pause(); }), { threshold: .25 });
$$('video').forEach(v => { v.muted = true; const b = v.parentElement.querySelector('.play'), sync = off => { b.classList.toggle('off', off); b.setAttribute('aria-label', off ? 'Lire la vidéo' : 'Mettre la vidéo en pause'); }; if (reduced) v.dataset.off = 1; sync(reduced); b.addEventListener('click', () => { const off = !v.dataset.off; if (off) { v.dataset.off = 1; v.pause(); } else { delete v.dataset.off; v.play().catch(() => {}); } sync(off); }); vio.observe(v); });

/* ---------- Apparitions ---------- */
if (!reduced) {
  $$('.rv').forEach(h => { const ws = h.textContent.split(' ').filter(Boolean); h.setAttribute('aria-label', h.textContent); h.replaceChildren(...ws.flatMap(w => { const o = el('span', 'w'); o.ariaHidden = 'true'; o.append(el('span', '', w)); return [o, ' ']; })); gsap.from($$('.w>span', h), { yPercent: 115, duration: 1.1, ease: 'expo.out', stagger: .06, scrollTrigger: { trigger: h, start: 'top 88%' } }); });
  gsap.fromTo('.plx', { yPercent: -14 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.cab', start: 'top bottom', end: 'bottom top', scrub: true } });
  $$('.grid figure').forEach(f => gsap.from(f, { clipPath: 'inset(18% 12% 18% 12% round 16px)', duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 92%' } }));
  gsap.from('.board', { rotateX: 14, y: 90, transformPerspective: 1200, transformOrigin: '50% 100%', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.times', start: 'top 85%' } });
}

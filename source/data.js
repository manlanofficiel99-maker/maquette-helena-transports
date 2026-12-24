// TOUT CE QUI CHANGE SOUVENT EST ICI : horaires, tarifs, téléphones.
const ALL = [0, 1, 2, 3, 4, 5, 6]; // 0 = dimanche
const night = (a, b) => ({ label: 'Vendredi et dimanche soir', days: [5, 0], at: [['22h00', a], ['22h30', b]] });
export const LINES = {
  bobo: { stops: ['Ouagadougou', 'Boromo', 'Houndé', 'Bobo-Dioulasso'],
    times: [[{ label: 'Tous les jours sauf samedi', days: [0, 1, 2, 3, 4, 5], at: [['09h00', 'Balkuy'], ['09h30', 'Gounghin']] }, night('Balkuy', 'Gounghin')],
      [{ label: 'Tous les jours sauf samedi', days: [0, 1, 2, 3, 4, 5], at: [['08h30', 'Gare secteur 5'], ['09h00', 'Escale du 24']] }, night('Gare secteur 5', 'Escale du 24')]],
    fares: [['Aller simple', 8000], ['Aller-retour', 15000]] },
  batie: { stops: ['Ouagadougou', 'Boromo', 'Pâ', 'Dano', 'Diébougou', 'Gaoua', 'Batié'],
    times: [[{ label: 'Tous les jours', days: ALL, at: [['05h15', 'Balkuy'], ['06h15', 'Gounghin']] }], [{ label: 'Tous les jours', days: ALL, at: [['07h30', 'Gare de Batié']] }]],
    fares: [['Ouaga – Dano', 6000], ['Ouaga – Diébougou', 7000], ['Ouaga – Gaoua', 8000], ['Ouaga – Batié', 10000], ['Boromo – Gaoua', 4000], ['Boromo – Diébougou', 2500], ['Gaoua – Batié', 2500], ['Pâ – Dano', 1500], ['Pâ – Gaoua', 3500]] },
};
const P = { 'Ouagadougou|Bobo-Dioulasso': 8000 };
for (const [n, v] of LINES.batie.fares) P[n.replace('Ouaga ', 'Ouagadougou ').replace(' – ', '|')] = v;
export const price = (a, b) => P[a + '|' + b] || P[b + '|' + a] || null;
export const fmt = v => v.toLocaleString('fr-FR').replace(/\s/g, '\u00a0') + '\u00a0F\u00a0CFA';
export const findLine = (a, b) => a !== b && Object.values(LINES).find(l => l.stops.includes(a) && l.stops.includes(b));
export function groupsFor(a, b, day) { // départs possibles ce jour-là
  const out = []; for (const l of Object.values(LINES)) { const i = l.stops.indexOf(a), j = l.stops.indexOf(b); if (i < 0 || j < 0) continue; const back = i > j, origin = back ? i === l.stops.length - 1 : i === 0;
    for (const g of l.times[back ? 1 : 0]) if (g.days.includes(day)) { if (origin) out.push(...g.at); else out.push([`Car parti de ${back ? l.stops.at(-1) : l.stops[0]} à ${g.at[0][0]}`, '']); } }
  return out;
}
export const AGENCY = {
  Ouagadougou: { name: 'Ouagadougou', tel: '+22651368989', show: '51 36 89 89' }, 'Bobo-Dioulasso': { name: 'Bobo-Dioulasso', tel: '+22653789696', show: '53 78 96 96' },
  Gaoua: { name: 'Gaoua', tel: '+22677896484', show: '77 89 64 84' }, Batié: { name: 'Batié', tel: '+22672452545', show: '72 45 25 45' },
};

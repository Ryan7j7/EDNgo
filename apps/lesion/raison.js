'use strict';
/* Le raisonnement, sans affichage : ce que l'examen montre en mots, ce qui colle ou non avec chaque hypothèse, la note.
   P le patient, e son examen (calculé d'après la lésion), D ce que l'étudiant a fait jusqu'ici. */
window.makeRaison = (S, X) => {
  const { petit, grand, liste } = window.OU, K = window.CLI, C = window.C, COTES = ['D', 'G'], autre = C.autre;
  let P = null, e = null, D = null;
  const cote = s => s === 'G' ? 'gauche' : 'droite', a2 = s => 'à ' + cote(s), nomS = (id, s) => C.t(K.SIE[id] || C.LES[id].nom, s), femme = () => P.sx === 'f', il = () => femme() ? 'elle' : 'il', Il = () => femme() ? 'Elle' : 'Il';
  const aideEx = { F: C.aide.F, Rf: C.aide.Rf, derm: C.aide.derm, nerf: C.aide.nerf, sous: C.aide.sous, long: C.aide.long, ou: C.aide.ou };
  function examenDe(p) { if (p.sain) return C.vide(); const c = p.c || 'G', x = C.examen(p.l, c); if (p.ex) p.ex(x, c, autre(c), aideEx); return x; }

  /* ---------- résultats de l'examen, en mots : [texte, anormal] ---------- */
  const mini = (c, L) => Math.min(...L.map(m => e.f[m][c])), dec = (g, d) => g && d ? 'des deux côtés' : g ? 'à gauche' : 'à droite';
  const zone = () => { const l = C.LES[P.l]; return P.zp || (l.zp ? C.t(l.zp, P.c || 'G') : null); }, os = o => COTES.map(c => X.sent(e.vib, 'peau', X.OSV[o].f(c)));
  const OSN = { orteil: ['gros orteil', 'gros orteils'], cheville: ['cheville', 'chevilles'], genou: ['genou', 'genoux'], main: ['main', 'mains'] };
  function chute(L, haut) {
    if (e.fat) return ['Tenu 30 secondes, puis descend des deux côtés.', 1];
    const d = mini('D', L), g = mini('G', L); if (d === 5 && g === 5) return [K.TS[haut ? 'barre' : 'ming'][1], 0];
    const w = Math.min(d, g), central = haut && (d < 5 && X.central('D') || g < 5 && X.central('G')); return [(w <= 1 ? 'Chute immédiate ' : 'Chute lente ') + dec(g < 5, d < 5) + (central && w > 1 ? ', avec pronation.' : '.'), 1];
  }
  const AUTO = {
    barre: () => chute(['bras', 'coudeE', 'coudeF'], true), ming: () => chute(['hanche', 'genou'], false),
    tonus: () => {
      const s = (R, c) => R.some(r => e.r[r][c] === 'v'), L = [], b = COTES.map(c => s(['bicipital', 'styloradial', 'tricipital'], c)), j = COTES.map(c => s(['rotulien', 'achilleen'], c)), ou = (n, x) => n + (x[0] && x[1] ? '' : ' ' + dec(x[1], x[0]));
      if (j[0] || j[1]) L.push(ou('jambes', j)); if (b[0] || b[1]) L.push(ou('bras', b)); if (L.length) return ['Spasticité : ' + L.join(', ') + '.', 1]; return COTES.some(c => e.r.rotulien[c] === 'a' && mini(c, ['hanche', 'genou']) <= 3) ? ['Membres mous.', 1] : ['Normal.', 0];
    },
    pique: () => zone() && e.piq ? ['Diminuée : ' + zone() + '.', 1] : [K.TS.pique[1], 0],
    vib: () => { const deux = [], un = {}; for (const o in OSN) { const [d, g] = os(o); if (!d && !g) deux.push(OSN[o][1]); else if (!d || !g) { const c = !d ? 'droite' : 'gauche'; (un[c] = un[c] || []).push(OSN[o][0]); } } const T = []; if (deux.length) T.push('aux ' + liste(deux)); for (const c in un) T.push('à ' + c + ' (' + liste(un[c]) + ')'); return T.length ? ['Non perçue ' + T.join(', ') + '.', 1] : [K.TS.vib[1], 0]; },
    posit: () => { const [d, g] = os('orteil'); return d && g ? [K.TS.posit[1], 0] : ['Erreurs ' + dec(!g, !d) + '.', 1]; },
    niveau: () => { const n = { moelleC: 'Limite au bas du cou : C6.', moelleT: 'Limite au nombril : T10.', antmoelle: 'Limite au nombril : T10.', brown: 'Limite sous les côtes, d’un seul côté pour la piqûre.' }[P.l]; return n ? [n, 1] : [K.TS.niveau[1], 0]; },
    romberg: () => { const [d, g] = os('cheville'); return e.marche[0] === 'impossible' ? ['Impossible : ne tient pas debout.', 1] : e.marche[0] === 'ataxique' ? ['Tombe dès les yeux fermés.', 1] : !d || !g ? ['Oscille, sans tomber.', 1] : [K.TS.romberg[1], 0]; },
    fatig: () => e.fat ? ['Barré lâché avant une minute.', 1] : COTES.some(c => mini(c, ['bras', 'coudeE', 'hanche', 'genou']) < 4) ? ['Le déficit est constant : il ne varie pas à l’effort.', 0] : [K.TS.fatig[1], 0],
    glacon: () => e.vis && e.vis.ptosis ? ['La paupière remonte.', 1] : [K.TS.glacon[1], 0],
    marche: () => {
      const [ty, c] = e.marche, x = { normale: ['Normale, talons et pointes tenus.', 0], steppage: [c === '2' ? 'Steppage des deux côtés.' : `Steppage ${c === 'G' ? 'gauche' : 'droit'} : le pied accroche.`, 1], fauchage: [`Fauche ${a2(c)}.`, 1], traine: [`Traîne la jambe ${cote(c)}.`, 1], spastique: ['Raide, à petits pas, les pieds frottent.', 1], ataxique: ['Talonne, pieds écartés, regarde le sol.', 1], dandinante: ['Dandinante, le bassin bascule.', 1], impossible: ['Impossible.', 1] }[ty];
      if (ty !== 'normale') return x; if (mini('D', ['piedP']) < 5 || mini('G', ['piedP']) < 5) return ['Ne tient pas sur la pointe ' + dec(e.f.piedP.G < 5, e.f.piedP.D < 5) + '.', 1]; return e.f.piedR.G < 5 || e.f.piedR.D < 5 ? ['Talons tenus avec difficulté.', 1] : x;
    },
    visage: () => { const w = e.vis || {}, gd = s => s === 'G' ? 'gauche' : 'droite'; if (w.cen) return [`Paralysie faciale centrale ${gd(w.cen)}.`, 1]; if (w.per) return [`Paralysie faciale périphérique ${gd(w.per)}.`, 1]; if (w.deux) return ['Paralysie faciale des deux côtés.', 1]; if (w.horner) return [`Claude Bernard-Horner ${w.horner === 'G' ? 'gauche' : 'droit'}.`, 1]; if (w.ptosis) return [`Ptosis ${w.ptosis === 'G' ? 'gauche' : 'droit'}, pupilles normales.`, 1]; return [K.TS.visage[1], 0]; }
  };
  const val = k => P.ob && P.ob[k] ? P.ob[k] : AUTO[k] ? AUTO[k]() : [(K.TS[k] || ['', ''])[1], 0];
  const DR = { n: 'Normal', v: 'Vif', a: 'Aboli' }, DP = { f: 'Flexion', e: 'Babinski', i: 'Indifférent' };
  const valF = (m, c) => e.fat ? '5 puis 3' : String(e.f[m][c]), malF = m => e.fat || e.f[m].G < 5 || e.f[m].D < 5, malFc = (m, c) => e.fat || e.f[m][c] < 5;
  const valR = (r, c) => r === 'plantaire' ? DP[e.p[c]] : DR[e.r[r][c]], malR = (r, c) => r === 'plantaire' ? e.p[c] !== 'f' : e.r[r][c] !== 'n';
  const rep = k => P.q[k] ? P.q[k] : [(femme() && K.QS[k][3]) || K.QS[k][2], 0], bab = () => e.p.G === 'e' || e.p.D === 'e';

  /* ---------- ce qui a été trouvé, regroupé ---------- */
  const HA = ['bras', 'coudeF', 'coudeE', 'poignet', 'doigtsF', 'doigtsA', 'pouce'], BA = ['hanche', 'genou', 'fesse', 'piedR', 'piedP'];
  function deficits() { // une ou deux phrases sur la force, à partir des mouvements testés
    const f = Object.keys(D.f).filter(malF), L = []; if (!f.length) return L; if (e.fat) return ['Force qui lâche à l’effort'];
    const tous = (M, c) => M.every(m => !D.f[m] || e.f[m][c] < 5) && M.filter(m => D.f[m]).length >= 4, g = COTES.map(c => [tous(HA, c), tous(BA, c)]), R = new Set(f), T = [], ote = M => M.forEach(m => R.delete(m));
    if (g[0][0] && g[1][0] && g[0][1] && g[1][1]) { T.push('des quatre membres'); R.clear(); }
    else {
      if (g[0][1] && g[1][1]) { T.push('des deux jambes'); ote(BA); } if (g[0][0] && g[1][0]) { T.push('des deux bras'); ote(HA); }
      COTES.forEach((c, i) => { if (g[i][0] && g[i][1] && !g[1 - i][0] && !g[1 - i][1]) { T.push('de tout le côté ' + (c === 'D' ? 'droit' : 'gauche')); f.forEach(m => { if (e.f[m][autre(c)] === 5) R.delete(m); }); } });
    }
    const cl = m => malFc(m, 'D') && malFc(m, 'G') ? '' : malFc(m, 'D') ? ' à droite' : ' à gauche'; if (T.length) L.push('Déficit ' + liste(T)); const q = [...R].slice(0, 4).map(m => petit(K.MVT[m][0]) + cl(m)); if (q.length) L.push('Déficit : ' + liste(q) + (R.size > 4 ? '…' : '')); return L;
  }
  function reflexes() {
    const L = [], par = {}; for (const r of Object.keys(D.r)) if (r !== 'plantaire') for (const c of COTES) if (e.r[r][c] !== 'n') { const k = e.r[r][c] + (e.r[r].D === e.r[r].G ? '2' : c); (par[k] = par[k] || new Set()).add(r); }
    for (const k in par) { const m = [...par[k]], vif = k[0] === 'v', pl = m.length > 1, tout = m.length === 5; L.push((tout ? 'Réflexes ' + (vif ? 'vifs' : 'abolis') + ' partout' : (pl ? 'Réflexes ' : 'Réflexe ') + liste(m.map(r => petit(K.REFX[r][0]))) + (vif ? pl ? ' vifs' : ' vif' : pl ? ' abolis' : ' aboli')) + (k[1] === '2' ? tout ? '' : ', des deux côtés' : k[1] === 'D' ? ', à droite' : ', à gauche')); } return L;
  }
  const babinski = () => !D.r.plantaire ? null : bab() ? 'Babinski ' + (e.p.D === e.p.G ? 'des deux côtés' : a2(e.p.D === 'e' ? 'D' : 'G')) : e.p.D !== 'f' || e.p.G !== 'f' ? 'Réflexes plantaires indifférents' : '';
  const dit1 = k => { const [t] = val(k); return ((k === 'pique' ? 'Piqûre ' + petit(t) : k === 'vib' ? 'Vibration ' + petit(t) : K.TS[k][0] + ' : ' + petit(t).replace(' : ', ', '))).replace(/\.$/, ''); };
  const constats = () => [...deficits(), ...reflexes(), babinski(), ...Object.keys(D.t).filter(k => K.TS[k] && val(k)[1]).map(dit1)].filter(Boolean);

  /* ---------- la grille des signes : ce qui permet de choisir un syndrome ----------
     [nom, pictogramme, où le tester, constat ou null si rien n'est testé, anormal] */
  const fait = k => k in K.MVT ? D.f[k] : k in K.REFX ? D.r[k] : D.t[k], court = t => petit(t.replace(/\.$/, ''));
  const SIGNES = {
    force: ['Force', 'force', 'mot', () => { const n = Object.keys(D.f).length, L = deficits(); if (L.length) return [L.map(x => x.replace(/^Déficit( : )?\s*/, '').replace(/^Force qui/, 'elle')).join(', '), 1]; for (const k of ['barre', 'ming']) if (D.t[k] && val(k)[1]) return [K.TS[k][0] + ' : ' + court(val(k)[0]), 1]; return n === 12 ? ['normale', 0] : n || D.t.barre || D.t.ming ? ['normale là où tu as testé', 0, 1] : null; }],
    reflexes: ['Réflexes', 'marteau', 'ref', () => { const n = Object.keys(D.r).filter(r => r !== 'plantaire').length, L = reflexes(); return L.length ? [L.map(x => x.replace(/^Réflexes? /, '')).join(' ; '), 1] : n === 5 ? ['normaux', 0] : n ? ['normaux là où tu as testé', 0, 1] : null; }],
    babinski: ['Babinski', 'pied', 'ref', () => !D.r.plantaire ? null : bab() ? ['présent ' + (e.p.D === e.p.G ? 'des deux côtés' : a2(e.p.D === 'e' ? 'D' : 'G')), 1] : e.p.D !== 'f' || e.p.G !== 'f' ? ['plantaire indifférent', 1] : ['absent', 0]],
    muscles: ['Muscles, tonus', 'bras', 'mot', () => { const L = ['insp', 'tonus'].filter(k => D.t[k]); if (!L.length) return null; const m = L.filter(k => val(k)[1]); return m.length ? [m.map(k => court(val(k)[0])).join(' ; '), 1] : [L.includes('insp') ? court(val('insp')[0]) : 'tonus normal', 0]; }],
    sens: ['Sensibilité', 'aiguille', 'sen', () => { const L = ['pique', 'vib', 'niveau', 'selle', 'posit'].filter(k => D.t[k]); if (!L.length) return null; const m = L.filter(k => val(k)[1]); return m.length ? [m.slice(0, 2).map(k => (k === 'pique' ? 'piqûre ' : k === 'vib' ? 'vibration ' : '') + court(val(k)[0])).join(' ; '), 1] : (D.t.pique || D.t.niveau) && (D.t.vib || D.t.posit) ? ['normale', 0] : [D.t.vib || D.t.posit ? 'vibration normale, piqûre à tester' : 'piqûre normale, vibration à tester', 0, D.t.vib || D.t.posit ? 'pique' : 'vib']; }],
    effort: ['Varie à l’effort', 'fatig', 'mot', () => D.t.fatig ? e.fat ? ['oui, elle lâche puis revient', 1] : ['non, c’est constant', 0] : e.fat && Object.keys(D.f).length ? ['oui, elle lâche en répétant', 1] : D.q.vari ? P.syn === 'mya' ? ['oui, ' + (femme() ? 'elle le dit' : 'il le dit'), 1] : ['non, d’après ' + (P.qui ? 'l’entourage' : femme() ? 'elle' : 'lui'), 0] : null],
    visage: ['Visage', 'visage', 'tet', () => D.t.visage ? val('visage')[1] ? [court(val('visage')[0]), 1] : ['normal', 0] : null]
  };
  const signe = k => { const [n, pic, ou, f] = SIGNES[k], r = f(); return { k, n, pic, ou, t: r && r[0], m: r && r[1], fait: !!r && !r[2], part: r && r[2] || 0 }; }; // part : commencé, mais pas assez pour conclure
  const grille = () => ['force', 'reflexes', 'babinski', 'muscles', 'sens', 'effort', ...(P.syn === 'alt' || D.t.visage ? ['visage'] : [])].map(signe);

  // ce que chaque syndrome donnerait : [texte, colle(1), ne colle pas(0), sans importance(null)]
  const tests = () => { const R = Object.values(e.r), vif = R.some(r => r.G === 'v' || r.D === 'v'), ab = R.some(r => r.G === 'a' || r.D === 'a'), faible = e.fat || Object.keys(e.f).some(malF), sens = !!(e.piq || e.vib), prox = ['bras', 'hanche'].every(m => e.f[m].G < 5 && e.f[m].D < 5) && e.f.piedR.G === 5 && e.f.piedR.D === 5; return { vif, ab, norm: !vif && !ab, faible, sens, prox, bab: bab(), fond: val('insp')[1] && /amyotroph|fascicul|creus|fond/i.test(val('insp')[0]), vis: !!(e.vis && Object.keys(e.vis).length) }; };
  function attendu(k) {
    const x = tests(), b = v => v ? 1 : 0; return {
      pyr: { babinski: ['présent', b(x.bab)], reflexes: [x.bab && x.ab && !x.vif ? 'vifs, mais abolis les premiers jours' : 'vifs', x.vif || x.bab && x.ab ? 1 : 0], muscles: ['raides, jamais fondus', x.fond ? 0 : x.vif ? 1 : null], force: ['baissée', x.faible ? 1 : 0] },
      neu: { babinski: ['jamais', b(!x.bab)], reflexes: ['abolis ou normaux, jamais vifs', b(!x.vif)], muscles: ['mous, ils fondent avec le temps', x.vif ? 0 : x.fond ? 1 : null], effort: ['non', b(!e.fat)], sens: ['touchée dans le même territoire', x.sens ? 1 : null], force: ['baissée dans un territoire', x.prox ? 0 : x.faible ? 1 : null] },
      mix: { reflexes: ['vifs à un étage, abolis à un autre', b((x.vif || x.bab) && (x.ab || x.fond))], babinski: ['présent, ou réflexes vifs', b(x.bab || x.vif)], muscles: ['fondus à un étage', b(x.fond || x.ab && (x.vif || x.bab))] },
      mya: { effort: ['oui, et le repos la ramène', b(e.fat)], reflexes: ['normaux', b(x.norm)], sens: ['normale', b(!x.sens)], babinski: ['absent', b(!x.bab)] },
      myo: { force: ['hanches et épaules, des deux côtés', b(x.prox && !e.fat)], sens: ['normale', b(!x.sens)], effort: ['non, c’est constant', b(!e.fat)], reflexes: ['normaux longtemps', b(x.norm)], babinski: ['absent', b(!x.bab)] },
      alt: { visage: ['touché d’un côté, et le corps de l’autre', b(P.syn === 'alt')], force: ['ou sensibilité, du côté opposé au visage', P.syn === 'alt' ? 1 : null] },
      sen: { force: ['normale', b(!x.faible)], sens: ['perdue', b(x.sens)], babinski: ['absent le plus souvent', x.bab ? null : 1] },
      tra: { force: ['revenue à la normale', b(!x.faible)], reflexes: ['normaux', b(x.norm)], babinski: ['absent', b(!x.bab)], sens: ['normale', b(!x.sens)] }
    }[k];
  }
  // confrontation : les lignes qui contredisent d'abord, puis celles qui collent
  const confronte = k => { const A = attendu(k); return Object.keys(A).map(s => ({ ...signe(s), attend: A[s][0], ok: A[s][1] })).filter(l => l.ok !== null || !l.fait).sort((a, b) => (a.ok === null ? 1 : a.ok) - (b.ok === null ? 1 : b.ok) || (b.fait ? 1 : 0) - (a.fait ? 1 : 0)); };

  function argSyn(k) { // pourquoi ce syndrome ne convient pas, en une phrase
    const s = P.syn, sens = !!(e.piq || e.vib); if (s === 'tra' && k !== 'tra') return 'L’examen est redevenu normal : il n’y a plus de syndrome à trouver, seulement un épisode à comprendre.'; if (s === 'alt') return 'Le visage est touché d’un côté et le corps de l’autre. Un seul endroit explique cela.';
    return { pyr: s === 'mix' ? 'Il y a aussi des signes périphériques : des muscles qui fondent, ou un réflexe aboli.' : 'Ni Babinski, ni réflexe vif : rien ne vient du cerveau ou de la moelle.', neu: bab() ? 'Un Babinski ne vient jamais d’un nerf : la lésion est dans le cerveau ou la moelle.' : s === 'mya' ? 'Un nerf malade ne récupère pas après deux minutes de repos.' : s === 'myo' ? 'Réflexes et sensibilité sont normaux, et ce sont les hanches et les épaules qui lâchent, des deux côtés.' : 'La force est conservée : regarde plutôt ce qui n’est plus senti.', mix: bab() ? 'Je ne vois pas de signe périphérique : aucun muscle n’a fondu. Des réflexes abolis les tout premiers jours ne comptent pas.' : 'Il manque le côté pyramidal : ni réflexe vif, ni Babinski.', mya: 'La force ne varie pas : elle ne baisse pas à l’effort et ne revient pas au repos.', myo: sens ? 'Il y a des troubles sensitifs : une maladie du muscle n’en donne jamais.' : e.fat ? 'Un muscle malade est faible tout le temps. Ici, la force fluctue.' : 'Le déficit n’est ni aux hanches et aux épaules, ni symétrique.', alt: 'Le visage et le corps ne sont pas touchés de deux côtés opposés.', sen: 'La force est touchée elle aussi.', tra: 'Le déficit est encore là.' }[k];
  }

  /* ---------- un siège proposé : ce qu'il donnerait, et que ce patient n'a pas ----------
     rend { t : une phrase, L : [[attendu, constaté], …] } */
  function ecart(id, s) {
    if (id === P.l) return { t: 'Le bon endroit, mais du mauvais côté. Relis ton examen : quel côté est atteint ?', L: [] };
    const A = C.examen(id, s || 'G'), B = e, q = [], nR = { n: 'normal', v: 'vif', a: 'aboli' };
    if (P.sain) return { t: 'Ce sont la main droite et le langage qui ont été touchés : quel endroit commande les deux ?', L: [] };
    const touche = (x, M, R) => COTES.some(c => M.some(m => x.f[m][c] < 5) || R.some(r => x.r[r][c] !== 'n')), RH = ['bicipital', 'styloradial', 'tricipital'], RB = ['rotulien', 'achilleen'], aH = touche(A, HA, RH), aB = touche(A, BA, RB), bH = touche(B, HA, RH), bB = touche(B, BA, RB), gr = C.LES[id].gr; let t = K.PAIRE[id + '|' + P.l] || K.PAIRE[id + '|*'] || '';
    if (!t && /Racines|Nerfs/.test(gr)) { const bras = gr === 'Racines du bras' || /median|ulnaire|radial|plexus/.test(id); t = bras && bB && !bH ? 'Ce siège n’explique que le bras. Ici, c’est la jambe qui est touchée.' : !bras && bH && !bB ? 'Ce siège n’explique que la jambe. Ici, c’est le bras qui est touché.' : bB && bH ? 'Un seul nerf ou une seule racine n’explique pas une atteinte aussi étendue.' : ''; }
    if (!t && gr === 'Cerveau' && (bab() ? e.p.G === e.p.D : true) && !B.vis && P.syn !== 'pyr') t = 'Le cerveau donnerait des signes centraux d’un seul côté. Relis les réflexes et la répartition du déficit.';
    if (!t && gr === 'Moelle' && !bab() && P.syn !== 'sen') t = 'La moelle donnerait un Babinski, une limite sensitive ou des réflexes vifs sous la lésion. Rien de tout cela ici.';
    if (!t && aH && !bH && aB && bB && gr === 'Moelle') t = 'Les bras sont normaux : la lésion est plus bas.';
    const ou = cs => cs.length > 1 ? 'des deux côtés' : a2(cs[0]), pA = COTES.filter(c => A.p[c] === 'e'), pB = COTES.filter(c => B.p[c] === 'e');
    if (pA.join() !== pB.join()) q.push([8, pA.length ? 'Un Babinski ' + ou(pA) : 'Pas de Babinski', pB.length ? 'il y en a un ' + ou(pB) : COTES.some(c => B.p[c] === 'i') ? 'le gros orteil ne bouge pas' : 'le gros orteil descend, c’est normal', 'bab']);
    { // réflexes qui changent de la même façon, du même côté
      const g = {}; for (const r of ['bicipital', 'tricipital', 'styloradial', 'rotulien', 'achilleen']) { const d = {}; for (const c of COTES) if (A.r[r][c] !== B.r[r][c]) (d[A.r[r][c] + B.r[r][c]] = d[A.r[r][c] + B.r[r][c]] || []).push(c); for (const k in d) { const i = k + d[k].join(''); (g[i] = g[i] || { a: k[0], b: k[1], c: d[k], L: [] }).L.push(r); } }
      const nP = { n: 'normaux', v: 'vifs', a: 'abolis' }; for (const i in g) { const { a, b, c, L } = g[i], pl = L.length > 1 || c.length > 1, su = L.some(r => D.r[r]); q.push([6.2 + (su ? 1.4 : 0) + (a === 'v' || b === 'v' ? .6 : 0) + L.length * .1, (L.length > 3 ? 'Réflexes' : (L.length > 1 ? 'Réflexes ' : 'Réflexe ') + liste(L.map(r => petit(K.REFX[r][0])))) + ' ' + (L.length > 1 ? nP[a] : nR[a]) + (L.length > 3 && c.length > 1 ? ' partout' : ' ' + ou(c)), pl ? 'ils sont ' + nP[b] : 'il est ' + nR[b], 'r' + a + b]); }
    }
    { // mouvements : faibles là-bas et normaux ici, ou l'inverse
      const g = {}; for (const m in K.MVT) { const d = { f: COTES.filter(c => A.f[m][c] <= 3 && B.f[m][c] === 5), n: COTES.filter(c => A.f[m][c] === 5 && B.f[m][c] <= 3) }; for (const k in d) if (d[k].length) { const i = k + d[k].join(''); (g[i] = g[i] || { k, c: d[k], L: [] }).L.push(m); } }
      const membre = (L, c) => { const h = HA.filter(m => L.includes(m)).length >= 6, j = BA.filter(m => L.includes(m)).length >= 4, w = c.length > 1 ? 0 : c[0] === 'D' ? 1 : 2; return h && j ? [['Les quatre membres', 1], ['Tout le côté droit', 0], ['Tout le côté gauche', 0]][w] : h ? [['Les deux bras', 1], ['Le bras droit', 0], ['Le bras gauche', 0]][w] : j ? [['Les deux jambes', 1, 1], ['La jambe droite', 0, 1], ['La jambe gauche', 0, 1]][w] : null; };
      for (const i in g) { const { k, c, L } = g[i], M = membre(L, c), su = L.some(m => D.f[m]), n = Math.min(...L.flatMap(m => c.map(s => B.f[m][s]))), N = L.slice(0, 2).map(m => petit(K.MVT[m][0])); q.push([4.4 + Math.min(4, L.length) * .7 + (su ? 1.4 : 0), M ? M[0] + (k === 'f' ? ' faible' + (M[1] ? 's' : '') : ' de force normale') : (k === 'f' ? 'Faiblesse ' : 'Force normale ') + ou(c) + ' : ' + liste(N) + (L.length > 2 ? '…' : ''), k === 'f' ? 'la force est normale' : 'c’est faible : ' + n + ' sur 5', 'f' + k]); }
    }
    if (A.fat !== B.fat) q.push([9, A.fat ? 'Une force qui lâche à l’effort' : 'Une force constante', A.fat ? 'elle ne varie pas' : 'elle fluctue', 'fat']); const vA = JSON.stringify(A.vis || {}), vB = JSON.stringify(B.vis || {}); if (vA !== vB && (D.t.visage || (A.vis && !B.vis))) q.push([5.6, A.vis ? 'Un visage touché' : 'Un visage normal', B.vis ? 'il est touché' + (A.vis ? ', mais autrement' : '') : 'il est normal', 'vis']);
    const zA = C.LES[id].zp && A.piq ? C.t(C.LES[id].zp, s || 'G') : null, zB = B.piq ? zone() : null; if (zA !== zB) q.push([5 + (D.t.pique ? 1.8 : 0), zA ? 'Piqûre diminuée : ' + zA : 'Piqûre sentie partout', zB ? (zA ? 'la zone est ailleurs : ' : 'elle est diminuée : ') + zB : 'elle est sentie partout', 'piq']);
    q.sort((a, b) => b[0] - a[0]); const vus = new Set(), L = []; for (const x of q) { const f = x[3][0]; if (vus.has(x[3]) || [...vus].filter(y => y[0] === f).length >= 2) continue; vus.add(x[3]); L.push([x[1], x[2]]); if (L.length === 3) break; }
    return { t: t || (L.length ? '' : 'Compare encore où sont les signes : ce siège ne les explique pas tous.'), L };
  }

  /* ---------- examens complémentaires ---------- */
  const LIBRE = ['glyc', 'cv', 'ves'];
  function pert(id) { // [statut, pourquoi, examen à faire avant]
    const x = P.x && P.x[id], f = K.FAM[P.fam] && K.FAM[P.fam][id]; if (x) { if (x[2] && !D.exa[x[2]]) return f && f[0] === 'danger' ? f : ['tot', 'Un autre examen doit passer avant : il dira si celui-ci est utile.', x[2]]; return x; }
    if (f) return f; return ['non', K.EXA[id][['pyr', 'mix', 'alt', 'tra'].includes(P.syn) ? 'c' : 'p']];
  }
  const clesX = () => { const L = new Set(); for (const o of [K.FAM[P.fam] || {}, P.x || {}]) for (const k in o) if ((P.x && P.x[k] ? P.x[k][0] : o[k][0]) === 'cle') L.add(k); return [...L]; };
  const pretCause = () => D.sansExa || clesX().some(k => D.exa[k] && D.exa[k].fini) || (Object.values(D.exa).some(x => x.fini) && (!clesX().length || P.zero));
  const pertF = k => (P.x && P.x[k] || K.FAM[P.fam][k] || ['', ''])[1];
  const NORMAL = { irmc: 'Pas de lésion en diffusion, pas d’anomalie de signal, pas de saignement.', tdmc: 'Pas de saignement, pas de masse. Artères perméables.', rx: 'Arthrose banale. Aucune anomalie qui explique le tableau.', tdmt: 'Poumons, médiastin et apex normaux.', enmg: 'Conductions et aiguille normales.', pl: 'Liquide clair. Leucocytes : 1/mm³. Protéines : 0,32 g/L. Glucose normal.', bio: 'NFS, CRP, glycémie, ionogramme, bilan hépatique, immunofixation : normaux.', glyc: 'Glycémie capillaire : 5,6 mmol/L.', cpk: 'CPK : 96 UI/L. Normales.', b12: 'Vitamine B12 et folates normaux.', achr: 'Anticorps anti-RACh et anti-MuSK négatifs.', gang: 'Anti-MAG et antigangliosides négatifs.', vasc: 'ANCA, FAN, cryoglobuline, complément, sérologies VHB, VHC, VIH : négatifs ou normaux.', lyme: 'Sérologie négative.', hu: 'Anticorps antineuronaux négatifs.', gen: 'Pas de mutation retrouvée.', bnm: 'Nerf et muscle sans anomalie. Il garde une zone endormie sur le pied.', bgs: 'Pas de dépôt amyloïde.', bmu: 'Muscle normal.', cv: 'Capacité vitale : 102 % de la valeur attendue.', ves: 'Résidu après miction : 30 mL.', coeur: 'Rythme sinusal, échographie normale, artères du cou libres.' };
  function rendu(id) { // ce que rend un examen demandé
    const x = D.exa[id], R = P.r[id]; if (id === 'enmg' && P.enmg) { if (x.pro === (P.pro || 'cond')) return { enmg: P.enmg }; return { t: { cond: 'Conductions motrices et sensitives normales. Aiguille normale.', rep: 'Pas de décrément à 3 Hz.', mus: 'Aiguille normale dans les muscles proximaux.' }[x.pro], n: 'Ce protocole ne répond pas à ta question. Demande : ' + petit(K.PROTO[P.pro || 'cond'][0]) + '.', rate: 1 }; }
    if (id === 'irmm') { const bon = (R && R.ok) || P.reg || []; if (R && bon.includes(x.reg)) return R; return { t: 'IRM ' + petit(K.ETAGE[x.reg]).replace('moelle entière', 'de la moelle entière') + ' : normale. Pas de compression, moelle et racines de signal normal.', n: R && P.reg ? 'La lésion n’est pas à cet étage. Elle peut être plus haute que le niveau sensitif.' : null, rate: R && P.reg ? 1 : 0 }; }
    return R || { t: NORMAL[id] || 'Normal.' };
  }

  /* ---------- traitement et note ---------- */
  const plat = L => (L || []).flatMap(x => x.split('|'));
  function bilanTT() { const cle = P.tt.cle.map(x => x.split('|')), pris = [...D.tt], ok = pris.filter(k => cle.some(c => c.includes(k)) || P.tt.ok.includes(k)), non = pris.filter(k => P.tt.non[k] && !ok.includes(k)), oubli = cle.filter(c => !c.some(k => D.tt.has(k)) && !(P.tt.tl && c.includes(P.tt.tl.id) && D.refus[P.tt.tl.id])), dbl = (P.tt.dbl || []).filter(([a, b]) => D.tt.has(a) && D.tt.has(b)); return { cle, ok, non, oubli, dbl, ori: P.ori.includes(D.ori) }; }
  function note() {
    const q = P.cq.filter(k => D.q[k]).length / P.cq.length, t = P.ct.filter(k => k.split('|').some(fait)).length / P.ct.length, B = bilanTT(), cx = clesX(), eu = cx.filter(k => D.exa[k] && !D.exa[k].rate).length, L = Object.values(D.exa), non = L.filter(x => x.st === 'non').length, tot = L.filter(x => x.st === 'tot').length, dg = Object.keys(D.refus).filter(k => K.EXA[k]).length, bl = x => Math.max(0, x);
    const N = { obs: 2.5 * q + 2.5 * t, rai: (P.syn === D.syn || (P.syo || []).includes(D.syn) ? D.synOk === false ? 0 : D.synN <= 1 ? 2 : 1 : 0) + (D.lieu && D.lieu.id === P.l && (!C.LES[P.l].cote || D.lieu.s === P.c) ? D.lieuOk === false ? 0 : D.lieuN <= 1 ? 3 : 1.5 : D.lieu && C.LES[D.lieu.id].gr === C.LES[P.l].gr ? .5 : 0), exa: bl(4 * (cx.length ? eu / cx.length : 1) - (P.zero ? 1 : .5) * non - .5 * tot - 1.5 * dg - .25 * (D.rates || 0)), cau: (D.cau === P.ca && D.cauOk !== false ? D.cauN <= 1 ? 2 : 1 : 0) + (D.lu ? D.luOk / D.lu : 1), pec: bl((B.ori ? .8 : 0) + 1.4 * (B.cle.length ? (B.cle.length - B.oubli.length) / B.cle.length : 1) + .8 * (P.ev && P.ev.length ? D.ev.filter(Boolean).length / P.ev.length : 1) - .5 * B.non.length - .3 * B.dbl.length - Object.keys(D.refus).filter(k => K.TT[k]).length * .5) };
    const s = Math.max(0, Math.min(20, Math.round((N.obs + N.rai + N.exa + N.cau + N.pec - Math.min(1.5, D.avis * .5) - (D.retard ? 1 : 0)) * 2) / 2)); return { s, N, B, cx, eu };
  }
  // indices importants : questions et gestes sans lesquels on devine
  const cles = () => { const L = [...P.cq.map(k => ['q', k, !!D.q[k]]), ...P.ct.map(k => ['t', k, k.split('|').some(fait)])]; return { n: L.filter(x => x[2]).length, tot: L.length, L }; };

  return { pour(p, ex, d) { P = p; e = ex; D = d; }, examenDe, val, rep, valF, malF, malFc, valR, malR, bab, zone, nomS, cote, a2, il, Il, femme, constats, deficits, reflexes, babinski, grille, signe, confronte, argSyn, ecart, LIBRE, pert, pertF, clesX, pretCause, rendu, plat, bilanTT, note, cles, fait, COTES };
};

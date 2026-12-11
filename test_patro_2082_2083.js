const assert = require('assert');
const P = require('./engine.js');

// हिमाल पञ्चाङ्गम् (२०८२ र २०८३) बाट प्रमाणित महिना सुरु मिति, दिन संख्या र संक्रान्ति समय
const EXPECTED = {
  2082: [
    { name: 'बैशाख', start: '2025-04-14', days: 31, sank: '05:51' },
    { name: 'जेठ',   start: '2025-05-15', days: 31, sank: '04:17' },
    { name: 'असार',  start: '2025-06-15', days: 32, sank: '14:22' },
    { name: 'श्रावण', start: '2025-07-17', days: 31, sank: '05:50' },
    { name: 'भदौ',   start: '2025-08-17', days: 31, sank: '17:15' },
    { name: 'असोज',  start: '2025-09-17', days: 31, sank: '17:43' },
    { name: 'कार्तिक', start: '2025-10-18', days: 30, sank: '04:16' },
    { name: 'मंसिर',  start: '2025-11-17', days: 29, sank: '01:46' },
    { name: 'पौष',   start: '2025-12-16', days: 30, sank: '13:33' },
    { name: 'माघ',   start: '2026-01-15', days: 29, sank: '21:10' },
    { name: 'फाल्गुन', start: '2026-02-13', days: 30, sank: '07:55' },
    { name: 'चैत',   start: '2026-03-15', days: 30, sank: '03:36' } // पात्रोमा ५३।५७ घ.प.
  ],
  2083: [
    { name: 'बैशाख', start: '2026-04-14', days: 31, sank: '12:04' },
    { name: 'जेठ',   start: '2026-05-15', days: 31, sank: '10:30' },
    { name: 'असार',  start: '2026-06-15', days: 32, sank: '20:35' },
    { name: 'श्रावण', start: '2026-07-17', days: 31, sank: '12:03' },
    { name: 'भदौ',   start: '2026-08-17', days: 31, sank: '23:28' },
    { name: 'असोज',  start: '2026-09-17', days: 31, sank: '23:55' },
    { name: 'कार्तिक', start: '2026-10-18', days: 30, sank: '10:32' },
    { name: 'मंसिर',  start: '2026-11-17', days: 29, sank: '07:59' },
    { name: 'पौष',   start: '2026-12-16', days: 30, sank: '19:45' },
    { name: 'माघ',   start: '2027-01-15', days: 29, sank: '03:23' },
    { name: 'फाल्गुन', start: '2027-02-13', days: 30, sank: '14:07' },
    { name: 'चैत',   start: '2027-03-15', days: 30, sank: '09:48' }
  ]
};

const pad = n => String(n).padStart(2, '0');
const toMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };

for (const Y of [2082, 2083]) {
  const actual = P.bsYear(Y);
  const exp = EXPECTED[Y];
  assert.strictEqual(actual.length, 12);
  for (let k = 0; k < 12; k++) {
    const a = actual[k], e = exp[k];
    const startStr = `${a.start.y}-${pad(a.start.m)}-${pad(a.start.d)}`;
    assert.strictEqual(a.name, e.name, `${Y} month ${k} name`);
    assert.strictEqual(startStr, e.start, `${Y} ${e.name} start date`);
    assert.strictEqual(a.days, e.days, `${Y} ${e.name} days`);

    const p = P.nptParts(a.sankranti);
    const engMin = p.hh * 60 + p.mm;
    const expMin = toMin(e.sank);
    const diff = Math.abs(engMin - expMin);
    const maxTol = (Y === 2082 && k === 11) ? 20 : 3;
    assert(diff <= maxTol, `${Y} ${e.name} sankranti ${pad(p.hh)}:${pad(p.mm)} vs ${e.sank} (diff ${diff}m)`);
  }
}

// २०००–२२०० बीच सोल्वर र महिनाको दिन संख्याको जाँच
for (let Y = 2000; Y <= 2200; Y++) {
  const ms = P.bsYear(Y);
  const totalDays = ms.reduce((s, m) => s + m.days, 0);
  assert(totalDays === 365 || totalDays === 366, `BS ${Y} total days ${totalDays}`);
  for (const m of ms) {
    assert(m.days >= 29 && m.days <= 32, `BS ${Y} ${m.name} days ${m.days}`);
  }
}

// comparePanchangas मा yoga/karana समावेश भएको जाँच
const d = P.comparePanchangas(
  () => ({ tithi: { no: 1 }, nakshatra: { no: 1 }, yoga: { no: 1 }, karana: { no: 1 } }),
  () => ({ tithi: { no: 1 }, nakshatra: { no: 1 }, yoga: { no: 2 }, karana: { no: 1 } }),
  P.jd(2026, 4, 14, 0),
  P.jd(2026, 4, 14, 0)
);
assert.strictEqual(d.length, 1);
assert.deepStrictEqual(d[0].yoga, [1, 2]);
assert.deepStrictEqual(d[0].karana, [1, 1]);

// हिमाल पञ्चाङ्गम् (२०८२ र २०८३) का पक्ष, नेपाल संवत्, अधिकमास, दिनमान र आनन्दादि योग जाँच
const pks82 = P.bsLunarPakshas(2082);
const pks83 = P.bsLunarPakshas(2083);

// २०८२: कुनै अधिकमास छैन, २५ पक्ष (चैत अन्त्यको आंशिक समेत)
assert.strictEqual(pks82.some(p => p.isAdhika), false, 'BS 2082 should have no Adhikamaas');
assert.strictEqual(pks82[0].nepalSamvat, 'ने. सं. 1145 चौलागा');
assert.strictEqual(pks82[0].shakaYear, 1947);
assert.strictEqual(pks82[0].samvatsara, 'सिद्धार्थी');
// २०८२ वैशाख कृष्ण अन्त्य / चैत २०..३० को वैशाखकृष्णपक्ष (ने.सं. ११४६, शके १९४८)
const last82 = pks82[pks82.length - 1];
assert.strictEqual(last82.pakshaTitle, 'वैशाखकृष्णपक्षः');
assert.strictEqual(last82.nepalSamvat, 'ने. सं. 1146 चौलागा');
assert.strictEqual(last82.shakaYear, 1948);

// २०८३: अधिक ज्येष्ठ हुनुपर्छ
const adhika83 = pks83.filter(p => p.isAdhika);
assert.strictEqual(adhika83.length, 2, 'BS 2083 must have Adhika Jyestha (2 pakshas)');
assert.strictEqual(adhika83[0].pakshaTitle, 'अधिकज्येष्ठशुक्लपक्षः');
assert.strictEqual(adhika83[0].nepalSamvat, 'ने. सं. 1146 अनललाथ्व');
assert.strictEqual(adhika83[1].pakshaTitle, 'अधिकज्येष्ठकृष्णपक्षः');
const shuddha83 = pks83.find(p => p.pakshaTitle === 'शुद्धज्येष्ठशुक्लपक्षः');
assert(shuddha83, 'BS 2083 must have Shuddha Jyestha Shukla Paksha');

// २०८३ वैशाख ५..१८ (2083_p26.png) सँग दिनमान, तिथि, नक्षत्र, आनन्दादि योग तुलना
const vaishakhS83 = pks83.find(p => p.pakshaTitle === 'वैशाखशुक्लपक्षः');
assert(vaishakhS83);
const b5 = vaishakhS83.rows[0];
assert.strictEqual(b5.bs.gate, 5);
assert.strictEqual(b5.dinman.g, 32);
assert.strictEqual(b5.tithis[0].dispNo, 1);
assert.strictEqual(b5.tithis[0].gp.g, 25);
assert.strictEqual(b5.naks[0].short, 'अ');
assert.strictEqual(b5.anand, 'सौम्य');

// २०८३ आषाढ १६ (2083_p31.png) वृद्धि तिथि (समस्त) जाँच
const ashadhaK83 = pks83.find(p => p.pakshaTitle === 'आषाढकृष्णपक्षः');
const a16 = ashadhaK83.rows.find(r => r.bs.gate === 16);
assert.strictEqual(a16.tithis[0].samasta, true);
assert.strictEqual(a16.tithis[0].gp.g, 60);
assert.strictEqual(a16.naks[0].samasta, true);

// २०८२ माघ १ (2082_p44.png) दिन र पञ्चाङ्ग जाँच
const maghK82 = pks82.find(p => p.pakshaTitle === 'माघकृष्णपक्षः');
const m1_82 = maghK82.rows.find(r => r.bs.monthName === 'माघ' && r.bs.gate === 1);
assert(m1_82, 'Magh 1 2082 must exist in Magh Krishna Paksha');
assert.strictEqual(`${m1_82.y}-${m1_82.m}-${m1_82.d}`, '2026-1-15');
assert.strictEqual(m1_82.tithis[0].dispNo, 12);

// २०८३ मंसिर २८ मा मात्र विवाहपञ्चमी (२७ मा नहुने), पौष ६ मा सोमप्रदोष, २०८२ कार्तिक ३ मा लक्ष्मीपूजा, फाल्गुन ३ मा महाशिवरात्रि
const margaS83 = pks83.find(p => p.pakshaTitle === 'मार्गशीर्षशुक्लपक्षः');
const m27 = margaS83.rows.find(r => r.bs.monthName === 'मंसिर' && r.bs.gate === 27);
const m28 = margaS83.rows.find(r => r.bs.monthName === 'मंसिर' && r.bs.gate === 28);
const p6 = margaS83.rows.find(r => r.bs.monthName === 'पौष' && r.bs.gate === 6);
assert(!m27.notes.includes('विवाहपञ्चमी'), 'Mangsir 27 2083 must NOT have विवाहपञ्चमी');
assert(m28.notes.includes('विवाहपञ्चमी'), 'Mangsir 28 2083 MUST have विवाहपञ्चमी');
assert(p6.notes.includes('सोमप्रदोषव्रतम्'), 'Poush 6 2083 MUST have सोमप्रदोषव्रतम्');

const kartikK82 = pks82.find(p => p.pakshaTitle === 'कार्तिककृष्णपक्षः');
const k3_82 = kartikK82.rows.find(r => r.bs.monthName === 'कार्तिक' && r.bs.gate === 3);
assert(k3_82.notes.includes('लक्ष्मीपूजा') && k3_82.notes.includes('सुखरात्रि'), 'Kartik 3 2082 MUST have लक्ष्मीपूजा');

const falgunK82 = pks82.find(p => p.pakshaTitle === 'फाल्गुनकृष्णपक्षः');
const f3_82 = falgunK82.rows.find(r => r.bs.monthName === 'फाल्गुन' && r.bs.gate === 3);
assert(f3_82.notes.includes('महाशिवरात्रि'), 'Falgun 3 2082 MUST have महाशिवरात्रि');

// त्रिपुष्कर योग (२०८३ वैशाख ६), घ.प.निवृत्तिः (२०८३ पौष ४), अधिकमास पद्मिनी एकादशी (२०८३ जेठ २७) जाँच
const b6_83 = vaishakhS83.rows.find(r => r.bs.gate === 6);
assert(b6_83.notes.some(n => n.includes('त्रिपु.') && n.includes('09:41') && n.includes('13:31')), 'Baishakh 6 2083 MUST have Tripuskara');
const p4_83 = margaS83.rows.find(r => r.bs.monthName === 'पौष' && r.bs.gate === 4);
assert(p4_83.notes.some(n => n.includes('घ.प.निवृत्तिः 11:39')), 'Poush 4 2083 MUST have Panchaka end 11:39');
const padmini = adhika83[0].rows.find(r => r.notes.some(n => n.includes('पद्मिनी एकादशी')));
assert(padmini, 'Adhika Jyestha Shukla 2083 MUST have Padmini Ekadashi');

// यजमान श्राद्ध तिथि पार्सर तथा १२ घडी नियम जाँच (saved_entries.json बाट आयातित ६० यजमान)
const yajmans = require('./yajman_data.js');
assert.strictEqual(yajmans.length, 60);
const sh1 = P.pickShraddhaDay([
  { bs: { gate: 23 }, tithis: [{ idx: 1, gp: { g: 21, p: 23 }, samasta: false }, { idx: 2, gp: { g: 60, p: 0 }, samasta: true }] },
  { bs: { gate: 24 }, tithis: [{ idx: 2, gp: { g: 5, p: 0 }, samasta: false }] }
], 2, 0, 1);
assert.strictEqual(sh1.day.bs.gate, 23, 'Rule 1 (< 12 ghadi on day 2) must pick day 23');
const sh2 = P.pickShraddhaDay([
  { bs: { gate: 23 }, tithis: [{ idx: 2, gp: { g: 60, p: 0 }, samasta: true }] },
  { bs: { gate: 24 }, tithis: [{ idx: 2, gp: { g: 50, p: 0 }, samasta: false }] }
], 2, 0, 1);
assert.strictEqual(sh2.day.bs.gate, 24, 'Rule 2 (>= 12 ghadi on both days) must pick day 24');
const refD = new Date('2026-12-11T10:00:00');
const kapil = P.nextUpcomingShraddha(P.parseTithiText(yajmans[3]['पिता तिथि']), refD);
assert.strictEqual(kapil.daysLeft, 3);
assert.strictEqual(`${kapil.day.bs.monthName} ${kapil.day.bs.gate}`, 'मंसिर 28');

// गोत्रावली डेटा जाँच (gotra_data.json बाट आयातित २७ गोत्र)
const gotras = require('./gotra_data.js');
assert.strictEqual(gotras.length, 27);
assert.strictEqual(gotras[0]['गोत्र'], 'अंगिरस');
assert(gotras.some(g => g['गोत्र'] === 'कौशिक' && g['थर'].includes('रेग्मी')));

// मघा श्राद्ध (अपरान्ह-व्यापिनी मघा): २०८२ असोज ३ (त्रयोदशी) र २०८३ असोज २१ (द्वादशी) मा ठ्याक्कै १-१ दिन मात्र
const ashwinK82 = pks82.find(p => p.pakshaTitle === 'आश्विनकृष्णपक्षः');
const magha82 = ashwinK82.rows.filter(r => r.notes.includes('मघाश्राद्धम्'));
assert.strictEqual(magha82.length, 1, 'BS 2082 must have exactly 1 Magha Shraddha day');
assert.strictEqual(`${magha82[0].bs.monthName} ${magha82[0].bs.gate}`, 'असोज 3');
assert.strictEqual(magha82[0].tithis[0].dispNo, 13);

const ashwinK83 = pks83.find(p => p.pakshaTitle === 'आश्विनकृष्णपक्षः');
const magha83 = ashwinK83.rows.filter(r => r.notes.includes('मघाश्राद्धम्'));
assert.strictEqual(magha83.length, 1, 'BS 2083 must have exactly 1 Magha Shraddha day');
assert.strictEqual(`${magha83[0].bs.monthName} ${magha83[0].bs.gate}`, 'असोज 21');
assert.strictEqual(magha83[0].tithis[0].dispNo, 12);

// कुनै पनि पर्व लगातार दुई दिन नदोहोरिने जाँच (२०८२ र २०८३)
for (const pks of [pks82, pks83]) {
  for (const pk of pks) {
    for (let i = 0; i < pk.rows.length - 1; i++) {
      const a = pk.rows[i], b = pk.rows[i + 1];
      for (const n of a.notes) {
        if (!n.startsWith('भ.') && !n.startsWith('त्रिपु.') && !n.startsWith('द्विपु.') && !n.startsWith('सोह्रश्राद्ध')) {
          assert(!b.notes.includes(n), `Duplicate note "${n}" on ${a.bs.monthName} ${a.bs.gate} & ${b.bs.gate}`);
        }
      }
    }
  }
}

console.log('All 2082 & 2083 Himal Panchangam checks and 2000-2200 invariant checks passed!');

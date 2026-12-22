/* यजमान पारिवारिक विवरण पार्सर परीक्षण — `node test_relations.js` */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const R = require("./relations.js");

function loadEntries() {
  const code = fs.readFileSync(path.join(__dirname, "yajman_data.js"), "utf8");
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  return ctx.window.INITIAL_YAJMAN_ENTRIES || [];
}

const entries = loadEntries();
const view = i => R.buildFamilyView(entries[i]);
const group = (v, id) => v.groups.find(g => g.id === id);

let passed = 0;
function check(name, fn) {
  try {
    fn();
    passed++;
  } catch (err) {
    console.error("FAIL:", name);
    throw err;
  }
}

check("formatGotra normalizes suffix and keeps यथानाम gotra", () => {
  assert.strictEqual(R.formatGotra("कास्यप गोत्रा"), "कास्यप गोत्र");
  assert.strictEqual(R.formatGotra("कौडिन्य"), "कौडिन्य गोत्र");
  assert.strictEqual(R.formatGotra("गोत्र"), "");
  assert.strictEqual(R.formatGotra("यथानाम"), "यथानाम गोत्र");
  assert.strictEqual(R.formatGotra("यथानाम गोत्र"), "यथानाम गोत्र");
  assert.strictEqual(R.formatGotra("मातामह"), "");
});

check("parseNameSequence handles markers, commas and यथानाम", () => {
  assert.strictEqual(R.parseNameSequence("१ राम कुमारी २ रोहिणी"), "राम कुमारी, रोहिणी");
  assert.strictEqual(R.parseNameSequence("१ नर्मदा क २ छल कुमारी"), "नर्मदा क, छल कुमारी");
  assert.strictEqual(R.parseNameSequence("अर्जुन बहादुर , टेक बहादुर"), "अर्जुन बहादुर, टेक बहादुर");
  assert.strictEqual(R.parseNameSequence("यथानाम"), "यथानाम");
  assert.strictEqual(R.parseNameSequence("यथानम"), "यथानाम");
  assert.strictEqual(R.parseNameSequence("१ यथानाम २ पवित्र ३ सुमित्रा"), "यथानाम, पवित्र, सुमित्रा");
});

check("deriveAddress reads explicit address and falls back to empty", () => {
  assert.strictEqual(R.deriveAddress({ "ठेगाना": " आनन्दवाग, कपिलवस्तु " }), "आनन्दवाग, कपिलवस्तु");
  assert.strictEqual(R.deriveAddress({ "नाम": "राम" }), "");
});

check("#50 शिवराम पराजुली — gotra, ancestors and relatives", () => {
  const v = view(50);
  assert.strictEqual(v.name, "शिवराम पराजुली");
  assert.strictEqual(v.gotra, "कौडिन्य गोत्र");
  assert.strictEqual(v.matriGotra, "कास्यप गोत्र");
  assert.strictEqual(v.pitriGen[0].male, "");
  assert.strictEqual(v.pitriGen[0].female, "डोल कुमारी (भगौती पराजुली)");
  assert.strictEqual(v.pitriGen[1].male, "मेघनाथ पराजुली");
  assert.strictEqual(v.pitriGen[1].female, "तुलसा");
  assert.strictEqual(v.pitriGen[2].male, "विश्वामित्र");
  assert.strictEqual(v.pitriGen[2].female, "धनमाया");
  assert.deepStrictEqual(v.matriGen.map(g => [g.male, g.female]), [
    ["रघुनाथ बराल", ""],
    ["रत्प प्रसाद", "नर्मदा"],
    ["कृष्ण प्रसाद", "रत्न स्वभा"]
  ]);

  const fb = group(v, "fatherBrothers").rows;
  assert.deepStrictEqual(fb.map(r => [r.name, r.spouse]), [
    ["कुल प्रसाद", "इन्द्रमाया, गोमा"],
    ["पशुपति", ""]
  ]);
  const br = group(v, "brothers").rows;
  assert.deepStrictEqual(br.map(r => [r.name, r.spouse]), [
    ["इश्वरी (गोपाल)", ""],
    ["अर्जुन", ""]
  ]);
  const pa = group(v, "paternalAunts").rows;
  assert.deepStrictEqual(pa.map(r => [r.gotra, r.name, r.spouse]), [
    ["कौडिन्य गोत्र", "चन्द्रकला देवी", ""],
    ["कौडिन्य गोत्र", "यथानाम विष्णुमाया", ""]
  ]);
});

check("#5 यथानाम boxes preserved and spouse lists handled", () => {
  const v = view(5);
  const fb = group(v, "fatherBrothers").rows;
  assert.strictEqual(fb.length, 2);
  assert.ok(fb.every(r => r.name === "यथानाम" && r.spouse === "यथानाम"));
  const mu = group(v, "maternalUncles").rows;
  assert.deepStrictEqual(mu.map(r => [r.name, r.spouse]), [
    ["जिलाल", "विष्णुमाया"],
    ["भद्र बहादुर", ""],
    ["भिम्बहादुर", ""],
    ["चन्द्र बहादुर", ""]
  ]);
  const inLaws = group(v, "inLaws").rows;
  assert.deepStrictEqual(inLaws.map(r => [r.name, r.spouse]), [["चित्रमान", "यथानाम"]]);
});

check("#7 sisters, aunts, in-laws and mother list", () => {
  const v = view(7);
  assert.strictEqual(v.pitriGen[0].female, "राम कुमारी, रोहिणी");
  const si = group(v, "sisters").rows;
  assert.deepStrictEqual(si.map(r => [r.gotra, r.name]), [
    ["अत्री गोत्र", "मुरली देवी"],
    ["आत्रेय गोत्र", "तिलोत्तमा देवी"],
    ["आत्रेय गोत्र", "रेवती कुमारी"]
  ]);
  const pa = group(v, "paternalAunts").rows;
  assert.deepStrictEqual(pa.map(r => [r.gotra, r.name]), [
    ["कास्यप गोत्र", "सुर्य कुमारी"],
    ["भारद्वाज गोत्र", "पुर्ण कुमारी"],
    ["बत्स गोत्र", "विष्णु कुमारी"],
    ["बत्स गोत्र", "गोप कुमारी"]
  ]);
  const inLaws = group(v, "inLaws").rows;
  assert.deepStrictEqual(inLaws.map(r => [r.gotra, r.name]), [
    ["उपमन्यु गोत्र", "कुल प्रसाद"],
    ["कास्यप गोत्र", "देवी बहादुर"]
  ]);
  assert.deepStrictEqual(group(v, "brothers").rows.map(r => r.spouse), [
    "यथानाम", "यथानाम", "यथानाम", ""
  ]);
  assert.strictEqual(group(v, "maternalUncles").rows[0].spouse, "यथानाम");
});

check("#9 role-prefixed maternal uncles and wife-only row", () => {
  const v = view(9);
  const mu = group(v, "maternalUncles").rows;
  assert.deepStrictEqual(mu.map(r => [r.name, r.spouse]), [
    ["", "धनुकला"],
    ["देवि प्रसाद", ""]
  ]);
  const ma = group(v, "maternalAunts").rows;
  assert.deepStrictEqual(ma.map(r => [r.gotra, r.name]), [["कास्यप गोत्र", "खुमा देवी"]]);
  assert.deepStrictEqual(group(v, "fatherBrothers").rows.map(r => [r.name, r.spouse]), [["", "यथानाम"]]);
});

check("#17 sibling lists and duplicate numbers", () => {
  const v = view(17);
  assert.deepStrictEqual(group(v, "brothers").rows.map(r => [r.name, r.spouse]), [
    ["तेज कुमार", "इन्द्रमाया"],
    ["गोविन्द नाथ", "यथानाम"],
    ["उमानाथ", "यथानाम"],
    ["गौरी नाथ", "यथानाम"],
    ["अमित", ""]
  ]);
  assert.deepStrictEqual(group(v, "sisters").rows.map(r => r.name), ["उर्मिला", "प्रमिला", "सविता"]);
  assert.deepStrictEqual(group(v, "paternalAunts").rows.map(r => r.name), ["मोक्ष देेवी"]);
});

check("#28 shared gotra prefix and trailing सपत्नी", () => {
  const v = view(28);
  const mu = group(v, "maternalUncles").rows;
  assert.deepStrictEqual(mu.map(r => [r.name, r.spouse]), [
    ["पशुपति", "यथानाम"],
    ["गुणराज", "यथानाम"],
    ["गुणराज", "यथानाम"]
  ]);
  const pa = group(v, "paternalAunts").rows;
  assert.deepStrictEqual(pa.map(r => [r.gotra, r.name]), [
    ["धनन्जय गोत्र", "धर्म कुमारी"],
    ["धनन्जय गोत्र", "सरस्वती"]
  ]);
  assert.strictEqual(v.pitriGen[0].male, "रत्न प्रसाद शर्मा");
  assert.strictEqual(v.pitriGen[0].female, "रुक्मिणी देवी");
});

check("#37 maternal uncles with wives and named gotra", () => {
  const v = view(37);
  const mu = group(v, "maternalUncles").rows;
  assert.deepStrictEqual(mu.map(r => [r.name, r.spouse]), [
    ["दोलख बहादुर", "पुर्णकला"],
    ["दुर्गा बहादुर", "मन कुमारी"],
    ["लोक बहादुर", "भन कुमारी"]
  ]);
  assert.strictEqual(group(v, "guru").rows[0].gotra, "आत्रेय गोत्र");
  assert.strictEqual(group(v, "guru").rows[0].name, "देवराज अर्याल");
});

check("#52 strips role phrase from जायापिता and keeps gotra fields", () => {
  const v = view(52);
  assert.strictEqual(v.matriGotra, "धनन्जय गोत्र");
  assert.deepStrictEqual(group(v, "inLaws").rows.map(r => [r.name, r.spouse]), [["लोक बहादुर", ""]]);
  assert.deepStrictEqual(group(v, "paternalAunts").rows.map(r => r.name), ["इन्द्रमाया शर्मा", "चन्द्रकला"]);
});

check("#55 repeated marker numbers preserved in order", () => {
  const v = view(55);
  assert.deepStrictEqual(group(v, "fatherBrothers").rows.map(r => r.name), [
    "छविलाल",
    "हुतानन्द",
    "उदानन्द",
    "ऋषिराम",
    "भविश्वर"
  ]);
  assert.strictEqual(group(v, "fatherBrothers").rows[4].spouse, "गाजली");
  assert.strictEqual(v.matriGotra, "");
});

check("#39/#57 यथानाम rows preserved and blank trailing markers dropped", () => {
  const v39 = view(39);
  assert.strictEqual(group(v39, "fatherBrothers").rows.length, 3);
  assert.deepStrictEqual(group(v39, "fatherBrothers").rows.map(r => r.name), ["मिनलाल", "यथानाम", "यथानाम"]);
  const v57 = view(57);
  assert.strictEqual(group(v57, "fatherBrothers").rows.length, 4);
  assert.strictEqual(group(v57, "fatherBrothers").rows[3].name, "बखत बहादुर");
  assert.deepStrictEqual(group(v57, "brothers").rows.map(r => r.name), ["टेक बहादुर"]);
});

check("#56 female yajaman migrates cleanly to patiVansh at top with पति, श्वसुर-श्वश्रू and यथानाम preserved", () => {
  assert.strictEqual(R.inferEntryGender(entries[56]), "महिला");
  const v = view(56);
  const pv = v.familyGroups[0];
  assert.strictEqual(pv.id, "patiVansh");
  assert.strictEqual(pv.gotra, "गर्ग गोत्र");
  assert.deepStrictEqual(pv.rows.map(r => [r.left && r.left.relation, r.left && r.left.name, r.right && r.right.relation, r.right && r.right.name]), [
    ["पति", "मात्रिका प्रसाद", null, null],
    ["श्वसुर", "हरिदत्त सर्मा", "श्वश्रू", "विमला देवी"],
    ["प्रश्वसुर", "लिलाधर शर्मा", "प्रश्वश्रू", "यथानाम"],
    ["वृद्ध प्रश्वसुर", "यथानाम", "वृद्ध प्रश्वश्रू", "यथानाम"]
  ]);
  assert.strictEqual(v.pitriGen[0].male, "");
  assert.strictEqual(v.pitriGen[0].female, "");
  assert.strictEqual(v.notes, "पति मात्रिका प्रसाद");
  assert.strictEqual(v.groups.length, 0);
});

check("#10 female yajaman extracts पति from पिता तिथि and detects महिला gender", () => {
  assert.strictEqual(R.inferEntryGender(entries[10]), "महिला");
  const v = view(10);
  const pv = v.familyGroups.find(g => g.id === "patiVansh");
  assert.ok(pv);
  assert.strictEqual(pv.rows[0].left.relation, "पति");
  assert.strictEqual(pv.rows[0].left.name, "गिताराम अधिकारी");
});

check("all 60 records parse cleanly without undefined; यथानाम stays wherever written", () => {
  assert.strictEqual(entries.length, 60);
  const bad = /(?:undefined|null|NaN)/u;
  entries.forEach((entry, i) => {
    const v = R.buildFamilyView(entry);
    const rawHasYathanam = /यथाना?म/u.test(JSON.stringify(entry));
    const viewText = JSON.stringify(v);
    if (!rawHasYathanam) assert.ok(!/यथानाम/u.test(viewText), `#${i} unexpected यथानाम`);
    assert.ok(v.name && !bad.test(v.name), `#${i} name`);
    assert.ok(!bad.test(v.gotra), `#${i} gotra`);
    assert.ok(!bad.test(v.matriGotra), `#${i} matriGotra`);
    for (const g of [...v.pitriGen, ...v.matriGen]) {
      assert.ok(!bad.test(g.male), `#${i} ${g.maleLabel}`);
      assert.ok(!bad.test(g.female), `#${i} ${g.femaleLabel}`);
    }
    for (const grp of v.groups) {
      assert.ok(grp.rows.length > 0, `#${i} ${grp.id} rows`);
      for (const row of grp.rows) {
        assert.ok(!bad.test(row.name), `#${i} ${grp.id} name`);
        assert.ok(!bad.test(row.gotra), `#${i} ${grp.id} gotra`);
        assert.ok(!bad.test(row.spouse), `#${i} ${grp.id} spouse`);
      }
    }
    for (const grp of v.familyGroups) {
      assert.ok(grp.rows.length > 0, `#${i} familyGroup ${grp.id} rows`);
    }
    assert.ok(!bad.test(v.notes), `#${i} notes`);
  });
});

check("buildFamilyView tolerates empty/new entry", () => {
  const v = R.buildFamilyView({ "नाम": "नयाँ यजमान" });
  assert.strictEqual(v.name, "नयाँ यजमान");
  assert.strictEqual(v.gotra, "");
  assert.strictEqual(v.phone, "");
  assert.strictEqual(v.address, "");
  assert.strictEqual(v.groups.length, 0);
  assert.strictEqual(v.pitriGen.length, 3);
  assert.strictEqual(R.buildFamilyView(null).name, "नाम नभएको");
});

check("relation schema covers every family field in data records", () => {
  const keys = R.RELATION_FIELDS.map(f => f.key);
  assert.strictEqual(keys.length, 24);
  for (const required of [
    "पिता", "माता", "प्रपिता", "प्रमाता", "बृ प्रपिता", "बृ प्रमाता",
    "मातामह", "मातामही", "प्र मातामह", "प्र मातामही", "बृप्रमातामह", "बृप्रमातामही",
    "ज्येष्ठ पिता", "मध्यम पिता", "कनिष्ठ पिता", "भ्रात १", "भ्रात २",
    "भगिनी", "भगीनी", "मातुल", "पितृश्वसा", "मातृश्वसा", "जायापिता", "गायत्री गुरु"
  ]) {
    assert.ok(keys.includes(required), `missing schema field: ${required}`);
  }
  entries.forEach((entry, i) => {
    for (const key of keys) assert.ok(key in entry, `#${i} missing data key ${key}`);
  });
  assert.ok(R.RELATION_GROUPS.length >= 5);
});

check("tithi relation options include all relations and custom option", () => {
  for (const label of [
    "पिता तिथि", "माता तिथि", "विमाता तिथि", "पति तिथि", "पत्नी तिथि",
    "पितामह तिथि", "पितामही तिथि", "प्रपितामह तिथि", "प्रपितामही तिथि",
    "मातामह तिथि", "मातुल तिथि", "पितृश्वसा तिथि", "श्वशुर तिथि",
    "श्वश्रू तिथि", "गुरु तिथि", "पुत्र तिथि", "पुत्री तिथि", "अन्य"
  ]) {
    assert.ok(R.TITHI_RELATIONS.includes(label), `missing tithi option: ${label}`);
  }
  assert.strictEqual(new Set(R.TITHI_RELATIONS).size, R.TITHI_RELATIONS.length);
  // नेपाली नाता लेबल पनि संस्कृतमा रूपान्तरण हुनुपर्छ
  assert.strictEqual(R.canonicalTithiRelationLabel("छोरा तिथि"), "पुत्र तिथि");
  assert.strictEqual(R.canonicalTithiRelationLabel("छोरी तिथि"), "पुत्री तिथि");
  assert.strictEqual(R.canonicalTithiRelationLabel("सौतेनी आमा तिथि"), "विमाता तिथि");
  assert.strictEqual(R.canonicalTithiRelationLabel("मामा/मातुल तिथि"), "मातुल तिथि");
  assert.strictEqual(R.canonicalTithiRelationLabel("ससुर तिथि"), "श्वशुर तिथि");
  assert.strictEqual(R.canonicalTithiRelationLabel("सासु तिथि"), "श्वश्रू तिथि");
});

check("shraddha names keep entry order across all relations", () => {
  const names = R.buildShraddhaNames({
    "पिता": "पिता जी",
    "माता": "आमा जी",
    "प्रपिता": "बाजे",
    "बृ प्रपिता": "हजुरबाजे",
    "मातामह": "मातामह जी",
    "मातुल": "मामा जी",
    "जायापिता": "ससुर जी सपत्नी सासु जी",
    "विशेष नाता": [
      { relation: "सौतेनी आमा", name: "विमाता जी" },
      { relation: "छोरा", name: "छोरा जी" },
      { relation: "छोरी", name: "छोरी जी" }
    ]
  });
  assert.deepStrictEqual(names.map(n => [n.relation, n.name]), [
    ["पिता", "पिता जी"],
    ["माता", "आमा जी"],
    ["पितामह", "बाजे"],
    ["प्रपितामह", "हजुरबाजे"],
    ["मातामह", "मातामह जी"],
    ["मातुल", "मामा जी"],
    ["श्वशुर", "ससुर जी"],
    ["श्वश्रू", "सासु जी"],
    ["विमाता", "विमाता जी"],
    ["पुत्र", "छोरा जी"],
    ["पुत्री", "छोरी जी"]
  ]);
});

check("living relatives stay blank and are omitted until filled", () => {
  const before = { "नाम": "परीक्षण", "पिता": "", "माता": "आमा जी", "मातुल": "" };
  const v1 = R.buildFamilyView(before);
  assert.deepStrictEqual(v1.shraddhaNames.map(n => n.name), ["आमा जी"]);
  assert.ok(!v1.shraddhaNames.some(n => n.relation === "पिता" || n.relation === "मातुल"));

  const after = { ...before, "पिता": "पिता जी", "मातुल": "मामा जी" };
  const v2 = R.buildFamilyView(after);
  assert.deepStrictEqual(v2.shraddhaNames.map(n => [n.relation, n.name]), [
    ["पिता", "पिता जी"],
    ["माता", "आमा जी"],
    ["मातुल", "मामा जी"]
  ]);
});

check("#50 father alive stays blank, maternal relatives included in order", () => {
  const names = R.buildShraddhaNames(entries[50]);
  assert.strictEqual(names[0].relation, "माता");
  assert.strictEqual(names[0].name, "डोल कुमारी (भगौती पराजुली)");
  assert.ok(!names.some(n => n.relation === "पिता"));
  assert.ok(names.some(n => n.relation === "पितृश्वसा"));
  assert.ok(names.some(n => n.relation === "ज्येष्ठ पितृव्य"));
});

check("maternal uncle names appear even without separate tithi, spouses kept", () => {
  const names = R.buildShraddhaNames({ "मातुल": "१ जिलाल सपत्नी विष्णुमाया २ भद्र बहादुर" });
  assert.deepStrictEqual(names.map(n => [n.relation, n.name]), [
    ["मातुल", "जिलाल"],
    ["मातुलानी", "विष्णुमाया"],
    ["मातुल", "भद्र बहादुर"]
  ]);
});

check("special relations render in family view and shraddha list", () => {
  const v = R.buildFamilyView({
    "नाम": "विशेष परीक्षण",
    "विशेष नाता": [{ relation: "भान्जा", name: "भान्जा जी" }, { relation: "अन्य", name: "१ राम २ श्याम" }]
  });
  const g = group(v, "specialRelations");
  assert.ok(g);
  assert.deepStrictEqual(g.rows.map(r => [r.relation, r.name]), [
    ["भागिनेय", "भान्जा जी"],
    ["अन्य", "राम"],
    ["अन्य", "श्याम"]
  ]);
  assert.deepStrictEqual(v.shraddhaNames.map(n => [n.relation, n.name]), [
    ["भागिनेय", "भान्जा जी"],
    ["अन्य", "राम"],
    ["अन्य", "श्याम"]
  ]);
  assert.deepStrictEqual(R.buildFamilyView({ "नाम": "खाली" }).shraddhaNames, []);
});

check("relation dropdown options are complete in canonical order with spouses", () => {
  const opts = R.RELATION_OPTIONS;
  assert.strictEqual(new Set(opts).size, opts.length);
  for (const rel of [
    "पिता", "माता", "विमाता", "पितामह", "पितामही", "प्रपितामह", "प्रपितामही",
    "मातामह", "मातामही", "प्रमातामह", "प्रमातामही", "वृद्ध प्रमातामह", "वृद्ध प्रमातामही",
    "ज्येष्ठ पितृव्य", "ज्येष्ठ पितृव्यपत्नी", "मध्यम पितृव्य", "मध्यम पितृव्यपत्नी",
    "कनिष्ठ पितृव्य", "कनिष्ठ पितृव्यपत्नी", "मातुल", "मातुलानी",
    "पितृश्वसा", "मातृश्वसा", "श्वशुर", "श्वश्रू", "गुरु", "गुरुपत्नी",
    "पुत्र", "पुत्री", "पति", "पत्नी", "अन्य"
  ]) {
    assert.ok(opts.includes(rel), `missing relation option: ${rel}`);
  }
  assert.ok(opts.indexOf("ज्येष्ठ पितृव्य") + 1 === opts.indexOf("ज्येष्ठ पितृव्यपत्नी"));
  assert.ok(opts.indexOf("मध्यम पितृव्य") + 1 === opts.indexOf("मध्यम पितृव्यपत्नी"));
  assert.ok(opts.indexOf("मातुल") + 1 === opts.indexOf("मातुलानी"));
  // लिस्टमा नेपाली नाता नाम हुनुहुदैन
  for (const nep of ["सौतेनी आमा", "छोरा", "छोरी", "दाजु", "दिदी", "भाइ", "बहिनी", "ससुर", "सासु", "ज्वाइँ", "बुहारी", "भान्जा", "भान्जी", "नाति", "नातिनी", "हजुरबुवा", "हजुरआमा"]) {
    assert.ok(!opts.includes(nep), `unexpected Nepali relation in RELATION_OPTIONS: ${nep}`);
    assert.ok(!R.FAMILY_RELATION_OPTIONS.includes(nep), `unexpected Nepali relation in FAMILY_RELATION_OPTIONS: ${nep}`);
  }
});

check("ordered relation list preserves entry order and hides blank living rows", () => {
  const entry = {
    "नाम": "क्रम परीक्षण",
    "गोत्र१": "कौडिन्य",
    "गोत्र२": "कास्यप",
    "नाता सूची": [
      { relation: "ज्येष्ठ पिता", name: "ज्येष्ठ पिता जी", gotra: "" },
      { relation: "ज्येष्ठ पिताकी पत्नी", name: "ज्येष्ठ माता जी", gotra: "" },
      { relation: "मध्यम पिता", name: "", gotra: "" },
      { relation: "मामा/मातुल", name: "मामा जी", gotra: "कास्यप गोत्र" },
      { relation: "मामी/मातुलानी", name: "मामी जी", gotra: "" }
    ]
  };
  const rows = R.getRelationRows(entry);
  assert.strictEqual(rows.length, 5);
  const v = R.buildFamilyView(entry);
  assert.deepStrictEqual(v.extraRows.map(r => [r.relation, r.name, r.gotra]), [
    ["ज्येष्ठ पितृव्य", "ज्येष्ठ पिता जी", ""],
    ["ज्येष्ठ पितृव्यपत्नी", "ज्येष्ठ माता जी", ""],
    ["मातुल", "मामा जी", "कास्यप गोत्र"],
    ["मातुलानी", "मामी जी", ""]
  ]);
  assert.deepStrictEqual(R.buildShraddhaNames(entry).map(n => [n.relation, n.name]), [
    ["ज्येष्ठ पितृव्य", "ज्येष्ठ पिता जी"],
    ["ज्येष्ठ पितृव्यपत्नी", "ज्येष्ठ माता जी"],
    ["मातुल", "मामा जी"],
    ["मातुलानी", "मामी जी"]
  ]);
});

check("pitri and matri blocks always exist with gotra1/gotra2 per row", () => {
  const v = R.buildFamilyView({
    "नाम": "खाली पक्ष",
    "गोत्र१": "कौडिन्य",
    "गोत्र२": "कास्यप",
    "नाता सूची": [
      { relation: "पिता", name: "", gotra: "" },
      { relation: "माता", name: "आमा जी", gotra: "" },
      { relation: "प्रपिता", name: "बाजे", gotra: "" }
    ]
  });
  assert.deepStrictEqual(v.pitriRows.map(r => r.label), [
    "पिता", "माता", "पितामह", "पितामही", "प्रपितामह", "प्रपितामही"
  ]);
  assert.deepStrictEqual(v.matriRows.map(r => r.label), [
    "मातामह", "मातामही", "प्रमातामह", "प्रमातामही", "वृद्ध प्रमातामह", "वृद्ध प्रमातामही"
  ]);
  assert.deepStrictEqual(v.pitriRows.map(r => r.name), ["", "आमा जी", "बाजे", "", "", ""]);
  assert.ok(v.pitriRows.every(r => r.gotra === "कौडिन्य गोत्र"));
  assert.ok(v.matriRows.every(r => r.name === "" && r.gotra === "कास्यप गोत्र"));
  assert.ok(!v.extraRows.some(r => ["पिता", "माता", "पितामह"].includes(r.relation)));
});

check("legacy fixed fields migrate in order including spouse rows and special relations", () => {
  const legacy = {
    "नाम": "पुरानो डेटा",
    "गोत्र१": "कौडिन्य",
    "गोत्र२": "कास्यप",
    "ज्येष्ठ पिता": "कुल प्रसाद सपत्नी १ इन्द्रमाया २ गोमा",
    "मातुल": "जिलाल सपत्नी विष्णुमाया",
    "विशेष नाता": [{ relation: "भान्जा", name: "भान्जा जी" }]
  };
  assert.deepStrictEqual(R.getRelationRows(legacy).map(r => [r.relation, r.name]), [
    ["ज्येष्ठ पितृव्य", "कुल प्रसाद"],
    ["ज्येष्ठ पितृव्यपत्नी", "इन्द्रमाया"],
    ["ज्येष्ठ पितृव्यपत्नी", "गोमा"],
    ["मातुल", "जिलाल"],
    ["मातुलानी", "विष्णुमाया"],
    ["भागिनेय", "भान्जा जी"]
  ]);
  const explicitEmpty = R.getRelationRows({ "पिता": "पुरानो नाम", "नाता सूची": [] });
  assert.deepStrictEqual(explicitEmpty, []);
});

check("duplicate relations keep order when another middle father is inserted below", () => {
  const entry = {
    "नाम": "दोहोरो नाता",
    "नाता सूची": [
      { relation: "ज्येष्ठ पिता", name: "ज्येष्ठ पिता जी", gotra: "" },
      { relation: "मध्यम पिता", name: "मध्यम पिता जी (पहिलो)", gotra: "" },
      { relation: "मध्यम पिता", name: "", gotra: "" },
      { relation: "कनिष्ठ पिता", name: "कनिष्ठ पिता जी", gotra: "" }
    ]
  };
  assert.strictEqual(R.getRelationRows(entry).length, 4);
  const v = R.buildFamilyView(entry);
  assert.deepStrictEqual(v.extraRows.map(r => [r.relation, r.name]), [
    ["ज्येष्ठ पितृव्य", "ज्येष्ठ पिता जी"],
    ["मध्यम पितृव्य", "मध्यम पिता जी (पहिलो)"],
    ["कनिष्ठ पितृव्य", "कनिष्ठ पिता जी"]
  ]);
  entry["नाता सूची"][2].name = "मध्यम पिता जी (दोस्रो)";
  const v2 = R.buildFamilyView(entry);
  assert.deepStrictEqual(v2.extraRows.map(r => [r.relation, r.name]), [
    ["ज्येष्ठ पितृव्य", "ज्येष्ठ पिता जी"],
    ["मध्यम पितृव्य", "मध्यम पिता जी (पहिलो)"],
    ["मध्यम पितृव्य", "मध्यम पिता जी (दोस्रो)"],
    ["कनिष्ठ पितृव्य", "कनिष्ठ पिता जी"]
  ]);
  assert.deepStrictEqual(R.buildShraddhaNames(entry).map(n => n.name), [
    "ज्येष्ठ पिता जी", "मध्यम पिता जी (पहिलो)", "मध्यम पिता जी (दोस्रो)", "कनिष्ठ पिता जी"
  ]);
});

check("नयाँ समूहबद्ध फारम — पुरुष १३ समूह र महिला २० समूह शास्त्रीय क्रममा", () => {
  assert.deepStrictEqual(R.FAMILY_GROUP_DEFS.map(g => g.id), [
    "pitri", "matri", "fatherBrothers", "paternalAunts", "maternalAunts",
    "brothers", "sisters", "maternalUncles", "sons", "daughters", "inLaws", "guru", "other"
  ]);
  const groups = R.buildFamilyFormGroups({ "नाम": "नयाँ" });
  assert.strictEqual(groups.length, 13);
  const g = id => groups.find(x => x.id === id);
  assert.deepStrictEqual(g("pitri").rows.map(r => [r.left.relation, r.right.relation]), [
    ["पिता", "माता"], ["पितामह", "पितामही"], ["प्रपितामह", "प्रपितामही"]
  ]);
  assert.deepStrictEqual(g("matri").rows.map(r => [r.left.relation, r.right.relation]), [
    ["मातामह", "मातामही"], ["प्रमातामह", "प्रमातामही"], ["वृद्ध प्रमातामह", "वृद्ध प्रमातामही"]
  ]);
  assert.deepStrictEqual(g("fatherBrothers").rows.map(r => [r.left.relation, r.right.relation]), [
    ["ज्येष्ठ पितृव्य", "सपत्नी"], ["मध्यम पितृव्य", "सपत्नी"], ["कनिष्ठ पितृव्य", "सपत्नी"]
  ]);
  assert.strictEqual(g("paternalAunts").rows[0].right.relation, "");
  assert.strictEqual(g("maternalAunts").rows[0].right.relation, "");
  assert.strictEqual(g("sisters").rows[0].right.relation, "");
  assert.strictEqual(g("sons").rows[0].left.relation, "पुत्र");
  assert.strictEqual(g("sons").rows[0].right.relation, "सपत्नी");
  assert.strictEqual(g("daughters").rows[0].left.relation, "पुत्री");
  assert.strictEqual(g("daughters").rows[0].right.relation, "");
  assert.deepStrictEqual(g("inLaws").rows[0].left.relation, "श्वशुर");
  assert.deepStrictEqual(g("guru").rows[0].left.relation, "गुरु");
  assert.strictEqual(g("fatherBrothers").rows[1].left.relation, "मध्यम पितृव्य");

  const fGroups = R.buildFamilyFormGroups({ "नाम": "सीता", "लिङ्ग": "महिला" });
  assert.strictEqual(fGroups.length, 20);
  assert.deepStrictEqual(fGroups.map(x => x.id), [
    "patiVansh", "patiMatri", "patiFatherBrothers", "patiPaternalAunts",
    "patiMaternalAunts", "patiBrothers", "patiSisters", "patiMaternalUncles",
    "pitri", "matri", "fatherBrothers", "paternalAunts", "maternalAunts",
    "maternalUncles", "brothers", "sisters", "sons", "daughters", "guru", "other"
  ]);
  const pv = fGroups.find(x => x.id === "patiVansh");
  assert.deepStrictEqual(pv.rows.map(r => [r.left.relation, r.right.relation]), [
    ["पति", ""], ["श्वसुर", "श्वश्रू"], ["प्रश्वसुर", "प्रश्वश्रू"], ["वृद्ध प्रश्वसुर", "वृद्ध प्रश्वश्रू"]
  ]);
});

check("महिला यजमानको patiVansh नाता सूची र श्राद्ध नाममा पनि समावेश हुन्छ", () => {
  const fGroups = R.buildFamilyFormGroups({ "नाम": "राधा", "लिङ्ग": "महिला", "गोत्र१": "आत्रेय" });
  fGroups[0].rows[0].left.name = "हरि";
  fGroups[0].rows[1].left.name = "दशरथ";
  fGroups[0].rows[1].right.name = "कौशल्या";
  const rows = R.relationRowsFromFamilyGroups(fGroups, "महिला");
  assert.deepStrictEqual(rows.map(r => [r.relation, r.name]), [
    ["पति", "हरि"],
    ["श्वसुर", "दशरथ"],
    ["श्वश्रू", "कौशल्या"]
  ]);
});

check("legacy डेटा समूहबद्ध भ्युमा नाम नहराई migrate हुन्छ र प्रपिता -> पितामह बन्छ", () => {
  const v = R.buildFamilyView(entries[50]);
  assert.ok(Array.isArray(v.familyGroups) && v.familyGroups.length > 0);
  const pitri = v.familyGroups.find(g => g.id === "pitri");
  assert.strictEqual(pitri.title, "पितृ वंश (तीन पुस्ता)");
  assert.strictEqual(pitri.gotra, "कौडिन्य गोत्र");
  assert.strictEqual(pitri.rows[0].left, null);
  assert.deepStrictEqual(pitri.rows[0].right.names, ["डोल कुमारी (भगौती पराजुली)"]);
  const fb = v.familyGroups.find(g => g.id === "fatherBrothers");
  assert.strictEqual(fb.gotra, "कौडिन्य गोत्र");
  assert.deepStrictEqual(fb.rows[0].right.names, ["इन्द्रमाया", "गोमा"]);
  assert.strictEqual(fb.rows[0].right.name, "इन्द्रमाया, गोमा");
  assert.strictEqual(fb.rows[1].right, null);
});

check("खाली पङ्क्ति भ्युमा देखिँदैन र structured समूहबाट नाता सूची फेरि बन्छ", () => {
  const entry = {
    "नाम": "परीक्षण यजमान",
    "गोत्र१": "आत्रेय गोत्र",
    "गोत्र२": "काश्यप गोत्र",
    "पारिवारिक समूह": [
      { id: "pitri", gotra: "आत्रेय गोत्र", rows: [
        { slot: 0, added: false, left: { relation: "पिता", name: "रामप्रसाद" }, right: { relation: "माता", name: "" } },
        { slot: 1, added: false, left: { relation: "प्रपिता", name: "" }, right: { relation: "प्रमाता", name: "" } }
      ] },
      { id: "fatherBrothers", gotra: "", rows: [
        { slot: 1, added: true, left: { relation: "मध्यम पिता", name: "मध्यम जी" }, right: { relation: "सपत्नी", name: "गीता, सीता" } }
      ] },
      { id: "other", gotra: "", rows: [
        { slot: 0, added: true, left: { relation: "मित्र", name: "मित्र जी" }, right: null }
      ] }
    ]
  };
  const v = R.buildFamilyView(entry);
  const pitri = v.familyGroups.find(g => g.id === "pitri");
  assert.strictEqual(pitri.rows.length, 1);
  assert.strictEqual(pitri.rows[0].right, null);
  const fb = v.familyGroups.find(g => g.id === "fatherBrothers");
  assert.deepStrictEqual(fb.rows[0].right.names, ["गीता", "सीता"]);
  const rows = R.relationRowsFromFamilyGroups(R.buildFamilyFormGroups(entry));
  assert.deepStrictEqual(rows.map(r => [r.relation, r.name]), [
    ["पिता", "रामप्रसाद"],
    ["मध्यम पितृव्य", "मध्यम जी"],
    ["मध्यम पितृव्यपत्नी", "गीता, सीता"],
    ["मित्र", "मित्र जी"]
  ]);
});

check("अन्य समूहमा पति/स्वसुर विकल्प, alias र सपत्नी नियम", () => {
  for (const rel of ["पति", "स्वसुर", "प्रश्वसुर", "बृद्ध प्रश्वसुर"]) {
    assert.ok(R.FAMILY_RELATION_OPTIONS.includes(rel), `missing relation: ${rel}`);
  }
  assert.strictEqual(R.relationNeedsSpouse("स्वसुर"), true);
  assert.strictEqual(R.relationNeedsSpouse("प्रश्वसुर"), true);
  assert.strictEqual(R.relationNeedsSpouse("बृद्ध प्रश्वसुर"), true);
  assert.strictEqual(R.relationNeedsSpouse("पति"), false);
  assert.strictEqual(R.relationNeedsSpouse("अन्य"), false);
  assert.strictEqual(R.swasurCanonicalRelation("ससुर"), "स्वसुर");
  assert.strictEqual(R.swasurCanonicalRelation("श्वसुर"), "स्वसुर");
  assert.strictEqual(R.swasurCanonicalRelation("प्र ससुर"), "प्रश्वसुर");
  assert.strictEqual(R.swasurCanonicalRelation("बृप्रस्वसुर"), "बृद्ध प्रश्वसुर");
  assert.strictEqual(R.swasurCanonicalRelation("मित्र"), "");
});

check("अन्य समूहको पुराने पति/स्वसुर पङ्क्ति स्वतः माथिल्लो patiVansh समूहमा एकरूप हुन्छन्", () => {
  const groups = R.buildFamilyFormGroups({
    "नाम": "परीक्षण",
    "पारिवारिक समूह": [
      { id: "other", gotra: "गर्ग", rows: [
        { slot: 0, added: false, left: { relation: "ससुर", name: "हरिदत्त" }, right: { relation: "सपत्नी", name: "विमला" } }
      ] }
    ]
  });
  assert.strictEqual(groups[0].id, "patiVansh");
  assert.strictEqual(groups[0].rows[1].left.relation, "श्वसुर");
  assert.strictEqual(groups[0].rows[1].left.name, "हरिदत्त");
  assert.strictEqual(groups[0].rows[1].right.relation, "श्वश्रू");
  assert.strictEqual(groups[0].rows[1].right.name, "विमला");
  const other = groups.find(g => g.id === "other");
  assert.strictEqual(other.rows[0].left.name, "");
});

check("महिला श्राद्ध: पुरानो 'other' डेटा पनि एकरूप भई patiVansh → पिता वंश → अन्य क्रममा आउँछ", () => {
  const entry = {
    "नाम": "सीता देवी",
    "गोत्र१": "कौडिन्य",
    "गोत्र२": "कास्यप",
    "पारिवारिक समूह": [
      { id: "pitri", gotra: "कौडिन्य", rows: [
        { slot: 0, added: false, left: { relation: "पिता", name: "पिता जी" }, right: { relation: "माता", name: "आमा जी" } }
      ] },
      { id: "other", gotra: "यथानाम", rows: [
        { slot: 0, added: false, left: { relation: "मित्र", name: "मित्र जी" }, right: null },
        { slot: 0, added: true, left: { relation: "बृप्रस्वसुर", name: "यथानाम" }, right: { relation: "सपत्नी", name: "यथानाम" } },
        { slot: 0, added: true, left: { relation: "पति", name: "राम" }, right: null },
        { slot: 0, added: true, left: { relation: "प्र ससुर", name: "लिलाधर" }, right: { relation: "सपत्नी", name: "गीता" } },
        { slot: 0, added: true, left: { relation: "श्वसुर", name: "हरिदत्त" }, right: { relation: "सपत्नी", name: "विमला" } }
      ] }
    ]
  };
  const v = R.buildFamilyView(entry);
  assert.deepStrictEqual(v.familyGroups.map(g => g.id), ["patiVansh", "pitri", "other"]);
  const pv = v.familyGroups[0];
  assert.strictEqual(pv.title, "पति तथा पतिको पितृ वंश (तीन पुस्ता)");
  assert.strictEqual(pv.gotra, "यथानाम गोत्र");
  assert.deepStrictEqual(pv.rows.map(r => [r.left.relation, r.left.name, r.right && r.right.relation, r.right && r.right.name]), [
    ["पति", "राम", null, null],
    ["श्वसुर", "हरिदत्त", "श्वश्रू", "विमला"],
    ["प्रश्वसुर", "लिलाधर", "प्रश्वश्रू", "गीता"],
    ["वृद्ध प्रश्वसुर", "यथानाम", "वृद्ध प्रश्वश्रू", "यथानाम"]
  ]);
  assert.strictEqual(v.familyGroups[1].id, "pitri");
  assert.deepStrictEqual(v.familyGroups[2].rows.map(r => r.left && r.left.name), ["मित्र जी"]);

  const rows = R.relationRowsFromFamilyGroups(R.buildFamilyFormGroups(entry), "महिला");
  assert.deepStrictEqual(rows.map(r => [r.relation, r.name, r.gotra]), [
    ["पति", "राम", "यथानाम गोत्र"],
    ["श्वसुर", "हरिदत्त", "यथानाम गोत्र"],
    ["श्वश्रू", "विमला", "यथानाम गोत्र"],
    ["प्रश्वसुर", "लिलाधर", "यथानाम गोत्र"],
    ["प्रश्वश्रू", "गीता", "यथानाम गोत्र"],
    ["वृद्ध प्रश्वसुर", "यथानाम", "यथानाम गोत्र"],
    ["वृद्ध प्रश्वश्रू", "यथानाम", "यथानाम गोत्र"],
    ["पिता", "पिता जी", "कौडिन्य गोत्र"],
    ["माता", "आमा जी", "कौडिन्य गोत्र"],
    ["मित्र", "मित्र जी", "यथानाम गोत्र"]
  ]);
  assert.deepStrictEqual(R.buildShraddhaNames(entry).map(n => [n.relation, n.name]), [
    ["पति", "राम"],
    ["श्वसुर", "हरिदत्त"],
    ["श्वश्रू", "विमला"],
    ["प्रश्वसुर", "लिलाधर"],
    ["प्रश्वश्रू", "गीता"],
    ["वृद्ध प्रश्वसुर", "यथानाम"],
    ["वृद्ध प्रश्वश्रू", "यथानाम"],
    ["पिता", "पिता जी"],
    ["माता", "आमा जी"],
    ["मित्र", "मित्र जी"]
  ]);
});

check("legacy नाता सूचीका 'other' पति/स्वसुर पङ्क्ति पनि patiVansh मा पिताभन्दा माथि देखिन्छन्", () => {
  const entry = {
    "नाम": "गीता",
    "गोत्र१": "कौडिन्य",
    "नाता सूची": [
      { relation: "पिता", name: "पिता जी", gotra: "", field: "पिता", kind: "simple" },
      { relation: "माता", name: "आमा जी", gotra: "", field: "माता", kind: "simple" },
      { relation: "स्वसुर", name: "हरिदत्त", gotra: "गर्ग", field: "other", kind: "group" },
      { relation: "प्र ससुर", name: "लिलाधर", gotra: "", field: "other", kind: "group" },
      { relation: "पति", name: "राम", gotra: "", field: "other", kind: "group" }
    ]
  };
  assert.deepStrictEqual(R.buildShraddhaNames(entry).map(n => [n.relation, n.name]), [
    ["पति", "राम"],
    ["स्वसुर", "हरिदत्त"],
    ["प्रश्वसुर", "लिलाधर"],
    ["पिता", "पिता जी"],
    ["माता", "आमा जी"]
  ]);
  const v = R.buildFamilyView(entry);
  assert.deepStrictEqual(v.familyGroups.map(g => g.id), ["patiVansh", "pitri"]);
  assert.deepStrictEqual(v.familyGroups[0].rows.map(r => [r.left.relation, r.left.name]), [
    ["पति", "राम"],
    ["श्वसुर", "हरिदत्त"],
    ["प्रश्वसुर", "लिलाधर"]
  ]);
  assert.strictEqual(v.familyGroups[0].gotra, "कौडिन्य गोत्र");
  // ६० मध्ये केवल #१० र #५६ मात्र महिला यजमान हुन्, अरू पुरुष नै रहनुपर्छ
  const femaleIndices = Array.from(entries, (e, i) => R.inferEntryGender(e) === "महिला" ? i : -1).filter(i => i >= 0);
  assert.deepStrictEqual(femaleIndices, [10, 56]);
});

check("संस्कृत नाता शब्दका नेपाली अर्थ (२ सेकेन्ड hover टुलटिप) उपलब्ध छन्", () => {
  assert.strictEqual(R.getNepaliMeaning("पिता"), "बुवा");
  assert.strictEqual(R.getNepaliMeaning("विमाता"), "सौतेनी आमा");
  assert.strictEqual(R.getNepaliMeaning("पतिमातुल"), "मामा ससुरा (पतिको मामा)");
  assert.strictEqual(R.getNepaliMeaning("ननान्दा"), "नन्द वा आमाजु (पतिकी दिदीबहिनी)");
  assert.ok(R.getNepaliMeaning("पिता तिथि").includes("तिथि"));
});

console.log(`relations tests passed: ${passed}`);

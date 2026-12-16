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

check("formatGotra normalizes suffix and placeholders", () => {
  assert.strictEqual(R.formatGotra("कास्यप गोत्रा"), "कास्यप गोत्र");
  assert.strictEqual(R.formatGotra("कौडिन्य"), "कौडिन्य गोत्र");
  assert.strictEqual(R.formatGotra("गोत्र"), "");
  assert.strictEqual(R.formatGotra("यथानाम"), "");
  assert.strictEqual(R.formatGotra("मातामह"), "");
});

check("parseNameSequence handles markers, commas and placeholders", () => {
  assert.strictEqual(R.parseNameSequence("१ राम कुमारी २ रोहिणी"), "राम कुमारी, रोहिणी");
  assert.strictEqual(R.parseNameSequence("१ नर्मदा क २ छल कुमारी"), "नर्मदा क, छल कुमारी");
  assert.strictEqual(R.parseNameSequence("अर्जुन बहादुर , टेक बहादुर"), "अर्जुन बहादुर, टेक बहादुर");
  assert.strictEqual(R.parseNameSequence("यथानाम"), "");
  assert.strictEqual(R.parseNameSequence("१ यथानाम २ पवित्र ३ सुमित्रा"), "पवित्र, सुमित्रा");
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
    ["कौडिन्य गोत्र", "विष्णुमाया", ""]
  ]);
});

check("#5 unnamed uncles preserved and spouse lists handled", () => {
  const v = view(5);
  const fb = group(v, "fatherBrothers").rows;
  assert.strictEqual(fb.length, 2);
  assert.ok(fb.every(r => r.name === "" && r.spouse === ""));
  const mu = group(v, "maternalUncles").rows;
  assert.deepStrictEqual(mu.map(r => [r.name, r.spouse]), [
    ["जिलाल", "विष्णुमाया"],
    ["भद्र बहादुर", ""],
    ["भिम्बहादुर", ""],
    ["चन्द्र बहादुर", ""]
  ]);
  const inLaws = group(v, "inLaws").rows;
  assert.deepStrictEqual(inLaws.map(r => [r.name, r.spouse]), [["चित्रमान", ""]]);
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
  assert.ok(group(v, "brothers").rows.every(r => r.spouse === ""));
  assert.strictEqual(group(v, "maternalUncles").rows[0].spouse, "");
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
  assert.deepStrictEqual(group(v, "fatherBrothers").rows.map(r => [r.name, r.spouse]), [["", ""]]);
});

check("#17 sibling lists and duplicate numbers", () => {
  const v = view(17);
  assert.deepStrictEqual(group(v, "brothers").rows.map(r => [r.name, r.spouse]), [
    ["तेज कुमार", "इन्द्रमाया"],
    ["गोविन्द नाथ", ""],
    ["उमानाथ", ""],
    ["गौरी नाथ", ""],
    ["अमित", ""]
  ]);
  assert.deepStrictEqual(group(v, "sisters").rows.map(r => r.name), ["उर्मिला", "प्रमिला", "सविता"]);
  assert.deepStrictEqual(group(v, "paternalAunts").rows.map(r => r.name), ["मोक्ष देेवी"]);
});

check("#28 shared gotra prefix and trailing सपत्नी", () => {
  const v = view(28);
  const mu = group(v, "maternalUncles").rows;
  assert.deepStrictEqual(mu.map(r => [r.name, r.spouse]), [
    ["पशुपति", ""],
    ["गुणराज", ""],
    ["गुणराज", ""]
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

check("#39/#57 empty rows and blank trailing markers", () => {
  const v39 = view(39);
  assert.strictEqual(group(v39, "fatherBrothers").rows.length, 3);
  assert.deepStrictEqual(group(v39, "fatherBrothers").rows.map(r => r.name), ["मिनलाल", "", ""]);
  const v57 = view(57);
  assert.strictEqual(group(v57, "fatherBrothers").rows.length, 4);
  assert.strictEqual(group(v57, "fatherBrothers").rows[3].name, "बखत बहादुर");
  assert.deepStrictEqual(group(v57, "brothers").rows.map(r => r.name), ["टेक बहादुर"]);
});

check("#56 female yajaman raw in-law values kept truthfully, placeholders removed", () => {
  const v = view(56);
  assert.strictEqual(v.pitriGen[0].male, "ससुर हरिदत्त सर्मा");
  assert.strictEqual(v.pitriGen[0].female, "सासु विमला देवी");
  assert.strictEqual(v.pitriGen[1].male, "प्र ससुर लिलाधर शर्मा");
  assert.strictEqual(v.pitriGen[1].female, "प्र सासु");
  assert.strictEqual(v.pitriGen[2].male, "बृप्रस्वसुर");
  assert.strictEqual(v.pitriGen[2].female, "बृप्रसासु");
  assert.strictEqual(v.notes, "पति मात्रिका प्रसाद");
  assert.strictEqual(v.groups.length, 0);
});

check("all 60 records parse cleanly without placeholders or undefined", () => {
  assert.strictEqual(entries.length, 60);
  const bad = /(?:undefined|null|NaN|यथाना?म)/u;
  entries.forEach((entry, i) => {
    const v = R.buildFamilyView(entry);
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
    "पिता तिथि", "माता तिथि", "पति तिथि", "पत्नी तिथि", "प्रपिता तिथि",
    "मातामह तिथि", "मामा/मातुल तिथि", "पिताकी बहिनी तिथि", "ससुर तिथि",
    "सासु तिथि", "गुरु तिथि", "छोरा तिथि", "छोरी तिथि", "अन्य"
  ]) {
    assert.ok(R.TITHI_RELATIONS.includes(label), `missing tithi option: ${label}`);
  }
  assert.strictEqual(new Set(R.TITHI_RELATIONS).size, R.TITHI_RELATIONS.length);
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
    "विशेष नाता": [{ relation: "छोरा", name: "छोरा जी" }]
  });
  assert.deepStrictEqual(names.map(n => [n.relation, n.name]), [
    ["पिता", "पिता जी"],
    ["माता", "आमा जी"],
    ["प्रपिता", "बाजे"],
    ["बृद्ध प्रपिता", "हजुरबाजे"],
    ["मातामह", "मातामह जी"],
    ["मामा/मातुल", "मामा जी"],
    ["ससुर", "ससुर जी"],
    ["सासु", "सासु जी"],
    ["छोरा", "छोरा जी"]
  ]);
});

check("living relatives stay blank and are omitted until filled", () => {
  const before = { "नाम": "परीक्षण", "पिता": "", "माता": "आमा जी", "मातुल": "" };
  const v1 = R.buildFamilyView(before);
  assert.deepStrictEqual(v1.shraddhaNames.map(n => n.name), ["आमा जी"]);
  assert.ok(!v1.shraddhaNames.some(n => n.relation === "पिता" || n.relation === "मामा/मातुल"));

  const after = { ...before, "पिता": "पिता जी", "मातुल": "मामा जी" };
  const v2 = R.buildFamilyView(after);
  assert.deepStrictEqual(v2.shraddhaNames.map(n => [n.relation, n.name]), [
    ["पिता", "पिता जी"],
    ["माता", "आमा जी"],
    ["मामा/मातुल", "मामा जी"]
  ]);
});

check("#50 father alive stays blank, maternal relatives included in order", () => {
  const names = R.buildShraddhaNames(entries[50]);
  assert.strictEqual(names[0].relation, "माता");
  assert.strictEqual(names[0].name, "डोल कुमारी (भगौती पराजुली)");
  assert.ok(!names.some(n => n.relation === "पिता"));
  assert.ok(names.some(n => n.relation === "पिताकी बहिनी"));
  assert.ok(names.some(n => n.relation === "ज्येष्ठ पिता"));
});

check("maternal uncle names appear even without separate tithi, spouses kept", () => {
  const names = R.buildShraddhaNames({ "मातुल": "१ जिलाल सपत्नी विष्णुमाया २ भद्र बहादुर" });
  assert.deepStrictEqual(names.map(n => [n.relation, n.name]), [
    ["मामा/मातुल", "जिलाल"],
    ["मामी/मातुलानी", "विष्णुमाया"],
    ["मामा/मातुल", "भद्र बहादुर"]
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
    ["भान्जा", "भान्जा जी"],
    ["अन्य", "राम"],
    ["अन्य", "श्याम"]
  ]);
  assert.deepStrictEqual(v.shraddhaNames.map(n => [n.relation, n.name]), [
    ["भान्जा", "भान्जा जी"],
    ["अन्य", "राम"],
    ["अन्य", "श्याम"]
  ]);
  assert.deepStrictEqual(R.buildFamilyView({ "नाम": "खाली" }).shraddhaNames, []);
});

check("relation dropdown options are complete in canonical order with spouses", () => {
  const opts = R.RELATION_OPTIONS;
  assert.strictEqual(new Set(opts).size, opts.length);
  for (const rel of [
    "पिता", "माता", "प्रपिता", "प्रमाता", "बृद्ध प्रपिता", "बृद्ध प्रमाता",
    "मातामह", "मातामही", "प्रमातामह", "प्रमातामही", "बृद्ध मातामह", "बृद्ध मातामही",
    "ज्येष्ठ पिता", "ज्येष्ठ पिताकी पत्नी", "मध्यम पिता", "मध्यम पिताकी पत्नी",
    "कनिष्ठ पिता", "कनिष्ठ पिताकी पत्नी", "मामा/मातुल", "मामी/मातुलानी",
    "पिताकी बहिनी", "आमाकी बहिनी", "ससुर", "सासु", "गुरु", "गुरुपत्नी",
    "पति", "पत्नी", "अन्य"
  ]) {
    assert.ok(opts.includes(rel), `missing relation option: ${rel}`);
  }
  assert.ok(opts.indexOf("ज्येष्ठ पिता") + 1 === opts.indexOf("ज्येष्ठ पिताकी पत्नी"));
  assert.ok(opts.indexOf("मध्यम पिता") + 1 === opts.indexOf("मध्यम पिताकी पत्नी"));
  assert.ok(opts.indexOf("मामा/मातुल") + 1 === opts.indexOf("मामी/मातुलानी"));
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
    ["ज्येष्ठ पिता", "ज्येष्ठ पिता जी", ""],
    ["ज्येष्ठ पिताकी पत्नी", "ज्येष्ठ माता जी", ""],
    ["मामा/मातुल", "मामा जी", "कास्यप गोत्र"],
    ["मामी/मातुलानी", "मामी जी", ""]
  ]);
  assert.deepStrictEqual(R.buildShraddhaNames(entry).map(n => [n.relation, n.name]), [
    ["ज्येष्ठ पिता", "ज्येष्ठ पिता जी"],
    ["ज्येष्ठ पिताकी पत्नी", "ज्येष्ठ माता जी"],
    ["मामा/मातुल", "मामा जी"],
    ["मामी/मातुलानी", "मामी जी"]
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
    "पिता", "माता", "प्रपिता", "प्रमाता", "बृद्ध प्रपिता", "बृद्ध प्रमाता"
  ]);
  assert.deepStrictEqual(v.matriRows.map(r => r.label), [
    "मातामह", "मातामही", "प्रमातामह", "प्रमातामही", "बृद्ध मातामह", "बृद्ध मातामही"
  ]);
  assert.deepStrictEqual(v.pitriRows.map(r => r.name), ["", "आमा जी", "बाजे", "", "", ""]);
  assert.ok(v.pitriRows.every(r => r.gotra === "कौडिन्य गोत्र"));
  assert.ok(v.matriRows.every(r => r.name === "" && r.gotra === "कास्यप गोत्र"));
  assert.ok(!v.extraRows.some(r => ["पिता", "माता", "प्रपिता"].includes(r.relation)));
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
    ["ज्येष्ठ पिता", "कुल प्रसाद"],
    ["ज्येष्ठ पिताकी पत्नी", "इन्द्रमाया"],
    ["ज्येष्ठ पिताकी पत्नी", "गोमा"],
    ["मामा/मातुल", "जिलाल"],
    ["मामी/मातुलानी", "विष्णुमाया"],
    ["भान्जा", "भान्जा जी"]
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
    ["ज्येष्ठ पिता", "ज्येष्ठ पिता जी"],
    ["मध्यम पिता", "मध्यम पिता जी (पहिलो)"],
    ["कनिष्ठ पिता", "कनिष्ठ पिता जी"]
  ]);
  entry["नाता सूची"][2].name = "मध्यम पिता जी (दोस्रो)";
  const v2 = R.buildFamilyView(entry);
  assert.deepStrictEqual(v2.extraRows.map(r => [r.relation, r.name]), [
    ["ज्येष्ठ पिता", "ज्येष्ठ पिता जी"],
    ["मध्यम पिता", "मध्यम पिता जी (पहिलो)"],
    ["मध्यम पिता", "मध्यम पिता जी (दोस्रो)"],
    ["कनिष्ठ पिता", "कनिष्ठ पिता जी"]
  ]);
  assert.deepStrictEqual(R.buildShraddhaNames(entry).map(n => n.name), [
    "ज्येष्ठ पिता जी", "मध्यम पिता जी (पहिलो)", "मध्यम पिता जी (दोस्रो)", "कनिष्ठ पिता जी"
  ]);
});

console.log(`relations tests passed: ${passed}`);

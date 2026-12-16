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

console.log(`relations tests passed: ${passed}`);

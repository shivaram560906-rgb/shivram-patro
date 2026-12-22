/* यजमानको पारिवारिक विवरण पढ्ने तथा मिलाउने सहायक (ब्राउजर र Node दुवैमा चल्छ) */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.PatroRelations = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  // "यथानाम" श्राद्ध/संकल्पमा नाम थाहा नभएको व्यक्तिका लागि प्रयोग हुने वैध नाम हो, त्यसैले यसलाई हटाइँदैन।
  const YATHANAM_RE = /^(?:यथानाम|यथानम|यथा\s*नाम)$/u;
  const PLACEHOLDER_RE = /^(?:थानाम|अज्ञात)$/u;
  const GOTRA_PLACEHOLDERS = new Set(["मातामह", "मावली", "मामा", "गोत्र", "गोत्रा", "अज्ञात"]);
  const SPOUSE_RE = /(^|\s)(?:सपत्नी|सप्तनी)(?=\s|$)/u;

  function cleanText(raw) {
    return String(raw == null ? "" : raw)
      .replace(/[\u200B-\u200D\uFEFF]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function isPlaceholder(text) {
    const s = cleanText(text);
    return !s || PLACEHOLDER_RE.test(s) || s === "-" || s === "—";
  }

  function normalizeName(raw) {
    let s = cleanText(raw)
      .replace(/^[\-–—•·]+/u, "")
      .replace(/[\-–—,;:।]+$/u, "")
      .replace(/\s+/g, " ")
      .trim();
    if (isPlaceholder(s)) return "";
    // नामसँगै लेखिएको अन्य मात्र-स्थानधारक (जस्तै "अज्ञात") हटाउने; "यथानाम" यथावत् राख्ने
    const tokens = s.split(" ").filter(Boolean);
    const kept = tokens
      .filter(t => !PLACEHOLDER_RE.test(t))
      .map(t => (YATHANAM_RE.test(t) ? "यथानाम" : t));
    if (kept.length) s = kept.join(" ");
    return s;
  }

  // गोत्रलाई एकरूप बनाउने: "कौडिन्य" => "कौडिन्य गोत्र", "कास्यप गोत्रा" => "कास्यप गोत्र"
  function formatGotra(raw) {
    let base = cleanText(raw)
      .replace(/(^|\s)गोत्रा?(?=\s|$)/gu, " ")
      .replace(/[,;:।]+$/u, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!base || isPlaceholder(base) || GOTRA_PLACEHOLDERS.has(base)) return "";
    return base + " गोत्र";
  }

  function stripRolePrefix(text) {
    let s = cleanText(text);
    // "संजय को जायापिता लोक बहादुर" जस्ता अतिरिक्त वाक्यांश हटाउने
    s = s.replace(/^.*?जायापिता\s+/u, "");
    s = s.replace(/^(?:बृद्घ|बृद्ध|बृहत्)\s+/u, "");
    s = s.replace(/^(?:ज्येष्ठ|मध्यम|कनिष्ठ)\s*मातुल\s*/u, "");
    s = s.replace(/^(?:पितृश्वसा|पित्रिश्वसा|मातृश्वसा|मातुल|जायापिता|गायत्री\s*गुरु)\s*/u, "");
    return s.trim();
  }

  // पाठलाई "१ ... २ ..." वा "क, ख" नम्बर अनुसार टुक्र्याउने
  function splitMarked(raw) {
    const s = cleanText(raw);
    const re = /(^|\s)([१-९])[.)]?\s*/gu;
    const matches = [];
    let m;
    while ((m = re.exec(s)) !== null) {
      matches.push({ start: m.index, end: re.lastIndex, marker: m[2] });
    }
    if (!matches.length) return { prefix: s, items: [] };
    const prefix = s.slice(0, matches[0].start).trim();
    const items = [];
    for (let i = 0; i < matches.length; i++) {
      const segmentStart = matches[i].end;
      const segmentEnd = i + 1 < matches.length ? matches[i + 1].start : s.length;
      const text = s.slice(segmentStart, segmentEnd).trim();
      const priorText = i === 0 ? prefix : s.slice(matches[i - 1].end, matches[i].start);
      if (text) {
        items.push({
          marker: matches[i].marker,
          text,
          precededBySpouse: /(?:सपत्नी|सपतनी)\s*$/u.test(priorText)
        });
      }
    }
    return { prefix, items };
  }

  // सामान्य नाम-सूची (माता/प्रमाता, सपत्नी आदि): "१ राम कुमारी २ रोहिणी" => "राम कुमारी, रोहिणी"
  function parseNameSequence(raw, opts) {
    opts = opts || {};
    const s = cleanText(raw);
    if (!s) return "";
    const hasMarkers = /(^|\s)[१-९][.)]?/u.test(s);
    let parts = [];
    if (hasMarkers) {
      let prevEnd = 0;
      let m;
      const re = /(^|\s)([१-९])[.)]?\s*/gu;
      let prefix = "";
      let first = true;
      while ((m = re.exec(s)) !== null) {
        if (first) {
          prefix = s.slice(0, m.index).trim();
          if (prefix) parts.push(prefix);
          first = false;
        } else {
          const between = s.slice(prevEnd, m.index).trim();
          if (between) parts.push(between);
        }
        prevEnd = re.lastIndex;
      }
      const tail = s.slice(prevEnd).trim();
      if (tail) parts.push(tail);
    } else {
      parts = [s];
    }
    const names = [];
    for (const part of parts) {
      for (const piece of String(part).split(/[,\u060C]/)) {
        const nm = normalizeName(piece);
        if (nm) names.push(nm);
      }
    }
    const sep = opts.sep || ", ";
    return names.join(sep);
  }

  function parseAncestorNames(raw) {
    return parseNameSequence(raw, { sep: ", " });
  }

  function extractGotra(s) {
    const m = s.match(/(^|\s)(गोत्रा?)(?=\s|$)/u);
    if (!m) return { found: false, gotra: "", rest: s };
    const tokenStart = m.index + m[1].length;
    const tokenEnd = tokenStart + m[2].length;
    const before = s.slice(0, tokenStart).trim();
    const rest = s.slice(tokenEnd).trim();
    return { found: true, gotra: formatGotra(before), rest };
  }

  function parsePersonSegment(text, opts) {
    opts = opts || {};
    let s = cleanText(text);
    if (!s) return null;
    s = stripRolePrefix(s);
    if (!s) return null;

    let gotra = opts.defaultGotra || "";
    const g = extractGotra(s);
    if (g.found) {
      gotra = g.gotra;
      s = g.rest;
    }
    if (!s) return { name: "", gotra, spouse: "" };

    let namePart = s;
    let spousePart = "";
    const sp = s.match(SPOUSE_RE);
    if (sp) {
      const kwStart = sp.index + sp[1].length;
      const kwEnd = kwStart + (sp[0].length - sp[1].length);
      const before = s.slice(0, kwStart).trim();
      const after = s.slice(kwEnd).trim();
      if (after) {
        namePart = before;
        spousePart = after;
      } else {
        // "गंगाधर शर्मा यथानाम सपत्नी" जस्तो अन्त्यमा सपत्नी लेखिएको अवस्था
        const toks = before.split(/\s+/u).filter(Boolean);
        if (toks.length >= 2) {
          spousePart = toks.pop();
          namePart = toks.join(" ");
        } else {
          namePart = before;
        }
      }
    }

    const name = normalizeName(namePart);
    const spouse = parseNameSequence(spousePart, { sep: ", " });
    return { name, gotra, spouse };
  }

  function finalizeRows(rows, rawHadText) {
    const meaningful = rows.filter(r => r && (r.name || r.spouse));
    if (meaningful.length) return meaningful;
    if (rawHadText || rows.length) return [{ name: "", gotra: rows[0] ? rows[0].gotra || "" : "", spouse: "" }];
    return [];
  }

  // एउटा फिल्डको पाठबाट सम्बन्धित व्यक्तिहरूको सूची निकाल्ने
  function parseRelativeList(raw, opts) {
    opts = opts || {};
    const s = cleanText(raw);
    if (!s) return [];

    const hasMarkers = /(^|\s)[१-९][.)]?/u.test(s);

    if (!hasMarkers) {
      const chunks = s.split(/[,\u060C]/).map(x => x.trim()).filter(Boolean);
      const rows = [];
      let carriedGotra = "";
      for (const chunk of chunks) {
        const chunkGotra = extractGotra(stripRolePrefix(chunk));
        if (chunkGotra.found && !chunkGotra.rest) {
          // गोत्र मात्र लेखिएको खण्ड: पछि आउने नामहरूमा त्यही गोत्र लागू गर्ने
          carriedGotra = chunkGotra.gotra || "";
          continue;
        }
        const row = parsePersonSegment(chunk, { defaultGotra: carriedGotra });
        if (!row) continue;
        if (row.gotra) carriedGotra = row.gotra;
        rows.push(row);
      }
      return finalizeRows(rows, true);
    }

    // marker सहितको पाठ: पहिलो marker सपत्नी पछि आएमा त्यो एउटै व्यक्तिका धेरै सपत्नी हुन्
    const firstMarker = s.match(/(^|\s)([१-९])[.)]?\s*/u);
    const prefixBeforeFirst = firstMarker ? s.slice(0, firstMarker.index).trim() : "";
    if (firstMarker && prefixBeforeFirst && /(?:सपत्नी|सप्तनी)\s*$/u.test(prefixBeforeFirst)) {
      const row = parsePersonSegment(s, { defaultGotra: opts.defaultGotra || "" });
      return finalizeRows(row ? [row] : [], true);
    }

    const { prefix, items } = splitMarked(s);
    let commonGotra = opts.defaultGotra || "";
    const rows = [];
    let prefixAsPerson = "";

    if (prefix) {
      const g = extractGotra(prefix);
      if (g.found && !g.rest && !/(?:सपत्नी|सप्तनी)/u.test(prefix)) {
        commonGotra = g.gotra;
      } else {
        prefixAsPerson = prefix;
      }
    }

    if (prefixAsPerson) {
      const row = parsePersonSegment(prefixAsPerson, { defaultGotra: commonGotra });
      if (row) rows.push(row);
    }
    for (const item of items) {
      const row = parsePersonSegment(item.text, { defaultGotra: commonGotra });
      if (row) rows.push(row);
    }
    return finalizeRows(rows, true);
  }

  function parseFields(values, opts) {
    const rows = [];
    for (const raw of values) {
      const s = cleanText(raw);
      if (!s) continue;
      const parsed = parseRelativeList(s, opts);
      for (const row of parsed) rows.push(row);
    }
    return rows;
  }

  function deriveAddress(entry) {
    const e = entry || {};
    const explicit = cleanText(e["ठेगाना"] || e["ठेगाना "] || e["address"] || "");
    if (explicit) return explicit;
    return "";
  }

  // सम्पादन फारम तथा श्राद्धमा लिने नामको सूचीको लागि नाताको केन्द्रीय सूची
  // (यही क्रम नै फारम र श्राद्ध-नाम सूचीको इन्ट्रि क्रम हो)
  const RELATION_GROUPS = [
    {
      id: "pitriLine",
      title: "पिता–पितामह वंश",
      fields: [
        { key: "पिता", label: "पिता", kind: "simple", relation: "पिता" },
        { key: "माता", label: "माता", kind: "simple", relation: "माता" },
        { key: "प्रपिता", label: "पितामह", kind: "simple", relation: "पितामह" },
        { key: "प्रमाता", label: "पितामही", kind: "simple", relation: "पितामही" },
        { key: "बृ प्रपिता", label: "प्रपितामह", kind: "simple", relation: "प्रपितामह" },
        { key: "बृ प्रमाता", label: "प्रपितामही", kind: "simple", relation: "प्रपितामही" }
      ]
    },
    {
      id: "matriLine",
      title: "मातामह वंश",
      fields: [
        { key: "मातामह", label: "मातामह", kind: "simple", relation: "मातामह" },
        { key: "मातामही", label: "मातामही", kind: "simple", relation: "मातामही" },
        { key: "प्र मातामह", label: "प्रमातामह", kind: "simple", relation: "प्रमातामह" },
        { key: "प्र मातामही", label: "प्रमातामही", kind: "simple", relation: "प्रमातामही" },
        { key: "बृप्रमातामह", label: "वृद्ध प्रमातामह", kind: "simple", relation: "वृद्ध प्रमातामह" },
        { key: "बृप्रमातामही", label: "वृद्ध प्रमातामही", kind: "simple", relation: "वृद्ध प्रमातामही" }
      ]
    },
    {
      id: "fatherSiblings",
      title: "पितृव्य तथा भ्रातृ-भगिनी",
      fields: [
        { key: "ज्येष्ठ पिता", label: "ज्येष्ठ पितृव्य", kind: "relative", relation: "ज्येष्ठ पितृव्य", spouseRelation: "ज्येष्ठ पितृव्यपत्नी" },
        { key: "मध्यम पिता", label: "मध्यम पितृव्य", kind: "relative", relation: "मध्यम पितृव्य", spouseRelation: "मध्यम पितृव्यपत्नी" },
        { key: "कनिष्ठ पिता", label: "कनिष्ठ पितृव्य", kind: "relative", relation: "कनिष्ठ पितृव्य", spouseRelation: "कनिष्ठ पितृव्यपत्नी" },
        { key: "भ्रात १", label: "भ्राता १", kind: "relative", relation: "भ्राता १", spouseRelation: "भ्रातृपत्नी १" },
        { key: "भ्रात २", label: "भ्राता २", kind: "relative", relation: "भ्राता २", spouseRelation: "भ्रातृपत्नी २" },
        { key: "भगिनी", label: "भगिनी १", kind: "relative", relation: "भगिनी १", spouseRelation: "भगिनीपति १" },
        { key: "भगीनी", label: "भगिनी २", kind: "relative", relation: "भगिनी २", spouseRelation: "भगिनीपति २" }
      ]
    },
    {
      id: "maternalAndAunts",
      title: "मातुल, पितृश्वसा तथा मातृश्वसा",
      fields: [
        { key: "मातुल", label: "मातुल", kind: "relative", relation: "मातुल", spouseRelation: "मातुलानी" },
        { key: "पितृश्वसा", label: "पितृश्वसा", kind: "relative", relation: "पितृश्वसा", spouseRelation: "पितृश्वसापति" },
        { key: "मातृश्वसा", label: "मातृश्वसा", kind: "relative", relation: "मातृश्वसा", spouseRelation: "मातृश्वसापति" }
      ]
    },
    {
      id: "inLawsAndGuru",
      title: "श्वशुर–श्वश्रू तथा गुरु",
      fields: [
        { key: "जायापिता", label: "श्वशुर–श्वश्रू", kind: "relative", relation: "श्वशुर", spouseRelation: "श्वश्रू" },
        { key: "गायत्री गुरु", label: "गुरु", kind: "relative", relation: "गुरु", spouseRelation: "गुरुपत्नी" }
      ]
    }
  ];

  const RELATION_FIELDS = RELATION_GROUPS.reduce((all, group) => {
    group.fields.forEach(field => all.push(Object.assign({ group: group.id }, field)));
    return all;
  }, []);

  // महिलाले गर्ने श्राद्धमा प्रयोग हुने श्वसुर-वंशका नाता (सपत्नी सहित)
  const SWASUR_RELATION_OPTIONS = ["स्वसुर", "प्रश्वसुर", "बृद्ध प्रश्वसुर"];
  const SWASUR_ALIASES = {
    "स्वसुर": "स्वसुर",
    "ससुर": "स्वसुर",
    "श्वसुर": "स्वसुर",
    "प्रश्वसुर": "प्रश्वसुर",
    "प्र स्वसुर": "प्रश्वसुर",
    "प्रस्वसुर": "प्रश्वसुर",
    "प्र ससुर": "प्रश्वसुर",
    "प्रससुर": "प्रश्वसुर",
    "बृद्ध प्रश्वसुर": "बृद्ध प्रश्वसुर",
    "बृद्ध स्वसुर": "बृद्ध प्रश्वसुर",
    "बृद्ध ससुर": "बृद्ध प्रश्वसुर",
    "बृ प्रस्वसुर": "बृद्ध प्रश्वसुर",
    "बृप्रस्वसुर": "बृद्ध प्रश्वसुर",
    "बृ प्रससुर": "बृद्ध प्रश्वसुर",
    "बृप्रससुर": "बृद्ध प्रश्वसुर"
  };
  const HUSBAND_RELATION = "पति";

  function swasurCanonicalRelation(raw) {
    return SWASUR_ALIASES[cleanText(raw)] || "";
  }

  function relationNeedsSpouse(raw) {
    return !!swasurCanonicalRelation(raw);
  }

  function isHusbandRelation(raw) {
    return cleanText(raw) === HUSBAND_RELATION;
  }

  // अन्य समूहबाट छानिएका पति/श्वसुर-वंशका पङ्क्तिहरू भ्यु र श्राद्ध-सूचीमा पिताभन्दा माथि देखाउन क्रम
  function specialOtherRelationRank(raw) {
    if (isHusbandRelation(raw)) return 0;
    const canon = swasurCanonicalRelation(raw);
    if (!canon) return -1;
    const idx = SWASUR_RELATION_OPTIONS.indexOf(canon);
    return idx >= 0 ? idx + 1 : -1;
  }

  // सम्पादन फारमको नाता ड्रपडाउन — सबै नाता संस्कृत रूपमा, इन्ट्रि क्रमै
  const RELATION_OPTIONS = [
    "पिता", "माता", "विमाता", "पितामह", "पितामही", "प्रपितामह", "प्रपितामही",
    "मातामह", "मातामही", "प्रमातामह", "प्रमातामही", "वृद्ध प्रमातामह", "वृद्ध प्रमातामही",
    "ज्येष्ठ पितृव्य", "ज्येष्ठ पितृव्यपत्नी",
    "मध्यम पितृव्य", "मध्यम पितृव्यपत्नी",
    "कनिष्ठ पितृव्य", "कनिष्ठ पितृव्यपत्नी",
    "पितृश्वसा", "पितृश्वसापति",
    "मातृश्वसा", "मातृश्वसापति",
    "भ्राता १", "भ्रातृपत्नी १", "भ्राता २", "भ्रातृपत्नी २",
    "भगिनी १", "भगिनीपति १", "भगिनी २", "भगिनीपति २",
    "मातुल", "मातुलानी",
    "पुत्र", "पुत्रवधू", "पुत्री", "जामाता",
    "श्वशुर", "श्वश्रू", "प्रश्वसुर", "प्रश्वश्रू", "वृद्ध प्रश्वसुर", "वृद्ध प्रश्वश्रू",
    "पतिमातामह", "पतिमातामही", "पतिप्रमातामह", "पतिप्रमातामही", "पतिवृद्धप्रमातामह", "पतिवृद्धप्रमातामही",
    "ज्येष्ठ पतिपितृव्य", "ज्येष्ठ पतिपितृव्यपत्नी",
    "मध्यम पतिपितृव्य", "मध्यम पतिपितृव्यपत्नी",
    "कनिष्ठ पतिपितृव्य", "कनिष्ठ पतिपितृव्यपत्नी",
    "पतिपितृश्वसा", "पतिमातृश्वसा", "ज्येष्ठ पतिभ्राता", "पतिभ्राता", "पतिभ्रातृपत्नी", "देवर",
    "ज्येष्ठ पतिभगिनी", "पतिभगिनी", "ननान्दा",
    "पतिमातुल", "पतिमातुलानी",
    "स्वसुर", "बृद्ध प्रश्वसुर", "गुरु", "गुरुपत्नी",
    "ज्येष्ठ भ्राता", "ज्येष्ठ भ्रातृपत्नी", "ज्येष्ठ भगिनी", "ज्येष्ठ भगिनीपति",
    "पत्नी", "पति", "भ्राता", "भगिनी", "सपत्नी",
    "भागिनेय", "भागिनेयी", "पौत्र", "पौत्री", "दौहित्र", "दौहित्री", "भ्रातृपुत्र", "भ्रातृपुत्री",
    "अन्य"
  ];

  const SPECIAL_RELATION_OPTIONS = RELATION_OPTIONS.slice();

  // पुरानो/नेपाली महिला श्राद्धका ससुर-सासू र पति पाठ चिन्ने सहायक
  const LEGACY_INLAW_PREFIX_RULES = [
    [/^(?:बृद्ध\s*प्रश्वसुर|वृद्ध\s*प्रश्वसुर|बृ\s*प्र\s*स्वसुर|बृप्रस्वसुर|बृ\s*प्र\s*ससुर|बृप्रससुर)\s+(.+)$/u, "वृद्ध प्रश्वसुर"],
    [/^(?:बृद्ध\s*प्रश्वश्रू|वृद्ध\s*प्रश्वश्रू|बृ\s*प्र\s*सासु|बृप्रसासु|बृ\s*प्र\s*सासू)\s+(.+)$/u, "वृद्ध प्रश्वश्रू"],
    [/^(?:प्रश्वसुर|प्र\s*स्वसुर|प्रस्वसुर|प्र\s*ससुर|प्रससुर)\s+(.+)$/u, "प्रश्वसुर"],
    [/^(?:प्रश्वश्रू|प्र\s*सासु|प्रसासु|प्र\s*सासू)\s+(.+)$/u, "प्रश्वश्रू"],
    [/^(?:श्वसुर|स्वसुर|ससुर)\s+(.+)$/u, "श्वसुर"],
    [/^(?:श्वश्रू|सासु|सासू)\s+(.+)$/u, "श्वश्रू"]
  ];

  function parseLegacyInLawText(raw) {
    const s = cleanText(raw);
    if (!s) return null;
    for (const [re, relation] of LEGACY_INLAW_PREFIX_RULES) {
      const m = s.match(re);
      if (m) {
        const name = normalizeName(m[1] || "");
        if (name) return { relation, name };
      }
    }
    return null;
  }

  function extractHusbandFromOtherText(raw) {
    const s = cleanText(raw);
    if (!s) return "";
    const parts = s.split(/[,\u060C;।]/u);
    for (const part of parts) {
      const chunk = cleanText(part);
      const m = chunk.match(/^(?:पति|श्रीमान्|श्रीमान)\s+(.+)$/u);
      if (m) {
        const nm = normalizeName(m[1] || "");
        if (nm) return nm;
      }
    }
    return "";
  }

  function extractHusbandFromTithiText(raw) {
    const s = cleanText(raw);
    if (!s) return "";
    const m = s.match(/(?:^|\s)पति(?:को)?\s*तिथि.*?नाम\s+(.+)$/u);
    return m ? normalizeName(m[1] || "") : "";
  }

  const PATI_VANSH_GROUP_DEF = {
    id: "patiVansh",
    title: "पति तथा पतिको पितृ वंश (तीन पुस्ता)",
    defaultGotraKey: "गोत्र१",
    rows: [
      { left: "पति", right: "" },
      { left: "श्वसुर", right: "श्वश्रू", repeatable: true, plus: true },
      { left: "प्रश्वसुर", right: "प्रश्वश्रू" },
      { left: "वृद्ध प्रश्वसुर", right: "वृद्ध प्रश्वश्रू" }
    ]
  };

  function hasHusbandOrSwasurInGroup(g) {
    if (!g || !Array.isArray(g.rows)) return false;
    return g.rows.some(r => {
      if (!r) return false;
      const hasName = (r.left && cleanText(r.left.name)) || (r.right && cleanText(r.right.name));
      if (!hasName) return false;
      const rel = cleanText(r.left && r.left.relation);
      return isHusbandRelation(rel) || !!swasurCanonicalRelation(rel) ||
        rel === "प्रश्वसुर" || rel === "वृद्ध प्रश्वसुर";
    });
  }

  function inferEntryGender(entry) {
    const e = entry || {};
    const g = cleanText(e["लिङ्ग"] || "");
    if (g === "महिला") return "महिला";
    const stored = Array.isArray(e["पारिवारिक समूह"]) ? e["पारिवारिक समूह"] : [];
    const femaleOnlyIds = new Set([
      "patiVansh", "patiMatri", "patiFatherBrothers", "patiPaternalAunts",
      "patiMaternalAunts", "patiBrothers", "patiSisters", "patiMaternalUncles",
      "husband", "swasur"
    ]);
    for (const x of stored) {
      if (!x) continue;
      if (femaleOnlyIds.has(x.id) && Array.isArray(x.rows) &&
        x.rows.some(r => (r && cleanText(r.left && r.left.name)) || (r && cleanText(r.right && r.right.name)))) {
        return "महिला";
      }
      if (x.id === "other" && hasHusbandOrSwasurInGroup(x)) return "महिला";
      if (x.id === "pitri" && Array.isArray(x.rows) && x.rows.some(r =>
        r && ((r.left && parseLegacyInLawText(r.left.name)) || (r.right && parseLegacyInLawText(r.right.name)))
      )) {
        return "महिला";
      }
    }
    if (cleanText(e["पति"] || "")) return "महिला";
    if (Array.isArray(e["नाता सूची"]) && e["नाता सूची"].some(r => {
      const rel = cleanText(r && (r.relation || r.label || ""));
      return isHusbandRelation(rel) || !!swasurCanonicalRelation(rel) || /^पति/u.test(rel);
    })) {
      return "महिला";
    }
    if (/श्रीमतिले\s*गर्ने|श्रीमतीले\s*गर्ने/u.test(cleanText(e["नाम"] || ""))) return "महिला";
    if (/(?:^|\s)पति(?:को)?\s*तिथि/u.test(cleanText(e["पिता तिथि"] || ""))) return "महिला";
    if (parseLegacyInLawText(e["पिता"] || "") || parseLegacyInLawText(e["प्रपिता"] || "") || parseLegacyInLawText(e["बृ प्रपिता"] || "")) {
      return "महिला";
    }
    if (!g && extractHusbandFromOtherText(e["अन्य"] || "")) return "महिला";
    return g === "पुरुष" ? "पुरुष" : "पुरुष";
  }

  // ================== नयाँ समूहबद्ध पारिवारिक फारम / भ्यु ==================
  // पुरुषले गर्ने श्राद्धको समूह र क्रम
  const FAMILY_GROUP_DEFS = [
    {
      id: "pitri",
      title: "पितृ वंश (तीन पुस्ता)",
      defaultGotraKey: "गोत्र१",
      rows: [
        { left: "पिता", right: "माता", repeatable: true, plus: true },
        { left: "पितामह", right: "पितामही" },
        { left: "प्रपितामह", right: "प्रपितामही" }
      ]
    },
    {
      id: "matri",
      title: "मातृ वंश (तीन पुस्ता)",
      defaultGotraKey: "गोत्र२",
      rows: [
        { left: "मातामह", right: "मातामही" },
        { left: "प्रमातामह", right: "प्रमातामही" },
        { left: "वृद्ध प्रमातामह", right: "वृद्ध प्रमातामही" }
      ]
    },
    {
      id: "fatherBrothers",
      title: "पितृव्य (बाबुको दाजुभाइ)",
      defaultGotraKey: "गोत्र१",
      rows: [
        { left: "ज्येष्ठ पितृव्य", right: "सपत्नी", repeatable: true },
        { left: "मध्यम पितृव्य", right: "सपत्नी", repeatable: true, plus: true },
        { left: "कनिष्ठ पितृव्य", right: "सपत्नी", repeatable: true }
      ]
    },
    {
      id: "paternalAunts",
      title: "पितृश्वसा (बाबुको दिदीबहिनी)",
      defaultGotraKey: "गोत्र१",
      rows: [
        { left: "पितृश्वसा", right: "", repeatable: true, plus: true }
      ]
    },
    {
      id: "maternalAunts",
      title: "मातृश्वसा (आमाको दिदीबहिनी)",
      defaultGotraKey: "गोत्र२",
      rows: [
        { left: "मातृश्वसा", right: "", repeatable: true, plus: true }
      ]
    },
    {
      id: "brothers",
      title: "भ्राता (आफ्नो दाजुभाइ)",
      defaultGotraKey: "गोत्र१",
      rows: [
        { left: "भ्राता", right: "सपत्नी", repeatable: true, plus: true }
      ]
    },
    {
      id: "sisters",
      title: "भगिनी (आफ्नो दिदीबहिनी)",
      defaultGotraKey: "गोत्र१",
      rows: [
        { left: "भगिनी", right: "", repeatable: true, plus: true }
      ]
    },
    {
      id: "maternalUncles",
      title: "मातुल (मामा)",
      defaultGotraKey: "गोत्र२",
      rows: [
        { left: "मातुल", right: "सपत्नी", repeatable: true, plus: true }
      ]
    },
    {
      id: "sons",
      title: "पुत्र (छोरा)",
      defaultGotraKey: "गोत्र१",
      rows: [
        { left: "पुत्र", right: "सपत्नी", repeatable: true, plus: true }
      ]
    },
    {
      id: "daughters",
      title: "पुत्री (छोरी)",
      defaultGotraKey: "गोत्र१",
      rows: [
        { left: "पुत्री", right: "", repeatable: true, plus: true }
      ]
    },
    {
      id: "inLaws",
      title: "श्वशुर-श्वश्रू (श्रीमतीको बाबु)",
      defaultGotraKey: "",
      rows: [
        { left: "श्वशुर", right: "सपत्नी", repeatable: true }
      ]
    },
    {
      id: "guru",
      title: "गुरु",
      defaultGotraKey: "",
      rows: [
        { left: "गुरु", right: "सपत्नी", repeatable: true }
      ]
    },
    {
      id: "other",
      title: "अन्य",
      defaultGotraKey: "",
      rows: [
        { left: "अन्य", right: "", repeatable: true, plus: true }
      ]
    }
  ];

  // महिलाले गर्ने श्राद्धका अतिरिक्त समूहहरू (पति र पतिको पक्ष)
  const FEMALE_EXTRA_GROUP_DEFS = [
    PATI_VANSH_GROUP_DEF,
    {
      id: "patiMatri",
      title: "पतिको मातृ वंश (तीन पुस्ता)",
      defaultGotraKey: "",
      rows: [
        { left: "पतिमातामह", right: "पतिमातामही" },
        { left: "पतिप्रमातामह", right: "पतिप्रमातामही" },
        { left: "पतिवृद्धप्रमातामह", right: "पतिवृद्धप्रमातामही" }
      ]
    },
    {
      id: "patiFatherBrothers",
      title: "पतिको पितृव्य (बाबुको दाजुभाइ)",
      defaultGotraKey: "गोत्र१",
      rows: [
        { left: "ज्येष्ठ पतिपितृव्य", right: "सपत्नी", repeatable: true },
        { left: "मध्यम पतिपितृव्य", right: "सपत्नी", repeatable: true, plus: true },
        { left: "कनिष्ठ पतिपितृव्य", right: "सपत्नी", repeatable: true }
      ]
    },
    {
      id: "patiPaternalAunts",
      title: "पतिको पितृश्वसा (फुपू सासू)",
      defaultGotraKey: "गोत्र१",
      rows: [
        { left: "पतिपितृश्वसा", right: "", repeatable: true, plus: true }
      ]
    },
    {
      id: "patiMaternalAunts",
      title: "पतिको मातृश्वसा",
      defaultGotraKey: "",
      rows: [
        { left: "पतिमातृश्वसा", right: "", repeatable: true, plus: true }
      ]
    },
    {
      id: "patiBrothers",
      title: "पतिको भ्राता (जेठाजु / देवर)",
      defaultGotraKey: "गोत्र१",
      rows: [
        { left: "पतिभ्राता", right: "सपत्नी", repeatable: true, plus: true }
      ]
    },
    {
      id: "patiSisters",
      title: "पतिको भगिनी (आमाजु / नन्द)",
      defaultGotraKey: "गोत्र१",
      rows: [
        { left: "पतिभगिनी", right: "", repeatable: true, plus: true }
      ]
    },
    {
      id: "patiMaternalUncles",
      title: "पतिको मातुल (मामा ससुरा)",
      defaultGotraKey: "",
      rows: [
        { left: "पतिमातुल", right: "सपत्नी", repeatable: true, plus: true }
      ]
    }
  ];

  const FEMALE_GROUP_ORDER = [
    "patiVansh", "patiMatri", "patiFatherBrothers", "patiPaternalAunts",
    "patiMaternalAunts", "patiBrothers", "patiSisters", "patiMaternalUncles",
    "pitri", "matri", "fatherBrothers", "paternalAunts", "maternalAunts",
    "maternalUncles", "brothers", "sisters",
    "sons", "daughters", "guru", "other"
  ];
  const FEMALE_TITLE_OVERRIDES = {
    pitri: "आफ्नो पितृ वंश (माइती तीन पुस्ता)",
    matri: "आफ्नो मातृ वंश (मावली तीन पुस्ता)",
    fatherBrothers: "आफ्नो पितृव्य (बाबुको दाजुभाइ)",
    brothers: "आफ्नो भ्राता (माइतीको दाजुभाइ)",
    sisters: "आफ्नो भगिनी (माइतीको दिदीबहिनी)",
    paternalAunts: "आफ्नो पितृश्वसा (फुपू)",
    maternalAunts: "आफ्नो मातृश्वसा (सानीआमा)",
    maternalUncles: "आफ्नो मातुल (मामा)"
  };
  const FEMALE_NO_DEFAULT_GOTRA = new Set(["pitri", "fatherBrothers", "brothers", "sisters", "paternalAunts"]);

  const ALL_GROUP_DEFS = [...FAMILY_GROUP_DEFS, ...FEMALE_EXTRA_GROUP_DEFS];
  const GROUP_DEF_MAP = new Map(ALL_GROUP_DEFS.map(d => [d.id, d]));

  function getGroupDefsForGender(gender) {
    if (gender !== "महिला") return FAMILY_GROUP_DEFS;
    return FEMALE_GROUP_ORDER.map(id => {
      const base = GROUP_DEF_MAP.get(id);
      if (!base) return null;
      const title = FEMALE_TITLE_OVERRIDES[id] || base.title;
      const defaultGotraKey = FEMALE_NO_DEFAULT_GOTRA.has(id) ? "" : base.defaultGotraKey;
      return (title !== base.title || defaultGotraKey !== base.defaultGotraKey)
        ? { ...base, title, defaultGotraKey }
        : base;
    }).filter(Boolean);
  }

  const FAMILY_PRIMARY_OPTIONS = [
    "पिता", "माता", "विमाता", "पितामह", "पितामही", "प्रपितामह", "प्रपितामही",
    "मातामह", "मातामही", "प्रमातामह", "प्रमातामही", "वृद्ध प्रमातामह", "वृद्ध प्रमातामही",
    "ज्येष्ठ पितृव्य", "मध्यम पितृव्य", "कनिष्ठ पितृव्य",
    "पितृश्वसा", "मातृश्वसा", "भ्राता", "भगिनी", "मातुल",
    "पुत्र", "पुत्री", "श्वशुर", "गुरु",
    "पति", "श्वश्रू", "प्रश्वसुर", "प्रश्वश्रू", "वृद्ध प्रश्वसुर", "वृद्ध प्रश्वश्रू",
    "पतिमातामह", "पतिमातामही", "पतिप्रमातामह", "पतिप्रमातामही", "पतिवृद्धप्रमातामह", "पतिवृद्धप्रमातामही",
    "ज्येष्ठ पतिपितृव्य", "मध्यम पतिपितृव्य", "कनिष्ठ पतिपितृव्य",
    "पतिपितृश्वसा", "पतिमातृश्वसा", "ज्येष्ठ पतिभ्राता", "पतिभ्राता", "देवर",
    "ज्येष्ठ पतिभगिनी", "पतिभगिनी", "ननान्दा", "पतिमातुल"
  ];
  const FAMILY_RELATION_OPTIONS = FAMILY_PRIMARY_OPTIONS
    .concat(RELATION_OPTIONS)
    .filter((v, i, arr) => v && arr.indexOf(v) === i);
  const SPOUSE_RELATION_OPTIONS = [
    "सपत्नी", "पत्नी", "पति", "माता", "विमाता",
    "पितामही", "प्रपितामही", "मातामही", "प्रमातामही", "वृद्ध प्रमातामही",
    "पुत्रवधू", "श्वश्रू", "प्रश्वश्रू", "वृद्ध प्रश्वश्रू",
    "पतिमातामही", "पतिप्रमातामही", "पतिवृद्धप्रमातामही", "गुरुपत्नी"
  ];

  function familyDefById(id, gender) {
    if (gender === "महिला") {
      const list = getGroupDefsForGender("महिला");
      const found = list.find(d => d.id === id);
      if (found) return found;
    }
    return GROUP_DEF_MAP.get(id) || null;
  }

  function defaultGroupGotra(def, entry) {
    const key = def && def.defaultGotraKey;
    if (!key) return "";
    return formatGotra((entry || {})[key] || "");
  }

  function normalizeNameList(raw) {
    return parseNameSequence(raw, { sep: ", " });
  }

  function makeDefaultFamilyRow(defRow, slot) {
    return {
      slot,
      added: false,
      left: { relation: defRow.left, name: "" },
      right: defRow.right != null ? { relation: defRow.right, name: "" } : null
    };
  }

  function normalizeStoredFamilyRow(raw, def, idx) {
    const src = raw && typeof raw === "object" ? raw : {};
    let slot = Number.isInteger(src.slot) && def.rows[src.slot] ? src.slot : -1;
    if (slot < 0) slot = idx >= 0 && idx < def.rows.length ? idx : 0;
    const defRow = def.rows[slot] || def.rows[0];
    const leftSrc = src.left && typeof src.left === "object" ? src.left : {};
    const rightSrc = src.right && typeof src.right === "object" ? src.right : null;
    const hasStoredLeftRel = Object.prototype.hasOwnProperty.call(leftSrc, "relation");
    const rawLeftRel = hasStoredLeftRel ? cleanText(leftSrc.relation || "") : (defRow.left || "");
    // पुराना/नेपाली नाता नाम, पितामह-प्रपितामह रूपान्तरण र "अन्य" समूहका alias लाई canonical संस्कृत नातामा ल्याउने
    let leftRel = !rawLeftRel ? "" : (def.id === "other"
      ? (swasurCanonicalRelation(rawLeftRel) || canonicalRelationLabel(rawLeftRel))
      : canonicalRelationLabel(rawLeftRel));
    if (def.id === "pitri" && !src.added && (slot === 1 || slot === 2)) {
      if (!leftRel || leftRel === "प्रपिता" || leftRel === "बृद्ध प्रपिता" || leftRel === "बृ प्रपिता") {
        leftRel = defRow.left;
      }
    }
    if (def.id === "matri" && !src.added && slot === 2) {
      if (!leftRel || leftRel === "बृद्ध मातामह" || leftRel === "बृप्रमातामह") leftRel = defRow.left;
    }
    const leftName = normalizeNameList(leftSrc.name || "");
    const hasStoredRight = !!rightSrc && (!!cleanText(rightSrc.relation || "") || !!cleanText(rightSrc.name || ""));
    const needsRight = defRow.right != null || hasStoredRight || (def.id === "other" && relationNeedsSpouse(leftRel));
    let right = null;
    if (needsRight) {
      const hasStoredRightRel = !!(rightSrc && Object.prototype.hasOwnProperty.call(rightSrc, "relation"));
      const fallbackRel = defRow.right != null ? defRow.right : "";
      const rawRightRel = hasStoredRightRel ? cleanText(rightSrc.relation || "") : fallbackRel;
      let rightRel = rawRightRel ? canonicalRelationLabel(rawRightRel) : "";
      const rightName = normalizeNameList((rightSrc && rightSrc.name) || "");
      if (def.id === "pitri" && !src.added && (slot === 1 || slot === 2)) {
        if (!rightRel || rightRel === "प्रमाता" || rightRel === "बृद्ध प्रमाता" || rightRel === "बृ प्रमाता") {
          rightRel = defRow.right;
        }
      }
      if (def.id === "matri" && !src.added && slot === 2) {
        if (!rightRel || rightRel === "बृद्ध मातामही" || rightRel === "बृप्रमातामही") rightRel = defRow.right;
      }
      // पति/भगिनी/पितृश्वसा/मातृश्वसा/पुत्री/अन्य जस्ता डिफल्ट खाली नातामा नाम खाली र 'सपत्नी' भए खाली नै राख्ने
      if (defRow.right === "" && !rightName && rightRel === "सपत्नी") {
        rightRel = "";
      }
      right = { relation: rightRel, name: rightName };
    }
    return {
      slot,
      added: !!src.added,
      left: { relation: leftRel, name: leftName },
      right
    };
  }

  function fillPatiVanshSlot(patiGroup, slot, leftName, rightName, leftRelOverride, rightRelOverride) {
    if (!patiGroup) return;
    const defRows = PATI_VANSH_GROUP_DEF.rows;
    const defRow = defRows[slot] || defRows[0];
    let target = patiGroup.rows.find(r => r.slot === slot && !(r.left && r.left.name) && !(r.right && r.right.name));
    if (!target) {
      const existingSame = patiGroup.rows.find(r => r.slot === slot);
      if (existingSame) {
        if (leftName && existingSame.left && !existingSame.left.name) {
          existingSame.left.name = leftName;
          if (leftRelOverride) existingSame.left.relation = leftRelOverride;
          leftName = "";
        }
        if (rightName) {
          if (!existingSame.right) {
            existingSame.right = { relation: rightRelOverride || defRow.right || "", name: rightName };
            rightName = "";
          } else if (!existingSame.right.name) {
            existingSame.right.name = rightName;
            if (rightRelOverride) existingSame.right.relation = rightRelOverride;
            rightName = "";
          }
        }
        if (!leftName && !rightName) return;
      }
      target = {
        slot,
        added: true,
        left: { relation: leftRelOverride || defRow.left, name: leftName || "" },
        right: (defRow.right != null || rightName)
          ? { relation: rightRelOverride || defRow.right || "", name: rightName || "" }
          : null
      };
      insertFamilyRowAfterSlot(patiGroup, slot, target);
      return;
    }
    if (leftName) target.left.name = leftName;
    if (leftRelOverride) target.left.relation = leftRelOverride;
    if (rightName) {
      if (!target.right) target.right = { relation: rightRelOverride || defRow.right || "", name: "" };
      target.right.name = rightName;
      if (rightRelOverride) target.right.relation = rightRelOverride;
    }
  }

  function loadStoredFamilyGroups(entry) {
    const e = entry || {};
    const stored = Array.isArray(e["पारिवारिक समूह"]) ? e["पारिवारिक समूह"] : [];
    const byId = new Map();
    for (const g of stored) {
      if (g && typeof g === "object" && g.id) byId.set(g.id, g);
    }
    const gender = inferEntryGender(e);
    const defs = getGroupDefsForGender(gender);
    const groups = defs.map(def => {
      const sg = byId.get(def.id);
      const defaults = def.rows.map((r, i) => makeDefaultFamilyRow(r, i));
      const group = {
        id: def.id,
        title: def.title,
        gotra: sg && sg.gotra != null ? cleanText(sg.gotra) : defaultGroupGotra(def, e),
        rows: defaults
      };
      if (sg && Array.isArray(sg.rows) && sg.rows.length) {
        const rows = sg.rows.map((sr, idx) => normalizeStoredFamilyRow(sr, def, idx));
        // पुरानो/अपूर्ण डेटामा पनि तोकिएका आधारभूत पङ्क्तिहरू सधैं उपलब्ध हुनुपर्छ
        def.rows.forEach((_, slot) => {
          if (!rows.some(r => r.slot === slot)) {
            let insertAt = rows.findIndex(r => typeof r.slot === "number" && r.slot > slot);
            if (insertAt < 0) {
              for (let k = rows.length - 1; k >= 0; k--) {
                if (typeof rows[k].slot === "number" && rows[k].slot < slot) { insertAt = k + 1; break; }
              }
            }
            if (insertAt < 0) insertAt = rows.length;
            rows.splice(insertAt, 0, defaults[slot]);
          }
        });
        group.rows = rows;
      }
      return group;
    });

    // महिला यजमानको पुरानो डेटामा "other" वा "pitri" वा टिप्पणीमा रहेको पति/श्वसुर पङ्क्ति माथिल्लो patiVansh मा एकरूप गरी सार्ने
    if (gender === "महिला") {
      const patiGroup = groups.find(g => g.id === "patiVansh");
      const otherGroup = groups.find(g => g.id === "other");
      const pitriGroup = groups.find(g => g.id === "pitri");
      let migratedGotra = "";

      if (patiGroup && otherGroup) {
        const keptOtherRows = [];
        for (const r of otherGroup.rows) {
          const leftRel = cleanText(r.left && r.left.relation);
          const leftName = normalizeNameList(r.left && r.left.name);
          const rightName = normalizeNameList(r.right && r.right.name);
          const rightRelRaw = cleanText(r.right && r.right.relation);
          const isHusb = isHusbandRelation(leftRel);
          const swCanon = swasurCanonicalRelation(leftRel);
          if ((isHusb || swCanon) && (leftName || rightName)) {
            const slot = isHusb ? 0 : (SWASUR_RELATION_OPTIONS.indexOf(swCanon) + 1);
            const rightRelMap = { 0: rightRelRaw || "", 1: "श्वश्रू", 2: "प्रश्वश्रू", 3: "वृद्ध प्रश्वश्रू" };
            const rRel = (rightRelRaw && rightRelRaw !== "सपत्नी") ? rightRelRaw : rightRelMap[slot];
            fillPatiVanshSlot(patiGroup, slot, leftName, rightName, PATI_VANSH_GROUP_DEF.rows[slot].left, rRel);
            if (!migratedGotra && otherGroup.gotra) migratedGotra = otherGroup.gotra;
            continue;
          }
          keptOtherRows.push(r);
        }
        otherGroup.rows = keptOtherRows.length ? keptOtherRows : [makeDefaultFamilyRow(GROUP_DEF_MAP.get("other").rows[0], 0)];
        if (migratedGotra && (!byId.has("patiVansh") || !patiGroup.gotra)) patiGroup.gotra = migratedGotra;
      }

      if (patiGroup && pitriGroup) {
        pitriGroup.rows.forEach((r, idx) => {
          if (r.added || idx > 2) return;
          const pLeft = parseLegacyInLawText(r.left && r.left.name);
          const pRight = parseLegacyInLawText(r.right && r.right.name);
          if (pLeft || pRight) {
            fillPatiVanshSlot(patiGroup, idx + 1, pLeft ? pLeft.name : "", pRight ? pRight.name : "");
            if (pLeft) r.left.name = "";
            if (pRight && r.right) r.right.name = "";
            if (!patiGroup.gotra && pitriGroup.gotra) patiGroup.gotra = pitriGroup.gotra;
            if (!pitriGroup.rows.some(familyRowHasData) && pitriGroup.gotra === patiGroup.gotra) {
              pitriGroup.gotra = "";
            }
          }
        });
      }

      if (patiGroup) {
        const patiSlot0 = patiGroup.rows.find(r => r.slot === 0);
        if (patiSlot0 && !patiSlot0.left.name) {
          const husb = cleanText(e["पति"] || "") ||
            extractHusbandFromOtherText(e["अन्य"] || "") ||
            extractHusbandFromTithiText(e["पिता तिथि"] || "");
          if (husb) patiSlot0.left.name = husb;
        }
      }
    }
    return groups;
  }

  function familyRowHasData(row) {
    return !!(row && ((row.left && row.left.name) || (row.right && row.right.name)));
  }

  function familyAppendName(existing, extra) {
    const a = normalizeNameList(existing);
    const b = normalizeNameList(extra);
    if (!b) return a;
    if (!a) return b;
    return a + ", " + b;
  }

  function insertFamilyRowAfterSlot(group, slot, newRow) {
    let insertAt = -1;
    for (let i = group.rows.length - 1; i >= 0; i--) {
      if (group.rows[i].slot === slot) { insertAt = i + 1; break; }
    }
    if (insertAt < 0) insertAt = group.rows.length;
    group.rows.splice(insertAt, 0, newRow);
    return newRow;
  }

  function makeExtraFamilyRow(group, slot, opts) {
    const def = familyDefById(group.id);
    const defRow = def && def.rows[slot] ? def.rows[slot] : { left: opts && opts.leftRel || "अन्य", right: null };
    const row = makeDefaultFamilyRow(defRow, slot);
    row.added = true;
    if (opts) {
      if (opts.leftRel) row.left.relation = opts.leftRel;
      if (opts.leftName) row.left.name = normalizeNameList(opts.leftName);
      if (row.right) {
        if (opts.rightRel) row.right.relation = opts.rightRel;
        if (opts.rightName) row.right.name = normalizeNameList(opts.rightName);
      }
    }
    return row;
  }

  // पुरानो/सामान्य नाता-पङ्क्तिलाई नयाँ समूह संरचनामा मिलाउने नक्सा
  const FAMILY_RELATION_MAP = new Map();
  const FAMILY_SPOUSE_CANONICAL = {
    "ज्येष्ठ पितृव्य": "ज्येष्ठ पितृव्यपत्नी",
    "मध्यम पितृव्य": "मध्यम पितृव्यपत्नी",
    "कनिष्ठ पितृव्य": "कनिष्ठ पितृव्यपत्नी",
    "ज्येष्ठ पतिपितृव्य": "ज्येष्ठ पतिपितृव्यपत्नी",
    "मध्यम पतिपितृव्य": "मध्यम पतिपितृव्यपत्नी",
    "कनिष्ठ पतिपितृव्य": "कनिष्ठ पतिपितृव्यपत्नी",
    "मातुल": "मातुलानी",
    "पतिमातुल": "पतिमातुलानी",
    "भ्राता": "भ्रातृपत्नी",
    "भ्राता १": "भ्रातृपत्नी १",
    "भ्राता २": "भ्रातृपत्नी २",
    "पतिभ्राता": "पतिभ्रातृपत्नी",
    "पुत्र": "पुत्रवधू",
    "श्वशुर": "श्वश्रू",
    "गुरु": "गुरुपत्नी"
  };

  function famRegSlot(rel, groupId, slot, side) {
    FAMILY_RELATION_MAP.set(cleanText(rel), { type: "slot", groupId, slot, side });
  }
  function famRegLeft(rel, groupId, slot, primary) {
    FAMILY_RELATION_MAP.set(cleanText(rel), { type: "left", groupId, slot, primary });
  }
  function famRegSpouse(rel, groupId, slot, primary) {
    FAMILY_RELATION_MAP.set(cleanText(rel), { type: "spouse", groupId, slot, primary });
  }

  // पितृ वंश (तीन पुस्ता: पिता, पितामह, प्रपितामह)
  famRegSlot("पिता", "pitri", 0, "left");
  famRegSlot("माता", "pitri", 0, "right");
  famRegSlot("पितामह", "pitri", 1, "left");
  famRegSlot("पितामही", "pitri", 1, "right");
  famRegSlot("प्रपितामह", "pitri", 2, "left");
  famRegSlot("प्रपितामही", "pitri", 2, "right");
  // मातृ वंश (तीन पुस्ता: मातामह, प्रमातामह, वृद्ध प्रमातामह)
  famRegSlot("मातामह", "matri", 0, "left");
  famRegSlot("मातामही", "matri", 0, "right");
  famRegSlot("प्रमातामह", "matri", 1, "left");
  famRegSlot("प्रमातामही", "matri", 1, "right");
  famRegSlot("वृद्ध प्रमातामह", "matri", 2, "left");
  famRegSlot("वृद्ध प्रमातामही", "matri", 2, "right");
  // पितृव्य (पिताका भ्राता)
  for (const [left, spouse, slot] of [
    ["ज्येष्ठ पितृव्य", "ज्येष्ठ पितृव्यपत्नी", 0],
    ["मध्यम पितृव्य", "मध्यम पितृव्यपत्नी", 1],
    ["कनिष्ठ पितृव्य", "कनिष्ठ पितृव्यपत्नी", 2]
  ]) {
    famRegLeft(left, "fatherBrothers", slot, left);
    famRegSpouse(spouse, "fatherBrothers", slot, left);
  }
  // मातुल
  famRegLeft("मातुल", "maternalUncles", 0, "मातुल");
  famRegSpouse("मातुलानी", "maternalUncles", 0, "मातुल");
  // पितृश्वसा
  famRegLeft("पितृश्वसा", "paternalAunts", 0, "पितृश्वसा");
  // मातृश्वसा
  famRegLeft("मातृश्वसा", "maternalAunts", 0, "मातृश्वसा");
  // भ्राता
  ["भ्राता", "भ्राता १", "भ्राता २"].forEach(r => famRegLeft(r, "brothers", 0, "भ्राता"));
  ["भ्रातृपत्नी", "भ्रातृपत्नी १", "भ्रातृपत्नी २"].forEach(r => famRegSpouse(r, "brothers", 0, "भ्राता"));
  // भगिनी
  ["भगिनी", "भगिनी १", "भगिनी २"].forEach(r => famRegLeft(r, "sisters", 0, "भगिनी"));
  // पुत्र / पुत्री
  famRegLeft("पुत्र", "sons", 0, "पुत्र");
  famRegSpouse("पुत्रवधू", "sons", 0, "पुत्र");
  famRegLeft("पुत्री", "daughters", 0, "पुत्री");
  // पति पक्षका नाताहरू
  famRegSlot("पति", "patiVansh", 0, "left");
  famRegSlot("श्वसुर", "patiVansh", 1, "left");
  famRegSlot("प्रश्वसुर", "patiVansh", 2, "left");
  famRegSlot("प्रश्वश्रू", "patiVansh", 2, "right");
  famRegSlot("वृद्ध प्रश्वसुर", "patiVansh", 3, "left");
  famRegSlot("वृद्ध प्रश्वश्रू", "patiVansh", 3, "right");
  famRegSlot("पतिमातामह", "patiMatri", 0, "left");
  famRegSlot("पतिमातामही", "patiMatri", 0, "right");
  famRegSlot("पतिप्रमातामह", "patiMatri", 1, "left");
  famRegSlot("पतिप्रमातामही", "patiMatri", 1, "right");
  famRegSlot("पतिवृद्धप्रमातामह", "patiMatri", 2, "left");
  famRegSlot("पतिवृद्धप्रमातामही", "patiMatri", 2, "right");
  for (const [left, spouse, slot] of [
    ["ज्येष्ठ पतिपितृव्य", "ज्येष्ठ पतिपितृव्यपत्नी", 0],
    ["मध्यम पतिपितृव्य", "मध्यम पतिपितृव्यपत्नी", 1],
    ["कनिष्ठ पतिपितृव्य", "कनिष्ठ पतिपितृव्यपत्नी", 2]
  ]) {
    famRegLeft(left, "patiFatherBrothers", slot, left);
    famRegSpouse(spouse, "patiFatherBrothers", slot, left);
  }
  famRegLeft("पतिपितृश्वसा", "patiPaternalAunts", 0, "पतिपितृश्वसा");
  famRegLeft("पतिमातृश्वसा", "patiMaternalAunts", 0, "पतिमातृश्वसा");
  ["पतिभ्राता", "ज्येष्ठ पतिभ्राता", "देवर"].forEach(r => famRegLeft(r, "patiBrothers", 0, r));
  famRegSpouse("पतिभ्रातृपत्नी", "patiBrothers", 0, "पतिभ्राता");
  ["पतिभगिनी", "ज्येष्ठ पतिभगिनी", "ननान्दा"].forEach(r => famRegLeft(r, "patiSisters", 0, r));
  famRegLeft("पतिमातुल", "patiMaternalUncles", 0, "पतिमातुल");
  famRegSpouse("पतिमातुलानी", "patiMaternalUncles", 0, "पतिमातुल");

  // श्वशुर–श्वश्रू (पुरुष यजमानका लागि ससुराली; महिलामा applyRelationRowsToFamilyGroups ले patiVansh मा लैजान्छ)
  famRegLeft("श्वशुर", "inLaws", 0, "श्वशुर");
  famRegSpouse("श्वश्रू", "inLaws", 0, "श्वशुर");
  // गुरु
  famRegLeft("गुरु", "guru", 0, "गुरु");
  famRegSpouse("गुरुपत्नी", "guru", 0, "गुरु");

  function resolveFemaleSwasurTarget(rel, gender) {
    if (gender !== "महिला") return null;
    if (rel === "श्वशुर" || rel === "श्वसुर" || rel === "स्वसुर") {
      return { type: "slot", groupId: "patiVansh", slot: 1, side: "left" };
    }
    if (rel === "श्वश्रू") {
      return { type: "slot", groupId: "patiVansh", slot: 1, side: "right" };
    }
    return null;
  }

  function applyRelationRowsToFamilyGroups(groups, relRows, gender) {
    const groupOf = id => groups.find(g => g.id === id) || null;
    const lastByPrimary = new Map();

    for (const rr of (relRows || [])) {
      if (!rr) continue;
      const rawRel = cleanText(rr.relation || "");
      const rel = canonicalRelationLabel(rawRel);
      const name = normalizeNameList(rr.name || "");
      if (!name) continue;
      const info = resolveFemaleSwasurTarget(rel, gender) || FAMILY_RELATION_MAP.get(rel);

      if (!info) {
        // अन्य / विशेष नाता
        const g = groupOf("other");
        if (!g) continue;
        if (rr.gotra && !g.gotra) g.gotra = formatGotra(rr.gotra);
        const base = g.rows[0];
        if (base && !familyRowHasData(base)) {
          base.left.relation = rel || base.left.relation;
          base.left.name = name;
        } else {
          insertFamilyRowAfterSlot(g, 0, makeExtraFamilyRow(g, 0, { leftRel: rel || "अन्य", leftName: name }));
        }
        continue;
      }

      const g = groupOf(info.groupId);
      if (!g) continue;
      if (rr.gotra && !g.gotra) g.gotra = formatGotra(rr.gotra);
      const defaultRow = g.rows.find(r => r.slot === info.slot) || g.rows[0];

      if (info.type === "slot") {
        const baseRow = g.rows.find(r => r.slot === info.slot) || defaultRow;
        const side = info.side;
        if (side === "left") {
          baseRow.left.name = familyAppendName(baseRow.left.name, name);
        } else if (baseRow.right) {
          baseRow.right.name = familyAppendName(baseRow.right.name, name);
        }
        continue;
      }

      if (info.type === "left") {
        const primary = info.primary;
        let target = null;
        if (defaultRow && !defaultRow.left.name && !(defaultRow.right && defaultRow.right.name)) {
          target = defaultRow;
        }
        if (!target) {
          target = makeExtraFamilyRow(g, info.slot, { leftRel: primary, leftName: name });
          insertFamilyRowAfterSlot(g, info.slot, target);
        } else {
          target.left.relation = primary;
          target.left.name = name;
        }
        lastByPrimary.set(info.groupId + "|" + primary, target);
        continue;
      }

      if (info.type === "spouse") {
        const primary = info.primary;
        const key = info.groupId + "|" + primary;
        let target = lastByPrimary.get(key) || null;
        if (!target) {
          const candidates = g.rows.filter(r => cleanText(r.left.relation) === primary);
          if (candidates.length) target = candidates[candidates.length - 1];
        }
        if (!target) {
          if (defaultRow && !defaultRow.left.name && !(defaultRow.right && defaultRow.right.name)) {
            target = defaultRow;
            target.left.relation = primary;
          } else {
            target = makeExtraFamilyRow(g, info.slot, { leftRel: primary });
            insertFamilyRowAfterSlot(g, info.slot, target);
          }
        }
        if (!target.right) target.right = { relation: "सपत्नी", name: "" };
        target.right.relation = "सपत्नी";
        target.right.name = familyAppendName(target.right.name, name);
        lastByPrimary.set(key, target);
      }
    }
    return groups;
  }

  function buildFamilyFormGroups(entry) {
    const e = entry || {};
    if (Array.isArray(e["पारिवारिक समूह"])) return loadStoredFamilyGroups(e);

    const gender = inferEntryGender(e);
    const defs = getGroupDefsForGender(gender);
    const groups = defs.map(def => ({
      id: def.id,
      title: def.title,
      gotra: (def.id === "pitri" || def.id === "matri" || def.id === "patiVansh") ? defaultGroupGotra(def, e) : "",
      rows: def.rows.map((r, i) => makeDefaultFamilyRow(r, i))
    }));
    applyRelationRowsToFamilyGroups(groups, getBaseRelationRows(e), gender);

    // नाम भएका तर गोत्र खाली भएका समूहमा मूल/मावली गोत्रबाट डिफल्ट भर्ने
    for (const g of groups) {
      if (g.gotra) continue;
      const def = familyDefById(g.id, gender);
      if (def && def.defaultGotraKey && g.rows.some(familyRowHasData)) {
        const dg = defaultGroupGotra(def, e);
        if (dg) g.gotra = dg;
      }
    }
    return groups;
  }

  function relationRowsFromFamilyGroups(groups, genderHint) {
    const out = [];
    const promoted = [];
    if (!Array.isArray(groups)) return out;
    const byId = new Map();
    for (const g of groups) {
      if (g && typeof g === "object" && g.id) byId.set(g.id, g);
    }
    const inferredGender = genderHint || (byId.has("patiVansh") || byId.has("patiMatri") ? "महिला" : "पुरुष");
    const orderedDefs = getGroupDefsForGender(inferredGender).slice();
    const seenIds = new Set(orderedDefs.map(d => d.id));
    for (const id of byId.keys()) {
      if (!seenIds.has(id)) {
        const extraDef = familyDefById(id, inferredGender);
        if (extraDef) orderedDefs.push(extraDef);
      }
    }
    for (const def of orderedDefs) {
      const g = byId.get(def.id);
      if (!g) continue;
      const gotra = formatGotra(g.gotra || "");
      const rows = Array.isArray(g.rows)
        ? g.rows.map((sr, idx) => normalizeStoredFamilyRow(sr, def, idx))
        : [];
      for (const r of rows) {
        const leftName = normalizeNameList(r.left && r.left.name);
        const rawLeftRel = cleanText(r.left && r.left.relation) || (def.rows[r.slot] && def.rows[r.slot].left) || "";
        const swasurCanon = def.id === "other" ? swasurCanonicalRelation(rawLeftRel) : "";
        const leftRel = swasurCanon || (rawLeftRel ? canonicalRelationLabel(rawLeftRel) : "");
        const block = [];
        if (leftName) {
          block.push({ relation: leftRel || "अन्य", name: leftName, gotra, field: def.id, kind: "group" });
        }
        if (r.right) {
          const rightName = normalizeNameList(r.right.name);
          if (rightName) {
            const rawRightRel = cleanText(r.right.relation);
            const rightRel = rawRightRel ? canonicalRelationLabel(rawRightRel) : "";
            const spouseRel = !rightRel
              ? (FAMILY_SPOUSE_CANONICAL[leftRel] || "")
              : (rightRel === "सपत्नी" ? (FAMILY_SPOUSE_CANONICAL[leftRel] || "सपत्नी") : rightRel);
            const rightGotra = (def.id === "pitri" || def.id === "matri" || def.id === "patiVansh" || def.id === "patiMatri") ? gotra : "";
            block.push({ relation: spouseRel, name: rightName, gotra: rightGotra, field: def.id, kind: "group-spouse" });
          }
        }
        if (!block.length) continue;
        const rank = def.id === "other" ? specialOtherRelationRank(rawLeftRel) : -1;
        if (rank >= 0) promoted.push({ rank, order: promoted.length, items: block });
        else out.push(...block);
      }
    }
    promoted.sort((a, b) => a.rank - b.rank || a.order - b.order);
    return promoted.reduce((acc, p) => acc.concat(p.items), []).concat(out);
  }

  function splitDisplayNames(raw) {
    const s = normalizeNameList(raw);
    if (!s) return [];
    return s.split(/,\s*/u).map(normalizeName).filter(Boolean);
  }

  function buildFamilyGroupsForView(formGroups) {
    const converted = [];
    for (const g of (formGroups || [])) {
      const rows = [];
      for (const r of (g.rows || [])) {
        const leftNames = splitDisplayNames(r.left && r.left.name);
        const rightNames = splitDisplayNames(r.right && r.right.name);
        if (!leftNames.length && !rightNames.length) continue;
        const rawLeftRel = cleanText(r.left && r.left.relation) || "";
        const canon = g.id === "other" ? swasurCanonicalRelation(rawLeftRel) : "";
        const leftRel = canon || (rawLeftRel ? canonicalRelationLabel(rawLeftRel) : "");
        const hasRightRelProp = !!(r.right && Object.prototype.hasOwnProperty.call(r.right, "relation"));
        const rawRightRel = r.right ? cleanText(r.right.relation || "") : "";
        const rightRel = !hasRightRelProp
          ? canonicalRelationLabel(rawRightRel || "सपत्नी")
          : (rawRightRel ? canonicalRelationLabel(rawRightRel) : "");
        const row = {
          left: leftNames.length ? {
            relation: leftRel,
            names: leftNames,
            name: leftNames.join(", ")
          } : null,
          right: rightNames.length ? {
            relation: rightRel,
            names: rightNames,
            name: rightNames.join(", ")
          } : null
        };
        if (g.id === "other") {
          // सपत्नीको मात्र नाम भए पनि मूल नाता (पति/स्वसुर…) अनुसार नै वर्गीकरण गर्नुपर्छ
          row.__otherKind = isHusbandRelation(rawLeftRel) ? "husband" : (canon ? "swasur" : "");
          row.__swasurRank = canon ? SWASUR_RELATION_OPTIONS.indexOf(canon) : -1;
        }
        rows.push(row);
      }
      if (!rows.length) continue;
      converted.push({ id: g.id, title: g.title || "", gotra: formatGotra(g.gotra || ""), rows });
    }

    // "अन्य" समूहमा छानिएका पति र श्वसुर-वंशका पङ्क्ति भ्युमा पिताभन्दा माथि (पहिले पति, त्यसपछि श्वसुर वंश) देखाउने
    const out = [];
    const otherGroup = converted.find(g => g.id === "other");
    if (otherGroup) {
      const rest = [];
      const husbandRows = [];
      const swasurRows = [];
      let swasurOrder = 0;
      for (const row of otherGroup.rows) {
        const kind = row.__otherKind;
        const rank = row.__swasurRank;
        delete row.__otherKind;
        delete row.__swasurRank;
        if (kind === "husband") {
          husbandRows.push(row);
        } else if (kind === "swasur") {
          swasurRows.push({ row, rank, order: swasurOrder++ });
        } else {
          rest.push(row);
        }
      }
      swasurRows.sort((a, b) => a.rank - b.rank || a.order - b.order);
      otherGroup.rows = rest;
      const otherGotra = otherGroup.gotra || "";
      if (husbandRows.length) {
        out.push({ id: "husband", title: "पति", gotra: otherGotra, rows: husbandRows });
      }
      if (swasurRows.length) {
        out.push({
          id: "swasur",
          title: "श्वसुर वंश",
          gotra: otherGotra,
          rows: swasurRows.map(x => x.row)
        });
      }
    }
    for (const g of converted) {
      if (!g.rows.length) continue;
      out.push(g);
    }
    return out;
  }

  // रिड-वन्लि पेजमा सधैं देखिने पितृ / मातृ पक्षका १२ निर्धारित नाता
  const PITRI_FIXED_RELATIONS = [
    { label: "पिता", relation: "पिता" },
    { label: "माता", relation: "माता" },
    { label: "पितामह", relation: "पितामह" },
    { label: "पितामही", relation: "पितामही" },
    { label: "प्रपितामह", relation: "प्रपितामह" },
    { label: "प्रपितामही", relation: "प्रपितामही" }
  ];

  const MATRI_FIXED_RELATIONS = [
    { label: "मातामह", relation: "मातामह" },
    { label: "मातामही", relation: "मातामही" },
    { label: "प्रमातामह", relation: "प्रमातामह" },
    { label: "प्रमातामही", relation: "प्रमातामही" },
    { label: "वृद्ध प्रमातामह", relation: "वृद्ध प्रमातामह" },
    { label: "वृद्ध प्रमातामही", relation: "वृद्ध प्रमातामही" }
  ];

  const FIXED_RELATION_SET = new Set(
    PITRI_FIXED_RELATIONS.concat(MATRI_FIXED_RELATIONS).map(x => x.relation)
  );

  // तिथि कसको हो भन्ने छनोटका सबै विकल्प (सम्बन्ध अनुसार समूहमा)
  const TITHI_RELATION_GROUPS = [
    {
      label: "पितृ पक्ष",
      options: [
        "पिता तिथि", "माता तिथि", "विमाता तिथि", "पितामह तिथि", "पितामही तिथि",
        "प्रपितामह तिथि", "प्रपितामही तिथि",
        "ज्येष्ठ पितृव्य तिथि", "मध्यम पितृव्य तिथि", "कनिष्ठ पितृव्य तिथि"
      ]
    },
    {
      label: "पतिको पक्ष (महिला यजमान)",
      options: [
        "पति तिथि", "श्वसुर तिथि", "श्वश्रू तिथि",
        "प्रश्वसुर तिथि", "प्रश्वश्रू तिथि", "वृद्ध प्रश्वसुर तिथि", "वृद्ध प्रश्वश्रू तिथि",
        "पतिमातामह तिथि", "पतिमातामही तिथि", "पतिप्रमातामह तिथि", "पतिप्रमातामही तिथि",
        "पतिवृद्धप्रमातामह तिथि", "पतिवृद्धप्रमातामही तिथि",
        "पतिभ्राता तिथि", "देवर तिथि", "पतिभगिनी तिथि", "पतिमातुल तिथि"
      ]
    },
    {
      label: "मातृ पक्ष",
      options: [
        "मातामह तिथि", "मातामही तिथि", "प्रमातामह तिथि", "प्रमातामही तिथि",
        "वृद्ध प्रमातामह तिथि", "वृद्ध प्रमातामही तिथि", "मातुल तिथि",
        "मातुलानी तिथि", "मातृश्वसा तिथि"
      ]
    },
    {
      label: "दाम्पत्य, सन्तान तथा भ्रातृ-भगिनी",
      options: [
        "पत्नी तिथि", "ज्येष्ठ भ्राता तिथि", "ज्येष्ठ भगिनी तिथि",
        "भ्राता तिथि", "भगिनी तिथि", "पुत्र तिथि", "पुत्री तिथि",
        "पुत्रवधू तिथि", "जामाता तिथि", "भागिनेय तिथि", "भागिनेयी तिथि",
        "पौत्र तिथि", "पौत्री तिथि"
      ]
    },
    {
      label: "अन्य नाता",
      options: [
        "पितृश्वसा तिथि", "श्वशुर तिथि",
        "स्वसुर तिथि", "बृद्ध प्रश्वसुर तिथि",
        "गुरु तिथि", "गुरुपत्नी तिथि", "अन्य"
      ]
    }
  ];

  const TITHI_RELATIONS = TITHI_RELATION_GROUPS.reduce((all, group) => all.concat(group.options), []);

  // संस्कृत नाता शब्दको सरल र स्पष्ट नेपाली अर्थ (२ सेकेन्ड कर्सर राख्दा देखाउनका लागि)
  const SANSKRIT_NEPALI_MEANINGS = {
    "पिता": "बुवा",
    "माता": "आमा",
    "विमाता": "सौतेनी आमा",
    "पितामह": "हजुरबुवा (बुवाको बुवा)",
    "पितामही": "हजुरआमा (बुवाकी आमा)",
    "प्रपितामह": "जिजुबुवा (बुवाको हजुरबुवा)",
    "प्रपितामही": "जिजुआमा (बुवाकी हजुरआमा)",
    "मातामह": "मावली हजुरबुवा (आमाको बुवा)",
    "मातामही": "मावली हजुरआमा (आमाकी आमा)",
    "प्रमातामह": "मावली जिजुबुवा (आमाको हजुरबुवा)",
    "प्रमातामही": "मावली जिजुआमा (आमाकी हजुरआमा)",
    "वृद्ध प्रमातामह": "मावली बुढो जिजुबुवा (चौथो पुस्ता)",
    "वृद्ध प्रमातामही": "मावली बुढी जिजुआमा (चौथो पुस्ता)",
    "ज्येष्ठ पितृव्य": "ठूलो बुवा (बुवाको दाजु)",
    "ज्येष्ठ पितृव्यपत्नी": "ठूली आमा (ठूलो बुवाकी श्रीमती)",
    "मध्यम पितृव्य": "माइला/साइँला बुवा (बुवाको भाइ)",
    "मध्यम पितृव्यपत्नी": "माइली/साइँली आमा",
    "कनिष्ठ पितृव्य": "काका (बुवाको कान्छो भाइ)",
    "कनिष्ठ पितृव्यपत्नी": "काकी (काकाकी श्रीमती)",
    "पितृश्वसा": "फुपू (बुवाकी दिदी वा बहिनी)",
    "पितृश्वसापति": "फुपाजू (फुपूका श्रीमान्)",
    "मातृश्वसा": "सानीआमा वा ठूलीआमा (आमाकी दिदीबहिनी)",
    "मातृश्वसापति": "सानोबुवा वा ठूलोबुवा",
    "भ्राता": "दाजु वा भाइ",
    "भ्राता १": "दाजु वा भाइ",
    "भ्राता २": "दाजु वा भाइ",
    "ज्येष्ठ भ्राता": "दाजु",
    "भ्रातृपत्नी": "भाउजू वा बुहारी (दाजुभाइकी श्रीमती)",
    "भ्रातृपत्नी १": "भाउजू वा बुहारी",
    "भ्रातृपत्नी २": "भाउजू वा बुहारी",
    "ज्येष्ठ भ्रातृपत्नी": "भाउजू",
    "भगिनी": "दिदी वा बहिनी",
    "भगिनी १": "दिदी वा बहिनी",
    "भगिनी २": "दिदी वा बहिनी",
    "ज्येष्ठ भगिनी": "दिदी",
    "भगिनीपति": "भिनाजु वा ज्वाइँ (दिदीबहिनीका श्रीमान्)",
    "भगिनीपति १": "भिनाजु वा ज्वाइँ",
    "भगिनीपति २": "भिनाजु वा ज्वाइँ",
    "ज्येष्ठ भगिनीपति": "भिनाजु",
    "मातुल": "मामा (आमाका दाजुभाइ)",
    "मातुलानी": "माइजू (मामाकी श्रीमती)",
    "पुत्र": "छोरा",
    "पुत्रवधू": "बुहारी (छोराकी श्रीमती)",
    "पुत्री": "छोरी",
    "जामाता": "ज्वाइँ (छोरीका श्रीमान्)",
    "पौत्र": "नाति (छोराको छोरा)",
    "पौत्री": "नातिनी (छोराकी छोरी)",
    "दौहित्र": "नाति / भाञ्जा (छोरीको छोरा)",
    "दौहित्री": "नातिनी (छोरीकी छोरी)",
    "भागिनेय": "भान्जा (दिदीबहिनीको छोरा)",
    "भागिनेयी": "भान्जी (दिदीबहिनीकी छोरी)",
    "भ्रातृपुत्र": "भतिजा (दाजुभाइको छोरा)",
    "भ्रातृपुत्री": "भतिजी (दाजुभाइकी छोरी)",
    "पति": "श्रीमान्",
    "पत्नी": "श्रीमती",
    "सपत्नी": "पत्नी सहित (वा अर्की पत्नी)",
    "श्वशुर": "ससुरा",
    "श्वसुर": "ससुरा (पतिको बुवा)",
    "स्वसुर": "ससुरा (पतिको बुवा)",
    "श्वश्रू": "सासू (पतिकी वा पत्नीकी आमा)",
    "प्रश्वसुर": "बराजु / हजुरससुरा (पतिको हजुरबुवा)",
    "प्रश्वश्रू": "हजुरसासू (पतिकी हजुरआमा)",
    "वृद्ध प्रश्वसुर": "जिजुससुरा (पतिको जिजुबुवा)",
    "बृद्ध प्रश्वसुर": "जिजुससुरा (पतिको जिजुबुवा)",
    "वृद्ध प्रश्वश्रू": "जिजुसासू (पतिकी जिजुआमा)",
    "पतिमातामह": "पतिको मावली हजुरबुवा",
    "पतिमातामही": "पतिको मावली हजुरआमा",
    "पतिप्रमातामह": "पतिको मावली जिजुबुवा",
    "पतिप्रमातामही": "पतिको मावली जिजुआमा",
    "पतिवृद्धप्रमातामह": "पतिको मावली बुढो जिजुबुवा",
    "पतिवृद्धप्रमातामही": "पतिको मावली बुढी जिजुआमा",
    "ज्येष्ठ पतिपितृव्य": "पतिको ठूलो बुवा (जेठा ससुरा)",
    "ज्येष्ठ पतिपितृव्यपत्नी": "पतिकी ठूली आमा",
    "मध्यम पतिपितृव्य": "पतिको माइला/साइँला बुवा",
    "मध्यम पतिपितृव्यपत्नी": "पतिकी माइली/साइँली आमा",
    "कनिष्ठ पतिपितृव्य": "पतिको काका (काका ससुरा)",
    "कनिष्ठ पतिपितृव्यपत्नी": "पतिकी काकी",
    "पतिपितृश्वसा": "फुपू सासू (पतिकी फुपू)",
    "पतिमातृश्वसा": "सानीमा वा ठूलीआमा सासू (पतिकी मातृश्वसा)",
    "ज्येष्ठ पतिभ्राता": "जेठाजु (पतिको दाजु)",
    "पतिभ्राता": "जेठाजु वा देवर (पतिको दाजुभाइ)",
    "देवर": "देवर (पतिको भाइ)",
    "पतिभ्रातृपत्नी": "जेठानी वा देवरानी",
    "ज्येष्ठ पतिभगिनी": "आमाजु (पतिकी दिदी)",
    "पतिभगिनी": "आमाजु वा नन्द (पतिकी दिदीबहिनी)",
    "ननान्दा": "नन्द वा आमाजु (पतिकी दिदीबहिनी)",
    "पतिमातुल": "मामा ससुरा (पतिको मामा)",
    "पतिमातुलानी": "माइजू सासू (पतिकी माइजू)",
    "गुरु": "गुरु / आचार्य",
    "गुरुपत्नी": "गुरुआमा (गुरुकी श्रीमती)",
    "अन्य": "अन्य नाता"
  };

  function getNepaliMeaning(raw) {
    const s = cleanText(raw);
    if (!s) return "";
    const isTithi = /\s*तिथि$/u.test(s);
    const base = s.replace(/\s*तिथि$/u, "").trim();
    const meaning =
      SANSKRIT_NEPALI_MEANINGS[base] ||
      SANSKRIT_NEPALI_MEANINGS[canonicalRelationLabel(base)] ||
      SANSKRIT_NEPALI_MEANINGS[s] ||
      "";
    if (!meaning) return "";
    return isTithi ? `${meaning} को तिथि` : meaning;
  }

  // पुरानो/नेपाली तिथि-नाता लेबललाई संस्कृत विकल्पमा ल्याउने
  function canonicalTithiRelationLabel(raw) {
    const s = cleanText(raw);
    if (!s) return "";
    if (TITHI_RELATIONS.includes(s)) return s;
    const withoutTithi = s.replace(/\s*तिथि$/u, "").trim();
    const directRel = canonicalRelationLabel(withoutTithi);
    const candidate = `${directRel} तिथि`;
    if (TITHI_RELATIONS.includes(candidate)) return candidate;
    const plain = canonicalRelationLabel(s);
    if (TITHI_RELATIONS.includes(plain)) return plain;
    if (plain !== s) {
      const plainWithTithi = `${plain} तिथि`;
      if (TITHI_RELATIONS.includes(plainWithTithi)) return plainWithTithi;
      return plain;
    }
    return s;
  }

  // एक फिल्डमा लेखिएका सबै नामलाई क्रमैले छुट्ट्याउने
  function splitSequenceNames(seq) {
    return String(seq || "")
      .split(/,\s*/u)
      .map(x => normalizeName(x))
      .filter(Boolean);
  }

  // पुरानो/नेपाली नाता नामबाट संस्कृत canonical नाममा मिलाउने नक्सा
  const RELATION_LABEL_ALIASES = {
    // पितृव्य (पिताका भाइ)
    "ज्येष्ठ पिता": "ज्येष्ठ पितृव्य",
    "मध्यम पिता": "मध्यम पितृव्य",
    "कनिष्ठ पिता": "कनिष्ठ पितृव्य",
    "ज्येष्ठ पिताकी पत्नी": "ज्येष्ठ पितृव्यपत्नी",
    "मध्यम पिताकी पत्नी": "मध्यम पितृव्यपत्नी",
    "कनिष्ठ पिताकी पत्नी": "कनिष्ठ पितृव्यपत्नी",
    "ज्येष्ठ पिताकी सपत्नी": "ज्येष्ठ पितृव्यपत्नी",
    "मध्यम पिताकी सपत्नी": "मध्यम पितृव्यपत्नी",
    "कनिष्ठ पिताकी सपत्नी": "कनिष्ठ पितृव्यपत्नी",
    "ज्येष्ठ पिताको सपत्नी": "ज्येष्ठ पितृव्यपत्नी",
    "मध्यम पिताको सपत्नी": "मध्यम पितृव्यपत्नी",
    "कनिष्ठ पिताको सपत्नी": "कनिष्ठ पितृव्यपत्नी",
    // भ्राता
    "भ्रात": "भ्राता",
    "भाइ १": "भ्राता १",
    "भाइ २": "भ्राता २",
    "भ्रात १": "भ्राता १",
    "भ्रात २": "भ्राता २",
    "भाइ १ की पत्नी": "भ्रातृपत्नी १",
    "भाइ २ की पत्नी": "भ्रातृपत्नी २",
    "भाइकी पत्नी": "भ्रातृपत्नी",
    "भ्रातकी पत्नी": "भ्रातृपत्नी",
    "भ्रातकी सपत्नी": "भ्रातृपत्नी",
    "भाइ": "भ्राता",
    "भाई": "भ्राता",
    // भगिनी
    "बहिनी १": "भगिनी १",
    "बहिनी २": "भगिनी २",
    "भगीनी": "भगिनी",
    "बहिनी १ का पति": "भगिनीपति १",
    "बहिनी २ का पति": "भगिनीपति २",
    "बहिनी": "भगिनी",
    // मातुल / मातुलानी
    "मामा/मातुल": "मातुल",
    "मामा": "मातुल",
    "मामी/मातुलानी": "मातुलानी",
    "मामी": "मातुलानी",
    // पितृश्वसा / मातृश्वसा
    "पिताकी बहिनी": "पितृश्वसा",
    "पिताकी बहिनीका पति": "पितृश्वसापति",
    "पिताकी बहिनी पति": "पितृश्वसापति",
    "आमाकी बहिनी": "मातृश्वसा",
    "आमाकी बहिनीका पति": "मातृश्वसापति",
    "आमाकी बहिनी पति": "मातृश्वसापति",
    // श्वशुर / श्वश्रू (पुरानो "ससुर/सासु" समेत)
    "ससुर": "श्वशुर",
    "सासु": "श्वश्रू",
    "जायापिता": "श्वशुर",
    // ज्येष्ठ भ्राता / भगिनी
    "दाजु": "ज्येष्ठ भ्राता",
    "दाइ": "ज्येष्ठ भ्राता",
    "दाजुकी पत्नी": "ज्येष्ठ भ्रातृपत्नी",
    "भाउजु": "ज्येष्ठ भ्रातृपत्नी",
    "दिदी": "ज्येष्ठ भगिनी",
    "दिदीका पति": "ज्येष्ठ भगिनीपति",
    "भिनाजु": "ज्येष्ठ भगिनीपति",
    // काका / फुपू / सानीमा / मामा / ससुर-सासु
    "काका": "कनिष्ठ पितृव्य",
    "काकी": "कनिष्ठ पितृव्यपत्नी",
    "ठूलो बुबा": "ज्येष्ठ पितृव्य",
    "ठूलोबा": "ज्येष्ठ पितृव्य",
    "ठूली आमा": "ज्येष्ठ पितृव्यपत्नी",
    "फुपू": "पितृश्वसा",
    "फुपाजु": "पितृश्वसापति",
    "फुपाजू": "पितृश्वसापति",
    "सानीआमा": "मातृश्वसा",
    "सानीमा": "मातृश्वसा",
    "सानोबा": "मातृश्वसापति",
    "ससुरा": "श्वशुर",
    "सासू": "श्वश्रू",
    // सन्तान / अन्य नाता
    "छोरा": "पुत्र",
    "छोरो": "पुत्र",
    "छोराहरू": "पुत्र",
    "छोरी": "पुत्री",
    "छोरीहरू": "पुत्री",
    "बुहारी": "पुत्रवधू",
    "छोरा बुहारी": "पुत्रवधू",
    "ज्वाइँ": "जामाता",
    "ज्वाईं": "जामाता",
    "भान्जा": "भागिनेय",
    "भान्जी": "भागिनेयी",
    "नाति": "पौत्र",
    "नाती": "पौत्र",
    "नातिनी": "पौत्री",
    "नातिनि": "पौत्री",
    "हजुरबुवा": "पितामह",
    "हजुरआमा": "पितामही",
    "श्रीमान्": "पति",
    "श्रीमान": "पति",
    "श्रीमती": "पत्नी",
    "श्रीमति": "पत्नी",
    // सौतेनी आमा (संस्कृत: विमाता)
    "सौतेनी आमा": "विमाता",
    "सौतेनि आमा": "विमाता",
    "सौतेनीआमा": "विमाता",
    "सापत्नमाता": "विमाता",
    "सपत्नीमाता": "विमाता",
    "अपरमाता": "विमाता",
    "कान्छी आमा": "विमाता",
    "जेठी आमा": "विमाता",
    // पुरानो पितृ/मातृ पुस्ता रूपान्तरण (पिता, पितामह, प्रपितामह र मातामह, प्रमातामह, वृद्ध प्रमातामह)
    "प्रपिता": "पितामह",
    "प्रमाता": "पितामही",
    "बृ प्रपिता": "प्रपितामह",
    "बृप्रपिता": "प्रपितामह",
    "बृद्ध प्रपिता": "प्रपितामह",
    "वृद्ध प्रपिता": "प्रपितामह",
    "बृ प्रमाता": "प्रपितामही",
    "बृप्रमाता": "प्रपितामही",
    "बृद्ध प्रमाता": "प्रपितामही",
    "वृद्ध प्रमाता": "प्रपितामही",
    "प्र मातामह": "प्रमातामह",
    "प्र मातामही": "प्रमातामही",
    "बृप्रमातामह": "वृद्ध प्रमातामह",
    "बृप्रमातामही": "वृद्ध प्रमातामही",
    "बृद्ध मातामह": "वृद्ध प्रमातामह",
    "बृद्ध मातामही": "वृद्ध प्रमातामही",
    "बृद्ध प्रमातामह": "वृद्ध प्रमातामह",
    "बृद्ध प्रमातामही": "वृद्ध प्रमातामही"
  };

  function canonicalRelationLabel(raw) {
    const s = cleanText(raw);
    if (!s) return "अन्य";
    if (s === "श्वसुर") return "श्वसुर";
    return RELATION_LABEL_ALIASES[s] || SWASUR_ALIASES[s] || s;
  }

  // नयाँ क्रमबद्ध नाता सूची वा पुरानो फिल्ड-आधारित डेटा दुवैबाट एकै ढाँचाको सूची बनाउने
  function normalizeStoredRelationRows(list) {
    const out = [];
    for (const item of list) {
      if (!item) continue;
      let relation = "";
      let rawName = "";
      let gotra = "";
      let field = "";
      let kind = "list";
      if (typeof item === "string") {
        rawName = item;
      } else {
        relation = cleanText(item.relation || item.label || "");
        rawName = cleanText(item.name || "");
        gotra = formatGotra(item.gotra || "");
        field = item.field || "";
        kind = item.kind || "list";
      }
      const name = normalizeName(rawName);
      if (!relation && !name) continue;
      out.push({
        relation: relation ? canonicalRelationLabel(relation) : "अन्य",
        name,
        gotra,
        field,
        kind
      });
    }
    return out;
  }

  function legacyRelationRows(entry) {
    const e = entry || {};
    const rows = [];
    const inLawKeys = new Set(["पिता", "माता", "प्रपिता", "प्रमाता", "बृ प्रपिता", "बृ प्रमाता"]);
    for (const f of RELATION_FIELDS) {
      const raw = cleanText(e[f.key]);
      if (!raw) continue;
      if (f.kind === "simple") {
        const parsedInLaw = inLawKeys.has(f.key) ? parseLegacyInLawText(raw) : null;
        if (parsedInLaw) {
          const seq = parseNameSequence(parsedInLaw.name, { sep: ", " });
          splitSequenceNames(seq).forEach(nm => rows.push({
            relation: parsedInLaw.relation,
            name: nm,
            gotra: "",
            field: "other",
            kind: "simple"
          }));
          continue;
        }
        const seq = parseNameSequence(raw, { sep: ", " });
        splitSequenceNames(seq).forEach(nm => rows.push({
          relation: f.relation || f.label,
          name: nm,
          gotra: "",
          field: f.key,
          kind: "simple"
        }));
      } else {
        const parsed = parseRelativeList(raw, {});
        for (const row of parsed) {
          if (row.name) {
            rows.push({
              relation: f.relation || f.label,
              name: row.name,
              gotra: formatGotra(row.gotra || ""),
              field: f.key,
              kind: "relative"
            });
          }
          splitSequenceNames(row.spouse).forEach(sp => rows.push({
            relation: f.spouseRelation || "पत्नी/पति",
            name: sp,
            gotra: "",
            field: f.key,
            kind: "relative-spouse"
          }));
        }
      }
    }
    const specials = Array.isArray(e["विशेष नाता"]) ? e["विशेष नाता"] : [];
    for (const item of specials) {
      if (!item) continue;
      let rel = "अन्य";
      let rawName = "";
      if (typeof item === "string") {
        rawName = item;
      } else {
        rel = cleanText(item.relation || item.label || "अन्य") || "अन्य";
        rawName = cleanText(item.name || "");
      }
      if (!rawName) continue;
      const seq = parseNameSequence(rawName, { sep: ", " });
      const canonRel = canonicalRelationLabel(rel);
      splitSequenceNames(seq).forEach(nm => rows.push({
        relation: canonRel,
        name: nm,
        gotra: "",
        field: "विशेष नाता",
        kind: "special"
      }));
    }
    const alreadyHasHusb = rows.some(r => r && canonicalRelationLabel(r.relation) === HUSBAND_RELATION && r.name);
    if (!alreadyHasHusb) {
      const husbName = cleanText(e["पति"] || "") ||
        extractHusbandFromOtherText(e["अन्य"] || "") ||
        extractHusbandFromTithiText(e["पिता तिथि"] || "");
      if (husbName) {
        rows.push({
          relation: HUSBAND_RELATION,
          name: husbName,
          gotra: "",
          field: "other",
          kind: "simple"
        });
      }
    }
    return rows;
  }

  function getBaseRelationRows(entry) {
    const e = entry || {};
    if (Array.isArray(e["नाता सूची"])) return normalizeStoredRelationRows(e["नाता सूची"]);
    return legacyRelationRows(e);
  }

  // "अन्य" समूह वा पुरानो महिला रेकर्डका पति र श्वसुर-वंशका पङ्क्ति पहिले (पति → श्वसुर → श्वश्रू → प्रश्वसुर → प्रश्वश्रू → वृद्ध प्रश्वसुर → वृद्ध प्रश्वश्रू) ल्याउने
  const SPECIAL_FEMALE_PROMOTE_RANKS = {
    "पति": 0,
    "श्वसुर": 1, "स्वसुर": 1, "ससुर": 1,
    "श्वश्रू": 1.5,
    "प्रश्वसुर": 2,
    "प्रश्वश्रू": 2.5,
    "वृद्ध प्रश्वसुर": 3, "बृद्ध प्रश्वसुर": 3,
    "वृद्ध प्रश्वश्रू": 3.5, "बृद्ध प्रश्वश्रू": 3.5
  };

  function promoteSpecialRelationRows(rows) {
    const list = Array.isArray(rows) ? rows : [];
    const promoted = [];
    const rest = [];
    for (const row of list) {
      const fromOtherGroup = !!row && row.field === "other";
      let rank = -1;
      if (fromOtherGroup) {
        rank = SPECIAL_FEMALE_PROMOTE_RANKS[cleanText(row.relation)] ?? specialOtherRelationRank(row.relation);
      }
      if (rank >= 0) promoted.push({ rank, order: promoted.length, row });
      else rest.push(row);
    }
    if (!promoted.length) return list;
    promoted.sort((a, b) => a.rank - b.rank || a.order - b.order);
    return promoted.map(p => p.row).concat(rest);
  }

  function getRelationRows(entry) {
    const e = entry || {};
    if (Array.isArray(e["पारिवारिक समूह"])) {
      return relationRowsFromFamilyGroups(loadStoredFamilyGroups(e), inferEntryGender(e));
    }
    return promoteSpecialRelationRows(getBaseRelationRows(e));
  }

  function getRelationNames(entry, relation) {
    const target = canonicalRelationLabel(relation);
    return getRelationRows(entry)
      .filter(r => r.relation === target && r.name)
      .map(r => r.name);
  }

  // श्राद्ध/संकल्पमा लिने सबै मृत नाताका नाम — फारमको इन्ट्रि क्रममै
  function buildShraddhaNames(entry) {
    const out = [];
    for (const row of getRelationRows(entry)) {
      if (!row.name) continue;
      const relation = canonicalRelationLabel(row.relation);
      const seq = parseNameSequence(row.name, { sep: ", " });
      splitSequenceNames(seq).forEach(nm => out.push({
        relation,
        name: nm,
        gotra: formatGotra(row.gotra || ""),
        field: row.field || "",
        kind: row.kind || "list"
      }));
    }
    return out;
  }

  function buildFamilyView(entry) {
    const e = entry || {};
    const name = cleanText(e["नाम"]) || "नाम नभएको";
    const gotra = formatGotra(e["गोत्र१"]);
    const pitriGotra = formatGotra(e["गोत्र१"]);
    const matriGotra = formatGotra(e["गोत्र२"]);
    const relationRows = getRelationRows(e);
    const shraddhaNames = buildShraddhaNames(e);

    const namesForRelation = rel => relationRows
      .filter(r => r.relation === rel && r.name)
      .map(r => parseNameSequence(r.name, { sep: ", " }))
      .filter(Boolean)
      .join(", ");
    const rowGotraForRelation = rel => {
      const found = relationRows.find(r => r.relation === rel && r.name && r.gotra);
      return found ? found.gotra : "";
    };

    const pitriGen = [
      { maleLabel: "पिता", femaleLabel: "माता", male: namesForRelation("पिता"), female: namesForRelation("माता") },
      { maleLabel: "पितामह", femaleLabel: "पितामही", male: namesForRelation("पितामह"), female: namesForRelation("पितामही") },
      { maleLabel: "प्रपितामह", femaleLabel: "प्रपितामही", male: namesForRelation("प्रपितामह"), female: namesForRelation("प्रपितामही") }
    ];

    const matriGen = [
      { maleLabel: "मातामह", femaleLabel: "मातामही", male: namesForRelation("मातामह"), female: namesForRelation("मातामही") },
      { maleLabel: "प्रमातामह", femaleLabel: "प्रमातामही", male: namesForRelation("प्रमातामह"), female: namesForRelation("प्रमातामही") },
      { maleLabel: "वृद्ध प्रमातामह", femaleLabel: "वृद्ध प्रमातामही", male: namesForRelation("वृद्ध प्रमातामह"), female: namesForRelation("वृद्ध प्रमातामही") }
    ];

    const pitriRows = PITRI_FIXED_RELATIONS.map(def => ({
      label: def.label,
      relation: def.relation,
      name: namesForRelation(def.relation),
      gotra: rowGotraForRelation(def.relation) || pitriGotra
    }));
    const matriRows = MATRI_FIXED_RELATIONS.map(def => ({
      label: def.label,
      relation: def.relation,
      name: namesForRelation(def.relation),
      gotra: rowGotraForRelation(def.relation) || matriGotra
    }));

    const extraRows = relationRows
      .filter(r => r.name && !FIXED_RELATION_SET.has(r.relation))
      .map(r => ({
        relation: r.relation,
        name: r.name,
        gotra: formatGotra(r.gotra || "")
      }));

    const groupDefs = [
      {
        id: "fatherBrothers",
        title: "पितृव्य",
        hint: "ज्येष्ठदेखि कनिष्ठसम्म",
        fields: ["ज्येष्ठ पिता", "मध्यम पिता", "कनिष्ठ पिता"],
        showGotra: false,
        leftLabel: "नाम",
        rightLabel: "पत्नी"
      },
      {
        id: "brothers",
        title: "भ्राता",
        fields: ["भ्रात १", "भ्रात २"],
        showGotra: false,
        leftLabel: "नाम",
        rightLabel: "पत्नी"
      },
      {
        id: "sisters",
        title: "भगिनी",
        fields: ["भगिनी", "भगीनी"],
        showGotra: true,
        leftLabel: "गोत्र सहित नाम",
        rightLabel: "पति"
      },
      {
        id: "maternalUncles",
        title: "मातुल",
        fields: ["मातुल"],
        showGotra: false,
        leftLabel: "नाम",
        rightLabel: "पत्नी"
      },
      {
        id: "paternalAunts",
        title: "पितृश्वसा",
        fields: ["पितृश्वसा"],
        showGotra: true,
        leftLabel: "गोत्र सहित नाम",
        rightLabel: "पति"
      },
      {
        id: "maternalAunts",
        title: "मातृश्वसा",
        fields: ["मातृश्वसा"],
        showGotra: true,
        leftLabel: "गोत्र सहित नाम",
        rightLabel: "पति"
      },
      {
        id: "inLaws",
        title: "श्वशुर–श्वश्रू",
        hint: "श्वशुर र श्वश्रू",
        fields: ["जायापिता"],
        showGotra: true,
        leftLabel: "श्वशुर",
        rightLabel: "श्वश्रू"
      },
      {
        id: "guru",
        title: "गायत्री गुरु",
        fields: ["गायत्री गुरु"],
        showGotra: true,
        leftLabel: "गुरु",
        rightLabel: "गुरुपत्नी"
      }
    ];

    const groups = groupDefs
      .map(def => ({
        id: def.id,
        title: def.title,
        hint: def.hint || "",
        showGotra: !!def.showGotra,
        leftLabel: def.leftLabel,
        rightLabel: def.rightLabel,
        rows: parseFields(def.fields.map(k => e[k]), {})
      }))
      .filter(g => g.rows.length > 0);

    const specialRows = shraddhaNames
      .filter(n => n.kind === "special")
      .map(n => ({ relation: n.relation, name: n.name, gotra: "", spouse: "" }));
    if (specialRows.length) {
      groups.push({
        id: "specialRelations",
        title: "अन्य / विशेष नाता",
        hint: "इन्ट्रि क्रमले",
        showGotra: false,
        leftLabel: "नाता",
        rightLabel: "नाम",
        rows: specialRows
      });
    }

    const familyGroups = buildFamilyGroupsForView(buildFamilyFormGroups(e));

    return {
      name,
      gotra,
      phone: cleanText(e["मोबाईल नम्बर"] || ""),
      address: deriveAddress(e),
      pitriGotra,
      matriGotra,
      pitriGen,
      matriGen,
      pitriRows,
      matriRows,
      extraRows,
      relationRows,
      groups,
      familyGroups,
      shraddhaNames,
      notes: cleanText(e["अन्य"] || "")
    };
  }

  return {
    cleanText,
    normalizeName,
    formatGotra,
    parseAncestorNames,
    parseNameSequence,
    parseRelativeList,
    parseFields,
    deriveAddress,
    getRelationRows,
    getRelationNames,
    buildShraddhaNames,
    buildFamilyView,
    FAMILY_GROUP_DEFS,
    FEMALE_EXTRA_GROUP_DEFS,
    ALL_GROUP_DEFS,
    PATI_VANSH_GROUP_DEF,
    getGroupDefsForGender,
    familyDefById,
    inferEntryGender,
    FAMILY_RELATION_OPTIONS,
    FAMILY_PRIMARY_OPTIONS,
    SPOUSE_RELATION_OPTIONS,
    SWASUR_RELATION_OPTIONS,
    swasurCanonicalRelation,
    relationNeedsSpouse,
    isHusbandRelation,
    specialOtherRelationRank,
    buildFamilyFormGroups,
    buildFamilyGroupsForView,
    relationRowsFromFamilyGroups,
    RELATION_GROUPS,
    RELATION_FIELDS,
    RELATION_OPTIONS,
    SPECIAL_RELATION_OPTIONS,
    PITRI_FIXED_RELATIONS,
    MATRI_FIXED_RELATIONS,
    TITHI_RELATION_GROUPS,
    TITHI_RELATIONS,
    SANSKRIT_NEPALI_MEANINGS,
    getNepaliMeaning,
    canonicalRelationLabel,
    canonicalTithiRelationLabel
  };
});

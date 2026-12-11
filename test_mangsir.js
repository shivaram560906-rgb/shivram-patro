const P = require('./engine.js');

console.log('=== BS 2083 Mangsir 1 (November 17, 2026) ===\n');

const y = P.bsYear(2083);

// Sunrise/Sunset for November 17, 2026
const sr = P.sunriseSunset(2026, 11, 17);
const srMin = Math.round(sr.rise), ssMin = Math.round(sr.set);
console.log('सूर्योदय (इन्जिन):', Math.floor(srMin/60) + ':' + (srMin%60).toString().padStart(2,'0'));
console.log('सूर्योदय (तपाईंको पात्रो): ६:२६');
console.log('सूर्यास्त (इन्जिन):', Math.floor(ssMin/60) + ':' + (ssMin%60).toString().padStart(2,'0'));
console.log('सूर्यास्त (तपाईंको पात्रो): १७:०९');

// Panchanga at sunrise
const srJD = P.sunriseJD(2026, 11, 17);
const pa = P.panchangaAt(srJD);
console.log('\n--- सूर्योदयको समयको पञ्चाङ्ग ---');
console.log('तिथि:', pa.tithi.no, pa.tithi.name, '(अन्त्य:', Math.floor(P.nptParts(pa.tithi.end).hh), ':', Math.round(P.nptParts(pa.tithi.end).mm).toString().padStart(2,'0'), ')');
console.log('नक्षत्र:', pa.nakshatra.no, pa.nakshatra.name, '(अन्त्य:', Math.floor(P.nptParts(pa.nakshatra.end).hh), ':', Math.round(P.nptParts(pa.nakshatra.end).mm).toString().padStart(2,'0'), ')');
console.log('योग:', pa.yoga.no, pa.yoga.name, '(अन्त्य:', Math.floor(P.nptParts(pa.yoga.end).hh), ':', Math.round(P.nptParts(pa.yoga.end).mm).toString().padStart(2,'0'), ')');
console.log('करण:', pa.karana.no, pa.karana.name, '(अन्त्य:', Math.floor(P.nptParts(pa.karana.end).hh), ':', Math.round(P.nptParts(pa.karana.end).mm).toString().padStart(2,'0'), ')');

// Sankranti
const k = 7; // Mangsir is index 7 (0=Baishakh)
const p = P.nptParts(y[k].sankranti);
console.log('\n--- संक्रान्ति ---');
console.log('मंसिर संक्रान्ति (इन्जिन):', p.hh, ':', p.mm.toString().padStart(2,'0'), 'मिति:', p.y + '-' + p.m + '-' + p.d);
console.log('मंसिर संक्रान्ति (तपाईंको पात्रो): ७:५९, १७ नोभेम्बर');

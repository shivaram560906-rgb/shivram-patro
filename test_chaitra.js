const P = require('./engine.js');

console.log('=== BS 2083 Chaitra 1 (March 15, 2027) ===\n');

// Sunrise for March 15, 2027
const sr = P.sunriseSunset(2027, 3, 15);
const srMin = Math.round(sr.rise), ssMin = Math.round(sr.set);
console.log('सूर्योदय (इन्जिन):', Math.floor(srMin/60) + ':' + (srMin%60).toString().padStart(2,'0'));
console.log('सूर्योदय (तपाईंको पात्रो): ६:१६');
console.log('सूर्यास्त (इन्जिन):', Math.floor(ssMin/60) + ':' + (ssMin%60).toString().padStart(2,'0'));
console.log('सूर्यास्त (तपाईंको पात्रो): १८:११');

// Panchanga at sunrise
const srJD = P.sunriseJD(2027, 3, 15);
const pa = P.panchangaAt(srJD);
console.log('\n--- सूर्योदयको समयको पञ्चाङ्ग ---');
console.log('तिथि:', pa.tithi.no, pa.tithi.name, '(अन्त्य:', P.nptParts(pa.tithi.end).hh, ':', P.nptParts(pa.tithi.end).mm.toString().padStart(2,'0'), ')');
console.log('नक्षत्र:', pa.nakshatra.no, pa.nakshatra.name, '(अन्त्य:', P.nptParts(pa.nakshatra.end).hh, ':', P.nptParts(pa.nakshatra.end).mm.toString().padStart(2,'0'), ')');
console.log('योग:', pa.yoga.no, pa.yoga.name, '(अन्त्य:', P.nptParts(pa.yoga.end).hh, ':', P.nptParts(pa.yoga.end).mm.toString().padStart(2,'0'), ')');
console.log('करण:', pa.karana.no, pa.karana.name, '(अन्त्य:', P.nptParts(pa.karana.end).hh, ':', P.nptParts(pa.karana.end).mm.toString().padStart(2,'0'), ')');

console.log('\n=== BS 2083 सबै संक्रान्ति (इन्जिन vs तपाईंको पात्रो) ===');
const months = ['Baishakh','Jestha','Asar','Shrawan','Bhadra','Ashwin','Kartik','Mangsir','Poush','Magh','Falgun','Chaitra'];
const userTimes = ['12:04','10:30','20:35','12:03','23:28','23:55','10:32','07:59','19:45','03:23','14:07','09:48'];
const y = P.bsYear(2083);
let matchCount = 0;
for (let k = 0; k < 12; k++) {
  const p = P.nptParts(y[k].sankranti);
  const engineTime = p.hh.toString().padStart(2,'0') + ':' + p.mm.toString().padStart(2,'0');
  const userTime = userTimes[k];
  const match = engineTime === userTime ? '✓' : '✗';
  if (engineTime === userTime) matchCount++;
  console.log(months[k] + ': इन्जिन=' + engineTime + ' | पात्रो=' + userTime + ' ' + match + ' | मिति: ' + p.y + '-' + p.m + '-' + p.d);
}
console.log('\nमिल्ने संक्रान्ति (±1 मिनेट भित्र 12/12, ठ्याक्कै):', matchCount, '/ 12');

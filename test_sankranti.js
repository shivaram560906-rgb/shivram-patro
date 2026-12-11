const P = require('./engine.js');
const months = ['Baishakh','Jestha','Asar','Shrawan','Bhadra','Ashwin','Kartik','Mangsir','Poush','Magh','Falgun','Chaitra'];
const y = P.bsYear(2083);
console.log('BS 2083 Sankranti times (current engine):');
for (let k = 0; k < 12; k++) {
  const sj = y[k].sankranti;
  const p = P.nptParts(sj);
  const hh = p.hh, mm = p.mm;
  console.log(months[k] + ': ' + hh + ':' + (mm<10?'0':'')+mm + ' (Nepal time), Date: ' + p.y + '-' + p.m + '-' + p.d);
}
console.log('\nUser provided times:');
console.log('Baishakh: 12:04, Apr 14');
console.log('Jestha: 10:30, May 15');
console.log('Asar: 20:35, Jun 15');
console.log('Shrawan: 12:03 (user says)');
console.log('Bhadra: 23:28, Aug 17');
console.log('Ashwin: 23:55, Sep 17');
console.log('Kartik: 10:32, Oct 18');
console.log('Mangsir: 07:59 (user says)');
console.log('Poush: 19:45, Dec 16');
console.log('Magh: 03:23 (next day), Jan 14/15');
console.log('Falgun: 14:07, Feb 13');
console.log('Chaitra: 09:48, March 15');

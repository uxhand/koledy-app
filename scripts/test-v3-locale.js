const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const locale=require('../api/locale');
for(const [country,language] of [['PL','pl'],['GB','en'],['DE','en'],['US','en'],['',null],['invalid',null]]){
 const headers={};let result,code;const res={setHeader:(k,v)=>headers[k]=v,status:c=>{code=c;return res},json:r=>result=r};
 locale({headers:{'x-vercel-ip-country':country}},res);
 assert.equal(code,200);assert.equal(result.language,language);assert.match(headers['Cache-Control'],/no-store/);
}
function getI18n(browser,saved){
 const doc={documentElement:{},readyState:'loading',addEventListener(){}};
 const sandbox={navigator:{language:browser},document:doc,window:{addEventListener(){}},localStorage:{getItem:()=>saved}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/data/i18n.js'),'utf8'),sandbox);
 return sandbox.window.I18n;
}
const pl=getI18n('en-US','pl'),en=getI18n('en-US',null);
assert.equal(pl.lang(),'pl');assert.equal(en.lang(),'en');
assert.equal(en.text('Zwrotka 2'),'Verse 2');assert.equal(pl.text('Verse 2'),'Zwrotka 2');
assert.equal(en.text('Refren (powt.)'),'Chorus (repeat)');assert.equal(pl.text('Chorus (repeat)'),'Refren (powt.)');
assert.equal(en.text('Szukaj w bibliotece (10 kolęd)'),'Search catalog (10 songs)');
assert.equal(en.text('♫ Nabicie 4/4 · 2 / 2 takty'),'♫ Count-in 4/4 · 2 / 2 bars');
assert.equal(en.text('Polskie kolędy'),'Polish carols');
assert.equal(en.text('Dodaj ekran'),'Add screen');
assert.equal(pl.text('Add screen'),'Dodaj ekran');
assert.equal(en.text('Dodaj ekran (tekst / nuty)'),'Add screen (lyrics / music)');
assert.equal(en.text('Światowe kolędy'),'Christmas Carols & Songs');
assert.equal(pl.text('Christmas Carols & Songs'),'Światowe kolędy');
assert.equal(en.text('Metrum'),'Meter');
assert.equal(pl.text('Meter'),'Metrum');
assert.equal(en.text('Zmień piosenkę'),'Change song');
assert.equal(pl.text('Change song'),'Zmień piosenkę');
assert.equal(en.text('Metronom'),'Click');assert.equal(pl.text('Click'),'Metronom');
assert.equal(en.text('Głośność: Metronom'),'Click volume');assert.equal(pl.text('Click volume'),'Głośność: Metronom');
assert.equal(en.text('Rytm · 4/4'),'Rhythm · 4/4');assert.equal(pl.text('Rhythm · 4/4'),'Rytm · 4/4');
for(const [local,english] of [['Przygrywka 2 takty','2-bar interlude'],['Przygrywka 4 takty','4-bar interlude'],['Brak przygrywki','No interlude']]){
 assert.equal(en.text(local),english);assert.equal(pl.text(english),local);
}
assert.equal(en.text('Dzwonki'),'Glockenspiel');assert.equal(pl.text('Glockenspiel'),'Dzwonki');
assert.equal(en.text('Bongosy'),'Bongos');assert.equal(pl.text('Bongos'),'Bongosy');
console.log('V3 locale and IP endpoint checks passed');

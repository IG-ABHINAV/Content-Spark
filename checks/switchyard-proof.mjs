import { variants, fullCopy, resolvePair, excerpt, viewFor, windows } from '../src/data/switchyardProof.js';

let count = 0;
function expect(ok,name) {
  if (!ok) throw Error(name);
  count++;
}
const first = {id:4, topic:'Train', description:'बाज़ार\n\nSecond line', hashtags:['#one',2,'#two'], titles:['Sun','Sun','Moon'], notes:'do-not-share'};
const second = {id:'4:1', title:'Street', content:'Sunrise\r\n7am', platform:'LinkedIn'};
const previous = JSON.stringify([first,second]);
const rows = variants(null,[null,first,second,{id:9},{topic:'no id'}]);
expect(rows.length === 3,'2 unique titles and a legacy draft');
expect(new Set(rows.map(row=>row.key)).size === rows.length,'unambiguous keys');
expect(fullCopy(rows[0]) === 'Sun\n\nबाज़ार\n\nSecond line\n\n#one #two','preserve explicit line breaks and valid tags');
expect(fullCopy(rows[2]) === 'Street\n\nSunrise\r\n7am','legacy title and content');
expect(!fullCopy(rows[0]).includes('do-not-share'),'omit calendar notes');
const automatic = resolvePair(rows);
expect(automatic[0] === rows[0] && automatic[1] === rows[2],'prefer different saved documents');
const explicit = resolvePair(rows,rows[1].key,rows[0].key);
expect(explicit[0] === rows[1] && explicit[1] === rows[0],'compare two actual leads');
const changed = resolvePair(rows,rows[2].key,rows[2].key);
expect(changed[0] !== changed[1],'same exact option cannot occupy both tracks');
expect(resolvePair([rows[0]],'old','older').length === 1,'no fabricated variant');
expect(resolvePair(variants({},[])).length === 0,'empty editor');
const inline = variants({id:4, topic:'<script>not html</script>',description:'&copy;'},[first]);
expect(inline[0].live && fullCopy(inline[0]) === '<script>not html</script>\n\n&copy;', 'preview stays literal text');
expect(inline[0].key !== inline[1].key,'live vs stored never collide');
expect(viewFor(' LinkedIn ').id === 'linkedin' && viewFor('x').id === 'twitter','platform normalization');
expect(viewFor(null).id === 'compact' && viewFor('__proto__').id === 'compact','unknown platform');
expect(windows.every(frame => frame.chars > 0 && frame.lines > 0),'all presets have bounds');
const frame = { chars:3, lines:2 };
if (typeof Intl !== 'undefined' && Intl.Segmenter) {
  expect(excerpt('á👩‍🔧🇮🇳Z',frame).text === 'á👩‍🔧🇮🇳…','accent, ZWJ and flag stay intact');
  expect(excerpt('किताब',{ chars:1,lines:4 }).text === 'कि…','Hindi vowel sign remains attached');
  expect(excerpt('a\r\nb\r\nc',{ chars:30,lines:2 }).text === 'a\r\nb…','CRLF counted once');
  expect(excerpt('a\n\nb',{ chars:50,lines:2 }).reason === 'lines','blank line counts');
  expect(excerpt('old',frame).text === 'old','exact budget');
  expect(excerpt('older',frame).text === 'old…','one past budget');
}
expect(excerpt('👩‍🔧शहर',frame,null).text === '👩‍🔧शहर','CSS-only fallback never slices UTF-16');
expect(JSON.stringify([first,second]) === previous,'source data untouched');
console.log('PASS: '+count+' switchyard and platform preview checks.');

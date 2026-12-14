import { readList, writeSaved } from '../src/data/records.js';
import { board, ticket, stamp, reschedule, scheduleFor, parcel, fillTemplate } from '../src/data/dispatch.js';
import { exportFile } from '../src/data/packing.js';

function check(value, description) {
  if (!value) throw new Error(description);
}
function rejected(call, match) {
  try { call(); } catch (err) { check(match.test(err.message), err.message); return; }
  throw Error('Unexpectedly passed: '+match);
}
const db = new Map();
let blocked = false;
globalThis.window = {dispatchEvent() {}};
globalThis.localStorage = {
  getItem(key) { return db.get(key) ?? null; },
  setItem(key,value) {
    if (blocked) throw Error('Storage unavailable');
    db.set(key,value);
  },
};
check(!ticket(), 'Cold start');
const brief = { topic:'First train', platform:'youtube' };
check(board(brief) && !ticket().draft, 'Issue idea');
const draft = { ...brief, id:'d1', description:'A tiny station', titles:['A tiny train'], hashtags:['#rail'] };
writeSaved('savedDrafts', [draft]);
check(board(draft,true) && ticket().draft.id === 'd1', 'Attach draft');
const prefill = scheduleFor(draft);
check(prefill.content === draft.description && prefill.title === draft.titles[0] && prefill.hashtags === '#rail', 'Schedule prefill');
const post = { ...prefill, id:1, hashtags:['#rail'], content:'=Value, "quoted"\nSecond line', status:'scheduled', recurring:true,
  scheduledDate:'2027-01-15', scheduledTime:'09:00', notes:'private-note', recurringInterval:'monthly' };
const other = { ...post, id:2, scheduledTime:'10:00', dispatchDraftId:'elsewhere' };
const published = { ...other, id:3, status:'published' };
writeSaved('scheduledPosts',[post,other,published]);
check(ticket().plan.id===1 && !ticket().receipt,'Real linked post, no premature receipt');
const box = parcel(post);
for (const format of ['csv','txt','json']) {
  const payload = exportFile([box],format).content;
  check(!payload.includes('private-note') && !payload.includes('dispatchDraftId') && payload.includes('09:00') && payload.includes('2027-01-15'), 'Payload fields: '+format);
  if (format==='csv') check(payload.includes("\"'=Value, \"\"quoted\"\""), 'Spreadsheet formula safe');
  if (format==='json') check(JSON.parse(payload)[0].content === post.content, 'JSON round trip');
}
stamp([parcel(other)],'txt','copied');
check(!ticket().receipt, 'Unrelated work cannot claim a receipt');
stamp([box],'json','requested');
check(ticket().receipt==='JSON requested', 'Request is not publication');
rejected(()=>reschedule(post,'2027-02-29','09:00'),/valid/);
rejected(()=>reschedule(post,'2027-02-15','24:00'),/valid/);
rejected(()=>reschedule(post,'2027-01-15','10:00'),/already/);
rejected(()=>reschedule(published,'2027-03-03','09:00'),/changed/);
reschedule(post,'2027-01-16','14:30');
const moved = readList('scheduledPosts');
check(JSON.stringify(moved)===JSON.stringify([{...post,scheduledDate:'2027-01-16',scheduledTime:'14:30'},other,published]), 'One target changed; IDs, status, recurrence and notes preserved');
check(!ticket().receipt, 'Move invalidates the old receipt');
rejected(()=>reschedule(post,'2027-01-18','14:30'),/changed/);
stamp([parcel(moved[0])],'txt','copied');
check(ticket().receipt==='TXT copied','Copy receipt');
const proof = fillTemplate({ title:'Try [x] [x]',description:'[x] [y]',hashtags:['#[x]'] }, {x:'$&'});
check(proof.title==='Try $& $&' && proof.description==='$& [y]' && proof.hashtags[0]==='#$&','Repeats, literal dollars and missing fields');
blocked=true;
rejected(()=>reschedule(moved[0],'2027-01-19','14:30'),/save/);
check(!board(brief) && ticket().draft.id==='d1','Blocked write preserves pointer');
blocked=false;
writeSaved('savedDrafts',[]);
check(!ticket(), 'Deleted draft cannot be reopened from pointer');
db.set('scheduledPosts','{');
rejected(()=>reschedule(post,'2027-01-18','14:30'),/recovery/);
check(db.get('scheduledPosts')==='{','Damaged originals preserved');
console.log('PASS: ticket, local-calendar move, stale data, copy/request, proofing and three export payloads.');

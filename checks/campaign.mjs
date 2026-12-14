import { reservation, couple, linkOf, lineup, delay } from '../src/data/campaign.js';
let count = 0;
function check(ok,label) { if (!ok) throw Error(label); count++; }
function rejects(call,pattern) {
  try { call(); } catch(err) { check(pattern.test(err.message),err.message);return; }
  throw Error('Expected rejection: ' + pattern);
}
const first = {id:'a', title:'Preview', content:'First', platform:'instagram', status:'scheduled',
  scheduledDate:'2028-02-28', scheduledTime:'09:00', dispatchDraftId:'d1', notes:'internal',recurring:true};
const second = {id:'b', title:'Follow-up', platform:'instagram', status:'scheduled',
  scheduledDate:'2028-02-29', scheduledTime:'09:00'};
const other = {...second,id:'c',title:'Other campaign',scheduledDate:'2028-03-02'};
const locked = {...other,id:'p',status:'published',scheduledDate:'2028-03-03'};
const draft = {...other,id:'d',status:'draft',scheduledDate:'2028-03-02'};
let posts = [first,second,other,locked,draft];
check(!reservation(posts,first),'Exclude own ID');
check(reservation(posts,{...first,id:'x',platform:'Instagram'}).includes('Preview'),'Catch calendar conflict');
check(!reservation(posts,{...second,id:'y',platform:'tiktok'}),'Different platform');
check(!reservation(posts,{...second,id:'y',status:'draft'}),'Draft does not claim a seat');
check(reservation(posts,{...first,id:'x',scheduledTime:'09:40'}).includes('draft'),'Only one active ticket');
check(reservation(posts,{...first,scheduledDate:'2027-02-29'}).includes('valid'),'Impossible day');
check(reservation(posts,{...first,scheduledTime:'24:00'}).includes('valid'),'Impossible hour');
posts = couple(posts,'a','  Launch  ',1);
posts = couple(posts,'b','Launch',3);
check(linkOf(posts[0]).name==='Launch','Trim names');
check(lineup(posts,'Launch').issues.join('').includes('Missing: 2'),'Missing episode');
rejects(()=>couple(posts,'c','Launch',3),/already/);
rejects(()=>couple(posts,'a','Launch',1000),/episode/);
rejects(()=>couple(posts,'nope','Launch',2),/Choose/);
posts = couple(posts,'p','Launch',2);
check(lineup(posts,'Launch').issues.join('').includes('after episode 3'),'Chronology test');
posts = couple(posts,'p',null);
check(!linkOf(posts.find(p=>p.id==='p')),'Unlink');
posts = couple(posts,'b','Launch',2);
posts = couple(posts,'p','Launch',4);
posts = couple(posts,'d','Launch',3);
const snapshot = JSON.stringify(posts);
const result = delay(posts,'Launch',1);
check(JSON.stringify(posts)===snapshot,'Preview is read-only');
check(result.changes.length===3 && result.next[3]===posts[3] && result.next[2]===other,'Ignore published and unrelated');
check(result.next[0].scheduledDate==='2028-02-29' && result.next[1].scheduledDate==='2028-03-01','Leap year + moving into vacated slot');
check(result.next[0].notes==='internal' && result.next[0].recurring && result.next[0].dispatchDraftId==='d1','Preserve metadata');
check(result.rows.length===4 && result.rows[0].id==='a','Proposed rehearsal');
check(delay(posts,'Launch',-1).next[0].scheduledDate==='2028-02-27','Earlier day');
rejects(()=>delay(posts,'Launch',2),/Slot taken/);
rejects(()=>delay(posts,'Launch',1.1),/whole/);
rejects(()=>delay(posts,'Launch',0),/whole/);
rejects(()=>delay(posts,'Unknown',2),/Connect/);
check(JSON.stringify(posts)===snapshot,'Rejected moves are read-only');
console.log('PASS: '+count+' campaign checks.');

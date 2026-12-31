// Tests offline. SQL assertions check the migration source only.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
const {compare,findExam,template}=require('../scripts/check-answers.cjs');
const sql=read('supabase/contribute.sql');
const html=read('index.html');
const client=read('exam/contribute.js');

test('Đóng góp · từng môn có đường dẫn độc lập với nút làm bài',()=>{
  const {exams}=require('../scripts/exam-keys.cjs')(html,read);
  const courses=new Set(exams.map(e=>e.subject));
  const routes=Array.from(html.matchAll(/class="contribute-link" href="exam\/#contribute\/([^"]+)"/g), m=>decodeURIComponent(m[1]));
  assert.equal(routes.length,courses.size);
  assert.deepEqual(new Set(routes),courses);
  for(const course of courses){
    assert.ok(client.includes("'"+course+"'"));
    assert.ok(sql.includes("'"+course+"'"));
  }
  assert.match(html,/id="moderateEntry" hidden/);
  assert.match(read('.github/workflows/deploy-pages.yml'),/cp exam\/contribute\.js/);
});
test('Đóng góp · tệp gốc tách khỏi trình tách câu, không dựng URL công khai',async()=>{
  const {checkContribution}=await import('../exam/word-reader.js');
  for (const [file,why] of [[{name:'x.txt',size:9},/docx/],[{name:'x.docx',size:0},/trống/],
    [{name:'x.docx',size:2097153},/2 MB/],[Object.assign(new Blob(['test']),{name:'fake.docx'}),/Word/]]) {
    await assert.rejects(checkContribution(file),why);
  }
  assert.match(client,/storage\.upload\(id\+'\.docx',file\.slice\(0,file\.size,mime\)/);
  assert.match(client,/terms\.checked/);
  assert.match(client,/upsert:false/);
  assert.match(client,/storage\.download\(row.id\+'\.docx'\)/);
  assert.doesNotMatch(client,/getPublicUrl|createSignedUrl|readWord\(|localStorage|user_id|owner_id|\.email/);
});
test('Đóng góp · kiểm tra tĩnh quyền riêng tư, giới hạn và điều kiện chuyển trạng thái',()=>{
  assert.match(sql,/admins enable row level security/);
  assert.match(sql,/submissions enable row level security/);
  assert.match(sql,/singleton boolean primary key default true check \(singleton\)/);
  assert.match(sql,/p_action in \('queue','reject','publish'\) and not is_admin/);
  assert.match(sql,/auth\.jwt\(\)->>'is_anonymous'/);
  assert.match(sql,/unique\(owner_id,slot\)/);
  assert.match(sql,/slot between 1 and 5/);
  assert.match(sql,/pg_advisory_xact_lock/);
  assert.match(sql,/\(p_input->'consent'\) is distinct from 'true'::jsonb/);
  assert.match(sql,/s\.status='pending' and exists\(\s+select 1 from storage\.objects/);
  assert.match(sql,/case when p_action='mine' then s.owner_id=who/);
  assert.match(sql,/false,2097152/);
  assert.match(sql,/storage\.allow_only_operation\('object.get_authenticated'\)/);
  assert.match(sql,/storage\.allow_only_operation\('object.upload'\)/);
  assert.match(sql,/s\.owner_id=who or\s+exists\(select 1 from quiz_contrib.admins/);
  assert.match(sql,/as restrictive for all to anon/);
  for (const kind of ['select','insert','update','delete']) assert.ok(sql.includes('as restrictive for '+kind+' to authenticated'));
  assert.doesNotMatch(sql,/jsonb_build_object\([^;]*'(?:owner_id|user_id|account_id|email)'/i);
  assert.doesNotMatch(sql,/\b(?:update|delete from|insert into) storage\.objects\b|@/i);
});
test('Đóng góp · khóa đối chiếu trống, thiếu, thừa, trùng, sai thứ tự hoặc sai đáp án đều dừng',()=>{
  const exam=findExam('vat-ly-hk1-01');
  const ref=template(exam);
  const answers=['B','D','D','D','D','D','C','C','A','D','B','B','Đ Đ Đ Đ','Đ Đ Đ Đ','0,04','50','48','3','1','500','30','500'];
  assert.equal(ref.questions.length,answers.length);
  assert.equal(compare(exam,ref).length,answers.length);
  ref.questions.forEach((q,i)=>q.answer=answers[i]);
  assert.deepEqual(compare(exam,ref),[]);
  for (const mutate of [
    rows=>rows.pop(), rows=>rows.push(rows[0]), rows=>rows[2]=rows[1],
    rows=>rows.reverse(), rows=>rows[3].answer='A', rows=>rows[13].answer='Đ Đ Đ',
    rows=>rows[17].answer='99', rows=>rows[19].answer='', rows=>rows[1].type='tf'
  ]){
    const copy=structuredClone(ref);
    mutate(copy.questions);
    assert.ok(compare(exam,copy).length);
  }
});
test('Đóng góp · đáp án thay thế, nhiều lựa chọn và nội dung tự luận phải khớp',()=>{
  const exam={id:'test',questions:[
    {id:'q1',type:'mcq',answer:[2,3]},
    {id:'q2',type:'short',answer:'2,5',alternatives:['5/2']},
    {id:'q3',type:'essay',answerParts:['Gọi ',{blank:'x'},' là ẩn số.']}
  ]};
  const ref=template(exam);
  ref.questions[0].answer='D/C';ref.questions[1].answer='2,5';ref.questions[1].alternatives=['5/2'];
  ref.questions[2].answer='Gọi x là ẩn số.';
  assert.deepEqual(compare(exam,ref),[]);
  ref.questions[0].answer='D';ref.questions[1].alternatives=[];ref.questions[2].answer='Khác';
  assert.equal(compare(exam,ref).length,3);
});
test('Trang chủ · cả 7 màn con và phòng kiểm tra có lối về',()=>{
  for (const screen of ['exam','start','quiz','result','weekly','match','leaderboard']) {
    const section=html.split('id="'+screen+'Screen"')[1].split('</section>')[0];
    assert.match(section,/class="home-exit"[^>]*>.*Trang chủ/);
  }
  assert.match(read('exam/index.html'),/id="exitHome"/);
  assert.match(read('exam/exam.js'),/Đồng hồ vẫn chạy/);
  assert.match(read('track.js'),/Bài ôn đã tự lưu/);
});

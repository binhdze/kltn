import assert from 'node:assert/strict';
const base='http://localhost:4000/api';
const total = p => p.total_elements ?? p.totalElements;
const pid = o => o.public_id ?? o.publicId;
async function api(path,token,body) {
  const r=await fetch(base+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:body?JSON.stringify(body):undefined});
  assert.equal(r.status,200,`${path}: ${await r.clone().text()}`);return r.json();
}
for(const type of ['hotel','tour','combo','activity','flight','train','bus']) {
  const result=await api('/services?type='+type);
  assert.ok(total(result)>0,type);
  const detail=await api('/services/'+pid(result.content[0]));
  assert.equal(detail.type,type);
  console.log(`${type}: ${total(result)} records, detail OK`);
}
const guides=await api('/guides?size=100');assert.ok(total(guides)>0);
const guideDetail=await api('/guides/'+guides.content[0].slug);
const guideSections=guideDetail.sections ?? guideDetail.sections_json ?? guideDetail.sectionsJson;
assert.ok(Array.isArray(guideSections) ? guideSections.length>0 : guideSections);
const vouchers=await api('/vouchers');assert.ok(vouchers.length>0);
const login=await api('/auth/login',null,{identifier:'user@test.com',password:'123456'});
const token=login.access_token;
assert.ok(Array.isArray(await api('/orders/me',token)));
const ticket=await api('/support/tickets',token,{subject:'[KIEM THU] Kiem tra menu ho tro',category:'other',body:'Yeu cau kiem thu noi bo, khong phai yeu cau cua khach hang.'});
assert.ok((await api('/support/tickets/me',token)).some(t=>pid(t.ticket)===pid(ticket.ticket)));
const replied=await api(`/support/tickets/${pid(ticket.ticket)}/reply`,token,{body:'Xac nhan luu phan hoi thanh cong.'});
assert.equal(replied.messages.length,2);
const partner=(await api('/auth/login',null,{identifier:'partner@test.com',password:'123456'})).access_token;
const denied=await fetch(base+'/support/tickets/'+pid(ticket.ticket),{headers:{Authorization:`Bearer ${partner}`}});
assert.equal(denied.status,403);
console.log(`PASS: ${total(guides)} guides, ${vouchers.length} active promotions, user orders, support create/reply/ownership`);

// Repairs known development seed labels imported with the wrong encoding.
import { spawnSync } from 'node:child_process';
import { GUIDE_CATEGORIES, TRAVEL_GUIDES } from '../src/services/travelGuideData.js';
const quote = s => "'" + s.replaceAll("'", "''") + "'";
const sql = [
  "UPDATE users SET full_name='Người dùng Test' WHERE email='user@test.com' AND full_name LIKE '%Æ%';",
  "UPDATE users SET full_name='Quản trị viên' WHERE email='admin@test.com' AND full_name LIKE '%á%';",
  "UPDATE users SET full_name='Đối tác Test' WHERE email='partner@test.com' AND full_name LIKE '%á%';",
  "UPDATE vouchers SET title='Giảm 10% cho người mới',description='Chỉ áp dụng cho đăng ký mới' WHERE code='NEWUSER10' AND title LIKE '%áº%';",
  "UPDATE vouchers SET title='Giảm 20% cho khách VIP',description='Khách hàng VIP' WHERE code='VIP20' AND title LIKE '%áº%';",
  "UPDATE site_settings SET data_json=JSON_SET(data_json,'$.description','Nền tảng đặt tour, khách sạn, vé vui chơi hàng đầu Việt Nam') WHERE section='general' AND JSON_UNQUOTE(JSON_EXTRACT(data_json,'$.description')) LIKE '%áº%';",
  ...GUIDE_CATEGORIES.map(c=>`UPDATE guide_categories SET label=${quote(c.label)},icon=${quote(c.icon)} WHERE code=${quote(c.id)} AND (label LIKE '%á%' OR label LIKE '%Ã%');`),
  "UPDATE guide_categories SET label='Lữ hành',icon='🧳' WHERE code='lu-hanh' AND label LIKE '%Ã%';",
  "UPDATE guide_categories SET label='Lưu trú',icon='🏨' WHERE code='luu-tru' AND label LIKE '%Æ%';",
  ...TRAVEL_GUIDES.map(g=>`UPDATE travel_guides SET author_name=${quote(g.author.name)},author_avatar=${quote(g.author.avatar)} WHERE slug=${quote(g.slug)} AND author_name LIKE '%áº%';`),
];
const result=spawnSync('docker',['exec','-i','vintravel-mysql','mysql','--default-character-set=utf8mb4','-uroot','-proot','vintravel'],{input:sql.join('\n'),encoding:'utf8'});
if(result.status!==0) throw new Error(result.stderr);
console.log('Repaired known local seed labels; service/article records untouched.');

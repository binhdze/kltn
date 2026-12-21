import { guideImagesFor } from './catalogMedia.js';
// Cẩm nang du lịch - mock data
// Mỗi bài có slug, title, excerpt, content (markdown-ish sections), category, tags, readTime, author, publishedAt, heroImage, gallery

export const GUIDE_CATEGORIES = [
  { id: 'all', label: 'Tất cả', icon: '🧭', color: 'bg-gray-100 text-gray-700' },
  { id: 'diem-den', label: 'Điểm đến', icon: '📍', color: 'bg-blue-100 text-blue-700' },
  { id: 'am-thuc', label: 'Ẩm thực', icon: '🍜', color: 'bg-orange-100 text-orange-700' },
  { id: 'kinh-nghiem', label: 'Kinh nghiệm', icon: '💡', color: 'bg-yellow-100 text-yellow-700' },
  { id: 'lich-trinh', label: 'Lịch trình', icon: '📅', color: 'bg-purple-100 text-purple-700' },
  { id: 'khach-san', label: 'Khách sạn', icon: '🏨', color: 'bg-pink-100 text-pink-700' },
  { id: 'mua-thu', label: 'Mùa & Thời tiết', icon: '🌤️', color: 'bg-cyan-100 text-cyan-700' },
  { id: 'tieng-viet', label: 'Du lịch Việt', icon: '🇻🇳', color: 'bg-red-100 text-red-700' },
];

export const TRAVEL_GUIDES = [
  {
    id: 1,
    slug: 'kinh-nghiem-du-lich-phu-quoc-tu-tuc',
    title: 'Kinh nghiệm du lịch Phú Quốc tự túc 3N2Đ từ A-Z',
    excerpt: 'Tổng hợp mọi thứ bạn cần biết để có chuyến đi Phú Quốc trọn vẹn với chi phí hợp lý: di chuyển, ăn uống, điểm vui chơi và mẹo tiết kiệm.',
    category: 'kinh-nghiem',
    tags: ['Phú Quốc', 'tự túc', '3 ngày 2 đêm', 'mẹo tiết kiệm'],
    readTime: 8,
    publishedAt: '2026-08-10',
    author: { name: 'Minh Anh', avatar: 'https://i.pravatar.cc/150?img=11' },
    heroImage: guideImagesFor('kinh-nghiem-du-lich-phu-quoc-tu-tuc')[0],
    gallery: guideImagesFor('kinh-nghiem-du-lich-phu-quoc-tu-tuc').slice(1),
    sections: [
      {
        heading: '1. Thời điểm lý tưởng',
        body: 'Phú Quốc có 2 mùa rõ rệt: mùa khô (tháng 11 đến tháng 4) là thời điểm tuyệt nhất với biển xanh trong vắt, ít mưa. Mùa mưa (tháng 5 đến tháng 10) giá rẻ hơn nhưng có thể gặp mưa bất chợt. Để có trải nghiệm hoàn hảo, nên đi từ tháng 12 đến tháng 3.'
      },
      {
        heading: '2. Cách di chuyển',
        body: 'Có 2 cách phổ biến: máy bay thẳng tới sân bay Phú Quốc (PQC) từ Hà Nội, Hồ Chí Minh, Đà Nẵng; hoặc phà từ Rạch Giá / Hà Tiên (kéo dài hơn nhưng có thể mang ô tô). Trên đảo, thuê xe máy (150k-200k/ngày) là lựa chọn tiện nhất để tự do khám phá.'
      },
      {
        heading: '3. Điểm tham quan nổi bật',
        body: 'VinWonders Phú Quốc (công viên chủ đề lớn nhất Việt Nam), Grand World, Hòn Thơm, Bãi Sao, Bãi Khem, Nhà tù Phú Quốc, Sunset Sanctuary, Safari Phú Quốc. Mua combo trên VinTravel để tiết kiệm đến 30%.'
      },
      {
        heading: '4. Ăn uống đặc sản',
        body: 'Đừng bỏ qua: gỏi cá trích, nước mắm Phú Quốc, bún quậy, ghẹ Hàm Ninh, sim rừng, rượu sim. Khu chợ đêm Dinh Cậu là điểm ăn uống về đêm sầm uất nhất.'
      },
      {
        heading: '5. Mẹo tiết kiệm',
        body: 'Đặt phòng trước 2-3 tuần vào mùa cao điểm. Mua combo tour + khách sạn thay vì đặt rời. Đi đầu/cuối tuần để tránh giá cao. Mang theo kem chống nắng, mũ, kính râm - trời rất nắng.'
      }
    ]
  },
  {
    id: 2,
    slug: 'top-10-mon-an-nhat-ban-phai-thu',
    title: 'Top 10 món ăn Nhật Bản nhất định phải thử khi du lịch',
    excerpt: 'Sushi, ramen, wagyu, takoyaki… và những món ngon đường phố ít người biết. Cẩm nang ẩm thực Nhật cho người lần đầu đến xứ sở hoa anh đào.',
    category: 'am-thuc',
    tags: ['Nhật Bản', 'ẩm thực', 'sushi', 'ramen'],
    readTime: 6,
    publishedAt: '2026-08-05',
    author: { name: 'Yuki Trần', avatar: 'https://i.pravatar.cc/150?img=23' },
    heroImage: guideImagesFor('top-10-mon-an-nhat-ban-phai-thu')[0],
    gallery: guideImagesFor('top-10-mon-an-nhat-ban-phai-thu').slice(1),
    sections: [
      {
        heading: '1. Sushi & Sashimi',
        body: 'Trải nghiệm sushi tươi ngon nhất tại Tokyo Tsukiji Outer Market hoặc các quán conveyor belt (kaiten-zushi) giá rẻ chỉ từ 100-300 yên/đĩa. Tại Osaka, thử sushi tại quận Sennan.'
      },
      {
        heading: '2. Ramen',
        body: 'Mỗi vùng có một phong cách ramen riêng: Sapporo (miso), Tokyo (shoyu), Hakata (tonkotsu). Một bát ramen đầy đặn chỉ từ 800-1500 yên.'
      },
      {
        heading: '3. Wagyu',
        body: 'Thịt bò Wagyu nổi tiếng với vân mỡ cẩm thạch. Giá dao động từ 3.000-15.000 yên/phần. Kobe, Matsusaka, Omi là 3 vùng wagyu hàng đầu.'
      },
      {
        heading: '4. Takoyaki & Okonomiyaki',
        body: 'Đặc sản Osaka - bánh bạch tuộc viên và bánh xèo Nhật Bản. Ăn ngay tại quầy nóng hổi là tuyệt nhất.'
      },
      {
        heading: '5. Kaiseki',
        body: 'Ẩm thực truyền thống cao cấp với nhiều màn nhỏ trình bày tinh tế. Cần đặt trước và chi phí từ 8.000-30.000 yên/người.'
      }
    ]
  },
  {
    id: 3,
    slug: 'lich-trinh-ha-long-4-ngay-3-dem',
    title: 'Lịch trình Hạ Long 4 ngày 3 đêm: Vịnh, hang động & làng chài',
    excerpt: 'Lịch trình chi tiết từng ngày từ Hà Nội đi Hạ Long, bao gồm tham quan vịnh, hang Sửng Sốt, đảo Ti Tốp, làng chài Cửa Vạn và nhiều hoạt động thú vị.',
    category: 'lich-trinh',
    tags: ['Hạ Long', 'Quảng Ninh', '4 ngày 3 đêm', 'vịnh'],
    readTime: 10,
    publishedAt: '2026-07-28',
    author: { name: 'Hương Giang', avatar: 'https://i.pravatar.cc/150?img=32' },
    heroImage: guideImagesFor('lich-trinh-ha-long-4-ngay-3-dem')[0],
    gallery: guideImagesFor('lich-trinh-ha-long-4-ngay-3-dem').slice(1),
    sections: [
      {
        heading: 'Ngày 1: Hà Nội → Hạ Long',
        body: 'Khởi hành từ Hà Nội lúc 8h, đến Hạ Long khoảng 12h. Ăn trưa hải sản tại Bãi Cháy, chiều tham quan Sun World Hạ Long (cáp treo Nữ Hoàng, khu vui chơi). Tối dạo phố đi bộ Bãi Cháy.'
      },
      {
        heading: 'Ngày 2: Tham quan vịnh',
        body: 'Đi tour vịnh trên du thuyền: hang Sửng Sốt, đảo Ti Tốp (leo 400 bậc lên đỉnh ngắm toàn cảnh), hang Luồn, làng chài Cửa Vạn. Tour bao gồm chèo kayak, câu mực đêm.'
      },
      {
        heading: 'Ngày 3: Đảo Cát Bà / Cát Bà',
        body: 'Ferry sang Cát Bà, tham quan Vườn Quốc gia Cát Bà, leo núi đỉnh Đầu Bò (chỉ dành cho người có sức khỏe). Tối ăn hải sản tại bến Cá Cát Bà.'
      },
      {
        heading: 'Ngày 4: Mua sắm & về Hà Nội',
        body: 'Sáng mua đặc sản Hạ Long (chả mực, hải sản khô, bánh ít ram), trưa về Hà Nội. Tổng chi phí ước tính: 4-6 triệu/người.'
      }
    ]
  },
  {
    id: 4,
    slug: 'chon-khach-san-da-nang-cho-gia-dinh',
    title: 'Cách chọn khách sạn Đà Nẵng phù hợp cho gia đình',
    excerpt: 'Bí quyết chọn khách sạn Đà Nẵng theo vị trí, tiện nghi, giá cả và đánh giá thực tế từ người đã đi. Bao gồm top khách sạn đáng tiền nhất.',
    category: 'khach-san',
    tags: ['Đà Nẵng', 'khách sạn gia đình', 'review'],
    readTime: 7,
    publishedAt: '2026-07-20',
    author: { name: 'Tuấn Kiệt', avatar: 'https://i.pravatar.cc/150?img=51' },
    heroImage: guideImagesFor('chon-khach-san-da-nang-cho-gia-dinh')[0],
    gallery: guideImagesFor('chon-khach-san-da-nang-cho-gia-dinh').slice(1),
    sections: [
      {
        heading: '1. Vị trí quan trọng nhất',
        body: 'Gia đình nên chọn khách sạn ở Mỹ Khê hoặc gần cầu Rồng để tiện di chuyển, gần biển và nhiều nhà hàng. Tránh khu xa trung tâm.'
      },
      {
        heading: '2. Tiện nghi cần có',
        body: 'Phòng family/connecting, hồ bơi trẻ em, buffet sáng, view biển, dịch vụ giữ trẻ. Các khách sạn 4-5* thường có đủ.'
      },
      {
        heading: '3. Top 3 khách sạn đáng tiền',
        body: 'Vinpearl Resort Đà Nẵng (5*, view sông Hàn), Belle Maison Parosand (4*, ngay biển Mỹ Khê), Sala Đà Nẵng Beach (4*, gia đình-friendly).'
      },
      {
        heading: '4. Mẹo tiết kiệm',
        body: 'Đặt phòng trên VinTravel thường có giá tốt hơn trực tiếp từ 10-20%. Đi giữa tuần rẻ hơn cuối tuần 30-50%.'
      }
    ]
  },
  {
    id: 5,
    slug: 'thai-lan-mua-nao-dep-nhat',
    title: 'Thái Lan mùa nào đẹp nhất? Cẩm nang thời tiết chi tiết',
    excerpt: 'Phân tích khí hậu 3 miền Bắc - Trung - Nam Thái Lan theo từng tháng, gợi ý thời điểm lý tưởng cho từng loại hình du lịch.',
    category: 'mua-thu',
    tags: ['Thái Lan', 'thời tiết', 'mùa đẹp nhất'],
    readTime: 5,
    publishedAt: '2026-07-15',
    author: { name: 'Bình Nguyên', avatar: 'https://i.pravatar.cc/150?img=68' },
    heroImage: guideImagesFor('thai-lan-mua-nao-dep-nhat')[0],
    gallery: guideImagesFor('thai-lan-mua-nao-dep-nhat').slice(1),
    sections: [
      {
        heading: 'Miền Bắc (Chiang Mai, Chiang Rai)',
        body: 'Mùa khô (tháng 11 - tháng 2) lý tưởng, mát mẻ 15-25°C. Mùa nóng (tháng 3 - tháng 5) nóng bức 35-40°C. Mùa mưa (tháng 6 - tháng 10) có lễ hội Loy Krathong.'
      },
      {
        heading: 'Miền Trung (Bangkok, Ayutthaya)',
        body: 'Mùa mát (tháng 11 - tháng 2) dễ chịu. Tháng 3-5 rất nóng. Mùa mưa tháng 6-10 nhưng vẫn du lịch được, mưa thường vào chiều tối.'
      },
      {
        heading: 'Miền Nam (Phuket, Krabi, Koh Samui)',
        body: 'Phuket, Krabi: mùa khô tháng 11 - tháng 4 (biển đẹp nhất). Koh Samui: ngược lại, mùa khô tháng 1 - tháng 9.'
      },
      {
        heading: 'Gợi ý thời điểm tốt nhất',
        body: 'Tổng thể, tháng 11 - tháng 2 là thời điểm đẹp nhất cho cả 3 miền. Tránh tháng 4 (Tết Songkran nhiều nơi đóng cửa).'
      }
    ]
  },
  {
    id: 6,
    slug: 'kinh-nghiem-du-lich-sapa-mua-lua',
    title: 'Sapa mùa lúa chín - Kinh nghiệm săn ảnh ruộng bậc thang',
    excerpt: 'Hướng dẫn đi Sapa đúng mùa vàng (tháng 9-10), săn mây Y Tý, khám phá bản làng và chụp ảnh ruộng bậc thang đẹp nhất.',
    category: 'diem-den',
    tags: ['Sapa', 'Lào Cai', 'ruộng bậc thang', 'săn mây'],
    readTime: 9,
    publishedAt: '2026-07-08',
    author: { name: 'Mai Phương', avatar: 'https://i.pravatar.cc/150?img=44' },
    heroImage: guideImagesFor('kinh-nghiem-du-lich-sapa-mua-lua')[0],
    gallery: guideImagesFor('kinh-nghiem-du-lich-sapa-mua-lua').slice(1),
    sections: [
      {
        heading: 'Mùa đẹp nhất',
        body: 'Mùa lúa chín (cuối tháng 9 - đầu tháng 10) vàng óng cả thung lũng. Mùa nước đổ (tháng 5-6) ánh nước lung linh. Săn mây Y Tý tốt nhất tháng 12 - tháng 3.'
      },
      {
        heading: 'Điểm chụp ảnh đẹp',
        body: 'Bản Tả Van, Lao Chải, Bản Cát Cát, Thung lũng Mường Hoa, đỉnh Fansipan. Nên dậy sớm 5h-6h sáng để bắt ánh nắng đầu tiên.'
      },
      {
        heading: 'Lưu ý thời tiết',
        body: 'Sapa lạnh quanh năm, đặc biệt tháng 12-2 có thể xuống 0°C. Mang áo ấm dày, găng tay, khăn len.'
      }
    ]
  },
  {
    id: 7,
    slug: 'checklist-hanh-ly-di-bien',
    title: 'Checklist hành lý đi biển không thể thiếu',
    excerpt: 'Danh sách đầy đủ từ giấy tờ, đồ dùng cá nhân, đồ đi biển đến thuốc men cần thiết. Áp dụng cho Phú Quốc, Nha Trang, Đà Nẵng.',
    category: 'kinh-nghiem',
    tags: ['checklist', 'đi biển', 'hành lý'],
    readTime: 4,
    publishedAt: '2026-07-01',
    author: { name: 'Linh Chi', avatar: 'https://i.pravatar.cc/150?img=29' },
    heroImage: guideImagesFor('checklist-hanh-ly-di-bien')[0],
    gallery: guideImagesFor('checklist-hanh-ly-di-bien').slice(1),
    sections: [
      {
        heading: 'Giấy tờ & tiền',
        body: 'CMND/CCCD, hộ chiếu (nếu đi quốc tế), booking khách sạn, bảo hiểm du lịch, tiền mặt + thẻ ATM. Chụp ảnh lưu bản sao kỹ thuật số.'
      },
      {
        heading: 'Đồ đi biển',
        body: 'Đồ bơi (2 bộ), khăn tắm lớn, dép xỏ ngón, kính bơi, kem chống nắng SPF 50+, mũ rộng vành, áo khoác chống nắng UV.'
      },
      {
        heading: 'Thuốc & sức khỏe',
        body: 'Thuốc say xe, thuốc đau đầu, thuốc tiêu hóa, băng cá nhân, nước rửa tay, kem chống muỗi, thuốc chống dị ứng.'
      },
      {
        heading: 'Đồ công nghệ',
        body: 'Sạc dự phòng, ổ cắm đa năng (nếu đi nước ngoài), camera chống nước, túi chống nước cho điện thoại.'
      }
    ]
  },
  {
    id: 8,
    slug: 'am-thuc-nha-trang-dac-san',
    title: 'Ẩm thực Nha Trang: 15 đặc sản phải thử',
    excerpt: 'Từ bún sứa, nem nướng đến yến sào và sứa biển. Top 15 món ngon Nha Trang kèm địa chỉ ăn uống chính xác từ người địa phương.',
    category: 'am-thuc',
    tags: ['Nha Trang', 'đặc sản', 'ẩm thực'],
    readTime: 8,
    publishedAt: '2026-06-25',
    author: { name: 'Khánh Vy', avatar: 'https://i.pravatar.cc/150?img=15' },
    heroImage: guideImagesFor('am-thuc-nha-trang-dac-san')[0],
    gallery: guideImagesFor('am-thuc-nha-trang-dac-san').slice(1),
    sections: [
      {
        heading: 'Ăn sáng Nha Trang',
        body: 'Bún sứa (bún cá Nha Trang) - quán Bún Cá Lá 50 Yersin. Bánh căn - đường 23/10. Bánh xèo - đường Bạch Đằng.'
      },
      {
        heading: 'Ăn trưa & tối',
        body: 'Nem nướng - ở đường Lê Lợi. Hải sản tươi sống - khu Tháp Bà. Lẩu cá đuối - nhiều quán trên đường Trần Phú.'
      },
      {
        heading: 'Đồ uống & tráng miệng',
        body: 'Yến sào, sứa biển, chè khúc bạch, kem dừa. Mua chả cá Nha Trang làm quà.'
      }
    ]
  },
  {
    id: 9,
    slug: 'visa-chau-au-schengen',
    title: 'Visa Schengen: Hướng dẫn chi tiết cho người Việt',
    excerpt: 'Quy trình xin visa Schengen đầy đủ: chuẩn bị hồ sơ, đặt lịch hẹn, phỏng vấn và các mẹo tăng tỷ lệ đậu.',
    category: 'kinh-nghiem',
    tags: ['visa', 'Schengen', 'Châu Âu'],
    readTime: 12,
    publishedAt: '2026-06-15',
    author: { name: 'Quốc Bảo', avatar: 'https://i.pravatar.cc/150?img=60' },
    heroImage: guideImagesFor('visa-chau-au-schengen')[0],
    gallery: guideImagesFor('visa-chau-au-schengen').slice(1),
    sections: [
      {
        heading: 'Các nước Schengen phổ biến',
        body: 'Pháp, Đức, Ý, Tây Ban Nha, Hà Lan, Bồ Đào Nha là những nước có tỷ lệ đậu visa cao cho người Việt. Nên xin visa ở nước bạn sẽ lưu trú lâu nhất.'
      },
      {
        heading: 'Hồ sơ cần chuẩn bị',
        body: 'Hộ chiếu (còn hạn 6 tháng), form đơn, ảnh 3.5x4.5cm nền trắng, booking vé máy bay, đặt phòng khách sạn, bảo hiểm du lịch (>=30.000 EUR), chứng minh tài chính (sổ tiết kiệm, sao kê ngân hàng), xác nhận công việc.'
      },
      {
        heading: 'Quy trình nộp hồ sơ',
        body: 'Đặt lịch hẹn trực tuyến trên website TLScontact / VFS Global. Đến trung tâm nộp hồ sơ đúng giờ. Phỏng vấn ngắn nếu cần. Thời gian xét duyệt: 15-21 ngày làm việc.'
      }
    ]
  },
  {
    id: 10,
    slug: 'tour-ha-giang-xuyen-viet',
    title: 'Tour Hà Giang 5 ngày: Đồng Văn, Mèo Vạc, Lũng Cú',
    excerpt: 'Hành trình xuyên qua cao nguyên đá Đồng Văn với cột cờ Lũng Cú, dốc Thẩm Mã, Mã Pì Lèng và những con đường đèo huyền thoại.',
    category: 'lich-trinh',
    tags: ['Hà Giang', 'Đồng Văn', 'Mèo Vạc', 'phượt'],
    readTime: 11,
    publishedAt: '2026-06-05',
    author: { name: 'Sơn Tùng', avatar: 'https://i.pravatar.cc/150?img=58' },
    heroImage: guideImagesFor('tour-ha-giang-xuyen-viet')[0],
    gallery: guideImagesFor('tour-ha-giang-xuyen-viet').slice(1),
    sections: [
      {
        heading: 'Mùa đẹp nhất',
        body: 'Tháng 10-11 hoa tam giác mạch nở rộ. Tháng 1-2 mùa hoa mận, hoa đào. Mùa hè tháng 5-8 xanh mát nhưng dễ mưa.'
      },
      {
        heading: 'Lịch trình 5 ngày',
        body: 'Ngày 1: Hà Nội - Hà Giang (300km). Ngày 2: Hà Giang - Quản Bạ - Yên Minh. Ngày 3: Yên Minh - Đồng Văn. Ngày 4: Đồng Văn - Mèo Vạc - Mã Pì Lèng. Ngày 5: Về Hà Nội.'
      },
      {
        heading: 'Phương tiện',
        body: 'Phượt bằng xe máy (kinh nghiệm) hoặc ô tô riêng/tour. Đường đèo nhiều, cần tay lái vững và kinh nghiệm đi đường dài.'
      }
    ]
  },
  {
    id: 11,
    slug: 'kinh-nghiem-du-lich-bali',
    title: 'Bali - Hòn đảo thần thánh: Cẩm nang từ A đến Z',
    excerpt: 'Visa, chuyến bay, khách sạn, điểm đến và những trải nghiệm không thể bỏ qua tại Bali - hòn đảo của các vị thần.',
    category: 'diem-den',
    tags: ['Bali', 'Indonesia', 'visa on arrival'],
    readTime: 10,
    publishedAt: '2026-05-25',
    author: { name: 'Thảo Nguyên', avatar: 'https://i.pravatar.cc/150?img=47' },
    heroImage: guideImagesFor('kinh-nghiem-du-lich-bali')[0],
    gallery: guideImagesFor('kinh-nghiem-du-lich-bali').slice(1),
    sections: [
      {
        heading: 'Visa & Nhập cảnh',
        body: 'Công dân Việt Nam được miễn visa 30 ngày (chính sách thay đổi theo thời điểm, kiểm tra trước khi đi). Mua visa on arrival 35 USD nếu cần.'
      },
      {
        heading: 'Khu vực nên ở',
        body: 'Ubud (văn hóa, yên tĩnh), Seminyak (sôi động, nhà hàng), Canggu (surf, hipster), Nusa Dua (resort cao cấp), Kuta (đông đúc, giá rẻ).'
      },
      {
        heading: 'Điểm tham quan',
        body: 'Đền Tanah Lot, Đền Uluwatu, Tegallalang (ruộng bậc thang), Mount Batur (leo núi lúc bình minh), Tegenungan waterfall, hòn đảo Nusa Penida.'
      }
    ]
  },
  {
    id: 12,
    slug: 'pho-co-hoi-an-must-visit',
    title: 'Phố cổ Hội An: Lịch trình 2 ngày khám phá',
    excerpt: 'Cẩm nang chi tiết khám phá Hội An với đèn lồng, cao lầu, các hội quán và bãi biển An Bàng. Bao gồm tour đêm rằm và lịch học nấu ăn.',
    category: 'diem-den',
    tags: ['Hội An', 'Quảng Nam', 'phố cổ'],
    readTime: 7,
    publishedAt: '2026-05-15',
    author: { name: 'Diệu Linh', avatar: 'https://i.pravatar.cc/150?img=20' },
    heroImage: guideImagesFor('pho-co-hoi-an-must-visit')[0],
    gallery: guideImagesFor('pho-co-hoi-an-must-visit').slice(1),
    sections: [
      {
        heading: 'Ngày 1: Phố cổ',
        body: 'Sáng dạo chợ Hội An, tham quan Chùa Cầu, Hội Quán Phúc Kiến, các ngôi nhà cổ. Chiều thuyền sông Hoài, tối ngắm đèn lồng và thả hoa đăng.'
      },
      {
        heading: 'Ngày 2: Làng nghề & biển',
        body: 'Sáng tham quan làng gốm Thanh Hà, làng mộc Kim Bồng. Chiều tắm biển An Bàng, tối thưởng thức cao lầu, cơm gà Hội An.'
      }
    ]
  },
];

export const FEATURED_GUIDES = TRAVEL_GUIDES.slice(0, 4);

export const POPULAR_TAGS = [
  'Phú Quốc', 'Đà Nẵng', 'Nha Trang', 'Hạ Long', 'Sapa', 'Hà Nội', 'Hội An',
  'Bali', 'Thái Lan', 'Nhật Bản', 'Châu Âu', 'tự túc', 'gia đình', 'mẹo tiết kiệm',
  'ruộng bậc thang', 'visa', 'checklist', 'ẩm thực',
];
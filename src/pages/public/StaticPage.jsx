import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, MapPin, Clock, ExternalLink } from 'lucide-react';
import { useEffect } from 'react';

/**
 * Trang tĩnh dùng cho các link ở footer: /info/:slug
 * Render nội dung hardcoded theo slug (chưa có CMS riêng).
 * Sau này nếu cần CMS, có thể fetch từ /site-pages/:slug mà không phải đổi route.
 */
const STATIC_PAGES = {
  'mobile-app': {
    title: 'Ứng dụng VinTravel',
    subtitle: 'Mang toàn bộ hành trình của bạn lên điện thoại',
    sections: [
      {
        h: 'Bản ứng dụng đang trong giai đoạn thử nghiệm',
        p: 'Ứng dụng VinTravel đã hỗ trợ tìm kiếm dịch vụ, xem chi tiết, lưu yêu thích, đặt chỗ, theo dõi đơn hàng, thanh toán QR, đánh giá, thông báo, chat với đối tác và gửi yêu cầu hỗ trợ.',
      },
      {
        h: 'Cách chạy bản demo',
        p: 'Mở dự án mobile bằng Expo Go trong cùng mạng Wi-Fi với máy chạy backend, sau đó quét mã QR do Expo hiển thị. Bản thử nghiệm chưa được phát hành công khai trên App Store hoặc Google Play.',
      },
      {
        h: 'Đồng bộ tài khoản',
        p: 'Dùng cùng tài khoản VinTravel trên web và ứng dụng để xem chung hồ sơ, danh sách yêu thích, đơn đặt chỗ, thông báo và lịch sử trò chuyện.',
      },
    ],
  },
  about: {
    title: 'Về VinTravel',
    subtitle: 'Nền tảng đặt dịch vụ du lịch thông minh hàng đầu Việt Nam',
    sections: [
      {
        h: 'Câu chuyện của chúng tôi',
        p: 'VinTravel ra đời với sứ mệnh kết nối du khách với những trải nghiệm du lịch tuyệt vời nhất trên khắp Việt Nam và thế giới. Chúng tôi tin rằng mỗi chuyến đi là một câu chuyện đáng nhớ.',
      },
      {
        h: 'Sứ mệnh',
        p: 'Mang đến nền tảng đặt dịch vụ du lịch đáng tin cậy, tiện lợi và minh bạch cho mọi du khách Việt.',
      },
      {
        h: 'Tầm nhìn',
        p: 'Trở thành OTA (Online Travel Agency) số 1 Việt Nam và vươn ra khu vực Đông Nam Á vào năm 2030.',
      },
      {
        h: 'Giá trị cốt lõi',
        p: 'Khách hàng là trọng tâm · Chất lượng là cam kết · Đổi mới sáng tạo · Minh bạch & đáng tin cậy.',
      },
      {
        h: 'Đội ngũ',
        p: 'Hơn 50 nhân sự trẻ trung, nhiệt huyết, giàu kinh nghiệm trong lĩnh vực công nghệ và du lịch.',
      },
    ],
  },
  news: {
    title: 'Tin tức',
    subtitle: 'Cập nhật tin tức du lịch, khuyến mãi và sự kiện mới nhất',
    sections: [
      {
        h: 'Tin tức nổi bật',
        p: 'Theo dõi chúng tôi để cập nhật những tin tức, chương trình khuyến mãi và sự kiện du lịch mới nhất. Mời bạn đón đọc tại mục Cẩm nang và Khuyến mãi trên trang chủ.',
      },
      {
        h: 'Đăng ký nhận tin',
        p: 'Để lại email của bạn trong phần Liên hệ, chúng tôi sẽ gửi những tin tức và ưu đãi hấp dẫn nhất đến bạn.',
      },
    ],
  },
  careers: {
    title: 'Tuyển dụng',
    subtitle: 'Cùng chúng tôi xây dựng nền tảng du lịch số 1 Việt Nam',
    sections: [
      {
        h: 'Cơ hội nghề nghiệp',
        p: 'VinTravel luôn chào đón những tài năng đam mê công nghệ và du lịch. Chúng tôi đang tuyển các vị trí: Kỹ sư phần mềm (Frontend/Backend/Mobile), Chuyên viên kinh doanh, Marketing, Chăm sóc khách hàng, Quản lý sản phẩm.',
      },
      {
        h: 'Văn hóa làm việc',
        p: 'Môi trường trẻ trung, năng động, khuyến khích sáng tạo và phát triển bản thân. Chế độ đãi ngộ cạnh tranh, cơ hội thăng tiến rõ ràng, làm việc hybrid linh hoạt.',
      },
      {
        h: 'Quy trình ứng tuyển',
        p: 'Vòng 1: Sơ tuyển hồ sơ · Vòng 2: Phỏng vấn HR · Vòng 3: Phỏng vấn chuyên môn · Vòng 4: Offer & Onboarding. Thời gian phản hồi: 5-7 ngày làm việc.',
      },
      {
        h: 'Liên hệ ứng tuyển',
        p: 'Gửi CV của bạn về email tuyendung@vintravel.com kèm theo vị trí ứng tuyển. Chúng tôi sẽ phản hồi trong vòng 5 ngày làm việc.',
      },
    ],
  },
  contact: {
    title: 'Liên hệ',
    subtitle: 'Chúng tôi luôn sẵn sàng lắng nghe bạn',
    sections: [
      { h: 'Hotline', p: '1900 1234 (Miễn phí, hoạt động 24/7)', icon: 'phone' },
      { h: 'Email hỗ trợ', p: 'support@vintravel.com · phản hồi trong 24h', icon: 'mail' },
      { h: 'Email kinh doanh', p: 'business@vintravel.com · dành cho đối tác', icon: 'mail' },
      { h: 'Văn phòng', p: 'Tầng 10, Tòa nhà Vincom, 191 Bà Triệu, Hai Bà Trưng, Hà Nội', icon: 'map' },
      { h: 'Văn phòng phía Nam', p: 'Tầng 8, Tòa nhà Bitexco, 2 Hải Triều, Quận 1, TP. Hồ Chí Minh', icon: 'map' },
      { h: 'Thời gian làm việc', p: 'Thứ 2 – Chủ nhật: 8:00 – 22:00', icon: 'clock' },
    ],
  },
  'help-center': {
    title: 'Trung tâm trợ giúp',
    subtitle: 'Mọi thứ bạn cần để sử dụng VinTravel dễ dàng hơn',
    sections: [
      {
        h: 'Bắt đầu với VinTravel',
        p: 'Tạo tài khoản, tìm kiếm dịch vụ, đặt chỗ và thanh toán — tất cả chỉ trong vài phút. Đăng ký tài khoản miễn phí để nhận nhiều ưu đãi hơn.',
      },
      {
        h: 'Đặt dịch vụ',
        p: 'Khám phá hàng nghìn khách sạn, tour, vé máy bay, tàu hỏa, xe khách và hoạt động vui chơi trên khắp Việt Nam. Hỗ trợ so sánh giá và đánh giá thật từ khách hàng.',
      },
      {
        h: 'Thanh toán & Hoàn tiền',
        p: 'Hỗ trợ nhiều phương thức thanh toán: VISA, Mastercard, MoMo, ZaloPay, VNPay, chuyển khoản ngân hàng. Chính sách hoàn tiền rõ ràng, minh bạch theo quy định.',
      },
      {
        h: 'Quản lý đơn hàng',
        p: 'Theo dõi trạng thái đơn hàng, đánh giá dịch vụ, liên hệ nhà cung cấp ngay trong mục "Đơn hàng của tôi". Hỗ trợ in hóa đơn và xuất vé điện tử.',
      },
      {
        h: 'Tài khoản & Bảo mật',
        p: 'Cập nhật thông tin cá nhân, đổi mật khẩu, bật xác thực 2 yếu tố (2FA) để bảo vệ tài khoản của bạn an toàn hơn.',
      },
    ],
  },
  faq: {
    title: 'Câu hỏi thường gặp',
    subtitle: 'Giải đáp nhanh những thắc mắc phổ biến nhất',
    sections: [
      {
        h: '1. Làm thế nào để đặt dịch vụ trên VinTravel?',
        p: 'Tìm kiếm dịch vụ bạn cần → chọn dịch vụ phù hợp → điền thông tin → thanh toán. Sau khi thanh toán thành công, bạn sẽ nhận được xác nhận qua email và SMS.',
      },
      {
        h: '2. Tôi có cần tài khoản để đặt chỗ không?',
        p: 'Có. Bạn cần đăng ký/đăng nhập để quản lý đơn hàng và nhận ưu đãi thành viên. Đăng ký miễn phí chỉ với email hoặc số điện thoại!',
      },
      {
        h: '3. Các phương thức thanh toán được hỗ trợ?',
        p: 'VISA, Mastercard, ví MoMo, ZaloPay, VNPay, chuyển khoản ngân hàng và thanh toán khi nhận dịch vụ (COD) với một số dịch vụ nhất định.',
      },
      {
        h: '4. Chính sách hủy & hoàn tiền?',
        p: 'Tùy theo từng dịch vụ và thời điểm hủy. Xem chi tiết trong mục "Đơn hàng của tôi" → chọn đơn hàng cần hủy. Hoàn tiền trong 3–7 ngày làm việc.',
      },
      {
        h: '5. Làm sao để liên hệ nhà cung cấp?',
        p: 'Vào trang chi tiết đơn hàng, bạn có thể nhắn tin trực tiếp với nhà cung cấp qua hệ thống chat của chúng tôi. Thời gian phản hồi trung bình 15 phút.',
      },
      {
        h: '6. VinTravel có hỗ trợ khách hàng 24/7 không?',
        p: 'Có. Hotline 1900 1234 hoạt động 24/7. Hỗ trợ qua email trong vòng 24 giờ. Chat trực tuyến từ 8:00 đến 22:00 hàng ngày.',
      },
      {
        h: '7. Tôi có nhận hóa đơn VAT không?',
        p: 'Có. Vào chi tiết đơn hàng → "Yêu cầu xuất hóa đơn" và điền thông tin công ty. Hóa đơn điện tử sẽ được gửi qua email trong vòng 24h.',
      },
    ],
  },
  'refund-policy': {
    title: 'Chính sách hoàn tiền',
    subtitle: 'Quy định rõ ràng, minh bạch — bảo vệ quyền lợi khách hàng',
    sections: [
      {
        h: '1. Điều kiện hoàn tiền',
        p: 'Bạn có thể yêu cầu hoàn tiền khi đơn hàng chưa sử dụng hoặc dịch vụ bị hủy bởi nhà cung cấp. Thời gian hoàn tiền: 3–7 ngày làm việc tùy phương thức thanh toán.',
      },
      {
        h: '2. Phí hủy theo thời điểm',
        p: 'Tùy theo chính sách của từng nhà cung cấp và thời điểm hủy: trước 7 ngày → hoàn 90%, trước 3 ngày → hoàn 50%, dưới 24h → không hoàn (trừ trường hợp đặc biệt).',
      },
      {
        h: '3. Quy trình hoàn tiền',
        p: 'Vào mục "Đơn hàng của tôi" → chọn đơn cần hủy → nhấn "Yêu cầu hoàn tiền". Đội ngũ CSKH sẽ xử lý trong 24h làm việc và phản hồi qua email/SMS.',
      },
      {
        h: '4. Phương thức hoàn tiền',
        p: 'Tiền sẽ được hoàn về đúng phương thức thanh toán ban đầu: Ví điện tử (1–24h), thẻ tín dụng (3–7 ngày), chuyển khoản ngân hàng (3–5 ngày).',
      },
      {
        h: '5. Trường hợp đặc biệt',
        p: 'Sự cố thiên tai, dịch bệnh, hoặc nhà cung cấp hủy dịch vụ → hoàn tiền 100% không tính phí. Áp dụng cả khi dịch vụ không đúng cam kết.',
      },
    ],
  },
  'report-issue': {
    title: 'Báo cáo sự cố',
    subtitle: 'Giúp chúng tôi nâng cao chất lượng dịch vụ',
    sections: [
      {
        h: 'Gửi báo cáo',
        p: 'Vui lòng mô tả chi tiết sự cố (đơn hàng, nhà cung cấp, dịch vụ liên quan) qua email support@vintravel.com hoặc gọi hotline 1900 1234. Đính kèm hình ảnh/video nếu có.',
      },
      {
        h: 'Thời gian xử lý',
        p: 'Chúng tôi cam kết phản hồi trong vòng 24 giờ làm việc và xử lý dứt điểm trong 3–5 ngày. Các trường hợp nghiêm trọng sẽ được ưu tiên xử lý trong 4 giờ.',
      },
      {
        h: 'Bảo mật thông tin',
        p: 'Mọi báo cáo đều được bảo mật. Chúng tôi cam kết bảo vệ quyền lợi của người báo cáo trung thực. Không tiết lộ thông tin cá nhân cho bên thứ ba khi chưa có sự đồng ý.',
      },
      {
        h: 'Kênh báo cáo khác',
        p: 'Bạn có thể báo cáo trực tiếp qua chatbot AI ở góc phải màn hình, fanpage Facebook, hoặc nhắn tin trong đơn hàng. Tất cả đều được ghi nhận và theo dõi.',
      },
    ],
  },
  terms: {
    title: 'Điều khoản sử dụng',
    subtitle: 'Cập nhật lần cuối: 18/09/2026',
    sections: [
      {
        h: '1. Chấp nhận điều khoản',
        p: 'Bằng việc truy cập và sử dụng VinTravel, bạn đồng ý tuân thủ các điều khoản và điều kiện được nêu dưới đây. Nếu không đồng ý, vui lòng ngừng sử dụng dịch vụ.',
      },
      {
        h: '2. Tài khoản người dùng',
        p: 'Bạn chịu trách nhiệm bảo mật thông tin tài khoản và mật khẩu. Mọi hoạt động dưới tài khoản của bạn đều thuộc trách nhiệm của bạn. VinTravel không chịu trách nhiệm cho tổn thất do lộ mật khẩu.',
      },
      {
        h: '3. Đặt dịch vụ & Thanh toán',
        p: 'VinTravel là nền tảng kết nối. Giá dịch vụ, điều kiện và chính sách hủy do nhà cung cấp quyết định và hiển thị trước khi bạn thanh toán. Bạn cần đọc kỹ trước khi xác nhận.',
      },
      {
        h: '4. Quyền và nghĩa vụ',
        p: 'VinTravel có quyền từ chối dịch vụ với tài khoản vi phạm, gian lận hoặc có hành vi gây hại. Người dùng có quyền khiếu nại, yêu cầu hoàn tiền theo chính sách đã công bố.',
      },
      {
        h: '5. Giới hạn trách nhiệm',
        p: 'VinTravel không chịu trách nhiệm về chất lượng dịch vụ do nhà cung cấp cung cấp, nhưng sẽ hỗ trợ giải quyết tranh chấp giữa hai bên theo chính sách bảo vệ khách hàng.',
      },
      {
        h: '6. Thay đổi điều khoản',
        p: 'Chúng tôi có thể cập nhật điều khoản bất kỳ lúc nào. Việc tiếp tục sử dụng đồng nghĩa với việc chấp nhận điều khoản mới. Các thay đổi quan trọng sẽ được thông báo qua email.',
      },
      {
        h: '7. Luật áp dụng',
        p: 'Điều khoản này được điều chỉnh bởi pháp luật Việt Nam. Mọi tranh chấp phát sinh sẽ được giải quyết tại Tòa án có thẩm quyền tại Hà Nội.',
      },
    ],
  },
  privacy: {
    title: 'Chính sách bảo mật',
    subtitle: 'Cam kết bảo vệ thông tin cá nhân của bạn',
    sections: [
      {
        h: '1. Thông tin thu thập',
        p: 'Chúng tôi thu thập: họ tên, email, số điện thoại, lịch sử đặt chỗ, lịch sử duyệt web (cookies) để nâng cao trải nghiệm người dùng và cung cấp dịch vụ tốt hơn.',
      },
      {
        h: '2. Mục đích sử dụng',
        p: 'Xử lý đơn hàng, hỗ trợ khách hàng, gửi thông báo khuyến mãi (nếu đăng ký), cải thiện dịch vụ và ngăn chặn gian lận. Không sử dụng thông tin cho mục đích khác ngoài đã nêu.',
      },
      {
        h: '3. Chia sẻ thông tin',
        p: 'Chúng tôi chỉ chia sẻ thông tin với nhà cung cấp dịch vụ khi cần thiết để thực hiện đơn hàng. Không bán thông tin cho bên thứ ba vì mục đích thương mại.',
      },
      {
        h: '4. Bảo mật',
        p: 'Hệ thống sử dụng mã hóa SSL/TLS, JWT cho xác thực, mật khẩu được hash với BCrypt. Dữ liệu được lưu trữ tại máy chủ an toàn, có sao lưu định kỳ và giám sát 24/7.',
      },
      {
        h: '5. Quyền của bạn',
        p: 'Bạn có quyền truy cập, chỉnh sửa, xóa thông tin cá nhân bất kỳ lúc nào trong phần Tài khoản. Bạn cũng có quyền yêu cầu xuất dữ liệu hoặc rút lại sự đồng ý.',
      },
      {
        h: '6. Cookie & theo dõi',
        p: 'Chúng tôi sử dụng cookie để ghi nhớ tùy chọn và phân tích hành vi người dùng. Bạn có thể tắt cookie trong cài đặt trình duyệt, một số tính năng có thể bị ảnh hưởng.',
      },
      {
        h: '7. Liên hệ',
        p: 'Mọi câu hỏi về bảo mật xin gửi về privacy@vintravel.com. Chúng tôi cam kết phản hồi trong vòng 7 ngày làm việc.',
      },
    ],
  },
  cookies: {
    title: 'Chính sách cookie',
    subtitle: 'Cách VinTravel sử dụng cookie và công nghệ tương tự',
    sections: [
      {
        h: 'Cookie là gì?',
        p: 'Cookie là tệp văn bản nhỏ được lưu trên thiết bị của bạn khi truy cập website. Cookie giúp chúng tôi nhận diện bạn và ghi nhớ tùy chọn của bạn qua các lần truy cập.',
      },
      {
        h: 'Các loại cookie chúng tôi sử dụng',
        p: 'Cookie cần thiết (đăng nhập, giỏ hàng, bảo mật), cookie phân tích (Google Analytics, Mixpanel), cookie tiếp thị (hiển thị quảng cáo phù hợp), và cookie tùy chọn (ngôn ngữ, theme).',
      },
      {
        h: 'Quản lý cookie',
        p: 'Bạn có thể tắt cookie trong phần cài đặt trình duyệt. Lưu ý: tắt cookie có thể ảnh hưởng đến trải nghiệm sử dụng, một số tính năng có thể không hoạt động đúng.',
      },
      {
        h: 'Cookie của bên thứ ba',
        p: 'Một số cookie được đặt bởi các dịch vụ bên thứ ba như Google Analytics, Facebook Pixel. Các bên này có chính sách bảo mật riêng mà bạn nên tham khảo.',
      },
      {
        h: 'Thời hạn cookie',
        p: 'Cookie phiên (session) bị xóa khi đóng trình duyệt. Cookie bền vững (persistent) có thời hạn từ 30 ngày đến 2 năm tùy mục đích sử dụng.',
      },
    ],
  },
};

const ICONS = {
  phone: Phone,
  mail: Mail,
  map: MapPin,
  clock: Clock,
};

export default function StaticPage() {
  const { slug } = useParams();
  const page = STATIC_PAGES[slug];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  useEffect(() => {
    if (page?.title) document.title = `${page.title} · VinTravel`;
    return () => { document.title = 'VinTravel'; };
  }, [page]);

  if (!page) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <ExternalLink className="text-gray-400" size={32} />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Trang không tồn tại</h1>
        <p className="text-gray-500 mb-6">Nội dung bạn tìm kiếm chưa được cập nhật hoặc đã được di chuyển.</p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <ArrowLeft size={16} /> Về trang chủ
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-b from-gray-50 to-white min-h-[calc(100vh-200px)]">
      {/* Hero banner */}
      <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 text-white">
        <div className="container mx-auto px-4 py-12 md:py-16">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-white/80 hover:text-white mb-4"
          >
            <ArrowLeft size={14} /> Về trang chủ
          </Link>
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-3">{page.title}</h1>
          <p className="text-white/85 text-base md:text-lg max-w-3xl">{page.subtitle}</p>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 -mt-8 md:-mt-10 pb-12 relative z-10">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 md:p-10 max-w-4xl mx-auto">
          <div className="space-y-7">
            {page.sections.map((s, idx) => {
              const Icon = s.icon ? ICONS[s.icon] : null;
              return (
                <div key={idx} className="border-b last:border-b-0 border-gray-100 pb-6 last:pb-0">
                  <h2 className="text-lg md:text-xl font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    {Icon && <Icon size={20} className="text-blue-600 flex-shrink-0" />}
                    {s.h}
                  </h2>
                  <p className="text-gray-700 leading-relaxed">{s.p}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Contact CTA for support-like pages */}
        {(slug === 'help-center' || slug === 'faq' || slug === 'contact' || slug === 'report-issue') && (
          <div className="mt-10 max-w-4xl mx-auto p-6 md:p-8 bg-gradient-to-r from-blue-50 via-white to-orange-50 rounded-2xl border border-blue-100 text-center">
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Vẫn cần hỗ trợ?</h3>
            <p className="text-gray-600 mb-6">Đội ngũ CSKH luôn sẵn sàng giúp bạn 24/7</p>
            <div className="flex flex-wrap justify-center gap-3">
              <a
                href="tel:19001234"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                <Phone size={16} /> 1900 1234
              </a>
              <a
                href="mailto:support@vintravel.com"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition"
              >
                <Mail size={16} /> support@vintravel.com
              </a>
            </div>
          </div>
        )}

        {/* Back to home */}
        <div className="mt-8 max-w-4xl mx-auto text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600 transition"
          >
            <ArrowLeft size={14} /> Quay lại trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
}

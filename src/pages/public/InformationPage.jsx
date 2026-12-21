import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';

const PAGES = {
  about: {
    title: 'Về VinTravel',
    intro: 'VinTravel là nền tảng hỗ trợ tìm kiếm, so sánh và quản lý dịch vụ du lịch trên một giao diện thống nhất.',
    items: ['Tìm khách sạn, tour, hoạt động và phương tiện di chuyển', 'Lưu dịch vụ yêu thích và quản lý đặt chỗ', 'Kết nối người dùng với các đối tác cung cấp dịch vụ'],
  },
  careers: {
    title: 'Cơ hội hợp tác',
    intro: 'VinTravel hiện tiếp nhận đề nghị hợp tác từ nhà cung cấp dịch vụ du lịch và cộng tác viên nội dung.',
    items: ['Đối tác có thể gửi hồ sơ trực tuyến', 'Dịch vụ chỉ hiển thị sau khi được duyệt', 'Liên hệ bộ phận hỗ trợ để biết yêu cầu hồ sơ'],
  },
  refund: {
    title: 'Chính sách hủy và hoàn tiền',
    intro: 'Điều kiện hủy và hoàn tiền phụ thuộc vào từng dịch vụ và thời điểm gửi yêu cầu.',
    items: ['Kiểm tra điều kiện của đơn trước khi xác nhận', 'Gửi yêu cầu từ chi tiết đơn hoặc trung tâm hỗ trợ', 'Khoản hoàn được xử lý sau khi đối tác và quản trị viên xác nhận'],
  },
  terms: {
    title: 'Điều khoản sử dụng',
    intro: 'Khi sử dụng VinTravel, người dùng cần cung cấp thông tin đặt chỗ chính xác và tuân thủ điều kiện của nhà cung cấp.',
    items: ['Không sử dụng tài khoản của người khác', 'Không tạo đơn giả hoặc lạm dụng mã khuyến mãi', 'Giá và tình trạng dịch vụ được xác nhận tại thời điểm đặt'],
  },
  privacy: {
    title: 'Chính sách bảo mật',
    intro: 'VinTravel chỉ sử dụng thông tin tài khoản và đặt chỗ để cung cấp, vận hành và hỗ trợ dịch vụ.',
    items: ['Mật khẩu được lưu dưới dạng mã hóa một chiều', 'Dữ liệu cá nhân chỉ hiển thị trong phạm vi cần thiết', 'Người dùng có thể cập nhật thông tin trong trang Tài khoản'],
  },
  cookies: {
    title: 'Chính sách cookie',
    intro: 'Ứng dụng sử dụng dữ liệu lưu trữ của trình duyệt để duy trì phiên đăng nhập và các lựa chọn trên thiết bị.',
    items: ['Phiên đăng nhập được xác minh lại với máy chủ', 'Giỏ hàng và một số tùy chọn được lưu trên thiết bị', 'Đăng xuất sẽ xóa thông tin phiên đăng nhập'],
  },
};

export default function InformationPage() {
  const { page } = useParams();
  const content = PAGES[page] || PAGES.about;

  return (
    <div className="bg-white">
      <section className="border-b border-gray-200 bg-[var(--color-neutral-50)]">
        <div className="container mx-auto max-w-4xl px-4 py-12">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-blue-700 mb-5"><ArrowLeft size={16} />Trang chủ</Link>
          <h1 className="text-3xl font-bold text-gray-950">{content.title}</h1>
          <p className="mt-4 max-w-2xl text-[var(--color-text-secondary)] leading-7">{content.intro}</p>
        </div>
      </section>
      <section className="container mx-auto max-w-4xl px-4 py-10">
        <div className="space-y-4">
          {content.items.map(item => (
            <div key={item} className="flex items-start gap-3 border-b border-gray-100 pb-4">
              <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-green-600" />
              <p className="text-[var(--color-text-secondary)]">{item}</p>
            </div>
          ))}
        </div>
        <p className="mt-8 text-sm text-[var(--color-text-tertiary)]">Cần hỗ trợ thêm? <Link to="/support" className="font-medium text-blue-700">Liên hệ trung tâm hỗ trợ</Link>.</p>
      </section>
    </div>
  );
}

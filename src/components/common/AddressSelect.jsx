import { useState, useEffect } from 'react';
import { MapPin, ChevronDown, Loader2 } from 'lucide-react';
import { getProvinces, getDistricts, getWards, buildAddress } from '../../services/addressService';

/**
 * Component chọn địa chỉ Việt Nam theo cấp: Tỉnh/Thành phố → Quận/Huyện → Phường/Xã + Địa chỉ đường
 *
 * Lưu ý về format dữ liệu từ provinces.open-api.vn:
 *   - Province:  name = "Thành phố Hà Nội" / "Tỉnh Hà Giang" (đã có prefix)
 *                 division_type = "thành phố trung ương" / "tỉnh"
 *   - District:  name = "Quận Ba Đình" / "Huyện..." (đã có prefix)
 *                 division_type = "quận" / "huyện"
 *   - Ward:      name = "Phường..." / "Xã..." (đã có prefix)
 *                 division_type = "phường" / "xã"
 *
 * Vì vậy hiển thị chỉ cần dùng `name`, KHÔNG concat thêm division_type
 * (nếu không sẽ bị trùng: "thành phố trung ương Thành phố Hà Nội").
 *
 * Props:
 *   value             — chuỗi địa chỉ đầy đủ (dùng để parse khi edit)
 *   onChange          — callback(value: string), gọi khi địa chỉ thay đổi
 *   onCityChange      — optional callback(provinceName: string) khi chọn tỉnh
 *   error             — thông báo lỗi
 *   label             — nhãn field (mặc định: "Địa chỉ")
 *   placeholder       — placeholder cho ô nhập đường
 *   required          — có bắt buộc không
 *   color             — màu accent: 'orange' (mặc định) hoặc 'blue'
 */
export default function AddressSelect({
  value = '',
  onChange,
  onCityChange,
  error,
  label = 'Địa chỉ',
  placeholder = 'Số nhà, tên đường (VD: 123 Nguyễn Trãi)',
  required = false,
  color = 'orange',
}) {
  const ringColor = color === 'blue' ? '[#0A68FF]' : '[#FF6B35]';
  const ringClass = `focus:ring-2 focus:ring-[${ringColor}]`;

  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [wards, setWards] = useState([]);

  const [selectedProvince, setSelectedProvince] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedWard, setSelectedWard] = useState('');
  const [street, setStreet] = useState('');

  const [loadingProvinces, setLoadingProvinces] = useState(true);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingWards, setLoadingWards] = useState(false);

  // Tải danh sách tỉnh/thành phố khi mount
  useEffect(() => {
    getProvinces().then((data) => {
      setProvinces(data);
      setLoadingProvinces(false);
    });
  }, []);

  // Khi chọn tỉnh → tải quận/huyện
  useEffect(() => {
    if (!selectedProvince) {
      setDistricts([]);
      setWards([]);
      setSelectedDistrict('');
      setSelectedWard('');
      return;
    }
    setLoadingDistricts(true);
    setSelectedDistrict('');
    setSelectedWard('');
    setWards([]);
    getDistricts(selectedProvince).then((data) => {
      setDistricts(data);
      setLoadingDistricts(false);
    });
  }, [selectedProvince]);

  // Khi chọn quận → tải phường/xã
  useEffect(() => {
    if (!selectedDistrict) {
      setWards([]);
      setSelectedWard('');
      return;
    }
    setLoadingWards(true);
    setSelectedWard('');
    getWards(selectedDistrict).then((data) => {
      setWards(data);
      setLoadingWards(false);
    });
  }, [selectedDistrict]);

  // Sync giá trị ra ngoài
  useEffect(() => {
    const provinceObj = provinces.find((p) => String(p.code) === String(selectedProvince));
    const districtObj = districts.find((d) => String(d.code) === String(selectedDistrict));
    const wardObj = wards.find((w) => String(w.code) === String(selectedWard));

    // API đã trả về `name` kèm prefix sẵn ("Thành phố Hà Nội", "Quận Ba Đình", "Phường X")
    // → KHÔNG thêm division_type để tránh trùng ("thành phố trung ương Thành phố Hà Nội").
    const full = buildAddress({
      street,
      wardName: wardObj?.name || '',
      districtName: districtObj?.name || '',
      provinceName: provinceObj?.name || '',
    });

    if (onChange) onChange(full);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedProvince, selectedDistrict, selectedWard, street]);

  // Lắng nghe thay đổi tỉnh để callback city (dùng cho form có cần lưu riêng city)
  useEffect(() => {
    if (!onCityChange) return;
    const provinceObj = provinces.find((p) => String(p.code) === String(selectedProvince));
    onCityChange(provinceObj?.name || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedProvince]);

  return (
    <div>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      <div className="space-y-3">
        {/* Row 1: Tỉnh/Thành phố */}
        <div className="relative">
          <select
            value={selectedProvince}
            onChange={(e) => setSelectedProvince(e.target.value)}
            disabled={loadingProvinces}
            className={`w-full px-4 py-3.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-0 ${color === 'blue' ? 'focus:ring-[#0A68FF]' : 'focus:ring-[#FF6B35]'} focus:border-transparent transition-all bg-white text-gray-700 appearance-none pr-10`}
          >
            <option value="">
              {loadingProvinces ? 'Đang tải tỉnh/thành phố...' : '— Chọn Tỉnh / Thành phố —'}
            </option>
            {provinces.map((p) => (
              <option key={p.code} value={p.code}>
                {p.name}
              </option>
            ))}
          </select>
          {loadingProvinces ? (
            <Loader2 size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 animate-spin" />
          ) : (
            <ChevronDown size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          )}
        </div>

        {/* Row 2: Quận/Huyện */}
        <div className="relative">
          <select
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
            disabled={!selectedProvince || loadingDistricts}
            className={`w-full px-4 py-3.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-0 ${color === 'blue' ? 'focus:ring-[#0A68FF]' : 'focus:ring-[#FF6B35]'} focus:border-transparent transition-all bg-white text-gray-700 appearance-none pr-10 disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed`}
          >
            <option value="">
              {loadingDistricts ? 'Đang tải quận/huyện...' : '— Chọn Quận / Huyện —'}
            </option>
            {districts.map((d) => (
              <option key={d.code} value={d.code}>
                {d.name}
              </option>
            ))}
          </select>
          {loadingDistricts ? (
            <Loader2 size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 animate-spin" />
          ) : (
            <ChevronDown size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          )}
        </div>

        {/* Row 3: Phường/Xã */}
        <div className="relative">
          <select
            value={selectedWard}
            onChange={(e) => setSelectedWard(e.target.value)}
            disabled={!selectedDistrict || loadingWards}
            className={`w-full px-4 py-3.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-0 ${color === 'blue' ? 'focus:ring-[#0A68FF]' : 'focus:ring-[#FF6B35]'} focus:border-transparent transition-all bg-white text-gray-700 appearance-none pr-10 disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed`}
          >
            <option value="">
              {loadingWards ? 'Đang tải phường/xã...' : '— Chọn Phường / Xã —'}
            </option>
            {wards.map((w) => (
              <option key={w.code} value={w.code}>
                {w.name}
              </option>
            ))}
          </select>
          {loadingWards ? (
            <Loader2 size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 animate-spin" />
          ) : (
            <ChevronDown size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          )}
        </div>

        {/* Row 4: Địa chỉ đường */}
        <div className="relative">
          <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={street}
            onChange={(e) => setStreet(e.target.value)}
            placeholder={placeholder}
            className={`w-full pl-11 pr-4 py-3.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-0 ${color === 'blue' ? 'focus:ring-[#0A68FF]' : 'focus:ring-[#FF6B35]'} focus:border-transparent transition-all`}
          />
        </div>
      </div>

      {error && (
        <p className="mt-2 text-sm text-red-500">{error}</p>
      )}

      {/* Preview */}
      {value && (
        <p className="mt-2 text-xs text-gray-500">
          📍 {value}
        </p>
      )}
    </div>
  );
}

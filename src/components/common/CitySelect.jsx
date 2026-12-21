import { useState, useEffect, useMemo, useRef } from 'react';
import { MapPin, ChevronDown, Search, Loader2 } from 'lucide-react';
import { getProvinces } from '../../services/addressService';

/**
 * Chọn Tỉnh/Thành phố Việt Nam cho dịch vụ.
 *
 * Hai chế độ:
 *   1. Dùng provinces.open-api.vn (default — cho form Partner có cascading chuẩn)
 *   2. Dùng destinations prop (từ API BE /destinations — đồng bộ với destinationId)
 *
 * Props:
 *   value          number id (nếu destinations) hoặc string name (nếu provinces)
 *   onChange       callback(destObj) — dest có { id, name, slug, ... }
 *   destinations   array từ BE (optional — nếu có thì dùng, fallback về provinces)
 *   label, required, placeholder, error
 */
export default function CitySelect({
  value,
  onChange,
  destinations = [],
  label,
  required = false,
  placeholder = 'Chọn Tỉnh/Thành phố',
  error = '',
}) {
  const [provinces, setProvinces] = useState([]);
  const [loading, setLoading] = useState(destinations.length === 0);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef(null);

  // Chọn nguồn dữ liệu: ưu tiên destinations từ BE
  const data = useMemo(() => {
    if (destinations && destinations.length > 0) {
      return destinations.map((d) => ({
        id: d.id,
        publicId: d.publicId,
        name: d.name,
        slug: d.slug,
      }));
    }
    return provinces.map((p) => ({ id: p.code, name: p.name, slug: p.code }));
  }, [destinations, provinces]);

  useEffect(() => {
    if (destinations.length > 0) return; // BE đã cung cấp
    let mounted = true;
    getProvinces().then((d) => {
      if (!mounted) return;
      setProvinces(d || []);
      setLoading(false);
    });
    return () => { mounted = false; };
  }, [destinations.length]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Sync query hiển thị theo value
  useEffect(() => {
    if (!value) {
      setQuery('');
      return;
    }
    const found = data.find((d) => String(d.id) === String(value));
    setQuery(found?.name || '');
  }, [value, data]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data;
    const stripped = q.replace(/^(thành phố|tỉnh|tp\.?|tp)\s+/i, '');
    return data.filter((p) => {
      const name = (p.name || '').toLowerCase();
      if (name.includes(q)) return true;
      const strippedName = name.replace(/^(thành phố|tỉnh|tp\.?|tp)\s+/i, '');
      return strippedName.includes(stripped);
    });
  }, [data, query]);

  const handlePick = (p) => {
    onChange?.(p);
    setQuery(p.name);
    setOpen(false);
  };

  return (
    <div ref={wrapRef} className="relative">
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label}{required && <span className="text-red-500"> *</span>}
        </label>
      )}

      <div
        className={`flex items-center gap-2 w-full px-4 py-2.5 border rounded-xl bg-white cursor-text transition-all
          ${error ? 'border-red-400' : 'border-gray-200 hover:border-gray-300'}
          ${open ? 'ring-2 ring-[#FF6436]/20 border-[#FF6436]/40' : ''}
        `}
        onClick={() => setOpen(true)}
      >
        <MapPin size={16} className="text-gray-400 shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          autoComplete="off"
          className="flex-1 bg-transparent outline-none text-sm text-gray-900 placeholder:text-gray-400"
        />
        {loading ? (
          <Loader2 size={16} className="text-gray-400 animate-spin" />
        ) : (
          <ChevronDown
            size={16}
            className={`text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}
          />
        )}
      </div>

      {open && !loading && (
        <div className="absolute z-30 mt-1 w-full max-h-64 overflow-y-auto bg-white border border-gray-200 rounded-xl shadow-lg">
          {filtered.length === 0 ? (
            <div className="px-4 py-3 text-sm text-gray-500 flex items-center gap-2">
              <Search size={14} />
              Không tìm thấy tỉnh/thành phố
            </div>
          ) : (
            filtered.map((p) => {
              const isActive = String(value) === String(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handlePick(p)}
                  className={`w-full text-left px-4 py-2 text-sm hover:bg-orange-50 flex items-center gap-2
                    ${isActive ? 'bg-orange-50 text-[#FF6436] font-semibold' : 'text-gray-700'}
                  `}
                >
                  <MapPin size={12} className="text-gray-400" />
                  {p.name}
                </button>
              );
            })
          )}
        </div>
      )}

      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}

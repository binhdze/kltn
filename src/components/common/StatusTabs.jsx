/**
 * StatusTabs - bộ lọc trạng thái dạng thẻ bo tròn.
 * Dùng cho bảng Admin/Partner, hỗ trợ hiển thị số lượng trên từng thẻ.
 */
export default function StatusTabs({
  tabs = [],              // [{ key, label, count?, accent? }]
  active,
  onChange,
  className = '',
}) {
  return (
    <div className={`flex items-center gap-1 overflow-x-auto pb-1 scrollbar-hide ${className}`} role="tablist" aria-label="Bộ lọc trạng thái">
      {tabs.map((tab) => {
        const isActive = active === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange?.(tab.key)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
              isActive
                ? 'bg-[var(--color-brand)] text-white shadow-sm'
                : 'bg-[var(--color-neutral-100)] text-[var(--color-text-secondary)] hover:bg-[var(--color-neutral-200)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            {tab.label}
            {typeof tab.count === 'number' && (
              <span className={`text-xs px-1.5 py-0.5 rounded-full ${isActive ? 'bg-white/20 text-white' : 'bg-white text-[var(--color-text-tertiary)]'}`}>
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

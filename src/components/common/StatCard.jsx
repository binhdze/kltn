import { motion } from 'framer-motion';
import { ArrowUp, ArrowDown } from 'lucide-react';
import { isValidElement, cloneElement } from 'react';

// StatCard chấp nhận icon theo 2 dạng:
//  - Component: icon={SomeIcon}
//  - JSX element: icon={<SomeIcon className="text-blue-500" />}
function renderIcon(icon, defaultSize = 24, className = '') {
  if (!icon) return null;
  if (isValidElement(icon)) {
    // Trộn className của prop với className mặc định
    const mergedClass = [icon.props.className, className].filter(Boolean).join(' ');
    return cloneElement(icon, {
      size: icon.props.size ?? defaultSize,
      className: mergedClass || undefined,
    });
  }
  // icon là component (function/class)
  const IconComponent = icon;
  return <IconComponent size={defaultSize} className={className || undefined} />;
}

export default function StatCard({
  icon: Icon,
  label,
  value,
  growth,
  color = 'bg-[#0A68FF]',
  iconBg = 'bg-blue-50',
  iconColor = 'text-blue-500',
  className = ''
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-white rounded-2xl p-6 shadow-sm ${className}`}
    >
      <div className="flex items-start justify-between">
        <div className={`w-12 h-12 ${iconBg} rounded-xl flex items-center justify-center`}>
          {renderIcon(Icon, 24, iconColor)}
        </div>
        {growth !== undefined && (
          <div className={`flex items-center gap-1 text-sm font-medium ${
            growth >= 0 ? 'text-green-600' : 'text-red-600'
          }`}>
            {growth >= 0 ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
            {Math.abs(growth)}%
          </div>
        )}
      </div>
      <p className="text-3xl font-bold text-gray-900 mt-4">{value}</p>
      <p className="text-gray-500 text-sm mt-1">{label}</p>
    </motion.div>
  );
}

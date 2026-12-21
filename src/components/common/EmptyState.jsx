import { motion } from 'framer-motion';
import { Search, Wifi, AlertCircle, Inbox } from 'lucide-react';
import { isValidElement, cloneElement } from 'react';

const icons = {
  search: Search,
  wifi: Wifi,
  error: AlertCircle,
  default: Inbox,
};

function renderIcon(icon, defaultSize = 40) {
  if (!icon) return null;
  if (isValidElement(icon)) {
    return cloneElement(icon, { size: icon.props.size ?? defaultSize });
  }
  const IconComponent = icon;
  return <IconComponent size={defaultSize} />;
}

export default function EmptyState({
  icon = 'default',
  title = 'Không có dữ liệu',
  description = '',
  action = null,
  className = '',
}) {
  // Nếu icon là string thì map, nếu là component/JSX thì render trực tiếp
  const Icon = typeof icon === 'string' ? icons[icon] || icons.default : icon;
  const renderedIcon = typeof icon === 'string' ? (
    <Icon size={40} className="text-gray-400" />
  ) : (
    renderIcon(icon, 40)
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex flex-col items-center justify-center py-16 px-6 text-center ${className}`}
    >
      <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
        {renderedIcon}
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      {description && (
        <p className="text-gray-500 mb-6 max-w-md">{description}</p>
      )}
      {action || null}
    </motion.div>
  );
}

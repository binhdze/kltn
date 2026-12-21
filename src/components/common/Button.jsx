import { forwardRef, isValidElement, cloneElement } from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

const variants = {
  primary: 'bg-[#0A68FF] text-white hover:bg-[#0052CC] focus:ring-[#0A68FF]',
  secondary: 'bg-[#FF6B35] text-white hover:bg-[#E85A2A] focus:ring-[#FF6B35]',
  outline: 'border-2 border-[#0A68FF] text-[#0A68FF] hover:bg-[#E8F1FF] focus:ring-[#0A68FF]',
  ghost: 'text-gray-600 hover:bg-gray-100 focus:ring-gray-300',
  danger: 'bg-red-500 text-white hover:bg-red-600 focus:ring-red-500',
  success: 'bg-green-500 text-white hover:bg-green-600 focus:ring-green-500',
};

const sizes = {
  xs: 'px-2 py-1 text-xs',
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-6 py-3 text-base',
  xl: 'px-8 py-4 text-lg',
};

// Helper to render icon - supports both component and element
const renderIcon = (icon, defaultSize = 18) => {
  if (!icon) return null;
  if (isValidElement(icon)) {
    return cloneElement(icon, { className: `${icon.props.className || ''} w-4 h-4`.trim() });
  }
  if (typeof icon === 'function' || typeof icon === 'object') {
    const IconComponent = icon;
    return <IconComponent className="w-4 h-4" />;
  }
  return null;
};

const Button = forwardRef(({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  isDisabled = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  className = '',
  fullWidth = false,
  type = 'button',
  ...props
}, ref) => {
  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={isDisabled || isLoading}
      whileHover={{ scale: isDisabled ? 1 : 1.02 }}
      whileTap={{ scale: isDisabled ? 1 : 0.98 }}
      className={`
        inline-flex items-center justify-center gap-2 font-medium rounded-xl
        transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2
        disabled:opacity-50 disabled:cursor-not-allowed
        ${variants[variant]}
        ${sizes[size]}
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : LeftIcon ? (
        renderIcon(LeftIcon)
      ) : null}
      {children}
      {!isLoading && RightIcon && renderIcon(RightIcon)}
    </motion.button>
  );
});

Button.displayName = 'Button';

export default Button;

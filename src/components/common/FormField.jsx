import React from 'react';
import { useFormContext } from 'react-hook-form';
import { AlertCircle } from 'lucide-react';

export function FormField({
  name,
  label,
  type = 'text',
  placeholder,
  required = false,
  disabled = false,
  rows,
  options,
  className = '',
  hint,
  accept,
  children,
  ...rest
}) {
  const {
    register,
    formState: { errors },
  } = useFormContext();
  const error = errors[name]?.message;
  const fieldId = `field-${name}`;

  const baseInputClass = `w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition ${
    error ? 'border-red-500' : 'border-gray-300'
  } ${disabled ? 'bg-gray-100 cursor-not-allowed' : ''}`;

  const renderInput = () => {
    if (children) return children;
    if (type === 'textarea') {
      return (
        <textarea
          id={fieldId}
          rows={rows || 4}
          placeholder={placeholder}
          disabled={disabled}
          className={`${baseInputClass} ${className}`}
          {...register(name)}
          {...rest}
        />
      );
    }
    if (type === 'select') {
      return (
        <select
          id={fieldId}
          disabled={disabled}
          className={`${baseInputClass} ${className}`}
          {...register(name)}
          {...rest}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options?.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      );
    }
    return (
      <input
        id={fieldId}
        type={type}
        placeholder={placeholder}
        disabled={disabled}
        accept={accept}
        className={`${baseInputClass} ${className}`}
        {...register(name)}
        {...rest}
      />
    );
  };

  return (
    <div className="mb-4">
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-medium text-gray-700 mb-1">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      {renderInput()}
      {hint && !error && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      {error && (
        <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
          <AlertCircle className="w-3 h-3" />
          {error}
        </p>
      )}
    </div>
  );
}

export default FormField;

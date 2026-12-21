import { useState } from 'react';
import { ImageOff } from 'lucide-react';

export default function ContentImage({ src, alt = '', fallback, className = '', onError, ...props }) {
  const [failedSources, setFailedSources] = useState([]);
  const resolved = src && !failedSources.includes(src) ? src
    : fallback && !failedSources.includes(fallback) ? fallback : null;
  if (!resolved) return (
    <div role="img" aria-label={`${alt}: chưa có ảnh`} className={`${className} flex items-center justify-center bg-gray-100 text-gray-500`}>
      <span className="flex flex-col items-center gap-2 p-3 text-center text-sm"><ImageOff size={28} />Chưa có ảnh xác thực</span>
    </div>
  );
  return <img {...props} className={className} alt={alt} src={resolved}
    onError={event => { setFailedSources(previous => [...previous, resolved]); onError?.(event); }} />;
}

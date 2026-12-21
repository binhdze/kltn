import DOMPurify from 'dompurify';

/**
 * Render nội dung từ trình soạn thảo rich text sau khi loại bỏ script,
 * event handler và URL nguy hiểm. Dữ liệu quản trị vẫn phải được xem là
 * không đáng tin vì tài khoản hoặc API quản trị có thể bị xâm nhập.
 */
export default function RichTextRenderer({ html, className = '', fallback = null }) {
  if (!html || typeof html !== 'string' || !html.trim()) {
    return fallback ? <div className={className}>{fallback}</div> : null;
  }

  const sanitizedHtml = DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form'],
    FORBID_ATTR: ['style'],
  });

  return (
    <div
      className={`rich-text-content ${className}`}
      // HTML is sanitized immediately above before it reaches the DOM.
      dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
    />
  );
}

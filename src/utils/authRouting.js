export function normalizeRole(role) {
  const value = String(role || '').trim().toLowerCase().replace(/^role_/, '');
  return ['user', 'admin', 'partner'].includes(value) ? value : null;
}

export function safeRedirect(value, fallback = '/') {
  if (!value || !value.startsWith('/') || value.startsWith('//') || /[\\\r\n]/.test(value)) return fallback;
  if (/^\/(login|register|forgot-password)(?:[/?#]|$)/.test(value)) return fallback;
  return value;
}

export const roleHome = role => ({ admin: '/admin', partner: '/partner' }[normalizeRole(role)] || '/');

/**
 * Stub: avatarFallback helper không tồn tại trong project.
 * Nếu có logic thật, implement ở đây.
 */
export function getAvatarFallback(name) {
  if (!name) return null;
  const initials = name.trim().split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2);
  return initials;
}

export function applyAvatarFallback(obj, field = 'name') {
  if (!obj) return obj;
  return { ...obj, avatarFallback: getAvatarFallback(obj[field]) };
}

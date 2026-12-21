import { photoForSource } from '../../services/catalogMedia';

export default function PhotoCredit({ src, className = '', linked = false }) {
  const photo = photoForSource(src);
  if (!photo) return null;
  const scope = photo.scope === 'operator' ? 'Ảnh hãng, không xác định phương tiện chuyến'
    : photo.scope === 'destination' ? 'Ảnh điểm đến' : 'Ảnh địa điểm';
  const text = `${scope} · ${photo.credit}${photo.key === 'futa' ? ' · CC BY-SA 4.0' : ''}`;
  const style = `block text-xs leading-relaxed text-gray-500 ${className}`;
  return linked
    ? <a href={`/images/catalog/SOURCES.html#${photo.key}`} target="_blank" rel="noreferrer" className={`${style} underline`} title={photo.title}>{text}</a>
    : <span className={style} title={`${photo.title}. Nguồn: ${photo.source}`}>{text}</span>;
}

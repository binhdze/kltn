import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const VIETNAM_CENTER = [16.0471, 108.2068];

const number = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const money = (value) => new Intl.NumberFormat('vi-VN').format(Number(value || 0)) + 'đ';

function BoundsController({ points, userLocation }) {
  const map = useMap();

  useEffect(() => {
    const all = [...points];
    if (userLocation) all.push([userLocation.latitude, userLocation.longitude]);
    if (all.length === 1) map.setView(all[0], 13);
    if (all.length > 1) map.fitBounds(all, { padding: [42, 42], maxZoom: 14 });
  }, [map, points, userLocation]);

  return null;
}

const serviceIcon = (price) => L.divIcon({
  className: 'vintravel-map-marker',
  html: `<span>${money(price)}</span>`,
  iconSize: [88, 34],
  iconAnchor: [44, 34],
});

const userIcon = L.divIcon({
  className: 'vintravel-user-marker',
  html: '<span aria-label="Vị trí của bạn"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

export default function SearchMap({ items, userLocation, fallbackType = 'hotel' }) {
  const mapped = useMemo(() => items
    .map((item) => ({ ...item, lat: number(item.latitude), lng: number(item.longitude) }))
    .filter((item) => item.lat !== null && item.lng !== null), [items]);
  const points = useMemo(() => mapped.map((item) => [item.lat, item.lng]), [mapped]);

  if (!mapped.length) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
        Các dịch vụ trong kết quả này chưa có tọa độ để hiển thị trên bản đồ.
      </div>
    );
  }

  return (
    <div className="h-[68vh] min-h-[480px] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      <MapContainer center={points[0] || VIETNAM_CENTER} zoom={6} className="h-full w-full" scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <BoundsController points={points} userLocation={userLocation} />
        {mapped.map((item) => {
          const type = item.type || fallbackType;
          const id = item.publicId || item.id;
          return (
            <Marker key={`${type}-${id}`} position={[item.lat, item.lng]} icon={serviceIcon(item.price)}>
              <Popup minWidth={230}>
                <div className="space-y-2">
                  <p className="font-semibold text-gray-900">{item.name}</p>
                  <p className="text-xs text-gray-500">{item.location || item.destinationName}</p>
                  {item.distanceKm != null && <p className="text-xs text-blue-700">Cách bạn {item.distanceKm.toFixed(1)} km</p>}
                  <p className="font-semibold text-orange-600">{money(item.price)}</p>
                  <Link className="inline-flex rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
                    to={`/service/${type}/${id}${item.stay ? '?' + new URLSearchParams(item.stay.params).toString() : ''}`}>
                    Xem chi tiết
                  </Link>
                </div>
              </Popup>
            </Marker>
          );
        })}
        {userLocation && (
          <Marker position={[userLocation.latitude, userLocation.longitude]} icon={userIcon}>
            <Popup>Vị trí hiện tại của bạn</Popup>
          </Marker>
        )}
      </MapContainer>
      <style>{`
        .vintravel-map-marker { background: transparent; border: 0; }
        .vintravel-map-marker span { display:block; width:max-content; max-width:110px; transform:translateX(-50%); background:#fff; color:#0a1b3d; border:2px solid #0a68ff; border-radius:999px; padding:5px 9px; font-size:11px; font-weight:800; box-shadow:0 5px 16px rgba(10,27,61,.24); }
        .vintravel-user-marker span { display:block; width:18px; height:18px; border-radius:50%; background:#0a68ff; border:4px solid #fff; box-shadow:0 0 0 6px rgba(10,104,255,.2); }
      `}</style>
    </div>
  );
}

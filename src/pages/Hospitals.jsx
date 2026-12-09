import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { getNearbyHospitals } from '../lib/api';
import useAsync from '../lib/useAsync';
import { Async, Card, Empty } from '../components/ui';

const PUNE = { lat: 18.5204, lng: 73.8567 }; // fallback location
const KEY = 'medigo.loc';

const locate = () => new Promise((resolve) => {
  if (!navigator.geolocation) return resolve(PUNE);
  navigator.geolocation.getCurrentPosition(
    (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
    () => resolve(PUNE),
    { timeout: 8000 },
  );
});

export default function Hospitals() {
  const s = useAsync(async () => {
    const loc = await locate();
    try { sessionStorage.setItem(KEY, JSON.stringify(loc)); } catch { /* storage unavailable */ }
    return { loc, list: await getNearbyHospitals(loc) };
  });
  return (
    <Async state={s}>
      {({ loc, list }) =>
        !list.length ? <Empty>No hospitals found nearby.</Empty> : (
          <>
            <div className="h-64 overflow-hidden rounded-2xl border border-teal-100">
              <MapContainer center={[loc.lat, loc.lng]} zoom={13} className="h-full w-full">
                <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <CircleMarker center={[loc.lat, loc.lng]} radius={8} pathOptions={{ color: '#2563eb' }}><Popup>You are here</Popup></CircleMarker>
                {list.map((h) => (
                  <CircleMarker key={h.id} center={[h.lat, h.lng]} radius={10} pathOptions={{ color: '#0d9488', fillOpacity: 0.7 }}>
                    <Popup>{h.name}<br />{h.distanceKm} km</Popup>
                  </CircleMarker>
                ))}
              </MapContainer>
            </div>
            {list.map((h) => (
              <Card key={h.id} className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{h.name}</p>
                  <p className="text-sm text-slate-500">{h.distanceKm} km{h.phone ? ` · ${h.phone}` : ''}</p>
                </div>
                <Link to={`/book?hospital=${h.id}`} className="rounded-xl bg-teal-600 px-3 py-2 text-sm text-white">Book</Link>
              </Card>
            ))}
          </>
        )
      }
    </Async>
  );
}

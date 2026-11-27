import { useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

function Recenter({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom(), { animate: true });
  }, [lat, lng, map]);
  return null;
}

export default function LiveMap({ lat, lng, label }) {
  return (
    <div className="h-64 w-full overflow-hidden rounded-2xl border border-border">
      <MapContainer center={[lat, lng]} zoom={15} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer attribution="&copy; OpenStreetMap" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <CircleMarker
          center={[lat, lng]}
          radius={11}
          pathOptions={{ color: '#FFFFFF', weight: 3, fillColor: '#F0603A', fillOpacity: 1 }}
        >
          <Tooltip permanent direction="top">{label}</Tooltip>
        </CircleMarker>
        <Recenter lat={lat} lng={lng} />
      </MapContainer>
    </div>
  );
}
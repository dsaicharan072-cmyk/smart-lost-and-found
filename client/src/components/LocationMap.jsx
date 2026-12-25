import { useEffect, useRef } from 'react';
import L from 'leaflet';

const DEFAULT_CENTER = [12.9716, 77.5946];

// Fix default Leaflet marker icon paths in Vite bundles
const customMarkerIcon = L.divIcon({
  className: 'custom-map-pin',
  html: `<div style="width:18px;height:18px;border-radius:9999px;background:#2563eb;border:3px solid #ffffff;box-shadow:0 2px 6px rgba(15,23,42,0.4);"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

export default function LocationMap({
  latitude,
  longitude,
  interactive = false,
  onSelectLocation,
  height = '240px',
  label,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const hasCoords = typeof latitude === 'number' && typeof longitude === 'number';
    const center = hasCoords ? [latitude, longitude] : DEFAULT_CENTER;

    const map = L.map(containerRef.current, {
      center,
      zoom: 16,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    if (hasCoords) {
      markerRef.current = L.marker(center, { icon: customMarkerIcon }).addTo(map);
      if (label) markerRef.current.bindPopup(label);
    }

    if (interactive && onSelectLocation) {
      map.on('click', (e) => {
        const { lat, lng } = e.latlng;
        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
        } else {
          markerRef.current = L.marker([lat, lng], { icon: customMarkerIcon }).addTo(map);
        }
        onSelectLocation(Number(lat.toFixed(6)), Number(lng.toFixed(6)));
      });
    }

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;
    if (typeof latitude === 'number' && typeof longitude === 'number') {
      mapRef.current.setView([latitude, longitude], mapRef.current.getZoom());
      if (markerRef.current) {
        markerRef.current.setLatLng([latitude, longitude]);
      } else {
        markerRef.current = L.marker([latitude, longitude], { icon: customMarkerIcon }).addTo(
          mapRef.current
        );
      }
    }
  }, [latitude, longitude]);

  return (
    <div
      ref={containerRef}
      style={{ height }}
      className="w-full rounded-xl border border-slate-200 overflow-hidden bg-slate-100"
    />
  );
}

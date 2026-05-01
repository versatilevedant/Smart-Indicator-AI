/**
 * CommuteMap.jsx
 *
 * Leaflet + OpenStreetMap tile layer.
 * Shows:
 *  - User location marker
 *  - Station markers (source + destination)
 *  - Polyline for walking / auto route (first-mile, last-mile)
 *  - Dashed polyline for train segment (straight-line overlay, NO routing API)
 */

import { useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

/* ─── Fix Leaflet default icon issue with bundlers ─── */
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconRetina from 'leaflet/dist/images/marker-icon-2x.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({ iconUrl, iconRetinaUrl: iconRetina, shadowUrl });

/* ─── Custom icons ─── */
function circleIcon(color, size = 12) {
  return L.divIcon({
    className: '',
    html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${color};border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,.3)"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

const userIcon    = circleIcon('#6366f1', 16); // indigo
const srcIcon     = circleIcon('#22c55e', 14); // green
const dstIcon     = circleIcon('#ef4444', 14); // red
const stationIcon = circleIcon('#64748b', 8);  // gray (intermediate)

/* ─── Auto-fit bounds ─── */
function FitBounds({ positions }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length > 0) {
      const bounds = L.latLngBounds(positions);
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    }
  }, [positions, map]);
  return null;
}

/* ─── Fix grey tiles by invalidating size on mount ─── */
function InvalidateSize() {
  const map = useMap();
  useEffect(() => {
    // immediate + delayed to cover CSS transitions / layout shifts
    map.invalidateSize();
    const t1 = setTimeout(() => map.invalidateSize(), 100);
    const t2 = setTimeout(() => map.invalidateSize(), 400);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [map]);
  return null;
}

/**
 * @param {Object} props
 * @param {[number,number]|null} props.userPos       – [lat, lng]
 * @param {Object|null}          props.srcStation     – { name, lat, lng }
 * @param {Object|null}          props.dstStation     – { name, lat, lng }
 * @param {Array}                props.firstMileLine  – [[lat,lng], ...] road polyline
 * @param {Array}                props.lastMileLine   – [[lat,lng], ...] road polyline
 * @param {Array}                props.trainPath      – station objects with lat/lng
 */
export default function CommuteMap({
  userPos = null,
  srcStation = null,
  dstStation = null,
  firstMileLine = [],
  lastMileLine = [],
  trainPath = [],
}) {
  const center = useMemo(() => {
    if (srcStation) return [srcStation.lat, srcStation.lng];
    if (userPos) return userPos;
    return [19.0760, 72.8777]; // Mumbai default
  }, [srcStation, userPos]);

  // Collect all positions for auto-fit
  const allPositions = useMemo(() => {
    const pts = [];
    if (userPos) pts.push(userPos);
    if (srcStation) pts.push([srcStation.lat, srcStation.lng]);
    if (dstStation) pts.push([dstStation.lat, dstStation.lng]);
    firstMileLine.forEach((p) => pts.push(p));
    lastMileLine.forEach((p) => pts.push(p));
    trainPath.forEach((s) => pts.push([s.lat, s.lng]));
    return pts;
  }, [userPos, srcStation, dstStation, firstMileLine, lastMileLine, trainPath]);

  // Train segment as array of [lat, lng] pairs
  const trainLine = useMemo(
    () => trainPath.map((s) => [s.lat, s.lng]),
    [trainPath]
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-white/10 w-full" style={{ height: 600 }}>
      <MapContainer
        center={center}
        zoom={12}
        style={{ height: '100%', width: '100%' }}
        zoomControl={false}
        attributionControl={true}
      >
        {/* ─── OSM Tile Layer (FREE) ─── */}
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />

        <InvalidateSize />
        <FitBounds positions={allPositions} />

        {/* ─── User location ─── */}
        {userPos && (
          <Marker position={userPos} icon={userIcon}>
            <Popup>Your location</Popup>
          </Marker>
        )}

        {/* ─── Source station ─── */}
        {srcStation && (
          <Marker position={[srcStation.lat, srcStation.lng]} icon={srcIcon}>
            <Popup>{srcStation.name} (Source)</Popup>
          </Marker>
        )}

        {/* ─── Destination station ─── */}
        {dstStation && (
          <Marker position={[dstStation.lat, dstStation.lng]} icon={dstIcon}>
            <Popup>{dstStation.name} (Destination)</Popup>
          </Marker>
        )}

        {/* ─── Intermediate train stations ─── */}
        {trainPath.slice(1, -1).map((s, i) => (
          <Marker key={i} position={[s.lat, s.lng]} icon={stationIcon}>
            <Popup>{s.name}</Popup>
          </Marker>
        ))}

        {/* ─── First-mile road polyline (solid blue) ─── */}
        {firstMileLine.length > 1 && (
          <Polyline
            positions={firstMileLine}
            pathOptions={{ color: '#6366f1', weight: 4, opacity: 0.8 }}
          />
        )}

        {/* ─── Train segment polyline (dashed orange — NO routing API) ─── */}
        {trainLine.length > 1 && (
          <Polyline
            positions={trainLine}
            pathOptions={{
              color: '#f59e0b',
              weight: 4,
              opacity: 0.8,
              dashArray: '10 6',
            }}
          />
        )}

        {/* ─── Last-mile road polyline (solid red) ─── */}
        {lastMileLine.length > 1 && (
          <Polyline
            positions={lastMileLine}
            pathOptions={{ color: '#ef4444', weight: 4, opacity: 0.8 }}
          />
        )}
      </MapContainer>
    </div>
  );
}

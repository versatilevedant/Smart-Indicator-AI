import { useState } from 'react';
import { motion } from 'framer-motion';
import { FaMapLocationDot, FaTrain, FaTrainSubway, FaTrainTram, FaShip, FaBus } from 'react-icons/fa6';
import { HiOutlineMapPin } from 'react-icons/hi2';

/* ─── Mumbai Transit Map with key stations/landmarks ─── */
const transitLayers = [
  { id: 'western', name: 'Western Line', color: '#22c55e', icon: FaTrain },
  { id: 'central', name: 'Central Line', color: '#ef4444', icon: FaTrain },
  { id: 'harbour', name: 'Harbour Line', color: '#3b82f6', icon: FaTrain },
  { id: 'metro', name: 'Metro', color: '#ec4899', icon: FaTrainTram },
  { id: 'mono', name: 'Monorail', color: '#f97316', icon: FaTrainSubway },
  { id: 'ferry', name: 'Ferry', color: '#14b8a6', icon: FaShip },
];

const stations = {
  western: [
    { name: 'Churchgate', lat: 18.9351, lng: 72.8272, type: 'terminus' },
    { name: 'Marine Lines', lat: 18.9440, lng: 72.8239 },
    { name: 'Charni Road', lat: 18.9515, lng: 72.8192 },
    { name: 'Grant Road', lat: 18.9589, lng: 72.8155 },
    { name: 'Mumbai Central', lat: 18.9695, lng: 72.8191, type: 'major' },
    { name: 'Dadar', lat: 19.0178, lng: 72.8431, type: 'interchange' },
    { name: 'Bandra', lat: 19.0544, lng: 72.8405, type: 'major' },
    { name: 'Andheri', lat: 19.1197, lng: 72.8468, type: 'interchange' },
    { name: 'Borivali', lat: 19.2288, lng: 72.8567, type: 'major' },
    { name: 'Virar', lat: 19.4559, lng: 72.8110, type: 'terminus' },
  ],
  central: [
    { name: 'CSMT', lat: 18.9399, lng: 72.8354, type: 'terminus' },
    { name: 'Masjid', lat: 18.9478, lng: 72.8392 },
    { name: 'Byculla', lat: 18.9774, lng: 72.8336 },
    { name: 'Dadar', lat: 19.0178, lng: 72.8431, type: 'interchange' },
    { name: 'Kurla', lat: 19.0654, lng: 72.8793, type: 'interchange' },
    { name: 'Ghatkopar', lat: 19.0860, lng: 72.9080, type: 'interchange' },
    { name: 'Thane', lat: 19.1860, lng: 72.9754, type: 'major' },
    { name: 'Kalyan', lat: 19.2333, lng: 73.1280, type: 'major' },
    { name: 'Kasara', lat: 19.6381, lng: 73.4701, type: 'terminus' },
  ],
  harbour: [
    { name: 'CSMT', lat: 18.9399, lng: 72.8354, type: 'terminus' },
    { name: 'Wadala Road', lat: 19.0158, lng: 72.8574 },
    { name: 'Chembur', lat: 19.0522, lng: 72.8998, type: 'major' },
    { name: 'Vashi', lat: 19.0760, lng: 73.0006, type: 'major' },
    { name: 'Nerul', lat: 19.0332, lng: 73.0163 },
    { name: 'Panvel', lat: 18.9908, lng: 73.1117, type: 'terminus' },
  ],
  metro: [
    { name: 'Versova', lat: 19.1311, lng: 72.8172, type: 'terminus' },
    { name: 'Andheri', lat: 19.1197, lng: 72.847, type: 'interchange' },
    { name: 'Ghatkopar', lat: 19.0860, lng: 72.9085, type: 'terminus' },
  ],
  mono: [
    { name: 'Chembur', lat: 19.0522, lng: 72.8998, type: 'terminus' },
    { name: 'Wadala', lat: 19.0158, lng: 72.8574 },
    { name: 'Lower Parel', lat: 18.9938, lng: 72.8310 },
    { name: 'Jacob Circle', lat: 18.9830, lng: 72.8270, type: 'terminus' },
  ],
  ferry: [
    { name: 'Gateway of India', lat: 18.9220, lng: 72.8347, type: 'terminus' },
    { name: 'Mandwa (Alibaug)', lat: 18.8097, lng: 72.8809, type: 'terminus' },
    { name: 'Elephanta Island', lat: 18.9633, lng: 72.9315, type: 'terminus' },
  ],
};

const pageFade = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

function TransitMap() {
  const [activeLayer, setActiveLayer] = useState(['western', 'central', 'harbour']);
  const [selectedStation, setSelectedStation] = useState(null);

  const toggleLayer = (id) => {
    setActiveLayer(prev =>
      prev.includes(id) ? prev.filter(l => l !== id) : [...prev, id]
    );
  };

  // Normalize coordinates for SVG display
  const allStations = Object.entries(stations)
    .filter(([key]) => activeLayer.includes(key))
    .flatMap(([line, stns]) => stns.map(s => ({ ...s, line })));

  const minLat = 18.78, maxLat = 19.66;
  const minLng = 72.78, maxLng = 73.15;
  const svgW = 600, svgH = 700;

  const project = (lat, lng) => ({
    x: ((lng - minLng) / (maxLng - minLng)) * svgW,
    y: svgH - ((lat - minLat) / (maxLat - minLat)) * svgH,
  });

  return (
    <motion.section className="pb-12" variants={pageFade} initial="hidden" animate="show">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-600 to-pink-600 shadow-lg">
          <FaMapLocationDot className="text-2xl text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Transit Map</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Mumbai's complete transit network</p>
        </div>
      </div>

      {/* Layer Controls */}
      <div className="flex flex-wrap gap-2 mb-4">
        {transitLayers.map(layer => (
          <button
            key={layer.id}
            onClick={() => toggleLayer(layer.id)}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
              activeLayer.includes(layer.id)
                ? 'text-white shadow-md'
                : 'glass-light dark:glass text-gray-500 opacity-50'
            }`}
            style={activeLayer.includes(layer.id) ? { background: layer.color } : {}}
          >
            <layer.icon className="text-sm" />
            {layer.name}
          </button>
        ))}
      </div>

      {/* Map */}
      <motion.div
        className="glass-light dark:glass rounded-2xl shadow-card-light dark:shadow-card-dark overflow-hidden"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <div className="relative overflow-auto" style={{ maxHeight: '70vh' }}>
          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ minHeight: '500px', background: 'linear-gradient(135deg, rgba(15,23,42,0.02) 0%, rgba(15,23,42,0.05) 100%)' }}>
            {/* Grid lines (subtle) */}
            {[...Array(10)].map((_, i) => (
              <g key={`grid-${i}`}>
                <line x1={0} y1={i * (svgH / 10)} x2={svgW} y2={i * (svgH / 10)} stroke="currentColor" strokeOpacity={0.04} strokeWidth={0.5} />
                <line x1={i * (svgW / 10)} y1={0} x2={i * (svgW / 10)} y2={svgH} stroke="currentColor" strokeOpacity={0.04} strokeWidth={0.5} />
              </g>
            ))}

            {/* Lines */}
            {Object.entries(stations)
              .filter(([key]) => activeLayer.includes(key))
              .map(([line, stns]) => {
                const color = transitLayers.find(l => l.id === line)?.color || '#888';
                const points = stns.map(s => project(s.lat, s.lng));
                const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                return (
                  <g key={`line-${line}`}>
                    {/* Line glow */}
                    <path d={pathD} fill="none" stroke={color} strokeWidth={6} strokeOpacity={0.15} strokeLinecap="round" strokeLinejoin="round" />
                    {/* Line */}
                    <path d={pathD} fill="none" stroke={color} strokeWidth={3} strokeOpacity={0.8} strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                );
              })}

            {/* Stations */}
            {allStations.map((station, i) => {
              const pos = project(station.lat, station.lng);
              const color = transitLayers.find(l => l.id === station.line)?.color || '#888';
              const isSelected = selectedStation?.name === station.name;
              const isMajor = station.type === 'terminus' || station.type === 'interchange' || station.type === 'major';
              const r = isMajor ? 6 : 4;

              return (
                <g key={`station-${i}-${station.name}`} onClick={() => setSelectedStation(station)} style={{ cursor: 'pointer' }}>
                  {/* Station dot */}
                  {isSelected && <circle cx={pos.x} cy={pos.y} r={r + 6} fill={color} fillOpacity={0.2}>
                    <animate attributeName="r" values={`${r + 4};${r + 8};${r + 4}`} dur="1.5s" repeatCount="indefinite" />
                  </circle>}
                  <circle cx={pos.x} cy={pos.y} r={r} fill="white" stroke={color} strokeWidth={2.5} />
                  {isMajor && <circle cx={pos.x} cy={pos.y} r={r - 2} fill={color} />}

                  {/* Label */}
                  {(isMajor || isSelected) && (
                    <text
                      x={pos.x + r + 4}
                      y={pos.y + 4}
                      fontSize={isMajor ? 11 : 9}
                      fontWeight={isMajor ? 600 : 400}
                      fill="currentColor"
                      fillOpacity={0.7}
                    >
                      {station.name}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Station Info */}
        {selectedStation && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="px-4 py-3 border-t border-white/10 flex items-center gap-3"
          >
            <HiOutlineMapPin className="text-lg text-rose-500" />
            <div>
              <p className="font-semibold text-gray-900 dark:text-white text-sm">{selectedStation.name}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {selectedStation.line.charAt(0).toUpperCase() + selectedStation.line.slice(1)} Line
                {selectedStation.type ? ` · ${selectedStation.type}` : ''}
              </p>
            </div>
          </motion.div>
        )}
      </motion.div>

      {/* Legend */}
      <motion.div
        className="glass-light dark:glass rounded-2xl p-4 shadow-card-light dark:shadow-card-dark mt-4"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Legend</p>
        <div className="flex flex-wrap gap-4">
          {transitLayers.filter(l => activeLayer.includes(l.id)).map(l => (
            <div key={l.id} className="flex items-center gap-2">
              <div className="w-4 h-1 rounded-full" style={{ backgroundColor: l.color }} />
              <span className="text-xs text-gray-600 dark:text-gray-300">{l.name}</span>
            </div>
          ))}
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full border-2 border-gray-400 bg-white" />
            <span className="text-xs text-gray-600 dark:text-gray-300">Station</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full border-2 border-gray-400 bg-gray-400" />
            <span className="text-xs text-gray-600 dark:text-gray-300">Major/Terminus</span>
          </div>
        </div>
      </motion.div>
    </motion.section>
  );
}

export default TransitMap;

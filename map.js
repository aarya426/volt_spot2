/* ══════════════════════════════════════════════════════
   VOLTSPOT — EV Charging · map.js
   Leaflet map initialisation, markers, popups
══════════════════════════════════════════════════════ */

let leafletMap  = null;
let mapMarkers  = [];
let userMarker  = null;

/* ── Initialise Leaflet map ── */
function initMap() {
  leafletMap = L.map('map', { zoomControl: false }).setView([19.076, 72.877], 11);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© <a href="https://openstreetmap.org">OpenStreetMap</a>',
    maxZoom: 19,
  }).addTo(leafletMap);

  // Zoom control in the bottom-right corner
  L.control.zoom({ position: 'bottomright' }).addTo(leafletMap);
}

/* ── Custom marker icons ── */
function makeMarkerIcon(status) {
  const colors = { available: '#00ff88', busy: '#ffb300', full: '#ff4444' };
  const col    = colors[status] || '#00ff88';
  const shadow = status === 'available' ? `box-shadow:0 0 10px ${col}88` : '';
  return L.divIcon({
    html: `<div style="
      width:14px;height:14px;border-radius:50%;
      background:${col};border:2px solid rgba(255,255,255,.7);
      ${shadow}"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
    className: '',
  });
}

function makeUserIcon() {
  return L.divIcon({
    html: `<div style="
      width:16px;height:16px;border-radius:50%;
      background:#44aaff;border:2px solid #fff;
      box-shadow:0 0 12px #44aaff88"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
    className: '',
  });
}

/* ── Clear all station markers ── */
function clearMapMarkers() {
  mapMarkers.forEach(m => leafletMap.removeLayer(m));
  mapMarkers = [];
}

/* ── Place station markers on the map ── */
function plotStations(list, fitBounds) {
  clearMapMarkers();

  list.forEach(s => {
    const marker = L.marker([s.lat, s.lon], { icon: makeMarkerIcon(s.status) })
      .addTo(leafletMap)
      .bindPopup(buildPopup(s), { maxWidth: 240, className: 'vs-popup' });

    marker.on('click', () => {
      selectStation(s);
      document.querySelectorAll('.station-card').forEach(c => {
        c.classList.toggle('selected', c.dataset.sid === String(s.id));
      });
    });

    mapMarkers.push(marker);
  });

  if (fitBounds && list.length > 0) {
    const bounds = L.latLngBounds(list.map(s => [s.lat, s.lon]));
    leafletMap.fitBounds(bounds, { padding: [40, 40] });
  }
}

/* ── Build HTML string for a station popup ── */
function buildPopup(s) {
  const statusLabel = s.status === 'available' ? 'Available'
                    : s.status === 'busy'      ? 'Busy'
                    : 'Full';
  return `
    <div class="pop-name">${s.name}</div>
    <div class="pop-addr">${s.city} · ${s.addr}</div>
    <span class="pop-status ${s.status}">${statusLabel}</span>
    <div class="pop-meta">
      <span>⚡ ${s.kw} kW</span>
      <span>🔌 ${s.avail}/${s.plugs} free</span>
      <span>⭐ ${s.rating}</span>
    </div>
    <button class="pop-btn" onclick="openModal(null, false, '${s.id}')">Reserve Slot</button>
  `;
}

/* ── Place / update the "You are here" marker ── */
function setUserMarker(lat, lon) {
  if (userMarker) leafletMap.removeLayer(userMarker);
  userMarker = L.marker([lat, lon], { icon: makeUserIcon() })
    .addTo(leafletMap)
    .bindPopup('<div class="pop-name">📍 You are here</div>');
}

/* ── Refresh marker icon colours (called by live-update ticker) ── */
function refreshMarkerIcons() {
  mapMarkers.forEach((m, i) => {
    const s = stations[i];
    if (s) m.setIcon(makeMarkerIcon(s.status));
  });
}
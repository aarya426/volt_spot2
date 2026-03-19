/* ══════════════════════════════════════════════════════
   VOLTSPOT — EV Charging · sidebar.js
   Station list rendering, filtering, stats bar
══════════════════════════════════════════════════════ */

let currentFilter = 'all';

/* ── Render station cards into the sidebar list ── */
function renderSidebar(list) {
  const container = document.getElementById('stationList');

  if (!list.length) {
    container.innerHTML = `
      <div style="padding:30px 14px;text-align:center;color:var(--muted);font-size:11px">
        No stations found nearby
      </div>`;
    return;
  }

  container.innerHTML = '';

  list.forEach((s, idx) => {
    // Build a row of coloured dots showing plug availability
    const dots = Array.from({ length: Math.min(s.plugs, 12) }, (_, i) =>
      `<div class="plug-dot ${i < s.avail ? 'avail' : 'inuse'}"
            title="${i < s.avail ? 'Free' : 'In use'}"></div>`
    ).join('');

    const card       = document.createElement('div');
    card.className   = 'station-card';
    card.dataset.sid = String(s.id);
    card.style.animationDelay = 0.03 * idx + 's';

    card.onclick = () => {
      selectStation(s);
      leafletMap.setView([s.lat, s.lon], 15);
      // Open the corresponding Leaflet popup
      const m = mapMarkers[list.indexOf(s)];
      if (m) m.openPopup();
    };

    card.innerHTML = `
      <div class="station-top">
        <div>
          <div class="station-name">${s.name}</div>
          <div class="station-addr">${s.city} · ${s.addr}</div>
        </div>
        <span class="status-badge ${s.status}">${s.status}</span>
      </div>
      <div class="station-meta">
        <span>⚡ ${s.kw} kW</span>
        <span>🔌 ${s.avail}/${s.plugs} free</span>
        <span>⭐ ${s.rating}</span>
        <span>${(s.type || []).join(' · ')}</span>
      </div>
      <div class="plug-dots">${dots}</div>`;

    container.appendChild(card);
  });
}

/* ── Track the currently-selected station ── */
function selectStation(s) {
  selectedStation = s;
  document.querySelectorAll('.station-card').forEach(c =>
    c.classList.toggle('selected', c.dataset.sid === String(s.id))
  );
}

/* ── Apply text + chip filters and re-render ── */
function applyFilters(q = '') {
  const list = stations.filter(s => {
    const matchQuery = !q
      || s.name.toLowerCase().includes(q.toLowerCase())
      || s.addr.toLowerCase().includes(q.toLowerCase())
      || (s.city || '').toLowerCase().includes(q.toLowerCase());

    const matchFilter =
      currentFilter === 'all' ||
      (currentFilter === 'available' && s.status === 'available') ||
      (currentFilter === 'fast'      && s.fast);

    return matchQuery && matchFilter;
  });

  renderSidebar(list);
  plotStations(list, false);
  updateStats(list);
}

/* ── Handle filter chip clicks ── */
function setFilter(f, btn) {
  currentFilter = f;
  document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  applyFilters(document.getElementById('nameFilterInput').value || '');
}

/* ── Update the bottom stats bar ── */
function updateStats(list) {
  list = list || stations;

  if (!list.length) {
    ['statAvail', 'statStations', 'statActive', 'statKwh'].forEach(id => {
      document.getElementById(id).textContent = '—';
    });
    return;
  }

  const avail  = list.reduce((a, s) => a + (s.avail  || 0), 0);
  const active = list.reduce((a, s) => a + ((s.plugs || 0) - (s.avail || 0)), 0);

  document.getElementById('statAvail').textContent    = avail;
  document.getElementById('statStations').textContent = list.length;
  document.getElementById('statActive').textContent   = active;
  document.getElementById('statKwh').textContent      = (active * 87.4).toFixed(0);
}
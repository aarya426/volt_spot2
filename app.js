/* ══════════════════════════════════════════════════════
   VOLTSPOT — EV Charging · app.js
   Global state, utility helpers, boot sequence,
   live availability simulation ticker
══════════════════════════════════════════════════════ */

/* ══════════════════════════════════════════════════════
   GLOBAL STATE
══════════════════════════════════════════════════════ */
let stations         = [];
let selectedStation  = null;
let currentUserEmail = null;

/* ══════════════════════════════════════════════════════
   UTILITIES
══════════════════════════════════════════════════════ */

/** Toggle the full-screen loading spinner over the map */
function showLoader(on) {
  document.getElementById('mapLoader').style.display = on ? 'flex' : 'none';
}

/** No-op placeholder — kept for any nav link that calls showView() */
function showView(v) { /* single-view app */ }

/* ══════════════════════════════════════════════════════
   LIVE AVAILABILITY SIMULATION
   Every 5 s, randomly nudge a few stations' avail count
   and re-render the sidebar + marker colours.
══════════════════════════════════════════════════════ */
setInterval(() => {
  if (!stations.length) return;

  stations.forEach(s => {
    if (Math.random() > 0.88) {
      const delta = Math.random() > 0.5 ? 1 : -1;
      s.avail     = Math.max(0, Math.min(s.plugs, s.avail + delta));
      s.status    = s.avail === 0 ? 'full'
                  : s.avail < s.plugs / 2 ? 'busy'
                  : 'available';
    }
  });

  applyFilters(document.getElementById('nameFilterInput').value || '');
  updateStats();
  refreshMarkerIcons();
}, 5000);

/* ══════════════════════════════════════════════════════
   BOOT — runs after the DOM + scripts are ready
══════════════════════════════════════════════════════ */
window.addEventListener('load', () => {
  // 1. Initialise Leaflet map
  initMap();

  // 2. Restore saved profile fields
  const saved = JSON.parse(localStorage.getItem('voltspot_profile') || '{}');
  if (saved.name)  {
    document.getElementById('profileName').value  = saved.name;
    liveUpdateProfile();
  }
  if (saved.email) document.getElementById('profileEmail').value = saved.email;
  if (saved.phone) document.getElementById('profilePhone').value = saved.phone;
  if (saved.city)  document.getElementById('profileCity').value  = saved.city;

  currentUserEmail = saved.email || null;
  updateBookingsBadge();

  // 3. Pre-fill location search bar and load all MMR demo stations
  document.getElementById('locationInput').value = saved.city || 'Mumbai Metropolitan Region';
  loadMMR();
});
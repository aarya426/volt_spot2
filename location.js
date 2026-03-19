/* ══════════════════════════════════════════════════════
   VOLTSPOT — EV Charging · location.js
   Geocoding (Nominatim), GPS, Overpass API nearby fetch
══════════════════════════════════════════════════════ */

/* ── Search bar "Go" handler ── */
async function doSearch() {
  const q = document.getElementById('locationInput').value.trim();
  if (!q) return;
  showLoader(true);
  try {
    const res  = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`
    );
    const data = await res.json();
    if (!data.length) { alert('Location not found. Try a different search.'); return; }
    const lat = +data[0].lat;
    const lon = +data[0].lon;
    leafletMap.setView([lat, lon], 13);
    setUserMarker(lat, lon);
    await fetchNearbyStations(lat, lon);
  } catch (e) {
    alert('Error searching location. Using demo stations.');
    loadMMR();
  } finally {
    showLoader(false);
  }
}

/* ── GPS "My Location" button ── */
async function useMyLocation() {
  showLoader(true);
  try {
    const pos = await new Promise((res, rej) =>
      navigator.geolocation.getCurrentPosition(res, rej, { timeout: 8000 })
    );
    const lat = pos.coords.latitude;
    const lon = pos.coords.longitude;
    leafletMap.setView([lat, lon], 13);
    setUserMarker(lat, lon);
    await fetchNearbyStations(lat, lon);
  } catch (e) {
    alert('Location access denied or unavailable.');
  } finally {
    showLoader(false);
  }
}

/* ── Haversine distance (km) between two lat/lon pairs ── */
function haversine(lat1, lon1, lat2, lon2) {
  const R   = 6371;
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/* ── Fetch real stations from Overpass API, merge with nearby demo stations ── */
async function fetchNearbyStations(lat, lon) {
  showLoader(true);
  let apiStations = [];

  try {
    const query = `[out:json];(node["amenity"="charging_station"](around:8000,${lat},${lon}););out;`;
    const res   = await fetch('https://overpass-api.de/api/interpreter?data=' + encodeURIComponent(query));
    const data  = await res.json();
    const seen  = new Set();

    apiStations = (data.elements || [])
      .filter(e => {
        if (seen.has(e.id)) return false;
        seen.add(e.id);
        return true;
      })
      .map(e => ({
        id:     'api_' + e.id,
        name:   e.tags?.name || `Charging Station #${String(e.id).slice(-4)}`,
        city:   e.tags?.['addr:city']   || 'Mumbai',
        addr:   e.tags?.['addr:street'] || e.tags?.['addr:city'] || 'See map',
        lat:    e.lat,
        lon:    e.lon,
        plugs:  +(e.tags?.capacity)     || Math.floor(Math.random() * 4) + 2,
        avail:  Math.floor(Math.random() * 3) + 1,
        kw:     +(e.tags?.['socket:type2:output']) ||
                (e.tags?.['motorcar:charging'] === 'yes' ? 50 : 22),
        price:  18,
        type:   ['Type 2'],
        fast:   false,
        rating: (4 + Math.random()).toFixed(1),
      }))
      .map(s => ({
        ...s,
        status: s.avail === 0 ? 'full' : s.avail < s.plugs / 2 ? 'busy' : 'available',
      }));
  } catch (e) {
    // Offline / API unavailable — fall back to demo data only
  }

  // Filter MMR demo stations within 35 km radius
  const nearDemo = MMR_STATIONS.filter(d => haversine(lat, lon, d.lat, d.lon) <= 35);
  const apiIds   = new Set(apiStations.map(s => s.id));

  // Merge: real API stations first, then demo stations for coverage
  stations = [...apiStations, ...nearDemo.filter(d => !apiIds.has(d.id))];

  renderSidebar(stations);
  plotStations(stations, true);
  updateStats();
  showLoader(false);
}

/* ── Load all 50 MMR demo stations (MMR button) ── */
function loadMMR() {
  stations = [...MMR_STATIONS];
  renderSidebar(stations);
  plotStations(stations, true);
  updateStats();
  if (userMarker) leafletMap.removeLayer(userMarker);
}
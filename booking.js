/* ══════════════════════════════════════════════════════
   VOLTSPOT — EV Charging · booking.js
   Booking modal, time slots, price calc, confirm screen,
   "My Bookings" list and cancellation
══════════════════════════════════════════════════════ */

let selectedTime = null;

/* ══════════════════════════════════════════════════════
   OPEN BOOKING MODAL
══════════════════════════════════════════════════════ */
function openModal(ev, fresh = false, stationId = null) {
  // Resolve the target station
  let s;
  if (stationId) {
    s = stations.find(x => String(x.id) === String(stationId))
     || MMR_STATIONS.find(x => String(x.id) === String(stationId));
  } else {
    s = selectedStation || stations[0];
  }

  if (!s) { alert('Select a station first.'); return; }
  selectedStation = s;
  selectedTime    = null;

  document.getElementById('modalTitle').textContent    = s.name;
  document.getElementById('modalSubtitle').textContent = s.city + ' · ' + s.addr;

  // All half-hourly slots
  const slots = [
    '08:00','08:30','09:00','09:30','10:00','10:30','11:00','11:30',
    '12:00','12:30','13:00','13:30','14:00','14:30','15:00','15:30',
    '16:00','16:30','17:00','17:30',
  ];
  const takenIdx = new Set([1, 3, 7, 9, 12, 15, 18]); // demo "already booked" slots

  document.getElementById('modalBody').innerHTML = `
    <div class="modal-station-info">
      <div>
        <div style="font-family:'Syne',sans-serif;font-weight:700;font-size:15px">
          ${s.avail} plugs available
        </div>
        <div style="font-size:10px;color:var(--muted);margin-top:3px">
          Up to ${s.kw} kW · ${(s.type || []).join(', ')}
        </div>
      </div>
      <span class="status-badge ${s.status}">${s.status}</span>
    </div>

    <div class="form-group">
      <label class="form-label">Your Vehicle</label>
      <select class="form-control" id="bkVehicle">
        <option>Tata Nexon EV</option><option>Tata Tiago EV</option><option>Tata Punch EV</option>
        <option>MG ZS EV</option><option>MG Comet EV</option>
        <option>Hyundai Kona Electric</option><option>Hyundai IONIQ 5</option>
        <option>Kia EV6</option><option>BYD Atto 3</option><option>BYD Seal</option>
        <option>Mahindra XUV400</option><option>Mahindra BE 6</option>
        <option>BMW iX</option><option>Mercedes EQS</option><option>Volvo XC40 Recharge</option>
        <option>Ather 450X</option><option>Ola S1 Pro</option><option>Tesla Model 3</option>
        <option>Other</option>
      </select>
    </div>

    <div class="form-group">
      <label class="form-label">Date</label>
      <input type="date" class="form-control" id="bookingDate"
        value="${new Date().toISOString().split('T')[0]}"
        min="${new Date().toISOString().split('T')[0]}"
        onchange="updatePrice()">
    </div>

    <div class="form-group">
      <label class="form-label">Plug Type</label>
      <select class="form-control" id="bkPlug">
        ${(s.type || ['CCS']).map(t => `<option>${t}</option>`).join('')}
      </select>
    </div>

    <div class="form-group">
      <label class="form-label">Select Time Slot</label>
      <div class="time-slots" id="timeSlots">
        ${slots.map((t, i) => `
          <div class="time-slot${takenIdx.has(i) ? ' taken' : ''}"
               onclick="pickTime(this, '${t}')">
            ${t}${takenIdx.has(i) ? ' ✕' : ''}
          </div>`).join('')}
      </div>
    </div>

    <div class="form-group">
      <label class="form-label">Charging Duration</label>
      <select class="form-control" id="duration" onchange="updatePrice()">
        <option value="0.5">30 minutes</option>
        <option value="1" selected>1 hour</option>
        <option value="1.5">1.5 hours</option>
        <option value="2">2 hours</option>
        <option value="3">3 hours</option>
        <option value="4">4 hours</option>
      </select>
    </div>

    <div class="price-summary">
      <div class="price-row"><span>Rate</span><span>₹${s.price}/kWh</span></div>
      <div class="price-row"><span>Estimated energy</span><span id="estKwh">—</span></div>
      <div class="price-row"><span>Service fee</span><span>₹10</span></div>
      <div class="price-row total">
        <span>Estimated Total</span>
        <span class="val" id="estTotal">—</span>
      </div>
    </div>

    <button class="btn-primary" style="width:100%;padding:13px;font-size:12px"
      onclick="confirmBooking()">
      ${s.status === 'full' ? 'Join Waitlist' : '⚡ Confirm Booking'}
    </button>`;

  updatePrice();
  document.getElementById('modalOverlay').classList.add('open');
}

/* ── Handle time-slot selection ── */
function pickTime(el, time) {
  if (el.classList.contains('taken')) return;
  document.querySelectorAll('.time-slot').forEach(s => s.classList.remove('chosen'));
  el.classList.add('chosen');
  selectedTime = time;
}

/* ── Recalculate estimated price ── */
function updatePrice() {
  const s = selectedStation;
  if (!s) return;
  const dur   = parseFloat(document.getElementById('duration')?.value || 1);
  const kwh   = (s.kw * dur * 0.85).toFixed(1);
  const total = Math.round(kwh * s.price + 10);
  const ke    = document.getElementById('estKwh');  if (ke) ke.textContent = kwh + ' kWh';
  const te    = document.getElementById('estTotal'); if (te) te.textContent = '₹' + total;
}

/* ══════════════════════════════════════════════════════
   CONFIRM BOOKING
══════════════════════════════════════════════════════ */
function confirmBooking() {
  const s       = selectedStation;
  if (!s) return;
  const dur     = parseFloat(document.getElementById('duration')?.value || 1);
  const vehicle = document.getElementById('bkVehicle')?.value  || 'EV';
  const plug    = document.getElementById('bkPlug')?.value     || 'CCS';
  const time    = selectedTime || '09:00';
  const date    = document.getElementById('bookingDate')?.value || new Date().toISOString().split('T')[0];
  const kwh     = (s.kw * dur * 0.85).toFixed(1);
  const total   = Math.round(kwh * s.price + 10);
  const bId     = 'VS-' + Math.random().toString(36).substr(2, 6).toUpperCase();

  // Persist to localStorage
  const bookings = JSON.parse(localStorage.getItem('voltspot_bookings') || '[]');
  bookings.unshift({
    bookingId: bId,
    station: s.name,
    city:    s.city,
    addr:    s.addr,
    date, time, dur,
    kw:      s.kw,
    kwh, total, vehicle, plug,
    status: 'Confirmed',
  });
  localStorage.setItem('voltspot_bookings', JSON.stringify(bookings));
  updateBookingsBadge();

  // Switch modal to confirmation screen
  document.getElementById('modalTitle').textContent    = 'Booking Confirmed';
  document.getElementById('modalSubtitle').textContent = 'Your charging slot is reserved';
  document.getElementById('modalBody').innerHTML = `
    <div class="confirm-screen">
      <div class="confirm-icon">✓</div>
      <div class="confirm-title">You're all set!</div>
      <div class="confirm-id">Booking ID: ${bId}</div>
      <div class="booking-details-grid">
        <div class="bd-item"><div class="bd-label">Station</div><div class="bd-value">${s.name}</div></div>
        <div class="bd-item"><div class="bd-label">City</div><div class="bd-value">${s.city}</div></div>
        <div class="bd-item"><div class="bd-label">Date</div><div class="bd-value">${date}</div></div>
        <div class="bd-item"><div class="bd-label">Time · Duration</div><div class="bd-value">${time} · ${dur}h</div></div>
        <div class="bd-item"><div class="bd-label">Charger</div><div class="bd-value">${s.kw} kW</div></div>
        <div class="bd-item"><div class="bd-label">Plug</div><div class="bd-value">${plug}</div></div>
        <div class="bd-item"><div class="bd-label">Est. Energy</div><div class="bd-value">${kwh} kWh</div></div>
        <div class="bd-item">
          <div class="bd-label">Est. Cost</div>
          <div class="bd-value" style="color:var(--accent)">₹${total}</div>
        </div>
      </div>
      <div style="font-size:10px;color:var(--muted);margin-bottom:18px">
        Manage this booking in "My Bookings".
      </div>
      <button class="btn-primary" style="width:100%;padding:13px" onclick="closeModal()">Done</button>
    </div>`;
}

/* ── Close booking modal ── */
function closeModal(e) {
  if (e && e.target !== document.getElementById('modalOverlay')) return;
  document.getElementById('modalOverlay').classList.remove('open');
}

/* ══════════════════════════════════════════════════════
   MY BOOKINGS LIST
══════════════════════════════════════════════════════ */
function updateBookingsBadge() {
  const bookings = JSON.parse(localStorage.getItem('voltspot_bookings') || '[]');
  const active   = bookings.filter(b => b.status === 'Confirmed').length;
  let badge      = document.getElementById('bookingsBadge');
  const link     = document.querySelector('header nav a[onclick*="openBookingsModal"]');

  if (!badge && link) {
    badge           = document.createElement('span');
    badge.id        = 'bookingsBadge';
    badge.className = 'badge';
    link.appendChild(badge);
  }
  if (badge) badge.textContent = active > 0 ? active : '';
}

function openBookingsModal() {
  const bookings  = JSON.parse(localStorage.getItem('voltspot_bookings') || '[]');
  const container = document.getElementById('bookingsList');

  if (!bookings.length) {
    container.innerHTML = `
      <div style="text-align:center;padding:50px 20px;color:var(--muted)">
        <div style="font-size:34px;margin-bottom:14px">🔌</div>
        <div style="font-family:'Syne',sans-serif;font-size:15px;margin-bottom:7px;color:var(--text)">
          No bookings yet
        </div>
        <div style="font-size:11px">Reserve a charging slot to see it here</div>
      </div>`;
  } else {
    container.innerHTML = bookings.map((b, i) => `
      <div class="booking-entry" id="bentry-${i}">
        <div class="booking-entry-top">
          <div>
            <div class="booking-entry-id">${b.bookingId}</div>
            <div class="booking-entry-name">${b.station}</div>
            <div class="booking-entry-addr">${b.city || ''} · ${b.addr || ''}</div>
          </div>
          <span class="${b.status === 'Cancelled' ? 'cancelled-tag' : 'confirmed-tag'}">
            ${b.status}
          </span>
        </div>
        <div class="booking-entry-grid">
          <div class="beg-cell"><div class="beg-label">Vehicle</div><div class="beg-val">${b.vehicle}</div></div>
          <div class="beg-cell"><div class="beg-label">Date</div><div class="beg-val">${b.date}</div></div>
          <div class="beg-cell"><div class="beg-label">Time · Dur</div><div class="beg-val">${b.time} · ${b.dur}h</div></div>
          <div class="beg-cell"><div class="beg-label">Charger</div><div class="beg-val">${b.kw} kW</div></div>
          <div class="beg-cell"><div class="beg-label">Est. Energy</div><div class="beg-val">${b.kwh} kWh</div></div>
          <div class="beg-cell">
            <div class="beg-label">Est. Cost</div>
            <div class="beg-val" style="color:var(--accent)">₹${b.total}</div>
          </div>
        </div>
        ${b.status === 'Confirmed'
          ? `<button class="cancel-btn" onclick="cancelBooking(${i})">✕ Cancel Booking</button>`
          : ''}
      </div>`).join('');
  }

  document.getElementById('bookingsOverlay').classList.add('open');
}

function cancelBooking(i) {
  const bookings = JSON.parse(localStorage.getItem('voltspot_bookings') || '[]');
  bookings[i].status = 'Cancelled';
  localStorage.setItem('voltspot_bookings', JSON.stringify(bookings));
  updateBookingsBadge();
  openBookingsModal();
}

function closeBookingsModal(e) {
  if (e && e.target !== document.getElementById('bookingsOverlay')) return;
  document.getElementById('bookingsOverlay').classList.remove('open');
}
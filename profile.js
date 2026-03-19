/* ══════════════════════════════════════════════════════
   VOLTSPOT — EV Charging · profile.js
   Profile modal — live preview, save/load, validation
══════════════════════════════════════════════════════ */

/* ── Live-update the avatar and display name as the user types ── */
function liveUpdateProfile() {
  const name  = document.getElementById('profileName').value;
  const email = document.getElementById('profileEmail').value;
  const dn    = document.getElementById('profileDisplayName');
  const de    = document.getElementById('profileDisplayEmail');
  const av    = document.getElementById('avatarCircle');

  if (dn) dn.textContent = name  || 'Guest User';
  if (de) de.textContent = email || 'Not set';
  if (av) {
    av.textContent = name
      ? name.trim().split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
      : '👤';
  }
}

/* ── Validate and persist profile to localStorage ── */
function saveProfile() {
  const name  = document.getElementById('profileName').value.trim();
  const email = document.getElementById('profileEmail').value.trim();
  const phone = document.getElementById('profilePhone').value.trim();
  const city  = document.getElementById('profileCity').value.trim();

  if (!name)                           { alert('Please enter your name.');          return; }
  if (!email || !email.includes('@'))  { alert('Please enter a valid email.');      return; }
  if (phone && phone.length !== 10)    { alert('Phone must be 10 digits.');         return; }

  // If the user changed their email, clear old bookings (different person)
  if (currentUserEmail && email !== currentUserEmail) {
    localStorage.removeItem('voltspot_bookings');
  }

  localStorage.setItem('voltspot_profile', JSON.stringify({ name, email, phone, city }));
  currentUserEmail = email;
  updateBookingsBadge();

  // Show success message then close
  const msg = document.getElementById('profileMsg');
  msg.style.display = 'block';
  setTimeout(() => {
    msg.style.display = 'none';
    closeProfileModal();
  }, 1400);
}

/* ── Open / close profile modal ── */
function openProfileModal() {
  document.getElementById('profileOverlay').classList.add('open');
  document.getElementById('profileMsg').style.display = 'none';
}

function closeProfileModal(e) {
  if (e && e.target !== document.getElementById('profileOverlay')) return;
  document.getElementById('profileOverlay').classList.remove('open');
}
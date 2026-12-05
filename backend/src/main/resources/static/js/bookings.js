/**
 * ==========================================================================
 * C.S.Ő EVENT - Saját Foglalások & Lemondás (bookings.js)
 * Csőneked Csapat · Debreceni Egyetem
 * ==========================================================================
 */

/**
 * Foglalások betöltése és listázása az SQLite backendből
 */
async function loadUserBookings() {
  if (!Auth.requireAuth('auth.html')) {
    return;
  }

  const currentUser = Auth.getUser();
  let bookings = [];

  try {
    if (window.Api && typeof window.Api.getUserBookings === 'function') {
      bookings = await window.Api.getUserBookings(currentUser.id);
    } else {
      bookings = window.DB.getUserBookings(currentUser.id);
    }
  } catch (err) {
    console.warn('API getUserBookings hiba, fallback:', err);
    bookings = window.DB.getUserBookings(currentUser.id);
  }

  const container = document.getElementById('bookingsListContainer');
  const countSpan = document.getElementById('bookingsTotalCount');

  if (countSpan) {
    countSpan.textContent = `${bookings.length} db`;
  }

  if (!container) return;

  if (bookings.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 4rem 1.5rem; background: #FFFFFF; border-radius: var(--radius-lg); border: 1px dashed var(--cso-border);">
        <p style="font-size: 3rem; margin-bottom: 0.5rem;">🎟️</p>
        <h3 style="color: var(--cso-dark); margin-bottom: 0.4rem; font-family: var(--font-heading);">Még nincs egyetlen jegyfoglalásod sem</h3>
        <p style="color: var(--cso-gray); margin-bottom: 1.5rem; font-size: 0.95rem;">Böngéssz az izgalmas koncertek, színházi előadások és fesztiválok között!</p>
        <a href="events.html" class="btn btn-primary">Rendezvények böngészése</a>
      </div>
    `;
    return;
  }

  container.innerHTML = bookings.map(createBookingCardHTML).join('');
}

/**
 * Belépőjegy kártya HTML generálása
 */
function createBookingCardHTML(b) {
  const isCancelled = b.status === 'CANCELLED';

  return `
    <article class="ticket-pass" style="${isCancelled ? 'opacity: 0.6; filter: grayscale(40%);' : ''}">
      <div class="ticket-pass-header" style="${isCancelled ? 'background: #333333; border-color: #555555;' : ''}">
        <div>
          <span style="font-size: 0.72rem; text-transform: uppercase; letter-spacing: 1px; color: #8C847E;">Foglalási kód</span>
          <div class="ticket-pass-code">${b.bookingCode}</div>
        </div>
        <div>
          <span class="badge ${isCancelled ? 'badge-danger' : 'badge-success'}">
            ${isCancelled ? '❌ LEMONDVA' : '✅ ÉRVÉNYES BELÉPŐ'}
          </span>
        </div>
      </div>

      <div class="ticket-pass-body">
        <div>
          <h3 style="font-family: var(--font-heading); font-size: 1.35rem; color: var(--cso-dark); margin-bottom: 0.35rem;">${b.eventTitle}</h3>
          <p style="color: var(--cso-gray); font-size: 0.95rem; margin-bottom: 1.25rem;">
            📅 ${formatDate(b.eventDate)} · 📍 ${b.eventLocation}
          </p>

          <div class="ticket-pass-grid">
            <div class="ticket-pass-item">
              <span class="ticket-pass-label">Jegyek száma</span>
              <span class="ticket-pass-value">${b.ticketCount} db</span>
            </div>
            <div class="ticket-pass-item">
              <span class="ticket-pass-label">Végösszeg</span>
              <span class="ticket-pass-value" style="color: var(--cso-orange);">${formatCurrency(b.totalPrice)}</span>
            </div>
            <div class="ticket-pass-item">
              <span class="ticket-pass-label">Jegytulajdonos</span>
              <span class="ticket-pass-value">${b.userName}</span>
            </div>
            <div class="ticket-pass-item">
              <span class="ticket-pass-label">Rögzítés ideje</span>
              <span class="ticket-pass-value" style="font-size: 0.85rem; font-weight: 500; color: var(--cso-gray);">
                ${new Date(b.bookingDate).toLocaleString('hu-HU')}
              </span>
            </div>
          </div>
        </div>

        <div class="ticket-qr-section">
          <div class="fake-qr-code" title="Belépő QR-kód"></div>
          <span style="font-size: 0.7rem; color: var(--cso-gray); font-weight: 700;">CSO-VERIFY</span>
          
          <div style="margin-top: 1rem; width: 100%;">
            ${!isCancelled ? `
              <button onclick="handleCancelBooking('${b.id}', '${b.eventTitle}')" class="btn btn-outline btn-sm btn-danger" style="width: 100%; font-size: 0.8rem; padding: 0.35rem 0.5rem;" title="Jegy lemondása és hely azonnali felszabadítása">
                Jegy lemondása
              </button>
            ` : `
              <span style="font-size: 0.75rem; color: var(--cso-danger); font-weight: 700;">Helyek felszabadítva</span>
            `}
          </div>
        </div>
      </div>
    </article>
  `;
}

/**
 * Jegy lemondása és a kapacitás azonnali felszabadítása az SQLite backendben
 */
async function handleCancelBooking(bookingId, title) {
  if (confirm(`Biztosan le szeretnéd mondani a(z) "${title}" eseményre szóló jegyedet? A lemondott helyek azonnal visszakerülnek az értékesíthető kapacitásba!`)) {
    try {
      const currentUser = Auth.getUser();
      try {
        if (window.Api && typeof window.Api.cancelBooking === 'function') {
          await window.Api.cancelBooking(bookingId, currentUser.id, Auth.isAdmin());
          await Auth.refreshUser();
        } else {
          window.DB.cancelBooking(bookingId);
        }
      } catch (apiErr) {
        console.warn('API cancel booking hiba, fallback:', apiErr);
        window.DB.cancelBooking(bookingId);
      }

      showToast('A foglalásodat sikeresen lemondtad! A férőhelyek felszabadultak és a Hancoin azonnal visszatérült az egyenlegedre.', 'info');
      await loadUserBookings();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  }
}

// Inicializálás
document.addEventListener('DOMContentLoaded', async () => {
  await loadUserBookings();
});

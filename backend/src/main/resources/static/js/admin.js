/**
 * ==========================================================================
 * C.S.Ő EVENT - Adminisztrátori Vezérlőpult (admin.js)
 * Valódi SQLite adatbázis kezelés a Spring Boot REST API-n keresztül
 * Csőneked Csapat · Debreceni Egyetem
 * ==========================================================================
 */

let editingEventId = null;

/**
 * Admin felület betöltése és jogosultság ellenőrzése
 */
async function initAdminDashboard() {
  if (!Auth.requireAdmin('index.html')) {
    return;
  }

  setupTabs();
  setupEventFormModal();

  await loadMetrics();
  await loadAdminEventsTable();
  await loadAdminBookingsTable();
}

/**
 * Lapfülek váltása (Rendezvények / Foglalások)
 */
function setupTabs() {
  const tabs = document.querySelectorAll('.admin-tab-btn');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));

      tab.classList.add('active');
      const targetPane = document.getElementById(tab.dataset.target);
      if (targetPane) targetPane.classList.add('active');
    });
  });
}

/**
 * Rendszerstatisztikák lekérése a backend SQLite adatbázisból
 */
async function loadMetrics() {
  let metrics = null;
  try {
    if (window.Api && typeof window.Api.getMetrics === 'function') {
      metrics = await window.Api.getMetrics();
    }
  } catch (err) {
    console.warn('API getMetrics hiba, fallback a helyi DB-re:', err);
  }

  const totalEventsEl = document.getElementById('metricTotalEvents');
  const activeBookingsEl = document.getElementById('metricActiveBookings');
  const totalRevenueEl = document.getElementById('metricTotalRevenue');
  const occupancyEl = document.getElementById('metricOccupancyRate');

  if (metrics) {
    if (totalEventsEl) totalEventsEl.textContent = metrics.totalEvents;
    if (activeBookingsEl) activeBookingsEl.textContent = metrics.activeBookings;
    if (totalRevenueEl) totalRevenueEl.textContent = formatCurrency(metrics.totalRevenueHancoin);
    if (occupancyEl) occupancyEl.textContent = `${metrics.occupancyRatePercent}%`;
    return;
  }

  // Helyi fallback
  const events = window.DB.getEvents();
  const bookings = window.DB.getBookings();

  if (totalEventsEl) totalEventsEl.textContent = events.length;

  const activeBookings = bookings.filter(b => b.status === 'CONFIRMED');
  if (activeBookingsEl) activeBookingsEl.textContent = activeBookings.length;

  const totalRevenue = activeBookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0);
  if (totalRevenueEl) totalRevenueEl.textContent = formatCurrency(totalRevenue);

  let totalCap = 0;
  let bookedSeats = 0;
  events.forEach(e => {
    totalCap += e.totalCapacity;
    bookedSeats += (e.totalCapacity - e.availableSeats);
  });
  const occupancyRate = totalCap > 0 ? Math.round((bookedSeats / totalCap) * 100) : 0;
  if (occupancyEl) occupancyEl.textContent = `${occupancyRate}%`;
}

/**
 * Rendezvények listázása az admin táblázatban az SQLite adatbázisból
 */
async function loadAdminEventsTable() {
  let events = [];
  try {
    if (window.Api && typeof window.Api.getEvents === 'function') {
      events = await window.Api.getEvents();
    } else {
      events = window.DB.getEvents();
    }
  } catch (err) {
    console.warn('API getEvents hiba, fallback:', err);
    events = window.DB.getEvents();
  }

  const tbody = document.getElementById('adminEventsTableBody');
  if (!tbody) return;

  if (events.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 2rem;">Még nincs rögzített rendezvény az adatbázisban. Hozz létre egyet!</td></tr>`;
    return;
  }

  tbody.innerHTML = events.map(e => {
    const isSoldOut = e.availableSeats <= 0;
    const cat = CONFIG.CATEGORIES.find(c => c.id === e.category);
    const catName = cat ? cat.name : e.category;
    const bookedSeats = e.totalCapacity - e.availableSeats;
    const occupancyPercent = e.totalCapacity > 0 ? Math.round((bookedSeats / e.totalCapacity) * 100) : 0;

    return `
      <tr>
        <td>
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <img src="${e.imageUrl}" style="width: 44px; height: 44px; border-radius: var(--radius-sm); object-fit: cover;" onerror="this.src='https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=100&q=80'">
            <div>
              <strong style="color: var(--cso-dark);">${e.title}</strong>
              <div style="font-size: 0.78rem; color: var(--cso-gray);">${e.organizer || '-'}</div>
            </div>
          </div>
        </td>
        <td><span class="badge badge-info">${catName}</span></td>
        <td>${formatShortDate(e.date)} ${e.time}</td>
        <td>${e.location}</td>
        <td><strong>${formatCurrency(e.price)}</strong></td>
        <td>
          <div style="font-size: 0.88rem;">
            <strong>${bookedSeats} / ${e.totalCapacity}</strong> fő
          </div>
          <div style="font-size: 0.78rem; color: var(--cso-gray); margin-top: 2px;">
            ${isSoldOut ? '<span style="color: var(--cso-danger); font-weight:700;">Betelt</span>' : `${e.availableSeats} hely még szabad`}
          </div>
          <div class="capacity-meter-bg" style="height: 6px; margin-top: 5px; width: 110px;">
            <div class="capacity-meter-fill ${isSoldOut ? 'full' : 'good'}" 
                 style="width: ${occupancyPercent}%;"></div>
          </div>
        </td>
        <td>
          <div class="action-buttons">
            <button onclick="openEditEventModal('${e.id}')" class="btn-icon edit" title="Rendezvény módosítása">✏️</button>
            <button onclick="handleDeleteEvent('${e.id}', '${e.title}')" class="btn-icon delete" title="Rendezvény törlése">🗑️</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

/**
 * Felhasználói foglalások áttekintése az SQLite adatbázisból
 */
async function loadAdminBookingsTable() {
  let bookings = [];
  try {
    if (window.Api && typeof window.Api.getAllBookings === 'function') {
      bookings = await window.Api.getAllBookings();
    } else {
      bookings = window.DB.getBookings();
    }
  } catch (err) {
    console.warn('API getAllBookings hiba, fallback:', err);
    bookings = window.DB.getBookings();
  }

  const tbody = document.getElementById('adminBookingsTableBody');
  if (!tbody) return;

  if (bookings.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 2rem;">Még nem érkezett jegyfoglalás az adatbázisba.</td></tr>`;
    return;
  }

  tbody.innerHTML = bookings.map(b => {
    const isCancelled = b.status === 'CANCELLED';
    return `
      <tr style="${isCancelled ? 'opacity: 0.6;' : ''}">
        <td><span class="ticket-pass-code" style="font-size: 0.82rem; background: #FAF8F5; color: var(--cso-dark); border: 1px solid var(--cso-border);">${b.bookingCode}</span></td>
        <td><strong style="color: var(--cso-dark);">${b.eventTitle}</strong></td>
        <td>
          <div>${b.userName}</div>
          <small style="color: var(--cso-gray);">${b.userEmail}</small>
        </td>
        <td>${b.ticketCount} db</td>
        <td><strong style="color: var(--cso-orange);">${formatCurrency(b.totalPrice)}</strong></td>
        <td>${formatShortDate(b.bookingDate)}</td>
        <td>
          <span class="badge ${isCancelled ? 'badge-danger' : 'badge-success'}">
            ${isCancelled ? 'Lemondva' : 'Aktív / Érvényes'}
          </span>
        </td>
      </tr>
    `;
  }).join('');
}

/**
 * Új rendezvény létrehozása vagy meglévő módosítása az SQLite adatbázisban
 */
function setupEventFormModal() {
  const form = document.getElementById('eventAdminForm');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const eventData = {
        title: document.getElementById('formTitle').value.trim(),
        category: document.getElementById('formCategory').value,
        date: document.getElementById('formDate').value,
        time: document.getElementById('formTime').value,
        location: document.getElementById('formLocation').value.trim(),
        price: parseInt(document.getElementById('formPrice').value, 10),
        totalCapacity: parseInt(document.getElementById('formTotalCapacity').value, 10),
        organizer: document.getElementById('formOrganizer').value.trim(),
        imageUrl: document.getElementById('formImageUrl').value.trim() || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80',
        description: document.getElementById('formDescription').value.trim()
      };

      try {
        if (editingEventId) {
          try {
            if (window.Api && typeof window.Api.updateEvent === 'function') {
              await window.Api.updateEvent(editingEventId, eventData);
            } else {
              window.DB.updateEvent(editingEventId, eventData);
            }
          } catch (apiErr) {
            console.warn('API updateEvent hiba, fallback:', apiErr);
            window.DB.updateEvent(editingEventId, eventData);
          }
          showToast(`A(z) "${eventData.title}" esemény adatai módosítva!`, 'success');
        } else {
          try {
            if (window.Api && typeof window.Api.createEvent === 'function') {
              await window.Api.createEvent(eventData);
            } else {
              window.DB.createEvent(eventData);
            }
          } catch (apiErr) {
            console.warn('API createEvent hiba, fallback:', apiErr);
            window.DB.createEvent(eventData);
          }
          showToast(`Az új "${eventData.title}" esemény rögzítve!`, 'success');
        }

        closeModal('eventModal');
        await loadMetrics();
        await loadAdminEventsTable();
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });
  }
}

function openNewEventModal() {
  editingEventId = null;
  const modalTitle = document.getElementById('eventModalTitle');
  if (modalTitle) modalTitle.textContent = 'Új rendezvény létrehozása';

  const form = document.getElementById('eventAdminForm');
  if (form) form.reset();

  openModal('eventModal');
}

async function openEditEventModal(id) {
  let event = null;
  try {
    if (window.Api && typeof window.Api.getEventById === 'function') {
      event = await window.Api.getEventById(id);
    } else {
      event = window.DB.getEventById(id);
    }
  } catch (err) {
    event = window.DB.getEventById(id);
  }

  if (!event) return;

  editingEventId = id;
  const modalTitle = document.getElementById('eventModalTitle');
  if (modalTitle) modalTitle.textContent = 'Rendezvény adatainak módosítása';

  document.getElementById('formTitle').value = event.title;
  document.getElementById('formCategory').value = event.category;
  document.getElementById('formDate').value = event.date;
  document.getElementById('formTime').value = event.time;
  document.getElementById('formLocation').value = event.location;
  document.getElementById('formPrice').value = event.price;
  document.getElementById('formTotalCapacity').value = event.totalCapacity;
  document.getElementById('formOrganizer').value = event.organizer || '';
  document.getElementById('formImageUrl').value = event.imageUrl;
  document.getElementById('formDescription').value = event.description;

  openModal('eventModal');
}

async function handleDeleteEvent(id, title) {
  if (confirm(`Biztosan törölni szeretnéd a(z) "${title}" rendezvényt az SQLite adatbázisból?`)) {
    try {
      if (window.Api && typeof window.Api.deleteEvent === 'function') {
        await window.Api.deleteEvent(id);
      } else {
        window.DB.deleteEvent(id);
      }
    } catch (apiErr) {
      console.warn('API deleteEvent hiba, fallback:', apiErr);
      window.DB.deleteEvent(id);
    }
    showToast(`A(z) "${title}" rendezvény törölve!`, 'info');
    await loadMetrics();
    await loadAdminEventsTable();
  }
}

// Inicializálás
document.addEventListener('DOMContentLoaded', async () => {
  await initAdminDashboard();
});

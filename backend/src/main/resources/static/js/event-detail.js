/**
 * ==========================================================================
 * C.S.Ő EVENT - Eseményadatlap & Jegyfoglalás (event-detail.js)
 * Csőneked Csapat · Debreceni Egyetem
 * ==========================================================================
 */

let currentEvent = null;

function getEventIdFromUrl() {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get('id');
}

async function loadEventDetails() {
  const eventId = getEventIdFromUrl();
  if (!eventId) {
    showToast('Nincs megadva esemény azonosító!', 'danger');
    setTimeout(() => { window.location.href = 'events.html'; }, 1000);
    return;
  }

  try {
    if (window.Api && typeof window.Api.getEventById === 'function') {
      currentEvent = await window.Api.getEventById(eventId);
    } else {
      currentEvent = window.DB.getEventById(eventId);
    }
  } catch (e) {
    console.warn('API getEventById hiba, fallback:', e);
    currentEvent = window.DB.getEventById(eventId);
  }

  if (!currentEvent) {
    showToast('A keresett esemény nem található!', 'danger');
    setTimeout(() => { window.location.href = 'events.html'; }, 1000);
    return;
  }

  document.title = `${currentEvent.title} - ${CONFIG.APP_NAME}`;
  
  const titleEl = document.getElementById('eventTitle');
  const catEl = document.getElementById('eventCategory');
  const dateEl = document.getElementById('eventDate');
  const timeEl = document.getElementById('eventTime');
  const locEl = document.getElementById('eventLocation');
  const priceEl = document.getElementById('eventPrice');
  const descEl = document.getElementById('eventDescription');
  const orgEl = document.getElementById('eventOrganizer');
  const imgEl = document.getElementById('eventBannerImg');

  if (titleEl) titleEl.textContent = currentEvent.title;
  if (catEl) {
    const cat = CONFIG.CATEGORIES.find(c => c.id === currentEvent.category);
    catEl.textContent = cat ? cat.name : currentEvent.category;
  }
  if (dateEl) dateEl.textContent = formatDate(currentEvent.date);
  if (timeEl) timeEl.textContent = currentEvent.time;
  if (locEl) locEl.textContent = currentEvent.location;
  if (priceEl) priceEl.textContent = formatCurrency(currentEvent.price);
  if (descEl) descEl.textContent = currentEvent.description;
  if (orgEl) orgEl.textContent = currentEvent.organizer || 'Hivatalos Szervező';
  if (imgEl) {
    imgEl.src = currentEvent.imageUrl;
    imgEl.onerror = () => { imgEl.src = 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80'; };
  }

  // Férőhely kapacitás sáv frissítése (pontos szám csak adminnak)
  updateCapacityUI();

  // Foglalási űrlap és Hancoin egyenleg előkészítése
  setupBookingForm();
}

/**
 * Férőhely kapacitás vizuális megjelenítése
 * Követelmény: CSAK az admin láthatja az elérhető helyek számát!
 */
function updateCapacityUI() {
  const capacityBar = document.getElementById('capacityBarFill');
  const capacityText = document.getElementById('capacityStatusText');
  const adminCapacityCount = document.getElementById('adminCapacityCount');
  const seatsNum = document.getElementById('availableSeatsNum');
  const totalNum = document.getElementById('totalCapacityNum');

  if (!currentEvent) return;

  const isAdmin = Auth.isAdmin();
  const occupancyPercent = Math.round(((currentEvent.totalCapacity - currentEvent.availableSeats) / currentEvent.totalCapacity) * 100);
  
  // Csak adminnak jelenik meg a darabszám (hány fő van már / összes kapacitás)
  if (adminCapacityCount) {
    if (isAdmin) {
      adminCapacityCount.style.display = 'inline-block';
      const bookedSeats = currentEvent.totalCapacity - currentEvent.availableSeats;
      const bookedNum = document.getElementById('bookedSeatsNum');
      if (bookedNum) bookedNum.textContent = bookedSeats;
      if (seatsNum) seatsNum.textContent = currentEvent.availableSeats;
      if (totalNum) totalNum.textContent = currentEvent.totalCapacity;
    } else {
      adminCapacityCount.style.display = 'none';
    }
  }

  if (capacityBar) {
    capacityBar.style.width = `${occupancyPercent}%`;
    capacityBar.className = 'capacity-meter-fill';
    
    if (currentEvent.availableSeats <= 0) {
      capacityBar.classList.add('full');
    } else if (currentEvent.availableSeats <= currentEvent.totalCapacity * 0.2) {
      capacityBar.classList.add('low');
    } else {
      capacityBar.classList.add('good');
    }
  }

  if (capacityText) {
    if (currentEvent.availableSeats <= 0) {
      capacityText.textContent = 'Minden jegy elkelt erre az eseményre!';
      capacityText.style.color = 'var(--cso-danger)';
    } else if (currentEvent.availableSeats <= currentEvent.totalCapacity * 0.2) {
      capacityText.textContent = 'Korlátozott férőhelyek! Hamarosan betelik a rendezvény.';
      capacityText.style.color = 'var(--cso-warning)';
    } else {
      capacityText.textContent = 'A rendezvényre még elérhetők szabad férőhelyek.';
      capacityText.style.color = 'var(--cso-success)';
    }
  }
}

/**
 * Foglalási űrlap & Hancoin egyenlegkezelés
 */
function setupBookingForm() {
  const bookingBox = document.getElementById('bookingCardBox');
  const ticketInput = document.getElementById('ticketCount');
  const user = Auth.getUser();

  if (currentEvent.availableSeats <= 0) {
    if (bookingBox) {
      bookingBox.innerHTML = `
        <div style="text-align: center; padding: 2rem; background: var(--cso-danger-bg); border: 1px solid #F5C6CB; border-radius: var(--radius-md);">
          <h3 style="color: var(--cso-danger); margin-bottom: 0.5rem; font-family: var(--font-heading);">Sajnáljuk, minden jegy elkelt!</h3>
          <p style="color: var(--cso-gray); font-size: 0.95rem;">Erre a rendezvényre a férőhely kapacitás 100%-ban betelt.</p>
          <a href="events.html" class="btn btn-outline btn-sm" style="margin-top: 1rem;">Vissza a rendezvényekhez</a>
        </div>
      `;
    }
    return;
  }

  if (ticketInput) {
    ticketInput.max = Math.min(10, currentEvent.availableSeats);
    ticketInput.min = 1;
    ticketInput.value = 1;
    ticketInput.addEventListener('input', calculateTotal);
  }

  const authPrompt = document.getElementById('bookingAuthPrompt');
  const bookingControls = document.getElementById('bookingFormFields');
  const userWalletBox = document.getElementById('userWalletInfoBox');
  const userBalanceAmount = document.getElementById('userCurrentBalance');

  if (Auth.isGuest()) {
    if (authPrompt) authPrompt.style.display = 'block';
    if (bookingControls) bookingControls.style.opacity = '0.45';
    if (userWalletBox) userWalletBox.style.display = 'none';
  } else {
    if (authPrompt) authPrompt.style.display = 'none';
    if (bookingControls) bookingControls.style.opacity = '1';
    
    // Felhasználói egyenleg megjelenítése
    if (userWalletBox) {
      userWalletBox.style.display = 'block';
      if (userBalanceAmount) userBalanceAmount.textContent = formatCurrency(user.balance || 0);
    }

    const nameField = document.getElementById('buyerName');
    const emailField = document.getElementById('buyerEmail');
    if (nameField && user.name) nameField.value = user.name;
    if (emailField && user.email) emailField.value = user.email;
  }

  calculateTotal();
}

/**
 * Végösszeg számítás & Hancoin fedezet ellenőrzése
 */
function calculateTotal() {
  if (!currentEvent) return;

  const ticketInput = document.getElementById('ticketCount');
  const count = parseInt(ticketInput ? ticketInput.value : 1, 10) || 1;
  const singlePrice = currentEvent.price;
  const total = count * singlePrice;

  const countDisplay = document.getElementById('calcTicketCount');
  const unitPriceDisplay = document.getElementById('calcUnitPrice');
  const totalDisplay = document.getElementById('calcTotalPrice');

  if (countDisplay) countDisplay.textContent = `${count} db`;
  if (unitPriceDisplay) unitPriceDisplay.textContent = formatCurrency(singlePrice);
  if (totalDisplay) totalDisplay.textContent = formatCurrency(total);

  // Hancoin fedezet vizsgálata
  const user = Auth.getUser();
  const alertBox = document.getElementById('insufficientBalanceAlert');
  const submitBtn = document.getElementById('submitBookingBtn');

  if (!Auth.isGuest()) {
    const balance = user.balance || 0;
    if (balance < total) {
      if (alertBox) alertBox.style.display = 'block';
      if (submitBtn) {
        submitBtn.style.opacity = '0.6';
        submitBtn.innerHTML = `⚠️ Nincs elég Hancoin (${formatCurrency(total)})`;
      }
    } else {
      if (alertBox) alertBox.style.display = 'none';
      if (submitBtn) {
        submitBtn.style.opacity = '1';
        submitBtn.innerHTML = `🎟️ Jegyfoglalás Megerősítése (${formatCurrency(total)})`;
      }
    }
  }
}

/**
 * Foglalás elküldése Hancoin levonással a valódi SQLite backend segítségével
 */
async function submitBooking(event) {
  if (event) event.preventDefault();

  if (Auth.isGuest()) {
    showToast('Kérjük, a jegyfoglaláshoz előbb jelentkezz be vagy regisztrálj!', 'warning');
    setTimeout(() => {
      window.location.href = `auth.html?redirect=event-detail.html?id=${currentEvent.id}`;
    }, 1200);
    return;
  }

  const ticketInput = document.getElementById('ticketCount');
  const nameField = document.getElementById('buyerName');
  const emailField = document.getElementById('buyerEmail');
  const submitBtn = document.getElementById('submitBookingBtn');

  const count = parseInt(ticketInput ? ticketInput.value : 1, 10);
  const name = nameField ? nameField.value.trim() : '';
  const email = emailField ? emailField.value.trim() : '';

  if (!name || !email) {
    showToast('Kérjük, add meg a jegytulajdonos nevét és e-mail címét!', 'warning');
    return;
  }

  const origBtnText = submitBtn ? submitBtn.innerHTML : '';

  try {
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = 'Feldolgozás folyamatban...';
    }

    const user = Auth.getUser();
    let booking;

    try {
      if (window.Api && typeof window.Api.createBooking === 'function') {
        booking = await window.Api.createBooking({
          eventId: currentEvent.id,
          userId: user.id,
          userName: name,
          userEmail: email,
          ticketCount: count
        });

        // Frissítjük a felhasználó egyenlegét az SQLite-ból
        await Auth.refreshUser();

        // Frissítjük az esemény adatait is az SQLite-ból
        currentEvent = await window.Api.getEventById(currentEvent.id);
      } else {
        booking = window.DB.createBooking({
          eventId: currentEvent.id,
          userId: user.id,
          userName: name,
          userEmail: email,
          ticketCount: count
        });
        currentEvent = window.DB.getEventById(currentEvent.id);
      }
    } catch (apiErr) {
      console.warn('Backend API hiba, fallback a helyi tárolóra:', apiErr);
      booking = window.DB.createBooking({
        eventId: currentEvent.id,
        userId: user.id,
        userName: name,
        userEmail: email,
        ticketCount: count
      });
      currentEvent = window.DB.getEventById(currentEvent.id);
    }

    // Frissítjük a nézetet
    updateCapacityUI();
    setupBookingForm();

    showBookingConfirmationModal(booking);

  } catch (err) {
    showToast(err.message, 'danger');
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origBtnText;
    }
  }
}

function showBookingConfirmationModal(booking) {
  const modal = document.getElementById('successModal');
  const voucherCodeEl = document.getElementById('voucherBookingCode');
  const voucherTitleEl = document.getElementById('voucherEventTitle');
  const voucherDateEl = document.getElementById('voucherEventDate');
  const voucherCountEl = document.getElementById('voucherTicketCount');
  const voucherTotalEl = document.getElementById('voucherTotalPrice');
  const voucherNameEl = document.getElementById('voucherBuyerName');

  if (voucherCodeEl) voucherCodeEl.textContent = booking.bookingCode;
  if (voucherTitleEl) voucherTitleEl.textContent = booking.eventTitle;
  if (voucherDateEl) voucherDateEl.textContent = `${formatDate(booking.eventDate)} · ${booking.eventLocation}`;
  if (voucherCountEl) voucherCountEl.textContent = `${booking.ticketCount} db jegy`;
  if (voucherTotalEl) voucherTotalEl.textContent = formatCurrency(booking.totalPrice);
  if (voucherNameEl) voucherNameEl.textContent = booking.userName;

  openModal('successModal');
}

document.addEventListener('DOMContentLoaded', async () => {
  await loadEventDetails();

  const bookingForm = document.getElementById('ticketBookingForm');
  if (bookingForm) {
    bookingForm.addEventListener('submit', submitBooking);
  }
});

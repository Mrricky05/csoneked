/**
 * ==========================================================================
 * C.S.Ő EVENT - Rendezvénylista & Kereső Logika (events.js)
 * Csőneked Csapat · Debreceni Egyetem
 * ==========================================================================
 */

let allEventsList = [];

/**
 * Rendezvénykártya HTML generálása
 * Követelmény: CSAK az admin láthatja az elérhető helyek pontos számát!
 */
function createEventCardHTML(event) {
  const isAdmin = Auth.isAdmin();
  const occupancyPercent = Math.round(((event.totalCapacity - event.availableSeats) / event.totalCapacity) * 100);
  
  let capacityLevel = 'good';
  let isSoldOut = event.availableSeats <= 0;
  let statusText = '';
  let adminCapacityDetails = '';

  if (isSoldOut) {
    capacityLevel = 'full';
    statusText = 'Minden jegy elkelt';
  } else if (event.availableSeats <= event.totalCapacity * 0.2) {
    capacityLevel = 'low';
    statusText = 'Korlátozott férőhelyek!';
  } else {
    capacityLevel = 'good';
    statusText = 'Szabadon foglalható';
  }

  // Ha admin, akkor látja a pontos darabszámokat (hány fő van már / összes kapacitás)
  if (isAdmin) {
    statusText = `${event.availableSeats} szabad hely`;
    adminCapacityDetails = `
      <span style="color: var(--cso-orange); font-size: 0.78rem; font-weight: 700;">
        🛡️ ${event.totalCapacity - event.availableSeats} / ${event.totalCapacity} fő
      </span>
    `;
  }

  const categoryObj = CONFIG.CATEGORIES.find(c => c.id === event.category);
  const categoryName = categoryObj ? categoryObj.name : event.category;

  return `
    <article class="event-card" data-id="${event.id}">
      <div class="event-card-media">
        <img src="${event.imageUrl}" alt="${event.title}" class="event-card-img" loading="lazy" 
             onerror="this.src='https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80'">
        <span class="category-chip">${categoryName}</span>
        <span class="price-chip">${formatCurrency(event.price)}</span>
      </div>
      
      <div class="event-card-content">
        <div class="event-date-line">
          <span>📅 ${formatDate(event.date)} · ${event.time}</span>
        </div>
        
        <h3 class="event-card-title">${event.title}</h3>
        
        <div class="event-card-venue">
          <span>📍 ${event.location}</span>
        </div>
        
        <p class="event-card-desc">${event.description}</p>
        
        <!-- Férőhely kapacitás sáv (darabszám csak adminnak látható) -->
        <div class="capacity-box">
          <div class="capacity-labels">
            <span class="capacity-status ${capacityLevel}">
              ${statusText}
            </span>
            ${adminCapacityDetails}
          </div>
          <div class="capacity-meter-bg">
            <div class="capacity-meter-fill ${capacityLevel}" style="width: ${occupancyPercent}%;"></div>
          </div>
        </div>
        
        <div class="event-card-buttons">
          <a href="event-detail.html?id=${event.id}" class="btn btn-outline btn-sm">Részletek</a>
          <button onclick="handleQuickBook('${event.id}')" class="btn btn-primary btn-sm" ${isSoldOut ? 'disabled style="opacity:0.4; cursor:not-allowed;"' : ''}>
            ${isSoldOut ? 'Betelt' : 'Jegyfoglalás'}
          </button>
        </div>
      </div>
    </article>
  `;
}

/**
 * Rendezvények szűrése a beviteli mezők alapján
 */
function filterEvents() {
  const searchInput = document.getElementById('searchQuery');
  const categorySelect = document.getElementById('categoryFilter');
  const locationSelect = document.getElementById('locationFilter');
  const sortSelect = document.getElementById('sortBy');

  const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
  const category = categorySelect ? categorySelect.value : 'all';
  const location = locationSelect ? locationSelect.value : 'all';
  const sort = sortSelect ? sortSelect.value : 'date-asc';

  let filtered = allEventsList.filter(event => {
    const matchesQuery = !query || 
      event.title.toLowerCase().includes(query) || 
      event.description.toLowerCase().includes(query) || 
      event.location.toLowerCase().includes(query);

    const matchesCategory = category === 'all' || event.category === category;
    const matchesLocation = location === 'all' || event.location.toLowerCase().includes(location.toLowerCase());

    return matchesQuery && matchesCategory && matchesLocation;
  });

  if (sort === 'date-asc') {
    filtered.sort((a, b) => new Date(a.date) - new Date(b.date));
  } else if (sort === 'date-desc') {
    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
  } else if (sort === 'price-asc') {
    filtered.sort((a, b) => a.price - b.price);
  } else if (sort === 'price-desc') {
    filtered.sort((a, b) => b.price - a.price);
  } else if (sort === 'seats-desc') {
    filtered.sort((a, b) => b.availableSeats - a.availableSeats);
  }

  renderEventsGrid(filtered);
}

function renderEventsGrid(events) {
  const container = document.getElementById('eventsContainer');
  const countSpan = document.getElementById('eventsCount');

  if (countSpan) {
    countSpan.textContent = `${events.length} db esemény`;
  }

  if (!container) return;

  if (events.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 4rem 1.5rem; background: #FFFFFF; border-radius: var(--radius-lg); border: 1px dashed var(--cso-border);">
        <p style="font-size: 2.5rem; margin-bottom: 0.5rem;">🔍</p>
        <h3 style="color: var(--cso-dark); margin-bottom: 0.4rem; font-family: var(--font-heading);">Nem található megfelelő esemény</h3>
        <p style="color: var(--cso-gray); margin-bottom: 1.5rem; font-size: 0.95rem;">Próbálj más keresési kulcsszót vagy állítsd alaphelyzetbe a szűrőket!</p>
        <button onclick="resetFilters()" class="btn btn-outline btn-sm">Szűrők törlése</button>
      </div>
    `;
    return;
  }

  container.innerHTML = events.map(createEventCardHTML).join('');
}

function resetFilters() {
  const searchInput = document.getElementById('searchQuery');
  const categorySelect = document.getElementById('categoryFilter');
  const locationSelect = document.getElementById('locationFilter');
  const sortSelect = document.getElementById('sortBy');

  if (searchInput) searchInput.value = '';
  if (categorySelect) categorySelect.value = 'all';
  if (locationSelect) locationSelect.value = 'all';
  if (sortSelect) sortSelect.value = 'date-asc';

  filterEvents();
}

function handleQuickBook(eventId) {
  window.location.href = `event-detail.html?id=${eventId}#booking`;
}

async function loadEventsData() {
  try {
    if (window.Api && typeof window.Api.getEvents === 'function') {
      allEventsList = await window.Api.getEvents();
    } else {
      allEventsList = window.DB.getEvents();
    }
  } catch (err) {
    console.warn('Backend API hiba, helyi DB használata:', err);
    allEventsList = window.DB.getEvents();
  }
  filterEvents();
}

document.addEventListener('DOMContentLoaded', async () => {
  const searchInput = document.getElementById('searchQuery');
  const categorySelect = document.getElementById('categoryFilter');
  const locationSelect = document.getElementById('locationFilter');
  const sortSelect = document.getElementById('sortBy');

  if (searchInput) searchInput.addEventListener('input', filterEvents);
  if (categorySelect) categorySelect.addEventListener('change', filterEvents);
  if (locationSelect) locationSelect.addEventListener('change', filterEvents);
  if (sortSelect) sortSelect.addEventListener('change', filterEvents);

  await loadEventsData();
});

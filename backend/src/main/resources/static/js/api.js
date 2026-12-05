/**
 * ==========================================================================
 * C.S.Ő EVENT - REST API Kliens a Java Spring Boot + SQLite Backendhez (api.js)
 * Csőneked Csapat · Debreceni Egyetem
 * ==========================================================================
 */

const Api = {
  baseUrl: (typeof window !== 'undefined' && window.location && window.location.protocol.startsWith('http') && window.location.port === '8080')
    ? '/api'
    : ((typeof CONFIG !== 'undefined' && CONFIG.API_BASE_URL) || 'http://localhost:8080/api'),

  /**
   * Általános fetch kéréskezelő
   */
  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const defaultHeaders = {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    };

    const config = {
      ...options,
      headers: {
        ...defaultHeaders,
        ...(options.headers || {})
      }
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok || (data && data.success === false)) {
        throw new Error(data.message || `Hálózati hiba: ${response.status}`);
      }

      return data.data !== undefined ? data.data : data;
    } catch (err) {
      console.warn(`[API] Nem sikerült elérni a backendet (${url}):`, err.message);
      throw err;
    }
  },

  /**
   * Ellenőrzi, hogy fut-e a Java Spring Boot backend
   */
  async checkBackendHealth() {
    try {
      const res = await fetch(`${this.baseUrl}/events`, { method: 'GET', signal: AbortSignal.timeout(1500) });
      return res.ok;
    } catch (e) {
      return false;
    }
  },

  // --- Autentikáció & Felhasználók ---
  async login(email, password) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
  },

  async register(name, email, password, passwordConfirm) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, passwordConfirm })
    });
  },

  async getUser(id) {
    return this.request(`/auth/user/${id}`);
  },

  // --- Rendezvények ---
  async getEvents(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.request(`/events${qs ? '?' + qs : ''}`);
  },

  async getEventById(id) {
    return this.request(`/events/${id}`);
  },

  async createEvent(eventData) {
    return this.request('/events', {
      method: 'POST',
      body: JSON.stringify(eventData)
    });
  },

  async updateEvent(id, eventData) {
    return this.request(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(eventData)
    });
  },

  async deleteEvent(id) {
    return this.request(`/events/${id}`, {
      method: 'DELETE'
    });
  },

  // --- Jegyfoglalások ---
  async createBooking(bookingData) {
    return this.request('/bookings', {
      method: 'POST',
      body: JSON.stringify(bookingData)
    });
  },

  async getUserBookings(userId) {
    return this.request(`/bookings/user/${userId}`);
  },

  async getAllBookings() {
    return this.request('/bookings');
  },

  async cancelBooking(bookingId, userId, isAdmin = false) {
    return this.request(`/bookings/${bookingId}/cancel?userId=${userId}&isAdmin=${isAdmin}`, {
      method: 'POST'
    });
  },

  // --- Hancoin Pénztárca ---
  async topup(userId, amount, description) {
    return this.request('/wallet/topup', {
      method: 'POST',
      body: JSON.stringify({ userId, amount, description })
    });
  },

  async getTransactions(userId) {
    return this.request(`/wallet/transactions/${userId}`);
  },

  async getBalance(userId) {
    return this.request(`/wallet/balance/${userId}`);
  },

  // --- Adminisztráció ---
  async getMetrics() {
    return this.request('/admin/metrics');
  },

  async resetData() {
    return this.request('/admin/reset-data', {
      method: 'POST'
    });
  }
};

window.Api = Api;

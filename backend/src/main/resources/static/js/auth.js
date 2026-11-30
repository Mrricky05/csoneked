/**
 * ==========================================================================
 * C.S.Ő EVENT - Hitelesítés & Jogosultságkezelés (auth.js)
 * Valódi SQLite adatbázis kapcsolat a Spring Boot REST API-n keresztül
 * Csőneked Csapat · Debreceni Egyetem
 * ==========================================================================
 */

const SESSION_KEY = 'cso_session_user';

const Auth = {
  /**
   * Aktuálisan bejelentkezett felhasználó lekérése a helyi munkamenetből
   */
  getUser() {
    try {
      const data = localStorage.getItem(SESSION_KEY);
      return data ? JSON.parse(data) : { id: null, role: 'GUEST', name: 'Vendég látogató', balance: 0 };
    } catch (e) {
      return { id: null, role: 'GUEST', name: 'Vendég látogató', balance: 0 };
    }
  },

  getRole() {
    const user = this.getUser();
    return user ? user.role : 'GUEST';
  },

  getBalance() {
    const user = this.getUser();
    return user ? (user.balance || 0) : 0;
  },

  isGuest() {
    return this.getRole() === 'GUEST';
  },

  isUser() {
    return this.getRole() === 'USER';
  },

  isAdmin() {
    return this.getRole() === 'ADMIN';
  },

  /**
   * Felhasználó adatainak frissítése a valós SQLite adatbázisból
   */
  async refreshUser() {
    const currentUser = this.getUser();
    if (!currentUser || !currentUser.id) return currentUser;

    try {
      const freshUser = await window.Api.getUser(currentUser.id);
      localStorage.setItem(SESSION_KEY, JSON.stringify(freshUser));
      window.dispatchEvent(new CustomEvent('balance-changed', { detail: { balance: freshUser.balance } }));
      return freshUser;
    } catch (err) {
      console.warn('Nem sikerült frissíteni a felhasználót a szerverről:', err.message);
      return currentUser;
    }
  },

  /**
   * Valódi bejelentkezés az SQLite adatbázisba (/api/auth/login)
   */
  async login(email, password) {
    if (!email || !password) {
      showToast('Kérjük, add meg az e-mail címed és a jelszavad!', 'warning');
      throw new Error('Hiányzó adatok!');
    }

    try {
      const user = await window.Api.login(email.trim(), password);
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      showToast(`Üdvözlünk újra, ${user.name}! Hancoin egyenleged: ${formatCurrency(user.balance || 0)}`, 'success');
      return user;
    } catch (err) {
      showToast(err.message || 'Sikertelen bejelentkezés!', 'danger');
      throw err;
    }
  },

  /**
   * Valódi regisztráció az SQLite adatbázisba (/api/auth/register)
   * Új regisztrált felhasználónak 15 000 Hc kezdő egyenleg jóváírásával
   */
  async register(name, email, password, passwordConfirm) {
    if (!name || !email || !password || !passwordConfirm) {
      showToast('Kérjük, tölts ki minden mezőt!', 'warning');
      throw new Error('Minden mező kötelező!');
    }

    if (password !== passwordConfirm) {
      showToast('A megadott jelszavak nem egyeznek!', 'danger');
      throw new Error('A jelszavak nem egyeznek!');
    }

    if (password.length < 6) {
      showToast('A jelszónak legalább 6 karakter hosszúnak kell lennie!', 'warning');
      throw new Error('Túl rövid jelszó!');
    }

    try {
      const user = await window.Api.register(name.trim(), email.trim(), password, passwordConfirm);
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      showToast(`Sikeres regisztráció! Üdvözlünk, ${user.name}! Jóváírtunk 15 000 Hc kezdő egyenleget.`, 'success');
      return user;
    } catch (err) {
      showToast(err.message || 'Sikertelen regisztráció!', 'danger');
      throw err;
    }
  },

  /**
   * Kijelentkezés
   */
  logout() {
    localStorage.removeItem(SESSION_KEY);
    showToast('Sikeresen kijelentkeztél.', 'info');
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 450);
  },

  /**
   * Oldalvédelem (bejelentkezés szükséges)
   */
  requireAuth(redirectUrl = 'auth.html') {
    if (this.isGuest()) {
      showToast('A funkció eléréséhez kérjük, jelentkezz be!', 'warning');
      setTimeout(() => {
        window.location.href = redirectUrl;
      }, 700);
      return false;
    }
    return true;
  },

  /**
   * Adminisztrátori oldalvédelem
   */
  requireAdmin(redirectUrl = 'index.html') {
    if (!this.isAdmin()) {
      showToast('Ehhez a felülethez adminisztrátori jogosultság szükséges!', 'danger');
      setTimeout(() => {
        window.location.href = redirectUrl;
      }, 800);
      return false;
    }
    return true;
  }
};

window.Auth = Auth;

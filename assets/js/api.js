// KALEEZi API Client
// Falls back to localStorage when backend is not connected.
// When the backend at API_BASE is deployed, remove the early-return in request()
// and uncomment the fetch block to enable real HTTP calls.

'use strict';

const API_BASE = 'https://api.kaleezi.lk'; // Update when backend is deployed
const API_TIMEOUT = 8000; // ms

// ---------------------------------------------------------------------------
// APIClient
// ---------------------------------------------------------------------------

class APIClient {
  /**
   * @param {string} baseURL  Root URL of the REST API
   */
  constructor(baseURL) {
    this.baseURL = baseURL;
    this.isOnline = false; // flip to true once real backend is wired up
  }

  /**
   * Make an API request, falling back to localStorage when the backend is
   * unavailable or not yet deployed.
   *
   * @param {'GET'|'POST'|'PUT'|'DELETE'|'PATCH'} method
   * @param {string} endpoint  e.g. '/api/auth/login'
   * @param {Object|null} data  Request body (for POST/PUT/PATCH)
   * @returns {Promise<Object>}
   */
  async request(method, endpoint, data = null) {
    // ── BACKEND NOT YET DEPLOYED ──────────────────────────────────────────
    // Remove the line below and uncomment the try/catch block once the
    // Cloudflare Worker backend is live.
    return this._localFallback(method, endpoint, data);

    /*
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT);

      const headers = { 'Content-Type': 'application/json' };
      const token = localStorage.getItem('kaleezi_token');
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const resp = await fetch(this.baseURL + endpoint, {
        method,
        signal: controller.signal,
        headers,
        body: data ? JSON.stringify(data) : null
      });

      clearTimeout(timeoutId);

      if (!resp.ok) throw new Error(`HTTP ${resp.status}: ${resp.statusText}`);
      return await resp.json();
    } catch (err) {
      console.warn(`KALEEZi API: ${method} ${endpoint} failed (${err.message}), using local fallback`);
      return this._localFallback(method, endpoint, data);
    }
    */
  }

  // ── Convenience wrappers ─────────────────────────────────────────────────

  get(endpoint) {
    return this.request('GET', endpoint, null);
  }

  post(endpoint, data) {
    return this.request('POST', endpoint, data);
  }

  put(endpoint, data) {
    return this.request('PUT', endpoint, data);
  }

  del(endpoint) {
    return this.request('DELETE', endpoint, null);
  }

  // ── Local Fallback (localStorage-based mock backend) ─────────────────────

  /**
   * Simulates backend behaviour using localStorage.
   * @private
   */
  _localFallback(method, endpoint, data) {
    // ── AUTH: REGISTER ───────────────────────────────────────────────────
    if (endpoint === '/api/auth/register' && method === 'POST') {
      const users = this._getUsers();

      if (!data || !data.email || !data.password || !data.name) {
        return { error: 'All fields are required' };
      }
      if (users.find(u => u.email.toLowerCase() === data.email.toLowerCase())) {
        return { error: 'An account with this email already exists' };
      }

      const user = {
        id: Date.now(),
        name: data.name.trim(),
        email: data.email.trim().toLowerCase(),
        phone: data.phone ? data.phone.trim() : '',
        address: '',
        createdAt: new Date().toISOString()
      };
      // NOTE: btoa(password) is NOT cryptographic security — this is a
      // demo-mode placeholder until the real backend handles auth.
      const storedUser = { ...user, _ph: btoa(unescape(encodeURIComponent(data.password))) };
      users.push(storedUser);
      localStorage.setItem('kaleezi_users', JSON.stringify(users));

      const token = 'local_' + Date.now() + '_' + Math.random().toString(36).slice(2);
      return { success: true, user, token };
    }

    // ── AUTH: LOGIN ──────────────────────────────────────────────────────
    if (endpoint === '/api/auth/login' && method === 'POST') {
      if (!data || !data.email || !data.password) {
        return { error: 'Email and password are required' };
      }
      const users = this._getUsers();
      const stored = users.find(
        u => u.email.toLowerCase() === data.email.trim().toLowerCase() &&
             u._ph === btoa(unescape(encodeURIComponent(data.password)))
      );
      if (!stored) return { error: 'Invalid email or password' };

      const { _ph, ...safeUser } = stored;
      const token = 'local_' + Date.now() + '_' + Math.random().toString(36).slice(2);
      return { success: true, user: safeUser, token };
    }

    // ── AUTH: PROFILE UPDATE ─────────────────────────────────────────────
    if (endpoint === '/api/auth/profile' && method === 'PUT') {
      const currentUser = getCurrentUser();
      if (!currentUser) return { error: 'Not authenticated' };

      const users = this._getUsers();
      const idx = users.findIndex(u => u.id === currentUser.id);
      if (idx < 0) return { error: 'User not found' };

      const updated = { ...users[idx], ...data };
      // Prevent overwriting sensitive fields via profile update
      updated.id = users[idx].id;
      updated._ph = users[idx]._ph;
      updated.createdAt = users[idx].createdAt;

      users[idx] = updated;
      localStorage.setItem('kaleezi_users', JSON.stringify(users));

      const { _ph, ...safeUser } = updated;
      localStorage.setItem('kaleezi_user', JSON.stringify(safeUser));
      return { success: true, user: safeUser };
    }

    // ── ORDERS: CREATE ───────────────────────────────────────────────────
    if (endpoint === '/api/orders' && method === 'POST') {
      if (!data) return { error: 'Order data required' };
      const orders = this._getOrders();
      const orderId = 'KLZ' + Date.now().toString().slice(-7).toUpperCase();
      const order = {
        id: orderId,
        ...data,
        status: 'pending',
        createdAt: new Date().toISOString()
      };
      orders.push(order);
      localStorage.setItem('kaleezi_orders', JSON.stringify(orders));
      return { success: true, order };
    }

    // ── ORDERS: LIST (current user) ──────────────────────────────────────
    if (endpoint === '/api/orders' && method === 'GET') {
      const orders = this._getOrders();
      const user = getCurrentUser();
      if (user) {
        return { success: true, orders: orders.filter(o => o.userId === user.id) };
      }
      return { success: true, orders: [] };
    }

    // ── ORDERS: SINGLE ───────────────────────────────────────────────────
    if (endpoint.startsWith('/api/orders/') && method === 'GET') {
      const orderId = endpoint.split('/').pop();
      const order = this._getOrders().find(o => o.id === orderId);
      if (!order) return { error: 'Order not found' };
      return { success: true, order };
    }

    // ── PRODUCTS: LIST ───────────────────────────────────────────────────
    if (endpoint === '/api/products' && method === 'GET') {
      return { success: true, products: getProducts() };
    }

    // ── PRODUCTS: SINGLE ─────────────────────────────────────────────────
    if (endpoint.startsWith('/api/products/') && method === 'GET') {
      const id = endpoint.split('/').pop();
      const product = isNaN(id) ? getProductBySlug(id) : getProductById(parseInt(id, 10));
      if (!product) return { error: 'Product not found' };
      return { success: true, product };
    }

    // ── SETTINGS ─────────────────────────────────────────────────────────
    if (endpoint === '/api/settings' && method === 'GET') {
      return { success: true, settings: getSiteSettings() };
    }

    return { error: `Endpoint not implemented in local mode: ${method} ${endpoint}` };
  }

  // ── Private helpers ──────────────────────────────────────────────────────

  _getUsers() {
    try {
      return JSON.parse(localStorage.getItem('kaleezi_users') || '[]');
    } catch (e) {
      return [];
    }
  }

  _getOrders() {
    try {
      return JSON.parse(localStorage.getItem('kaleezi_orders') || '[]');
    } catch (e) {
      return [];
    }
  }
}

// ---------------------------------------------------------------------------
// Singleton API instance
// ---------------------------------------------------------------------------
const api = new APIClient(API_BASE);

// ---------------------------------------------------------------------------
// Auth Helpers
// ---------------------------------------------------------------------------

/**
 * Returns true if a customer auth token is present in localStorage.
 * @returns {boolean}
 */
function isLoggedIn() {
  return !!localStorage.getItem('kaleezi_token');
}

/**
 * Returns the currently logged-in customer object, or null.
 * @returns {Object|null}
 */
function getCurrentUser() {
  try {
    const raw = localStorage.getItem('kaleezi_user');
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

/**
 * Returns true if an admin auth token is present.
 * @returns {boolean}
 */
function isAdminLoggedIn() {
  return !!localStorage.getItem('kaleezi_admin_token');
}

/**
 * Log the current customer out and redirect to login page.
 */
function logout() {
  localStorage.removeItem('kaleezi_token');
  localStorage.removeItem('kaleezi_user');
  window.location.href = 'login.html';
}

/**
 * Log the admin out and redirect to admin login page.
 */
function adminLogout() {
  localStorage.removeItem('kaleezi_admin_token');
  localStorage.removeItem('kaleezi_admin');
  window.location.href = 'login.html';
}

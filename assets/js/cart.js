// KALEEZi Cart System
// Manages cart state in localStorage and syncs with the UI cart drawer.

'use strict';

const CART_KEY = 'kaleezi_cart';

// ── Core cart operations ──────────────────────────────────────────────────────

function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
  } catch (e) {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
  renderCartDrawer();
}

/**
 * Add an item to the cart. If same product+size exists, increments quantity.
 * @param {Object} product  Full product object from data.js
 * @param {string} size     Selected size (e.g. 'M')
 * @param {number} qty      Quantity to add (default 1)
 */
function addToCart(product, size, qty = 1) {
  if (!size) {
    showToast('Please select a size first', 'error');
    return false;
  }
  const cart = getCart();
  const idx = cart.findIndex(i => i.id === product.id && i.size === size);
  if (idx >= 0) {
    cart[idx].quantity += qty;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      image: product.image,
      size,
      quantity: qty
    });
  }
  saveCart(cart);
  showToast(`${product.name} added to cart`, 'success');
  openCartDrawer();
  return true;
}

/**
 * Remove a specific item (by product id + size) from the cart.
 */
function removeFromCart(id, size) {
  const cart = getCart().filter(i => !(i.id === id && i.size === size));
  saveCart(cart);
}

/**
 * Update the quantity for a cart item. If qty <= 0, removes the item.
 */
function updateCartQty(id, size, qty) {
  const cart = getCart();
  const idx = cart.findIndex(i => i.id === id && i.size === size);
  if (idx < 0) return;
  if (qty <= 0) {
    cart.splice(idx, 1);
  } else {
    cart[idx].quantity = qty;
  }
  saveCart(cart);
}

function clearCart() {
  localStorage.removeItem(CART_KEY);
  updateCartBadge();
  renderCartDrawer();
}

function getCartCount() {
  return getCart().reduce((sum, i) => sum + i.quantity, 0);
}

function getCartSubtotal() {
  return getCart().reduce((sum, i) => sum + i.price * i.quantity, 0);
}

// ── Badge ─────────────────────────────────────────────────────────────────────

function updateCartBadge() {
  const count = getCartCount();
  document.querySelectorAll('.cart-badge').forEach(badge => {
    badge.textContent = count;
    badge.classList.toggle('hidden', count === 0);
  });
}

// ── Drawer ────────────────────────────────────────────────────────────────────

function openCartDrawer() {
  document.getElementById('cartDrawer')?.classList.add('open');
  document.getElementById('cartOverlay')?.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeCartDrawer() {
  document.getElementById('cartDrawer')?.classList.remove('open');
  document.getElementById('cartOverlay')?.classList.remove('open');
  document.body.style.overflow = '';
}

function renderCartDrawer() {
  const body = document.getElementById('cartDrawerBody');
  const footer = document.getElementById('cartDrawerFooter');
  if (!body) return;

  const cart = getCart();
  const settings = getSiteSettings();
  const subtotal = getCartSubtotal();
  const delivery = subtotal >= settings.freeDeliveryThreshold ? 0 : settings.deliveryFee;
  const total = subtotal + delivery;

  if (cart.length === 0) {
    body.innerHTML = `
      <div class="cart-empty">
        <svg viewBox="0 0 24 24"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>
        <p>Your cart is empty</p>
        <a href="shop.html" class="btn btn-primary btn-sm" style="margin-top:16px">SHOP NOW</a>
      </div>`;
    if (footer) footer.innerHTML = '';
    return;
  }

  body.innerHTML = cart.map(item => `
    <div class="cart-item">
      <img src="${item.image}" alt="${item.name}" class="cart-item-img" onerror="this.src='assets/images/placeholder.png'">
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-meta">SIZE: ${item.size} &nbsp;·&nbsp; ${formatPrice(item.price)}</div>
        <div class="cart-item-price">${formatPrice(item.price * item.quantity)}</div>
        <div class="cart-item-controls">
          <button class="qty-btn" onclick="updateCartQty(${item.id},'${item.size}',${item.quantity - 1})">−</button>
          <span class="qty-value">${item.quantity}</span>
          <button class="qty-btn" onclick="updateCartQty(${item.id},'${item.size}',${item.quantity + 1})">+</button>
          <button class="cart-item-remove" onclick="removeFromCart(${item.id},'${item.size}')">REMOVE</button>
        </div>
      </div>
    </div>
  `).join('');

  if (footer) {
    footer.innerHTML = `
      <div class="cart-summary-row"><span>Subtotal</span><span>${formatPrice(subtotal)}</span></div>
      <div class="cart-summary-row"><span>Delivery</span><span>${delivery === 0 ? '<span style="color:var(--success)">FREE</span>' : formatPrice(delivery)}</span></div>
      ${subtotal < settings.freeDeliveryThreshold ? `<div class="cart-summary-row" style="font-size:11px;color:var(--gold)"><span>Add ${formatPrice(settings.freeDeliveryThreshold - subtotal)} more for free delivery</span></div>` : ''}
      <div class="cart-summary-row total"><span>Total</span><span>${formatPrice(total)}</span></div>
      <a href="checkout.html" class="btn btn-primary btn-full" style="margin-bottom:8px">CHECKOUT</a>
      <a href="cart.html" class="btn btn-secondary btn-full">VIEW CART</a>
    `;
  }
}

// ── Toast notifications ───────────────────────────────────────────────────────

function showToast(message, type = 'info') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const icons = { success: '✓', error: '✕', info: '◆' };
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type] || '◆'}</span><span class="toast-msg">${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('toast-out');
    toast.addEventListener('animationend', () => toast.remove());
  }, 3000);
}

// ── Scroll reveal ─────────────────────────────────────────────────────────────

function initScrollReveal() {
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.reveal').forEach(el => obs.observe(el));
}

// ── Init on DOM ready ─────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  updateCartBadge();

  // Cart drawer open/close
  document.getElementById('cartOverlay')?.addEventListener('click', closeCartDrawer);
  document.getElementById('cartCloseBtn')?.addEventListener('click', closeCartDrawer);
  document.getElementById('cartBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    renderCartDrawer();
    openCartDrawer();
  });

  // Hamburger menu
  const hamburger = document.getElementById('navHamburger');
  const mobileMenu = document.getElementById('mobileMenu');
  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('open');
      mobileMenu.classList.toggle('open');
      document.body.style.overflow = mobileMenu.classList.contains('open') ? 'hidden' : '';
    });
    mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        hamburger.classList.remove('open');
        mobileMenu.classList.remove('open');
        document.body.style.overflow = '';
      });
    });
  }

  // Highlight active nav link
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.navbar-links a, .mobile-menu a').forEach(link => {
    const href = link.getAttribute('href');
    if (href && href.includes(currentPage)) link.classList.add('active');
  });

  // Update auth state in navbar
  updateNavAuth();

  // Scroll reveal
  initScrollReveal();
});

function updateNavAuth() {
  const user = getCurrentUser();
  const profileBtn = document.getElementById('profileNavBtn');
  if (profileBtn) {
    profileBtn.href = user ? 'profile.html' : 'login.html';
    profileBtn.title = user ? user.name : 'Login';
  }
}

// ── Admin shortcut button (visible on all storefront pages) ───────────────────

function injectAdminShortcut() {
  // Skip injection on admin pages — they already have the panel
  const path = window.location.pathname.toLowerCase();
  if (path.includes('/admin/')) return;

  // All storefront pages sit at the same level as the admin/ folder,
  // so the path is always simply admin/login.html or admin/index.html
  const adminHref = isAdminLoggedIn() ? 'admin/index.html' : 'admin/login.html';

  const btn = document.createElement('a');
  btn.href = adminHref;
  btn.id = 'adminShortcutBtn';
  btn.title = 'Go to Admin Panel';
  btn.innerHTML = `
    <svg viewBox="0 0 24 24" style="width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:2;flex-shrink:0;">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    </svg>
    <span>ADMIN</span>
  `;
  btn.style.cssText = `
    position: fixed;
    bottom: 24px;
    right: 24px;
    z-index: 8888;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    background: rgba(15,15,15,0.92);
    border: 1px solid rgba(200,169,110,0.35);
    color: #c8a96e;
    font-family: 'Inter', sans-serif;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 2px;
    text-transform: uppercase;
    text-decoration: none;
    padding: 9px 14px;
    border-radius: 50px;
    backdrop-filter: blur(10px);
    box-shadow: 0 4px 20px rgba(0,0,0,0.5);
    transition: background 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
    cursor: pointer;
  `;

  btn.addEventListener('mouseenter', () => {
    btn.style.background = 'rgba(200,169,110,0.12)';
    btn.style.borderColor = 'rgba(200,169,110,0.7)';
    btn.style.transform = 'translateY(-2px)';
  });
  btn.addEventListener('mouseleave', () => {
    btn.style.background = 'rgba(15,15,15,0.92)';
    btn.style.borderColor = 'rgba(200,169,110,0.35)';
    btn.style.transform = 'translateY(0)';
  });

  document.body.appendChild(btn);
}

document.addEventListener('DOMContentLoaded', injectAdminShortcut);

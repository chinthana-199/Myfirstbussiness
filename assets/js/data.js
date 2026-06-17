// KALEEZi Product Data
// Admin can override prices/products via localStorage 'kaleezi_products'

const PRODUCTS_DEFAULT = [
  {
    id: 1,
    name: 'CUPID IS THINKING',
    slug: 'cupid-is-thinking',
    price: 2500,
    originalPrice: 3000,
    category: 'oversized',
    image: 'assets/images/products/cupid-tee.jpg',
    description: 'Bold graphic oversized tee featuring the iconic CUPID IS THINKING design with Greek statue artwork in yellow and grey. Premium heavyweight 240gsm cotton. Boxy oversized fit, drop shoulder, ribbed cuffs and hem.',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    color: 'Black',
    featured: true,
    badge: 'NEW',
    stock: 50
  },
  {
    id: 2,
    name: 'REVENGE',
    slug: 'revenge',
    price: 2500,
    originalPrice: 3000,
    category: 'oversized',
    image: 'assets/images/products/revenge-tee.jpg',
    description: 'Dark energy oversized tee with the REVENGE graphic. Dark figure engulfed in purple flames. Heavyweight 240gsm cotton, boxy fit. Makes a statement wherever you go.',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    color: 'Black',
    featured: true,
    badge: 'HOT',
    stock: 45
  },
  {
    id: 3,
    name: 'JUSTICE',
    slug: 'justice',
    price: 2500,
    originalPrice: 3000,
    category: 'oversized',
    image: 'assets/images/products/justice-tee.jpg',
    description: 'Statement piece featuring Lady Justice with bold purple typography. Oversized fit, premium screen printed graphic on heavyweight cotton. A symbol of standing up for what matters.',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    color: 'Black',
    featured: true,
    badge: '',
    stock: 40
  },
  {
    id: 4,
    name: 'PHANTOM',
    slug: 'phantom',
    price: 2500,
    originalPrice: null,
    category: 'graphic',
    image: 'assets/images/products/phantom-tee.jpg',
    description: 'Mysterious PHANTOM graphic tee. Limited edition drop. Ghostly skull design with dramatic lighting, gothic streetwear at its finest. Heavyweight cotton, oversized fit.',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    color: 'Black',
    featured: false,
    badge: 'LIMITED',
    stock: 30
  },
  {
    id: 5,
    name: 'EMPIRE',
    slug: 'empire',
    price: 2500,
    originalPrice: null,
    category: 'graphic',
    image: 'assets/images/products/empire-tee.jpg',
    description: 'Build your empire. Bold city skyline graphic tee with gold lettering. For the dreamers who think big. Premium heavyweight cotton, oversized boxy cut.',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    color: 'Black',
    featured: false,
    badge: '',
    stock: 35
  },
  {
    id: 6,
    name: 'ORACLE',
    slug: 'oracle',
    price: 2500,
    originalPrice: null,
    category: 'graphic',
    image: 'assets/images/products/oracle-tee.jpg',
    description: 'See beyond. Mystical all-seeing eye design with sacred geometry and ethereal glow effects. Premium screen print on heavyweight cotton. Oversized fit.',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    color: 'Black',
    featured: false,
    badge: 'NEW',
    stock: 25
  }
];

const CATEGORIES = [
  { id: 'all', name: 'All Products', count: 6 },
  { id: 'oversized', name: 'Oversized Tees', count: 3 },
  { id: 'graphic', name: 'Graphic Tees', count: 3 }
];

/**
 * Returns the current product list.
 * Admin overrides stored in localStorage 'kaleezi_products' take priority.
 * @returns {Array} products array
 */
function getProducts() {
  const adminProducts = localStorage.getItem('kaleezi_products');
  if (adminProducts) {
    try {
      const parsed = JSON.parse(adminProducts);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch (e) {
      console.warn('KALEEZi: Failed to parse admin products from localStorage', e);
    }
  }
  return [...PRODUCTS_DEFAULT];
}

/**
 * Find a product by its numeric ID.
 * @param {number|string} id
 * @returns {Object|undefined}
 */
function getProductById(id) {
  return getProducts().find(p => p.id === parseInt(id, 10));
}

/**
 * Find a product by its URL slug.
 * @param {string} slug
 * @returns {Object|undefined}
 */
function getProductBySlug(slug) {
  return getProducts().find(p => p.slug === slug);
}

/**
 * Format a numeric amount as Sri Lankan Rupees.
 * @param {number} amount
 * @returns {string} e.g. "Rs. 2,500"
 */
function formatPrice(amount) {
  return 'Rs.\u00a0' + Number(amount).toLocaleString('en-LK');
}

/**
 * Return merged site settings (localStorage overrides defaults).
 * @returns {Object}
 */
function getSiteSettings() {
  const defaults = {
    announcementText: 'FREE DELIVERY ON ORDERS ABOVE RS. 5,000 \u2022 CASH ON DELIVERY AVAILABLE',
    deliveryFee: 350,
    freeDeliveryThreshold: 5000,
    siteName: 'KALEEZi',
    heroHeadline: 'WEAR THE STATEMENT',
    heroSubtitle: 'Luxury streetwear crafted for those who dare to stand out.',
    whatsapp: '+94706055477',
    email: 'hello@kaleezi.lk',
    address: 'Colombo, Sri Lanka',
    codEnabled: true,
    cardEnabled: false
  };
  const saved = localStorage.getItem('kaleezi_settings');
  if (saved) {
    try {
      return { ...defaults, ...JSON.parse(saved) };
    } catch (e) {
      console.warn('KALEEZi: Failed to parse settings from localStorage', e);
    }
  }
  return defaults;
}

// Expose a live reference — individual pages can call getSiteSettings() for fresh data
const SITE_CONFIG = getSiteSettings();

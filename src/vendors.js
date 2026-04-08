// BOM.js - Vendor Registry
// Defines supported vendors with colors, labels, and affiliate URL builders.

var BOMjs_Vendors = {
  amazon:   { label: 'Amazon',    color: '#ff9900' },
  digikey:  { label: 'Digikey',   color: '#00d4ff' },
  mouser:   { label: 'Mouser',    color: '#0062cc' },
  adafruit: { label: 'Adafruit',  color: '#00cc00' },
  sparkfun: { label: 'SparkFun',  color: '#e53e3e' },
  ebay:     { label: 'eBay',      color: '#e53238' },
  newark:   { label: 'Newark',    color: '#006bb6' },
  arrow:    { label: 'Arrow',     color: '#f26522' },
  bela:     { label: 'bela.io',   color: '#7b61ff' },
  other:    { label: 'Other',     color: '#888888' }
};

// Domain-to-vendor mapping for auto-detection from URLs
var BOMjs_VendorDomains = {
  'amazon.com':    'amazon',
  'amazon.co.uk':  'amazon',
  'amazon.de':     'amazon',
  'digikey.com':   'digikey',
  'mouser.com':    'mouser',
  'adafruit.com':  'adafruit',
  'sparkfun.com':  'sparkfun',
  'ebay.com':      'ebay',
  'newark.com':    'newark',
  'arrow.com':     'arrow',
  'bela.io':       'bela'
};

/**
 * Detect vendor from a URL string.
 * @param {string} url
 * @returns {string|null} vendor key or null
 */
function BOMjs_detectVendorFromURL(url) {
  if (!url) return null;
  try {
    var hostname = new URL(url).hostname.replace(/^www\./, '');
    for (var domain in BOMjs_VendorDomains) {
      if (hostname === domain || hostname.endsWith('.' + domain)) {
        return BOMjs_VendorDomains[domain];
      }
    }
  } catch (e) {}
  return null;
}

/**
 * Build the checkout URL for an item, applying affiliate tags where configured.
 * @param {Object} item - BOM item
 * @param {Object} affiliates - { amazon: 'tag-20', ... }
 * @returns {string} URL to open
 */
function BOMjs_buildCheckoutURL(item, affiliates) {
  affiliates = affiliates || {};

  // Amazon affiliate link via ASIN
  if (item.amazonASIN && affiliates.amazon) {
    return 'https://www.amazon.com/dp/' + item.amazonASIN + '?tag=' + affiliates.amazon;
  }

  // Fallback to direct URL
  return item.url || '';
}

/**
 * Get vendor info (label + color) for a vendor key.
 * @param {string} vendorKey
 * @returns {Object} { label, color }
 */
function BOMjs_getVendor(vendorKey) {
  return BOMjs_Vendors[vendorKey] || BOMjs_Vendors.other;
}

// BOM.js - Main Library
// "SwaggerUI for BOMs" -- Turn any bill of materials into an interactive, shoppable parts list.
// https://github.com/johnnyclem/bom-js

(function(root) {
  'use strict';

  // ============================================================
  // BOMjs Class
  // ============================================================

  function BOMjs(options) {
    options = options || {};

    // Resolve mount element
    if (typeof options.el === 'string') {
      this.el = document.querySelector(options.el);
    } else if (options.el instanceof HTMLElement) {
      this.el = options.el;
    } else {
      this.el = null;
    }
    if (!this.el) throw new Error('BOMjs: "el" option is required (CSS selector or HTMLElement)');

    // Instance ID for namespacing DOM IDs
    this._id = 'bomjs-' + (++BOMjs._instanceCount);

    // Options
    this.items = [];
    this.configs = options.configs || {};
    this.affiliates = options.affiliates || {};
    this.storageKey = options.storageKey || 'bomjs_cart';
    this.currency = options.currency || 'USD';
    this.theme = options.theme || 'dark';
    this.onCheckout = options.onCheckout || null;

    // State
    this.cart = new Map();
    this._listeners = {};

    // Set theme
    this.el.setAttribute('data-bomjs-theme', this.theme);
    this.el.classList.add('bomjs-root');

    // Load cart from storage
    this._loadCart();

    // Build shell HTML
    this._buildShell();

    // Load items if provided
    if (options.items && options.items.length) {
      this.loadJSON(options.items);
    }
  }

  BOMjs._instanceCount = 0;

  // ---- Event Emitter ----

  BOMjs.prototype.on = function(event, fn) {
    if (!this._listeners[event]) this._listeners[event] = [];
    this._listeners[event].push(fn);
    return this;
  };

  BOMjs.prototype._emit = function(event, data) {
    var fns = this._listeners[event] || [];
    for (var i = 0; i < fns.length; i++) fns[i](data);
  };

  // ---- Data Loading ----

  BOMjs.prototype.loadJSON = function(data) {
    this.items = BOMjs_Parsers.parseJSON(data);
    this._onDataLoaded();
    return this;
  };

  BOMjs.prototype.loadCSV = function(text) {
    this.items = BOMjs_Parsers.parseCSV(text);
    this._onDataLoaded();
    return this;
  };

  BOMjs.prototype.loadFile = function(file) {
    var self = this;
    return BOMjs_Parsers.parseFile(file).then(function(items) {
      self.items = items;
      self._onDataLoaded();
      return items;
    });
  };

  BOMjs.prototype.loadURL = function(url) {
    var self = this;
    return fetch(url).then(function(res) { return res.text(); }).then(function(text) {
      // Try JSON first
      try {
        var json = JSON.parse(text);
        if (Array.isArray(json)) {
          self.items = BOMjs_Parsers.parseJSON(json);
          self._onDataLoaded();
          return self.items;
        }
      } catch (e) {}
      // Fall back to CSV
      self.items = BOMjs_Parsers.parseCSV(text);
      self._onDataLoaded();
      return self.items;
    });
  };

  BOMjs.prototype._onDataLoaded = function() {
    this._renderBomShop();
    this._updateCartUI();
    this._emit('load', this.items);
  };

  // ---- Cart Persistence ----

  BOMjs.prototype._loadCart = function() {
    try {
      var saved = localStorage.getItem(this.storageKey);
      if (saved) {
        this.cart = new Map(JSON.parse(saved));
      }
    } catch (e) {
      this.cart = new Map();
    }
  };

  BOMjs.prototype._saveCart = function() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(Array.from(this.cart.entries())));
    } catch (e) {}
  };

  // ---- Cart Operations ----

  BOMjs.prototype.addToCart = function(id) {
    var item = this._findItem(id);
    if (!item) return this;
    if (this.cart.has(id)) {
      var entry = this.cart.get(id);
      entry.qty += item.qty;
    } else {
      this.cart.set(id, { item: item, qty: item.qty });
    }
    this._saveCart();
    this._updateCartUI();
    this._animateAdd(id);
    this._emit('cart:change', this.getCart());
    return this;
  };

  BOMjs.prototype.removeFromCart = function(id) {
    this.cart.delete(id);
    this._saveCart();
    this._updateCartUI();
    this._emit('cart:change', this.getCart());
    return this;
  };

  BOMjs.prototype.updateCartQty = function(id, delta) {
    if (!this.cart.has(id)) return this;
    var entry = this.cart.get(id);
    entry.qty += delta;
    if (entry.qty <= 0) {
      this.cart.delete(id);
    }
    this._saveCart();
    this._updateCartUI();
    this._emit('cart:change', this.getCart());
    return this;
  };

  BOMjs.prototype.clearCart = function() {
    this.cart = new Map();
    this._saveCart();
    this._updateCartUI();
    this._emit('cart:change', this.getCart());
    return this;
  };

  BOMjs.prototype.getCart = function() {
    var result = [];
    this.cart.forEach(function(entry) {
      result.push({ item: entry.item, qty: entry.qty, total: entry.qty * entry.item.unitPrice });
    });
    return result;
  };

  BOMjs.prototype.loadConfig = function(type) {
    if (type === 'clear') {
      this.clearCart();
      return this;
    }
    var ids = this.configs[type];
    if (!ids && type === 'full') {
      // "full" means all items
      this.cart = new Map();
      for (var i = 0; i < this.items.length; i++) {
        var item = this.items[i];
        this.cart.set(item.id, { item: item, qty: item.qty });
      }
    } else if (ids) {
      this.cart = new Map();
      for (var j = 0; j < ids.length; j++) {
        var found = this._findItem(ids[j]);
        if (found) {
          this.cart.set(found.id, { item: found, qty: found.qty });
        }
      }
    }
    this._saveCart();
    this._updateCartUI();
    this._emit('cart:change', this.getCart());
    return this;
  };

  BOMjs.prototype._findItem = function(id) {
    for (var i = 0; i < this.items.length; i++) {
      if (this.items[i].id === id) return this.items[i];
    }
    return null;
  };

  // ---- Checkout ----

  BOMjs.prototype.checkout = function() {
    if (this.cart.size === 0) return;

    var cartItems = this.getCart();
    if (this.onCheckout) {
      this.onCheckout(cartItems);
      return;
    }

    var self = this;
    var amazonItems = [];
    var otherItems = [];
    this.cart.forEach(function(entry) {
      if (entry.item.amazonASIN) amazonItems.push(entry.item);
      else otherItems.push(entry.item);
    });

    if (amazonItems.length > 0) {
      for (var i = 0; i < amazonItems.length; i++) {
        window.open(BOMjs_buildCheckoutURL(amazonItems[i], self.affiliates), '_blank');
      }
    }
    if (otherItems.length > 0) {
      for (var j = 0; j < otherItems.length; j++) {
        window.open(BOMjs_buildCheckoutURL(otherItems[j], self.affiliates), '_blank');
      }
    }

    this._emit('checkout', cartItems);
  };

  // ---- Shell HTML ----

  BOMjs.prototype._buildShell = function() {
    var id = this._id;
    this.el.innerHTML =
      '<div class="bomjs-shop-header">' +
        '<div class="bomjs-build-configs" id="' + id + '-configs"></div>' +
      '</div>' +
      '<div class="bomjs-shop" id="' + id + '-shop"></div>' +
      '<div class="bomjs-summary" id="' + id + '-summary">' +
        '<div class="bomjs-summary-item">' +
          '<div class="bomjs-summary-label">Total</div>' +
          '<div class="bomjs-summary-value" id="' + id + '-total">$0.00</div>' +
        '</div>' +
        '<div class="bomjs-summary-item">' +
          '<div class="bomjs-summary-label">Components</div>' +
          '<div class="bomjs-summary-value" id="' + id + '-count">0</div>' +
        '</div>' +
      '</div>' +
      // Cart overlay + drawer
      '<div class="bomjs-cart-overlay" id="' + id + '-overlay"></div>' +
      '<div class="bomjs-cart-drawer" id="' + id + '-drawer">' +
        '<div class="bomjs-cart-header">' +
          '<h2>Your Cart</h2>' +
          '<button class="bomjs-cart-close" id="' + id + '-close">&times;</button>' +
        '</div>' +
        '<div class="bomjs-cart-body" id="' + id + '-body">' +
          '<div class="bomjs-cart-empty"><p>Your cart is empty.<br>Browse the BOM and add parts to get started.</p></div>' +
        '</div>' +
        '<div class="bomjs-cart-footer" id="' + id + '-footer" style="display:none">' +
          '<div class="bomjs-cart-totals">' +
            '<div class="bomjs-cart-total-row bomjs-grand-total"><span>Total</span><span id="' + id + '-grand-total">$0.00</span></div>' +
          '</div>' +
          '<button class="bomjs-checkout-btn" id="' + id + '-checkout-btn">Checkout &rarr;</button>' +
          '<p class="bomjs-affiliate-note">Amazon purchases may support this project via affiliate links. Non-Amazon items link directly to vendors.</p>' +
          '<button class="bomjs-clear-btn" id="' + id + '-clear-btn">Clear Cart</button>' +
        '</div>' +
      '</div>' +
      // Sticky bar
      '<div class="bomjs-sticky-bar" id="' + id + '-bar">' +
        '<div class="bomjs-sticky-inner">' +
          '<div class="bomjs-sticky-info">' +
            '<span><strong id="' + id + '-bar-count">0</strong> items in cart</span>' +
            '<span class="bomjs-sticky-total" id="' + id + '-bar-total">$0.00</span>' +
          '</div>' +
          '<div class="bomjs-sticky-actions">' +
            '<button class="bomjs-view-cart-btn" id="' + id + '-view-btn">View Cart</button>' +
            '<button class="bomjs-checkout-bar-btn" id="' + id + '-checkout-bar">Checkout &rarr;</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    // Bind events
    var self = this;
    this._$(id + '-overlay').addEventListener('click', function() { self.toggleCart(); });
    this._$(id + '-close').addEventListener('click', function() { self.toggleCart(); });
    this._$(id + '-checkout-btn').addEventListener('click', function() { self.checkout(); });
    this._$(id + '-clear-btn').addEventListener('click', function() { self.clearCart(); });
    this._$(id + '-view-btn').addEventListener('click', function() { self.toggleCart(); });
    this._$(id + '-checkout-bar').addEventListener('click', function() { self.checkout(); });
  };

  // ---- Helpers ----

  BOMjs.prototype._$ = function(id) {
    return document.getElementById(id);
  };

  BOMjs.prototype._esc = function(str) {
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  };

  BOMjs.prototype._formatPrice = function(num) {
    return '$' + num.toFixed(2);
  };

  // ---- Cart Drawer Toggle ----

  BOMjs.prototype.toggleCart = function() {
    var drawer = this._$(this._id + '-drawer');
    var overlay = this._$(this._id + '-overlay');
    var isOpen = drawer.classList.contains('bomjs-open');
    if (isOpen) {
      drawer.classList.remove('bomjs-open');
      overlay.classList.remove('bomjs-open');
      document.body.style.overflow = '';
    } else {
      this._renderCartDrawer();
      drawer.classList.add('bomjs-open');
      overlay.classList.add('bomjs-open');
      document.body.style.overflow = 'hidden';
    }
  };

  // ---- Add Animation ----

  BOMjs.prototype._animateAdd = function(id) {
    var btn = this._$(this._id + '-add-' + id);
    if (btn) {
      btn.classList.add('bomjs-pop');
      setTimeout(function() { btn.classList.remove('bomjs-pop'); }, 300);
    }
  };

  // ---- Render: BOM Shop ----

  BOMjs.prototype._renderBomShop = function() {
    var container = this._$(this._id + '-shop');
    if (!container) return;

    // Render config buttons
    var configsEl = this._$(this._id + '-configs');
    if (configsEl) {
      var configHtml = '';
      var configKeys = Object.keys(this.configs);
      if (configKeys.length > 0 || this.items.length > 0) {
        for (var c = 0; c < configKeys.length; c++) {
          var key = configKeys[c];
          configHtml += '<button class="bomjs-config-btn" data-bomjs-config="' + this._esc(key) + '">' + this._esc(key) + '</button>';
        }
        if (this.items.length > 0) {
          configHtml += '<button class="bomjs-config-btn" data-bomjs-config="full">All Items</button>';
          configHtml += '<button class="bomjs-config-btn bomjs-config-clear" data-bomjs-config="clear">Clear Cart</button>';
        }
      }
      configsEl.innerHTML = configHtml;

      // Bind config buttons
      var self = this;
      configsEl.querySelectorAll('.bomjs-config-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
          self.loadConfig(this.getAttribute('data-bomjs-config'));
        });
      });
    }

    // Group items by section
    var sections = {};
    for (var i = 0; i < this.items.length; i++) {
      var item = this.items[i];
      var sec = item.section || item.category || 'Uncategorized';
      if (!sections[sec]) sections[sec] = [];
      sections[sec].push(item);
    }

    var html = '';
    var sectionKeys = Object.keys(sections);
    for (var s = 0; s < sectionKeys.length; s++) {
      var sectionName = sectionKeys[s];
      var sectionItems = sections[sectionName];

      html += '<div class="bomjs-section">';
      html += '<div class="bomjs-section-header" data-bomjs-toggle="section">';
      html += '<span class="bomjs-section-title">' + this._esc(sectionName) +
              ' <span class="bomjs-section-count">(' + sectionItems.length + ')</span></span>';
      html += '<span class="bomjs-section-arrow">&#9660;</span>';
      html += '</div>';
      html += '<div class="bomjs-section-body">';

      for (var k = 0; k < sectionItems.length; k++) {
        var it = sectionItems[k];
        var inCart = this.cart.has(it.id);
        var lineTotal = (it.qty * it.unitPrice).toFixed(2);
        var vendorInfo = BOMjs_getVendor(it.vendor);

        html += '<div class="bomjs-item' + (inCart ? ' bomjs-in-cart' : '') + '" id="' + this._id + '-item-' + it.id + '">';
        html += '<div class="bomjs-item-info">';
        html += '<div class="bomjs-item-name" title="' + this._esc(it.name) + '">' + this._esc(it.name) + '</div>';
        html += '<div class="bomjs-item-meta">';
        html += '<span class="bomjs-vendor-badge" style="color:' + vendorInfo.color + '">' + this._esc(vendorInfo.label) + '</span>';
        if (it.part) html += '<span class="bomjs-item-part">' + this._esc(it.part) + '</span>';
        html += '<span>Qty: ' + it.qty + '</span>';
        if (it.footprint) html += '<span class="bomjs-item-fp">' + this._esc(it.footprint) + '</span>';
        html += '</div></div>';
        html += '<div class="bomjs-item-price">' + this._formatPrice(parseFloat(lineTotal)) + '</div>';
        html += '<button class="bomjs-add-btn' + (inCart ? ' bomjs-in-cart' : '') + '" id="' + this._id + '-add-' + it.id + '" data-bomjs-id="' + it.id + '">' +
                (inCart ? '&#10003; In Cart' : '+ Add') + '</button>';
        html += '</div>';
      }
      html += '</div></div>';
    }

    container.innerHTML = html;

    // Update summary
    var totalCost = 0;
    for (var t = 0; t < this.items.length; t++) {
      totalCost += this.items[t].qty * this.items[t].unitPrice;
    }
    var totalEl = this._$(this._id + '-total');
    if (totalEl) totalEl.textContent = this._formatPrice(totalCost);
    var countEl = this._$(this._id + '-count');
    if (countEl) countEl.textContent = this.items.length;

    // Bind section toggles
    var self = this;
    container.querySelectorAll('[data-bomjs-toggle="section"]').forEach(function(header) {
      header.addEventListener('click', function() {
        this.parentElement.classList.toggle('bomjs-collapsed');
      });
    });

    // Bind add/remove buttons
    container.querySelectorAll('.bomjs-add-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var itemId = this.getAttribute('data-bomjs-id');
        if (self.cart.has(itemId)) {
          self.removeFromCart(itemId);
        } else {
          self.addToCart(itemId);
        }
      });
    });
  };

  // ---- Render: Cart Drawer ----

  BOMjs.prototype._renderCartDrawer = function() {
    var body = this._$(this._id + '-body');
    var footer = this._$(this._id + '-footer');
    if (!body) return;

    if (this.cart.size === 0) {
      body.innerHTML = '<div class="bomjs-cart-empty"><p>Your cart is empty.<br>Browse the BOM and add parts to get started.</p></div>';
      if (footer) footer.style.display = 'none';
      return;
    }

    if (footer) footer.style.display = '';

    // Group by vendor
    var vendorGroups = {};
    var subtotal = 0;
    var self = this;
    this.cart.forEach(function(entry) {
      var vendor = entry.item.vendorLabel || BOMjs_getVendor(entry.item.vendor).label;
      if (!vendorGroups[vendor]) vendorGroups[vendor] = [];
      var lineTotal = entry.qty * entry.item.unitPrice;
      subtotal += lineTotal;
      vendorGroups[vendor].push({ item: entry.item, qty: entry.qty, lineTotal: lineTotal });
    });

    var html = '';
    var vendors = Object.keys(vendorGroups);
    for (var v = 0; v < vendors.length; v++) {
      var vendor = vendors[v];
      var items = vendorGroups[vendor];
      html += '<div class="bomjs-cart-vendor"><div class="bomjs-cart-vendor-label">' + this._esc(vendor) + '</div>';
      for (var i = 0; i < items.length; i++) {
        var e = items[i];
        html += '<div class="bomjs-cart-item">';
        html += '<div class="bomjs-cart-item-info"><div class="bomjs-cart-item-name">' + this._esc(e.item.name) + '</div>';
        html += '<div class="bomjs-cart-item-price">' + this._formatPrice(e.lineTotal) + '</div></div>';
        html += '<div class="bomjs-cart-item-qty">';
        html += '<button class="bomjs-qty-btn" data-bomjs-qty-id="' + e.item.id + '" data-bomjs-delta="-1">&minus;</button>';
        html += '<span class="bomjs-qty-value">' + e.qty + '</span>';
        html += '<button class="bomjs-qty-btn" data-bomjs-qty-id="' + e.item.id + '" data-bomjs-delta="1">+</button>';
        html += '</div>';
        html += '<button class="bomjs-cart-remove" data-bomjs-remove="' + e.item.id + '">&times;</button>';
        html += '</div>';
      }
      html += '</div>';
    }

    body.innerHTML = html;

    // Update totals
    var grandEl = this._$(this._id + '-grand-total');
    if (grandEl) grandEl.textContent = this._formatPrice(subtotal);

    // Bind qty buttons
    body.querySelectorAll('.bomjs-qty-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        self.updateCartQty(this.getAttribute('data-bomjs-qty-id'), parseInt(this.getAttribute('data-bomjs-delta'), 10));
      });
    });

    // Bind remove buttons
    body.querySelectorAll('.bomjs-cart-remove').forEach(function(btn) {
      btn.addEventListener('click', function() {
        self.removeFromCart(this.getAttribute('data-bomjs-remove'));
      });
    });
  };

  // ---- Update Cart UI ----

  BOMjs.prototype._updateCartUI = function() {
    var count = 0;
    var total = 0;
    this.cart.forEach(function(entry) {
      count += entry.qty;
      total += entry.qty * entry.item.unitPrice;
    });

    var barCount = this._$(this._id + '-bar-count');
    if (barCount) barCount.textContent = count;

    var barTotal = this._$(this._id + '-bar-total');
    if (barTotal) barTotal.textContent = this._formatPrice(total);

    var bar = this._$(this._id + '-bar');
    if (bar) {
      if (this.cart.size > 0) bar.classList.add('bomjs-visible');
      else bar.classList.remove('bomjs-visible');
    }

    // Re-render BOM shop to update button states
    this._renderBomShop();

    // Re-render cart drawer if open
    var drawer = this._$(this._id + '-drawer');
    if (drawer && drawer.classList.contains('bomjs-open')) {
      this._renderCartDrawer();
    }
  };

  // ---- Expose globally ----

  root.BOMjs = BOMjs;

})(typeof window !== 'undefined' ? window : this);

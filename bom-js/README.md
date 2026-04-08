# BOM.js

**SwaggerUI for BOMs** — Turn any bill of materials into an interactive, shoppable parts list.

Drop a BOM export from KiCad, Altium, Eagle, or any spreadsheet and instantly get a browsable, searchable parts list with a built-in shopping cart and multi-vendor checkout.

---

## Quick Start (No Coding Required)

1. Open `examples/index.html` in your browser
2. Drop your BOM file (CSV, Excel, JSON) onto the page
3. Browse parts, add to cart, checkout at vendor sites

That's it. No server, no build tools, no npm install.

---

## Quick Start (For Developers)

```html
<link rel="stylesheet" href="dist/bom.css">
<script src="dist/bom.js"></script>

<div id="my-bom"></div>

<script>
  var bom = new BOMjs({
    el: '#my-bom',
    items: [
      { name: 'Resistor 10k', part: 'RC0805FR-0710KL', qty: 10, unitPrice: 0.10, vendor: 'digikey', url: 'https://www.digikey.com/...' },
      { name: 'Capacitor 100nF', part: 'GRM21BR71C104KA01', qty: 8, unitPrice: 0.14, vendor: 'mouser', url: 'https://www.mouser.com/...' },
    ],
    affiliates: { amazon: 'your-tag-20' },
    theme: 'dark'
  });
</script>
```

---

## Supported BOM Formats

| Format | Source | Notes |
|---|---|---|
| **CSV** | KiCad, Altium, Eagle, Google Sheets, Excel export | Auto-detects delimiter (comma, tab, semicolon) |
| **TSV** | Spreadsheet tab-separated export | |
| **Excel (.xlsx)** | Any spreadsheet | SheetJS loaded from CDN on demand |
| **JSON** | Programmatic / API | Array of item objects |

### Column Auto-Detection

BOM.js auto-maps common column headers from EDA tools:

| Your Column Header | Maps To | Compatible With |
|---|---|---|
| Name, Description, Comment, Value | `name` | KiCad, Altium, Eagle |
| Part, Part Number, MPN, Mfg Part | `part` | All EDA tools |
| Qty, Quantity, Count | `qty` | All |
| Price, Unit Price, Cost | `unitPrice` | Spreadsheets |
| Vendor, Supplier, Distributor | `vendor` | Spreadsheets |
| URL, Link, Buy Link | `url` | Spreadsheets |
| Category, Group, Type | `category` | Spreadsheets |
| Reference, Ref, Designator, RefDes | `section` | KiCad, Altium |
| Footprint, Package | `footprint` | KiCad, Eagle |

---

## Supported Vendors

| Vendor | Color | Affiliate Support |
|---|---|---|
| Amazon | Orange | ASIN + affiliate tag |
| Digikey | Cyan | Direct link |
| Mouser | Blue | Direct link |
| Adafruit | Green | Direct link |
| SparkFun | Red | Direct link |
| eBay | Red | Direct link |
| Newark | Blue | Direct link |
| Arrow | Orange | Direct link |

Vendor is auto-detected from URLs when not specified in your BOM data.

---

## API Reference

### Constructor

```js
var bom = new BOMjs({
  el: '#container',           // Required: CSS selector or HTMLElement
  items: [],                  // BOM item array
  configs: {},                // Named preset builds { name: [itemIds] }
  affiliates: { amazon: '' }, // Affiliate tags per vendor
  storageKey: 'bomjs_cart',   // localStorage key
  currency: 'USD',            // Currency display
  theme: 'dark',              // 'dark' or 'light'
  onCheckout: null            // Custom checkout callback
});
```

### Item Schema

```js
{
  id: 'resistor-10k',          // Auto-generated if missing
  name: 'Resistor 10k',        // Required (or part)
  part: 'RC0805FR-0710KL',     // Part number / MPN
  qty: 10,                     // Quantity needed
  unitPrice: 0.10,             // Price per unit
  vendor: 'digikey',           // Vendor key
  url: 'https://...',          // Product link
  category: 'Passives',        // Category grouping
  section: 'Resistors',        // Section for collapsible groups
  footprint: '0805',           // Package info (displayed in UI)
  amazonASIN: null              // Amazon ASIN for affiliate links
}
```

### Loading Data

```js
bom.loadJSON(arrayOfItems);   // Load from JS array
bom.loadCSV(csvString);       // Parse CSV/TSV text
bom.loadFile(file);           // Parse File object (returns Promise)
bom.loadURL('https://...');   // Fetch and parse (returns Promise)
```

### Cart Operations

```js
bom.addToCart(id);
bom.removeFromCart(id);
bom.updateCartQty(id, delta);
bom.clearCart();
bom.getCart();                // Returns [{ item, qty, total }]
bom.loadConfig('configName');
bom.checkout();               // Opens vendor links
bom.toggleCart();              // Open/close cart drawer
```

### Events

```js
bom.on('load', function(items) { });
bom.on('cart:change', function(cart) { });
bom.on('checkout', function(items) { });
```

---

## Build

```bash
node build.js
```

Concatenates `src/vendors.js` + `src/parsers.js` + `src/bom.js` into `dist/bom.js` and copies CSS. No external dependencies.

---

## License

MIT

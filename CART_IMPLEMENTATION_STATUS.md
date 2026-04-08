# BOM Cart Implementation Status

## What's Done

### 1. CSS (~550 lines added before `</style>` closing tag)
- Nav cart button with badge
- BOM shop section with category headers, collapsible sections
- Individual BOM item cards (grid layout, hover states)
- Add-to-cart buttons with in-cart state styling
- Sticky cart summary bar (fixed bottom)
- Slide-out cart drawer (460px panel from right)
- Cart item cards with quantity controls
- Checkout button, vendor groups, totals
- Cart animations (pop, flash on add)
- Full mobile responsive breakpoints

### 2. Nav Update (line ~1570)
- Added "Shop Parts" nav link pointing to `#bom`
- Added cart button with badge: `<button class="nav-cart-btn" id="navCartBtn">`

### 3. BOM Section HTML (replaced old table-based BOM)
- New section header: "Interactive Parts Shop"
- Build config quick-start buttons (Core $708, Custom $739, Full $751, Clear)
- Empty `<div id="bomShop"></div>` — needs JS to populate
- Cart drawer HTML with header, body, footer (checkout btn, vendor groups, totals)
- Sticky cart summary bar HTML

## What's NOT Done

### 4. JavaScript (the critical missing piece)
**The old BOM filter JS (lines 4216-4235) still exists** and references removed elements (`#bomTable`, `.bom-filter`). It needs to be replaced with:

1. **BOM Data Array** — All ~70 items from `docs/BOM.md` as JS objects:
   ```js
   { id, name, partNumber, qty, unitPrice, total, vendor, vendorClass, url, amazonASIN, category, section }
   ```

2. **Cart State** — `Map` or object stored in `localStorage`:
   - `cart = new Map()` keyed by item id, value = { item, qty }
   - Save/load from localStorage

3. **Render Functions**:
   - `renderBomShop()` — populates `#bomShop` with category sections and item cards
   - `renderCartDrawer()` — populates cart drawer body with cart items
   - `updateCartUI()` — updates badge count, summary bar, totals, button states

4. **Cart Actions**:
   - `addToCart(id)` / `removeFromCart(id)` / `updateCartQty(id, delta)`
   - `clearCart()`
   - `loadConfig(type)` — pre-fills cart with a build config
   - `toggleCart()` — open/close drawer

5. **Checkout Function**:
   - Filter cart for Amazon items (have `amazonASIN`)
   - Open Amazon affiliate link per item: `https://www.amazon.com/dp/{ASIN}?tag=kbsample-20`
   - Affiliate tag: `kbsample-20`
   - For non-Amazon items, show list of vendor links

6. **Category toggle** — collapse/expand category sections

### Where to Insert
Replace lines 4216-4235 (old BOM filter code) with the full cart JS system. The surrounding code (syntax highlighting, tutorial progress, wiring tabs, scroll animations) should be kept intact.

## File
All changes are in: `public/index.html`

## Branch
`claude/bom-affiliate-cart-MbMnL`

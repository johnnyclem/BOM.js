// BOM.js - File Parsers
// Handles CSV/TSV, JSON, and Excel import with auto-detection of EDA tool formats.

var BOMjs_Parsers = {};

// ---- Column header mappings ----
// Maps common EDA/spreadsheet headers to our normalized field names.
var BOMjs_HeaderMap = {
  name:      ['name', 'description', 'comment', 'value', 'component', 'part name', 'item'],
  part:      ['part', 'part number', 'mpn', 'mfg part', 'manufacturer part', 'mfr part', 'pn', 'manufacturer_part_number'],
  qty:       ['qty', 'quantity', 'count', 'amount'],
  unitPrice: ['price', 'unit price', 'cost', 'each', 'unit cost', 'unitprice'],
  vendor:    ['vendor', 'supplier', 'distributor', 'source'],
  url:       ['url', 'link', 'buy link', 'buy url', 'datasheet', 'purchase link'],
  category:  ['category', 'group', 'type', 'classification'],
  section:   ['reference', 'ref', 'designator', 'refdes', 'ref des', 'references'],
  footprint: ['footprint', 'package', 'case', 'smd package'],
  id:        ['id', 'item id', 'row'],
  amazonASIN:['asin', 'amazon asin', 'amazonasin']
};

/**
 * Slugify a string for use as an ID.
 */
function BOMjs_slugify(str) {
  return String(str).toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 60);
}

/**
 * Match a header string to a normalized field name.
 * @param {string} header - Raw column header from the file
 * @returns {string|null} Normalized field name or null
 */
function BOMjs_matchHeader(header) {
  var h = header.toLowerCase().trim();
  for (var field in BOMjs_HeaderMap) {
    var aliases = BOMjs_HeaderMap[field];
    for (var i = 0; i < aliases.length; i++) {
      if (h === aliases[i]) return field;
    }
  }
  return null;
}

/**
 * Normalize a raw parsed row object into a BOM item.
 * @param {Object} raw - Object with mapped field names
 * @param {number} index - Row index (for fallback ID)
 * @returns {Object} Normalized BOM item
 */
function BOMjs_normalizeItem(raw, index) {
  var name = raw.name || raw.part || ('Item ' + (index + 1));
  var id = raw.id || BOMjs_slugify(name) || ('item-' + index);

  // Parse qty as number, default to 1
  var qty = parseInt(raw.qty, 10);
  if (isNaN(qty) || qty < 1) qty = 1;

  // Parse price, strip currency symbols
  var priceStr = String(raw.unitPrice || '0').replace(/[^0-9.\-]/g, '');
  var unitPrice = parseFloat(priceStr);
  if (isNaN(unitPrice)) unitPrice = 0;

  // Auto-detect vendor from URL if not specified
  var vendor = raw.vendor ? raw.vendor.toLowerCase().trim() : null;
  if (!vendor && raw.url) {
    vendor = BOMjs_detectVendorFromURL(raw.url);
  }
  if (!vendor) vendor = 'other';

  // Map vendor to known key
  var vendorNormalized = vendor;
  if (!BOMjs_Vendors[vendor]) {
    // Try fuzzy match: "DigiKey" -> "digikey"
    var vendorLower = vendor.toLowerCase().replace(/[\s\-_.]/g, '');
    for (var key in BOMjs_Vendors) {
      if (key === vendorLower || BOMjs_Vendors[key].label.toLowerCase().replace(/[\s\-_.]/g, '') === vendorLower) {
        vendorNormalized = key;
        break;
      }
    }
    if (!BOMjs_Vendors[vendorNormalized]) vendorNormalized = 'other';
  }

  return {
    id: id,
    name: name,
    part: raw.part || '',
    qty: qty,
    unitPrice: unitPrice,
    vendor: vendorNormalized,
    vendorLabel: BOMjs_getVendor(vendorNormalized).label,
    url: raw.url || '',
    amazonASIN: raw.amazonASIN || null,
    category: raw.category || '',
    section: raw.section || raw.category || '',
    footprint: raw.footprint || ''
  };
}

// ---- CSV / TSV Parser ----

/**
 * Detect delimiter from CSV text.
 */
function BOMjs_detectDelimiter(text) {
  var firstLine = text.split('\n')[0];
  var tabs = (firstLine.match(/\t/g) || []).length;
  var commas = (firstLine.match(/,/g) || []).length;
  var semicolons = (firstLine.match(/;/g) || []).length;
  if (tabs > commas && tabs > semicolons) return '\t';
  if (semicolons > commas) return ';';
  return ',';
}

/**
 * Parse a CSV line respecting quoted fields.
 */
function BOMjs_parseCSVLine(line, delimiter) {
  var fields = [];
  var current = '';
  var inQuotes = false;
  for (var i = 0; i < line.length; i++) {
    var ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        fields.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
  }
  fields.push(current.trim());
  return fields;
}

/**
 * Parse CSV/TSV text into BOM items.
 * @param {string} text - Raw CSV/TSV content
 * @returns {Array} Normalized BOM items
 */
BOMjs_Parsers.parseCSV = function(text) {
  if (!text || !text.trim()) return [];

  var lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  // Remove empty trailing lines
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  if (lines.length < 2) return [];

  var delimiter = BOMjs_detectDelimiter(text);
  var headers = BOMjs_parseCSVLine(lines[0], delimiter);

  // Map headers to field names
  var fieldMap = [];
  for (var h = 0; h < headers.length; h++) {
    fieldMap.push(BOMjs_matchHeader(headers[h]));
  }

  var items = [];
  for (var i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    var values = BOMjs_parseCSVLine(lines[i], delimiter);
    var raw = {};
    for (var j = 0; j < fieldMap.length; j++) {
      if (fieldMap[j] && values[j]) {
        raw[fieldMap[j]] = values[j];
      }
    }
    // Skip rows with no name and no part number
    if (!raw.name && !raw.part) continue;
    items.push(BOMjs_normalizeItem(raw, items.length));
  }
  return items;
};

// ---- JSON Parser ----

/**
 * Parse JSON array into BOM items.
 * @param {Array|string} data - JSON array or JSON string
 * @returns {Array} Normalized BOM items
 */
BOMjs_Parsers.parseJSON = function(data) {
  if (typeof data === 'string') {
    try { data = JSON.parse(data); } catch (e) { return []; }
  }
  if (!Array.isArray(data)) return [];

  var items = [];
  for (var i = 0; i < data.length; i++) {
    var row = data[i];
    // Try direct mapping first (already in our schema)
    var raw = {};
    for (var key in row) {
      var mapped = BOMjs_matchHeader(key);
      if (mapped) {
        raw[mapped] = row[key];
      } else {
        // Keep unmapped fields by their original key if they match our schema
        var keyLower = key.toLowerCase();
        if (keyLower in { id:1, name:1, part:1, qty:1, unitprice:1, vendor:1, vendorlabel:1, url:1, amazonasin:1, category:1, section:1, footprint:1 }) {
          raw[keyLower === 'unitprice' ? 'unitPrice' : keyLower === 'amazonasin' ? 'amazonASIN' : keyLower === 'vendorlabel' ? 'vendorLabel' : keyLower] = row[key];
        }
      }
    }
    // Also accept direct schema fields
    if (row.id) raw.id = row.id;
    if (row.name) raw.name = row.name;
    if (row.part) raw.part = row.part;
    if (row.qty !== undefined) raw.qty = row.qty;
    if (row.unitPrice !== undefined) raw.unitPrice = row.unitPrice;
    if (row.vendor) raw.vendor = row.vendor;
    if (row.vendorLabel) raw.vendorLabel = row.vendorLabel;
    if (row.url) raw.url = row.url;
    if (row.amazonASIN) raw.amazonASIN = row.amazonASIN;
    if (row.category) raw.category = row.category;
    if (row.section) raw.section = row.section;
    if (row.footprint) raw.footprint = row.footprint;

    if (!raw.name && !raw.part) continue;
    var item = BOMjs_normalizeItem(raw, items.length);
    // Preserve vendorLabel if explicitly set
    if (row.vendorLabel) item.vendorLabel = row.vendorLabel;
    items.push(item);
  }
  return items;
};

// ---- Excel Parser (lazy-loads SheetJS) ----

/**
 * Parse an Excel file (.xlsx) into BOM items.
 * Requires SheetJS (xlsx) -- loaded from CDN on first use.
 * @param {ArrayBuffer} buffer - File contents as ArrayBuffer
 * @returns {Promise<Array>} Normalized BOM items
 */
BOMjs_Parsers.parseExcel = function(buffer) {
  return new Promise(function(resolve, reject) {
    // Check if SheetJS is already loaded
    if (typeof XLSX !== 'undefined') {
      resolve(BOMjs_Parsers._processExcel(buffer));
      return;
    }
    // Dynamically load SheetJS from CDN
    var script = document.createElement('script');
    script.src = 'https://cdn.sheetjs.com/xlsx-0.20.1/package/dist/xlsx.full.min.js';
    script.onload = function() {
      resolve(BOMjs_Parsers._processExcel(buffer));
    };
    script.onerror = function() {
      reject(new Error('Failed to load SheetJS library for Excel parsing'));
    };
    document.head.appendChild(script);
  });
};

BOMjs_Parsers._processExcel = function(buffer) {
  var workbook = XLSX.read(buffer, { type: 'array' });
  var sheetName = workbook.SheetNames[0];
  var sheet = workbook.Sheets[sheetName];
  var csv = XLSX.utils.sheet_to_csv(sheet);
  return BOMjs_Parsers.parseCSV(csv);
};

// ---- File Handler ----

/**
 * Parse a File object (from drag-drop or file input).
 * @param {File} file
 * @returns {Promise<Array>} Normalized BOM items
 */
BOMjs_Parsers.parseFile = function(file) {
  return new Promise(function(resolve, reject) {
    var ext = file.name.split('.').pop().toLowerCase();

    if (ext === 'json') {
      var reader = new FileReader();
      reader.onload = function() {
        resolve(BOMjs_Parsers.parseJSON(reader.result));
      };
      reader.onerror = function() { reject(reader.error); };
      reader.readAsText(file);
    } else if (ext === 'xlsx' || ext === 'xls') {
      var reader2 = new FileReader();
      reader2.onload = function() {
        BOMjs_Parsers.parseExcel(reader2.result).then(resolve).catch(reject);
      };
      reader2.onerror = function() { reject(reader2.error); };
      reader2.readAsArrayBuffer(file);
    } else {
      // Treat as CSV/TSV
      var reader3 = new FileReader();
      reader3.onload = function() {
        resolve(BOMjs_Parsers.parseCSV(reader3.result));
      };
      reader3.onerror = function() { reject(reader3.error); };
      reader3.readAsText(file);
    }
  });
};

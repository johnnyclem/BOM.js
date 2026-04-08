#!/usr/bin/env node
// BOM.js build script
// Concatenates src/ files into dist/ bundle. No external dependencies needed.

const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');
const distDir = path.join(__dirname, 'dist');

// Ensure dist/ exists
if (!fs.existsSync(distDir)) fs.mkdirSync(distDir);

// Bundle JS: vendors + parsers + bom (order matters -- bom.js depends on the others)
const jsFiles = ['vendors.js', 'parsers.js', 'bom.js'];
const jsParts = jsFiles.map(f => fs.readFileSync(path.join(srcDir, f), 'utf8'));
const jsBundle = '// BOM.js v' + require('./package.json').version + '\n' +
  '// https://github.com/johnnyclem/bom-js\n' +
  '// MIT License\n\n' +
  jsParts.join('\n\n');

fs.writeFileSync(path.join(distDir, 'bom.js'), jsBundle);
console.log('dist/bom.js (' + (jsBundle.length / 1024).toFixed(1) + ' KB)');

// Bundle CSS
const css = fs.readFileSync(path.join(srcDir, 'bom.css'), 'utf8');
const cssBundle = '/* BOM.js v' + require('./package.json').version + ' */\n' +
  '/* https://github.com/johnnyclem/bom-js */\n\n' + css;

fs.writeFileSync(path.join(distDir, 'bom.css'), cssBundle);
console.log('dist/bom.css (' + (cssBundle.length / 1024).toFixed(1) + ' KB)');

console.log('Build complete.');

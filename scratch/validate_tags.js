const fs = require('fs');

const content = fs.readFileSync('index.html', 'utf8');

// Check for unclosed tags
const voidElements = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const tagRegex = /<\/?([a-zA-Z0-9-]+)(\s+[^>]*)?\/?>/g;
let match;
const stack = [];

// Also check for duplicate IDs
const idRegex = /id="([^"]+)"/g;
const ids = new Set();
const duplicateIds = [];
while ((match = idRegex.exec(content)) !== null) {
  if (ids.has(match[1])) {
    duplicateIds.push(match[1]);
  } else {
    ids.add(match[1]);
  }
}

console.log('Duplicate IDs:', duplicateIds);

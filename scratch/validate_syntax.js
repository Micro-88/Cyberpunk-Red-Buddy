const fs = require('fs');

const html = fs.readFileSync('index.html', 'utf8');

// Basic parser checking tag balance and attribute syntax
let errors = [];
let pos = 0;

// Test attribute syntax across the whole file
const attrRegex = /<([a-zA-Z0-9-]+)(\s+[^>]*?)?>/g;
let tagMatch;
while ((tagMatch = attrRegex.exec(html)) !== null) {
  const [fullTag, tagName, attrString] = tagMatch;
  if (!attrString) continue;

  // Check for suspicious characters in attr names like '\'
  const invalidChars = /[\\<]/;
  if (invalidChars.test(attrString)) {
    // Check if inside valid quoted attribute
    // Quick regex for malformed attributes
    errors.push(`Suspicious character in tag <${tagName}>: ${attrString.substring(0, 60)}`);
  }
}

console.log('Errors found:', errors.length);
if (errors.length > 0) {
  console.log(errors);
}

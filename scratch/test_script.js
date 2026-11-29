const fs = require('fs');

const content = fs.readFileSync('index.html', 'utf8');

// Extract script
const scriptMatch = content.match(/<script>([\s\S]*?)<\/script>/);
if (scriptMatch) {
  try {
    new Function(scriptMatch[1]);
    console.log('JavaScript syntax is VALID!');
  } catch (err) {
    console.error('JavaScript syntax error:', err.message);
  }
} else {
  console.log('No script tag found!');
}

// Check lines
const lines = content.split('\n');
lines.forEach((line, idx) => {
  const lineNum = idx + 1;
  if (line.includes('onclick=')) {
    if (line.includes('\\"')) {
      console.log(`Line ${lineNum}: Unsafe quote escaping in HTML attribute: ${line.trim()}`);
    }
  }
});

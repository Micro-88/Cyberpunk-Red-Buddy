const fs = require('fs');

const content = fs.readFileSync('index.html', 'utf8');
const lines = content.split('\n');

lines.forEach((line, idx) => {
  const lineNum = idx + 1;
  // Check for any '&' that are not valid entities like &gt; &lt; &amp; &nbsp; &deg; &rarr;
  // Check for unclosed quotes
  let inQuotes = false;
  let quoteChar = '';
  // Check if any tag has unquoted or malformed attributes
  if (line.includes('onclick=')) {
    console.log(`Line ${lineNum}: ${line.trim().substring(0, 80)}...`);
  }
});

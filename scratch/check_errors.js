const fs = require('fs');

const content = fs.readFileSync('index.html', 'utf8');
const lines = content.split('\n');

console.log('Total lines:', lines.length);

// Check HTML attributes
lines.forEach((line, index) => {
  const lineNum = index + 1;

  // Check for onclick attribute issues
  const match = line.match(/onclick="([^"]*)"/);
  // Also check if there is an onclick that has unescaped internal quotes
  if (line.includes('onclick="') && line.includes('\\"')) {
    console.log(`Line ${lineNum}: Backslash quote inside onclick attribute!`);
  }
});

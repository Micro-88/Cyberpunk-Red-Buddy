const fs = require('fs');

async function test() {
  const jsRes = await fetch('https://cdn.mapgenie.io/js/map.0c3fc3bc.js', {
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });
  const js = await jsRes.text();
  
  // Find where tile_sets or pattern or tilesCdnUrl is used
  const idx = js.indexOf('tilesCdnUrl');
  console.log('tilesCdnUrl context:');
  console.log(js.substring(idx - 100, idx + 400));

  const patIdx = js.indexOf('pattern');
  console.log('pattern context:');
  console.log(js.substring(patIdx - 100, patIdx + 400));
}

test().catch(console.error);

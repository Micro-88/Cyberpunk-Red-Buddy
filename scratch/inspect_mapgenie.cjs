const fs = require('fs');

async function check() {
  const res = await fetch('https://mapgenie.io/cyberpunk-2077/maps/night-city', {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
  });
  const html = await res.text();
  const scriptTags = html.match(/src="([^"]+\.js[^"]*)"/g) || [];
  console.log('Script tags:', scriptTags.slice(0, 10));

  // Find tile url references or mapbox/leaflet references
  for (const s of scriptTags) {
    const src = s.replace('src="', '').replace('"', '');
    if (src.includes('map') || src.includes('app') || src.includes('chunk')) {
      console.log('Fetching', src);
      const jsRes = await fetch(src.startsWith('http') ? src : 'https://mapgenie.io' + src, {
        headers: { 'User-Agent': 'Mozilla/5.0' }
      });
      const js = await jsRes.text();
      console.log('JS len:', js.length);
      const hasLeaflet = js.includes('L.map') || js.includes('leaflet');
      const hasMapbox = js.includes('mapboxgl') || js.includes('maplibregl');
      console.log(src, { hasLeaflet, hasMapbox });
      const tilePat = js.match(/{[xyz]}/g);
      console.log('Tile placeholders:', tilePat ? tilePat.slice(0, 10) : 'none');
    }
  }
}

check().catch(console.error);

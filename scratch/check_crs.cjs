// Test tile calculations
const lat = 0.72303389705728;
const lng = -0.75981668095974;
const zoom = 11;

// Standard web mercator to tile coordinates
function lon2tile(lon, zoom) {
  return Math.floor((lon + 180) / 360 * Math.pow(2, zoom));
}
function lat2tile(lat, zoom) {
  return Math.floor((1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * Math.pow(2, zoom));
}

// But wait, what CRS is MapGenie using?
// Notice start_lat is 0.72303389705728 and start_lng is -0.75981668095974!
// In MapLibre, coordinates are [lng, lat].
console.log('lat:', lat, 'lng:', lng);

async function testFetch() {
  // Let's test what tiles MapGenie's website actually fetches when loading!
  const res = await fetch('https://cdn.mapgenie.io/js/map.0c3fc3bc.js', { headers: { 'User-Agent': 'Mozilla/5.0' } });
  const js = await res.text();
  
  // Look for initial center, bounds or CRS in MapGenie JS
  const centerIdx = js.indexOf('start_lat');
  console.log('start_lat snippet:', js.substring(centerIdx - 100, centerIdx + 300));
}

testFetch().catch(console.error);

// Test tile URLs
function lon2tile(lon, zoom) {
  return Math.floor((lon + 180) / 360 * Math.pow(2, zoom));
}
function lat2tile(lat, zoom) {
  return Math.floor((1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * Math.pow(2, zoom));
}

const lng = -0.75981668095974;
const lat = 0.72303389705728;

async function checkTiles() {
  for (const z of [10, 11, 12]) {
    const x = lon2tile(lng, z);
    const y = lat2tile(lat, z);
    console.log(`Zoom ${z}: calculated x=${x}, y=${y}`);

    // Test {z}/{y}/{x}.jpg
    const url_yx = `https://tiles.mapgenie.io/games/cyberpunk-2077/new/default-v2/${z}/${y}/${x}.jpg`;
    // Test {z}/{x}/{y}.jpg
    const url_xy = `https://tiles.mapgenie.io/games/cyberpunk-2077/new/default-v2/${z}/${x}/${y}.jpg`;

    const r_yx = await fetch(url_yx);
    const r_xy = await fetch(url_xy);
    console.log(`  {z}/{y}/{x}: ${url_yx} => status ${r_yx.status}`);
    console.log(`  {z}/{x}/{y}: ${url_xy} => status ${r_xy.status}`);
  }
}

checkTiles().catch(console.error);

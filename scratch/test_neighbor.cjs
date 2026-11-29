async function testNeighbors() {
  const z = 11;
  const y = 1019;
  const x = 1020; // neighbor to the east

  // MapGenie pattern: {z}/{y}/{x}.jpg => folder 1019 (row), file 1020.jpg (col)
  const mapgenieUrl = `https://tiles.mapgenie.io/games/cyberpunk-2077/new/default-v2/${z}/${y}/${x}.jpg`;

  // Leaflet with {z}/{x}/{y}.jpg => folder 1020, file 1019.jpg
  const swappedUrl = `https://tiles.mapgenie.io/games/cyberpunk-2077/new/default-v2/${z}/${x}/${y}.jpg`;

  const r1 = await fetch(mapgenieUrl);
  const r2 = await fetch(swappedUrl);

  console.log('MapGenie pattern (folder=row 1019, file=col 1020):', mapgenieUrl, 'status:', r1.status);
  console.log('Swapped (folder=col 1020, file=row 1019):', swappedUrl, 'status:', r2.status);
}

testNeighbors().catch(console.error);

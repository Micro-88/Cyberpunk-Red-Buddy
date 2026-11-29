const L = require('leaflet');

// Mock a map with default EPSG3857 crs
const div = {
  style: {},
  appendChild: () => {},
  removeChild: () => {},
  ownerDocument: {
    defaultView: {
      getComputedStyle: () => ({})
    }
  }
};

const layer = L.tileLayer('https://tiles.mapgenie.io/games/cyberpunk-2077/new/default-v2/{z}/{y}/{x}.jpg', {
  minZoom: 10,
  maxZoom: 16
});

const coords = { x: 1020, y: 1019, z: 11 };
const url = layer.getTileUrl(coords);
console.log('Generated URL for coords {x: 1020, y: 1019, z: 11}:');
console.log(url);

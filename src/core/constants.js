export const PROJECT_INFO = {
  title: 'MULLURKARA OPEN WORLD',
  timezone: 'Asia/Kolkata',
  osmRelationId: 11339477,
  wikidata: 'Q13114179',
  origin: { lat: 10.68209, lon: 76.29241 },
  preferredSpawnLatLon: { lat: 10.7061, lon: 76.2717 },
  version: '1.0.0',
};
export const GRAPHICS_PRESETS = {
  low:    { label: 'Low',    pixelRatio: 0.75, shadows: false, shadowMapSize: 512,  chunkRadius: 1, treeDensity: 0.35, fogNear: 180, fogFar: 620 },
  medium: { label: 'Medium', pixelRatio: 1.0,  shadows: true,  shadowMapSize: 1024, chunkRadius: 2, treeDensity: 0.65, fogNear: 280, fogFar: 980 },
  high:   { label: 'High',   pixelRatio: 1.5,  shadows: true,  shadowMapSize: 2048, chunkRadius: 2, treeDensity: 1.0,  fogNear: 400, fogFar: 1380 },
  ultra:  { label: 'Ultra',  pixelRatio: 2.0,  shadows: true,  shadowMapSize: 2048, chunkRadius: 3, treeDensity: 1.3,  fogNear: 520, fogFar: 1900 },
};
export const VEHICLE_CATALOG = [
  { id:'hatchback', name:'Malabar Compact', category:'Hatchback', color:0xd9483b, accent:0x22262b, length:3.65, width:1.66, height:1.46, wheelRadius:0.31, wheelBase:2.38, maxSpeed:34, accel:13.5, brake:22, turnRate:2.35, seats:4, gears:5, pitchBase:72 },
  { id:'sedan', name:'Travancore Touring', category:'Sedan', color:0xe8eaed, accent:0x1d2530, length:4.42, width:1.74, height:1.42, wheelRadius:0.33, wheelBase:2.65, maxSpeed:40, accel:14.5, brake:24, turnRate:2.15, seats:5, gears:5, pitchBase:68 },
  { id:'suv', name:'Western Ghats SUV', category:'SUV', color:0x243b55, accent:0x141a22, length:4.55, width:1.88, height:1.84, wheelRadius:0.40, wheelBase:2.75, maxSpeed:37, accel:12.2, brake:21, turnRate:1.9, seats:7, gears:6, pitchBase:55 },
  { id:'jeep', name:'Munnar 4x4 Jeep', category:'Jeep', color:0x2f5a38, accent:0x2a241d, length:3.95, width:1.78, height:1.90, wheelRadius:0.42, wheelBase:2.42, maxSpeed:31, accel:11.8, brake:19, turnRate:2.1, seats:6, gears:5, pitchBase:52 },
  { id:'pickup', name:'Sahyadri Carrier', category:'Pickup Truck', color:0xd99b26, accent:0x2b2c30, length:4.85, width:1.82, height:1.72, wheelRadius:0.37, wheelBase:2.95, maxSpeed:32, accel:10.5, brake:18, turnRate:1.8, seats:2, gears:5, pitchBase:48 },
  { id:'van', name:'Periyar Tourist Van', category:'Van', color:0xf4f4f1, accent:0x1971c2, length:4.80, width:1.92, height:2.16, wheelRadius:0.36, wheelBase:2.90, maxSpeed:30, accel:9.2, brake:17, turnRate:1.65, seats:12, gears:5, pitchBase:46 },
  { id:'bus', name:'Thrissur Express Bus', category:'Bus', color:0xd62828, accent:0xfcbf49, length:9.20, width:2.42, height:3.10, wheelRadius:0.48, wheelBase:5.10, maxSpeed:28, accel:6.4, brake:15, turnRate:1.2, seats:48, gears:6, pitchBase:36 },
  { id:'autorickshaw', name:'Nila Auto-Rickshaw', category:'Auto-Rickshaw', color:0x1a1d1f, accent:0xf2c200, length:2.65, width:1.32, height:1.72, wheelRadius:0.23, wheelBase:1.90, maxSpeed:21, accel:10.2, brake:18, turnRate:3.1, seats:3, gears:4, pitchBase:108, threeWheeler:true },
  { id:'motorcycle', name:'Kovalam 150', category:'Motorcycle', color:0x11151c, accent:0xc92a2a, length:2.04, width:0.72, height:1.12, wheelRadius:0.30, wheelBase:1.34, maxSpeed:38, accel:17.5, brake:24, turnRate:3.0, seats:2, gears:5, pitchBase:118, twoWheeler:true },
  { id:'scooter', name:'Cochin City Scooter', category:'Scooter', color:0x2b8a8b, accent:0xf1f3f5, length:1.84, width:0.68, height:1.10, wheelRadius:0.21, wheelBase:1.25, maxSpeed:25, accel:11.5, brake:20, turnRate:3.3, seats:2, gears:1, pitchBase:140, twoWheeler:true },
  { id:'bicycle', name:'Village Roadster', category:'Bicycle', color:0x2b50aa, accent:0xadb5bd, length:1.75, width:0.56, height:1.06, wheelRadius:0.34, wheelBase:1.08, maxSpeed:10.5, accel:6.0, brake:14, turnRate:3.4, seats:1, gears:1, pitchBase:0, twoWheeler:true, silent:true },
];
export const WEATHER_MODES = [
  { id:'auto_sim', label:'Simulated (Dynamic)' },
  { id:'live', label:'Live (Open-Meteo)' },
  { id:'sunny', label:'Sunny' },
  { id:'cloudy', label:'Cloudy' },
  { id:'rain', label:'Rain' },
  { id:'heavy_rain', label:'Heavy Rain' },
  { id:'mist', label:'Mist / Fog' },
];
import * as THREE from 'three';
import { EventBus } from './core/events.js';
import { GRAPHICS_PRESETS, PROJECT_INFO, VEHICLE_CATALOG } from './core/constants.js';
import { SettingsManager } from './core/settings.js';
import { SaveManager } from './core/save.js';
import { InputManager } from './core/input.js';
import { TimeSystem } from './core/time.js';
import { WeatherSystem } from './systems/weather.js';
import { AudioManager } from './systems/audio.js';
import { NavigationSystem } from './systems/navigation.js';
import { NetworkAdapter } from './systems/network-stub.js';
import { loadWorldData } from './world/data-loader.js';
import { WorldManager } from './world/world-manager.js';
import { PlayerController } from './entities/player.js';
import { VehicleEntity } from './entities/vehicles.js';
import { CameraRig } from './entities/camera.js';
import { MapUI } from './ui/map-ui.js';
import { HudUI } from './ui/hud.js';
import { MenusUI } from './ui/menus.js';

const bus = new EventBus();
const settings = new SettingsManager(bus);
const saveMgr = new SaveManager();
const canvas = document.getElementById('game-canvas');
const input = new InputManager(canvas, bus);
const timeSys = new TimeSystem(settings);
const audio = new AudioManager(settings);
const _net = new NetworkAdapter(bus);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: settings.get('graphics') !== 'low', powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fd0f0);
scene.fog = new THREE.FogExp2(0x9fd0f0, 0.00065);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.25, 3600);
const sunLight = new THREE.DirectionalLight(0xfff4dd, 2.2);
sunLight.shadow.camera.left = sunLight.shadow.camera.bottom = -85;
sunLight.shadow.camera.right = sunLight.shadow.camera.top = 85;
sunLight.shadow.camera.near = 1; sunLight.shadow.camera.far = 360;
const hemiLight = new THREE.HemisphereLight(0xbce0ff, 0x3b5c33, 0.85);
scene.add(sunLight, sunLight.target, hemiLight);

const weather = new WeatherSystem(scene, settings);
const hud = new HudUI(input, bus, settings);
let worldData = null, world = null, nav = null, player = null, vehicle = null, camRig = null, mapUI = null;
let playing = false, inVehicle = false, loaded = false, fpsFrames = 0, fpsTimer = 0, currentFps = 0, saveTimer = 0, elapsed = 0;

const menus = new MenusUI(settings, saveMgr, audio, bus, () => worldData);

function applyGraphics() {
  const p = GRAPHICS_PRESETS[settings.get('graphics')] || GRAPHICS_PRESETS.medium;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, p.pixelRatio) * (settings.get('resolutionScale') || 1));
  renderer.shadowMap.enabled = p.shadows;
  if (p.shadows) { sunLight.castShadow = true; sunLight.shadow.mapSize.set(p.shadowMapSize, p.shadowMapSize); }
  else sunLight.castShadow = false;
  return p;
}
function setProgress(pct, txt) {
  document.getElementById('loading-fill').style.width = `${pct}%`;
  document.getElementById('loading-text').textContent = txt;
}
async function initWorld() {
  if (loaded) return;
  applyGraphics();
  worldData = await loadWorldData(setProgress);
  setProgress(88, 'Constructing Mullurkara 3D terrain, roads & buildings…');
  world = new WorldManager(scene, worldData, settings);
  nav = new NavigationSystem(worldData.roads, worldData.pois);
  player = new PlayerController(scene, world);
  const saved = saveMgr.load();
  const baseXZ = worldData.proj.toXZ(PROJECT_INFO.preferredSpawnLatLon.lat, PROJECT_INFO.preferredSpawnLatLon.lon);
  const snapped = world.findSpawnNear(baseXZ.x, baseXZ.z);
  const sx = saved ? saved.x : snapped.x, sz = saved ? saved.z : snapped.z;
  const vehSpec = (saved?.vehicleId && VEHICLE_CATALOG.find((v) => v.id === saved.vehicleId)) || VEHICLE_CATALOG[0];
  vehicle = new VehicleEntity(scene, world, vehSpec);
  player.setPosition(sx, sz, saved?.yaw || 0);
  vehicle.place(sx + 3.8, sz + 1.5, saved?.yaw || 0);
  inVehicle = !!(saved?.inVehicle); player.mesh.visible = !inVehicle;
  if (saved?.gameHour != null && settings.get('timeMode') === 'gametime') timeSys.setGameHour(saved.gameHour);
  camRig = new CameraRig(camera, world, settings);
  mapUI = new MapUI(worldData, nav, audio, () => ({ x: player.x, z: player.z, vehicle }));
  world.updateStreaming(sx, sz, applyGraphics());
  const s = worldData.manifest?.stats || {};
  document.getElementById('menu-stats').innerHTML = `<span>${s.roads||0} roads</span><span>•</span><span>${s.buildings||0} buildings</span><span>•</span><span>${s.pois||0} POIs</span><span>•</span><span>${worldData.source==='processed'?'Full Panchayat':'Live Window'}</span>`;
  setProgress(100, 'Mullurkara ready!');
  loaded = true;
}
function toggleVehicle() {
  if (!playing) return;
  if (inVehicle) {
    inVehicle = false;
    player.setPosition(vehicle.x - Math.cos(vehicle.yaw)*2.2, vehicle.z + Math.sin(vehicle.yaw)*2.2, vehicle.yaw);
    player.mesh.visible = true; hud.toast(`Exited ${vehicle.spec.name}`);
  } else if (Math.hypot(player.x - vehicle.x, player.z - vehicle.z) < 6.0) {
    inVehicle = true; player.mesh.visible = false; hud.toast(`Driving ${vehicle.spec.name} (H = horn)`);
  }
}
function saveNow(show = false) {
  if (!loaded) return;
  saveMgr.save({ x: player.x, y: player.y, z: player.z, yaw: inVehicle ? vehicle.yaw : player.yaw, vehicleId: vehicle.spec.id, inVehicle, cameraMode: settings.get('cameraMode'), gameHour: timeSys.getGameHour() });
  if (show) hud.toast('Progress saved locally.');
}

bus.on('ui:openMap', () => mapUI?.open());
bus.on('ui:openVehicles', () => menus.openVehicles(vehicle?.spec.id));
bus.on('ui:openPause', () => menus.openPause());
bus.on('ui:toggleCam', () => settings.set('cameraMode', settings.get('cameraMode') === 'third' ? 'first' : 'third'));
bus.on('ui:toggleVehicle', toggleVehicle);
bus.on('ui:horn', () => audio.playHorn());
bus.on('ui:resetVehicle', () => { vehicle?.resetUpright(); hud.toast('Vehicle reset on ground.'); });
bus.on('ui:saveNow', () => saveNow(true));
bus.on('ui:toast', (m) => hud.toast(m));
bus.on('ui:selectVehicle', (spec) => { if (!vehicle) return; vehicle.setSpec(spec); vehicle.place(player.x+3.2, player.z+1.2, player.yaw); hud.toast(`${spec.name} ready!`); });
bus.on('ui:toMainMenu', () => { playing = false; input.enabled = false; document.getElementById('hud').classList.add('hidden'); document.getElementById('main-menu').classList.remove('hidden'); });
bus.on('input:key', (code) => {
  if (!playing) return;
  if (code === 'KeyE') toggleVehicle();
  if (code === 'KeyC') bus.emit('ui:toggleCam');
  if (code === 'KeyM') bus.emit('ui:openMap');
  if (code === 'KeyV') bus.emit('ui:openVehicles');
  if (code === 'KeyH' && inVehicle) audio.playHorn();
  if (code === 'Escape') bus.emit('ui:openPause');
});
bus.on('settings:changed', ({ key }) => { if (key === 'graphics' || key === 'resolutionScale') applyGraphics(); });

document.getElementById('btn-play').onclick = async (e) => {
  audio.unlock(); audio.playClick(); e.target.disabled = true;
  try {
    await initWorld();
    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    playing = true; input.enabled = true;
  } catch (err) { setProgress(0, err.message); e.target.disabled = false; }
};
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

let lastT = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; elapsed += dt;
  timeSys.update(dt);
  const light = timeSys.getLightingState();
  const focusPos = loaded ? (inVehicle ? vehicle : player) : { x: 0, y: 40, z: 0 };
  weather.update(dt, focusPos, light.dayFactor);
  const night = 1 - light.dayFactor;
  const dayCol = new THREE.Color(0x9bd0f0).lerp(new THREE.Color(0xf2a679), light.twilightFactor * 0.65);
  const skyCol = new THREE.Color(0x0b1522).lerp(dayCol, light.dayFactor).lerp(new THREE.Color(0x52626d), weather.rainIntensity * 0.62);
  scene.background.copy(skyCol); scene.fog.color.copy(skyCol); scene.fog.density = weather.fogDensity;
  sunLight.position.set(focusPos.x + light.sunDir.x*160, focusPos.y + Math.max(12, light.sunDir.y*160), focusPos.z + light.sunDir.z*160);
  sunLight.target.position.set(focusPos.x, focusPos.y, focusPos.z);
  sunLight.intensity = THREE.MathUtils.lerp(0.18, 2.35, light.dayFactor) * THREE.MathUtils.lerp(1, 0.35, weather.rainIntensity);
  hemiLight.intensity = THREE.MathUtils.lerp(0.18, 0.92, light.dayFactor);
  if (loaded && playing) {
    const dlgOpen = document.querySelector('dialog[open]') !== null; input.enabled = !dlgOpen;
    if (!dlgOpen) {
      if (inVehicle) { vehicle.update(dt, input.getVehicleAxes(), true, night); player.x = vehicle.x; player.y = vehicle.y; player.z = vehicle.z; }
      else { player.update(dt, input.getPlayerAxes(), camRig.yaw); vehicle.update(dt, {}, false, night); }
      camRig.update(dt, input.consumeLook(), inVehicle ? vehicle : player, inVehicle, settings.get('cameraMode'));
    }
    world.updateStreaming(focusPos.x, focusPos.z, GRAPHICS_PRESETS[settings.get('graphics')] || GRAPHICS_PRESETS.medium);
    world.updateEffects(elapsed, weather.wetness, night, nav.destination);
    const spdMs = inVehicle ? Math.abs(vehicle.speed) : player.speed;
    audio.update(dt, { inVehicle, vehicle, speedNorm: Math.min(1, Math.abs(vehicle.speed)/(vehicle.spec.maxSpeed||30)), rainIntensity: weather.rainIntensity, windSpeed: weather.windSpeed, dayFactor: light.dayFactor });
    const ll = worldData.proj.toLatLon(focusPos.x, focusPos.z);
    mapUI.drawMinimap(player, vehicle);
    fpsFrames++; fpsTimer += dt; if (fpsTimer >= 0.6) { currentFps = Math.round(fpsFrames/fpsTimer); fpsFrames = 0; fpsTimer = 0; }
    hud.update({
      timeDisp: timeSys.getDisplay(), wxDisp: weather.getDisplay(), lat: ll.lat, lon: ll.lon,
      speedKmh: spdMs * 3.6, gear: inVehicle ? vehicle.getGearLabel() : 'ON FOOT', camMode: settings.get('cameraMode'),
      inVehicle, vehicleName: vehicle.spec.name, nearVehicle: Math.hypot(player.x-vehicle.x, player.z-vehicle.z) < 6.0,
      navDest: nav.destination, navDistM: nav.destination ? Math.hypot(nav.destination.x-focusPos.x, nav.destination.z-focusPos.z) : 0, fps: currentFps,
    });
    saveTimer += dt; if (saveTimer >= 12) { saveTimer = 0; saveNow(false); }
  }
  renderer.render(scene, camera);
}
requestAnimationFrame(loop);
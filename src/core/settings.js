const KEY = 'mullurkara_settings_v1';
export const DEFAULT_SETTINGS = {
  graphics: 'medium', resolutionScale: 1.0, masterVolume: 0.7, engineVolume: 0.65,
  ambienceVolume: 0.55, uiVolume: 0.5, mouseSensitivity: 1.0, cameraSensitivity: 1.0,
  invertY: false, timeMode: 'realtime', timeSpeed: 30, weatherMode: 'auto_sim',
  showMinimap: true, cameraMode: 'third',
};
export class SettingsManager {
  constructor(bus) { this.bus = bus; this.values = this._load(); }
  _load() { try { return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEFAULT_SETTINGS }; } }
  get(k) { return this.values[k]; }
  set(k, v) { this.values[k] = v; this._save(); this.bus?.emit('settings:changed', { key: k, value: v, all: this.values }); }
  reset() { this.values = { ...DEFAULT_SETTINGS }; this._save(); this.bus?.emit('settings:changed', { all: this.values }); }
  _save() { try { localStorage.setItem(KEY, JSON.stringify(this.values)); } catch {} }
}
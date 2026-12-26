const KEY = 'mullurkara_save_v1';
export class SaveManager {
  load() { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); return d && typeof d.x === 'number' && typeof d.z === 'number' ? d : null; } catch { return null; } }
  save(s) {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        v: 1, savedAt: new Date().toISOString(), x: +s.x.toFixed(2), y: +(s.y||0).toFixed(2), z: +s.z.toFixed(2),
        yaw: +(s.yaw||0).toFixed(3), vehicleId: s.vehicleId || null, inVehicle: !!s.inVehicle,
        cameraMode: s.cameraMode || 'third', gameHour: typeof s.gameHour === 'number' ? s.gameHour : null,
      }));
      return true;
    } catch { return false; }
  }
  clear() { try { localStorage.removeItem(KEY); } catch {} }
}
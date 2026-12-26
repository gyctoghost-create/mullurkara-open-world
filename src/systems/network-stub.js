export class NetworkAdapter {
  constructor(bus) { this.bus = bus; this.connected = false; this.mode = 'singleplayer'; this.peers = new Map(); }
  connect() { return { ok: false, reason: 'Single-player mode (multiplayer server planned for future phase).' }; }
  publishLocalState(_snapshot) {}
  disconnect() { this.connected = false; this.peers.clear(); }
}
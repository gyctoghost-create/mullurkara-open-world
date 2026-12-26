export class AudioManager {
  constructor(settings) { this.settings = settings; this.ctx = null; this.ready = false; this.birdT = 3; }
  unlock() {
    if (this.ready) { if (this.ctx?.state === 'suspended') this.ctx.resume().catch(()=>{}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
      const buf = this.ctx.createBuffer(1, this.ctx.sampleRate*2, this.ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random()*2 - 1;
      const rs = this.ctx.createBufferSource(); rs.buffer = buf; rs.loop = true;
      const rf = this.ctx.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 1800; rf.Q.value = 0.7;
      this.rainG = this.ctx.createGain(); this.rainG.gain.value = 0; rs.connect(rf).connect(this.rainG).connect(this.master); rs.start();
      const ws = this.ctx.createBufferSource(); ws.buffer = buf; ws.loop = true;
      const wf = this.ctx.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 420;
      this.windG = this.ctx.createGain(); this.windG.gain.value = 0.02; ws.connect(wf).connect(this.windG).connect(this.master); ws.start();
      const ef = this.ctx.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 260;
      this.engG = this.ctx.createGain(); this.engG.gain.value = 0;
      this.osc1 = this.ctx.createOscillator(); this.osc1.type = 'sawtooth'; this.osc1.frequency.value = 60;
      this.osc2 = this.ctx.createOscillator(); this.osc2.type = 'triangle'; this.osc2.frequency.value = 120;
      this.osc1.connect(ef); this.osc2.connect(ef); ef.connect(this.engG).connect(this.master);
      this.osc1.start(); this.osc2.start(); this.ready = true;
    } catch {}
  }
  update(dt, { inVehicle, vehicle, speedNorm, rainIntensity, windSpeed, dayFactor }) {
    if (!this.ready) return;
    const t = this.ctx.currentTime, m = this.settings.get('masterVolume'), av = this.settings.get('ambienceVolume'), ev = this.settings.get('engineVolume');
    this.master.gain.setTargetAtTime(m, t, 0.08);
    this.rainG.gain.setTargetAtTime(rainIntensity * 0.22 * av, t, 0.2);
    this.windG.gain.setTargetAtTime(Math.min(0.14, windSpeed * 0.014) * av, t, 0.25);
    if (inVehicle && vehicle && !vehicle.spec.silent) {
      const f = (vehicle.spec.pitchBase || 65) * (0.78 + speedNorm * 2.1);
      this.osc1.frequency.setTargetAtTime(f, t, 0.05); this.osc2.frequency.setTargetAtTime(f*1.98, t, 0.05);
      this.engG.gain.setTargetAtTime((0.06 + speedNorm * 0.08) * ev, t, 0.08);
    } else this.engG.gain.setTargetAtTime(0, t, 0.12);
    if (dayFactor > 0.35 && rainIntensity < 0.25 && av > 0.05) {
      this.birdT -= dt; if (this.birdT <= 0) { this._chirp(av * 0.045); this.birdT = 4 + Math.random()*9; }
    }
  }
  _chirp(vol) {
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain(), b = 1900 + Math.random()*1100;
    o.type = 'sine'; o.frequency.setValueAtTime(b, t); o.frequency.exponentialRampToValueAtTime(b*1.36, t+0.09); o.frequency.exponentialRampToValueAtTime(b*0.92, t+0.18);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t+0.03); g.gain.exponentialRampToValueAtTime(0.0001, t+0.21);
    o.connect(g).connect(this.master); o.start(t); o.stop(t+0.22);
  }
  playHorn() {
    if (!this.ready) return;
    const t = this.ctx.currentTime, v = this.settings.get('engineVolume') * 0.11;
    if (v <= 0.001) return;
    for (const f of [392, 494]) {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain(), fl = this.ctx.createBiquadFilter();
      o.type = 'square'; o.frequency.setValueAtTime(f, t); fl.type = 'lowpass'; fl.frequency.value = 1100;
      g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(v, t+0.02); g.gain.setValueAtTime(v, t+0.24); g.gain.exponentialRampToValueAtTime(0.001, t+0.3);
      o.connect(fl).connect(g).connect(this.master); o.start(t); o.stop(t+0.32);
    }
  }
  playClick() {
    if (!this.ready) return;
    const t = this.ctx.currentTime, v = this.settings.get('uiVolume') * 0.07; if (v <= 0.001) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(640, t); o.frequency.exponentialRampToValueAtTime(420, t+0.045);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t+0.05);
    o.connect(g).connect(this.master); o.start(t); o.stop(t+0.055);
  }
}
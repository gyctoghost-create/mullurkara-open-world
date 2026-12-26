import * as THREE from 'three';
import { PROJECT_INFO } from '../core/constants.js';
export class WeatherSystem {
  constructor(scene, settings) {
    this.scene = scene; this.settings = settings;
    this.state = 'sunny'; this.source = 'simulated';
    this.tempC = 29; this.humidity = 72; this.windSpeed = 3.2; this.windAngle = 2.1;
    this.wetness = 0; this.rainIntensity = 0; this.cloudCover = 0.2; this.fogDensity = 0.00055;
    this._timer = 0; this._target = 'sunny'; this._liveAt = 0; this._liveNote = '';
    this.rainCount = 2200;
    this.rainMesh = this._makeRain(); scene.add(this.rainMesh); this.rainMesh.visible = false;
    this.clouds = this._makeClouds(); scene.add(this.clouds);
  }
  _makeRain() {
    const pos = new Float32Array(this.rainCount * 6);
    for (let i = 0; i < this.rainCount; i++) {
      const x = (Math.random()-0.5)*88, y = Math.random()*42, z = (Math.random()-0.5)*88, l = 0.7+Math.random()*0.7;
      pos.set([x,y,z, x+0.12,y-l,z+0.08], i*6);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xcde3f5, transparent: true, opacity: 0.45, depthWrite: false }));
    lines.frustumCulled = false; return lines;
  }
  _makeClouds() {
    const g = new THREE.Group(), c = document.createElement('canvas'); c.width = c.height = 128;
    const ctx = c.getContext('2d'), gr = ctx.createRadialGradient(64,64,8,64,64,60);
    gr.addColorStop(0,'rgba(255,255,255,0.62)'); gr.addColorStop(0.55,'rgba(240,245,252,0.3)'); gr.addColorStop(1,'rgba(230,238,248,0)');
    ctx.fillStyle = gr; ctx.fillRect(0,0,128,128);
    const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.5 });
    const geo = new THREE.PlaneGeometry(340, 240); geo.rotateX(-Math.PI/2);
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(geo, mat), a = (i/18)*Math.PI*2 + Math.random()*0.4, r = 120 + Math.random()*850;
      m.position.set(Math.cos(a)*r, 220 + Math.random()*80, Math.sin(a)*r);
      m.scale.set(0.6+Math.random(), 1, 0.5+Math.random()*0.8); m.userData.spd = 3 + Math.random()*4; g.add(m);
    }
    g.userData.mat = mat; return g;
  }
  async _fetchLive() {
    if (Date.now() - this._liveAt < 600000) return;
    this._liveAt = Date.now();
    try {
      const { lat, lon } = PROJECT_INFO.origin;
      const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,rain,cloud_cover,weather_code,wind_speed_10m&timezone=Asia%2FKolkata`);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const cur = (await res.json()).current;
      this.tempC = Math.round(cur.temperature_2m); this.humidity = Math.round(cur.relative_humidity_2m);
      this.windSpeed = Math.max(0.5, (cur.wind_speed_10m || 8) / 3.6);
      const code = cur.weather_code ?? 0;
      this._target = (code >= 65 || code >= 95 || (cur.rain||0) >= 4) ? 'heavy_rain' : (code >= 51 || (cur.rain||0) > 0.1) ? 'rain' : (code === 45 || code === 48) ? 'mist' : ((cur.cloud_cover||0) >= 55 || code >= 2) ? 'cloudy' : 'sunny';
      this.source = 'live'; this._liveNote = '';
    } catch { this.source = 'simulated'; this._liveNote = 'Live API unavailable — simulated'; }
  }
  update(dt, pos, dayFactor = 1) {
    const mode = this.settings.get('weatherMode');
    if (mode === 'live') { this._fetchLive(); this.state = this._target; }
    else if (mode === 'auto_sim') {
      this.source = 'simulated'; this._timer -= dt;
      if (this._timer <= 0) {
        const r = Math.random();
        this._target = r < 0.45 ? 'sunny' : r < 0.72 ? 'cloudy' : r < 0.85 ? 'mist' : r < 0.96 ? 'rain' : 'heavy_rain';
        this._timer = 85 + Math.random() * 90;
      }
      this.state = this._target;
    } else { this.source = 'manual'; this.state = mode; }
    const tbl = {
      sunny:{rain:0,cloud:0.18,fog:0.00055,wet:0,wind:2.8,temp:30,hum:64},
      cloudy:{rain:0,cloud:0.74,fog:0.00095,wet:0.1,wind:4.4,temp:27,hum:76},
      mist:{rain:0,cloud:0.62,fog:0.003,wet:0.25,wind:2.0,temp:24,hum:90},
      rain:{rain:0.55,cloud:0.88,fog:0.0018,wet:0.85,wind:6.2,temp:25,hum:92},
      heavy_rain:{rain:1,cloud:1,fog:0.0028,wet:1,wind:10.5,temp:23,hum:97},
    };
    const t = tbl[this.state] || tbl.sunny, k = Math.min(1, dt * 0.45);
    this.rainIntensity += (t.rain - this.rainIntensity) * k;
    this.cloudCover += (t.cloud - this.cloudCover) * k;
    this.fogDensity += (t.fog - this.fogDensity) * k;
    this.wetness += (t.wet - this.wetness) * Math.min(1, dt * (t.wet > this.wetness ? 0.12 : 0.03));
    if (this.source !== 'live') { this.windSpeed += (t.wind - this.windSpeed)*k; this.tempC += (t.temp - this.tempC)*k*0.2; this.humidity += (t.hum - this.humidity)*k*0.2; }
    this.clouds.position.set(pos.x, 0, pos.z);
    const cm = this.clouds.userData.mat, sh = THREE.MathUtils.lerp(0.22, 1, dayFactor) * THREE.MathUtils.lerp(1, 0.58, this.rainIntensity);
    cm.color.setRGB(sh, sh*1.01, sh*1.04); cm.opacity = THREE.MathUtils.lerp(0.18, 0.88, this.cloudCover);
    for (const m of this.clouds.children) {
      m.position.x += Math.cos(this.windAngle)*m.userData.spd*(this.windSpeed*0.25)*dt;
      m.position.z += Math.sin(this.windAngle)*m.userData.spd*(this.windSpeed*0.25)*dt;
      if (m.position.x > 950) m.position.x = -950; if (m.position.x < -950) m.position.x = 950;
      if (m.position.z > 950) m.position.z = -950; if (m.position.z < -950) m.position.z = 950;
    }
    this.rainMesh.visible = this.rainIntensity > 0.04;
    if (this.rainMesh.visible) {
      this.rainMesh.position.set(pos.x, pos.y, pos.z);
      this.rainMesh.material.opacity = 0.2 + this.rainIntensity * 0.45;
      const arr = this.rainMesh.geometry.attributes.position.array, n = Math.floor(this.rainCount * Math.max(0.2, this.rainIntensity));
      this.rainMesh.geometry.setDrawRange(0, n * 2);
      const spd = 26 + this.rainIntensity * 22;
      for (let i = 0; i < n; i++) {
        const j = i * 6; arr[j+1] -= spd*dt; arr[j+4] -= spd*dt;
        if (arr[j+1] < -6) {
          const x = (Math.random()-0.5)*84, y = 32+Math.random()*14, z = (Math.random()-0.5)*84, l = 0.7+this.rainIntensity*0.9;
          arr[j]=x; arr[j+1]=y; arr[j+2]=z; arr[j+3]=x+0.12*this.windSpeed*0.25; arr[j+4]=y-l; arr[j+5]=z+0.09;
        }
      }
      this.rainMesh.geometry.attributes.position.needsUpdate = true;
    }
  }
  getDisplay() {
    const names = { sunny:'Sunny', cloudy:'Cloudy', mist:'Mist', rain:'Rain', heavy_rain:'Heavy Rain' };
    const icons = { sunny:'☀', cloudy:'☁', mist:'🌫', rain:'🌧', heavy_rain:'⛈' };
    return { label: names[this.state]||'Sunny', icon: icons[this.state]||'☀', badge: this.source==='live'?'LIVE':this.source==='manual'?'PRESET':'SIMULATED', tempText: `${Math.round(this.tempC)}°C`, note: this._liveNote };
  }
}
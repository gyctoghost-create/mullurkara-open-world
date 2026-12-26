export class GeoProjection {
  constructor(originLat = 10.68209, originLon = 76.29241) {
    this.originLat = originLat;
    this.originLon = originLon;
    this.degLatToM = 110574.0;
    this.degLonToM = 111320.0 * Math.cos((originLat * Math.PI) / 180);
  }
  toXZ(lat, lon) { return { x: (lon - this.originLon) * this.degLonToM, z: -(lat - this.originLat) * this.degLatToM }; }
  toLatLon(x, z) { return { lat: this.originLat - z / this.degLatToM, lon: this.originLon + x / this.degLonToM }; }
  static haversineMeters(lat1, lon1, lat2, lon2) {
    const R = 6371000, r = (d) => (d * Math.PI) / 180;
    const dLat = r(lat2 - lat1), dLon = r(lon2 - lon1);
    const a = Math.sin(dLat/2)**2 + Math.cos(r(lat1))*Math.cos(r(lat2))*Math.sin(dLon/2)**2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  static pointInPolygonXZ(x, z, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0], zi = ring[i][1], xj = ring[j][0], zj = ring[j][1];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi) inside = !inside;
    }
    return inside;
  }
}
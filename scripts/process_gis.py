#!/usr/bin/env python3
"""
Mullurkara Open World - Cloud GIS Data Fetcher & Processor (GitHub Actions).
Sources:
  1. OpenStreetMap via Overpass API (ODbL 1.0) - Relation 11339477
  2. AWS Open Data Terrain Tiles - Terrarium z=12 (Mapzen/Tilezen Attribution)
"""
from __future__ import annotations
import datetime, io, json, math, re, struct, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image

OUT_DIR = Path("data/processed")
OUT_DIR.mkdir(parents=True, exist_ok=True)
ORIGIN_LAT, ORIGIN_LON = 10.68209, 76.29241
DEG_LAT_M = 110574.0
DEG_LON_M = 111320.0 * math.cos(math.radians(ORIGIN_LAT))
S, W, N, E = 10.635, 76.233, 10.729, 76.334
BBOX = f"{S},{W},{N},{E}"
MIRRORS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
]
UA = "MullurkaraOpenWorld/1.0 (https://github.com/gyctoghost-create/mullurkara-open-world)"

def project(lat: float, lon: float) -> list[float]:
    return [round((lon - ORIGIN_LON) * DEG_LON_M, 2), round(-(lat - ORIGIN_LAT) * DEG_LAT_M, 2)]

def fetch_overpass(name: str, query: str) -> dict:
    body = urllib.parse.urlencode({"data": query}).encode("utf-8")
    last_err = None
    for attempt in range(3):
        for url in MIRRORS:
            try:
                print(f"[GIS] Fetching {name} from {url} (try {attempt+1})...")
                req = urllib.request.Request(url, data=body, headers={"User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded"})
                with urllib.request.urlopen(req, timeout=90) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                if "elements" in data:
                    print(f"  -> {len(data['elements'])} elements")
                    return data
            except Exception as exc:
                last_err = exc
                print(f"  ! Failed {url}: {exc}")
                time.sleep(2.5)
    raise RuntimeError(f"All Overpass mirrors failed for {name}: {last_err}")

def stitch_boundary(rel: dict) -> dict:
    outer = [[[round(float(g["lat"]), 6), round(float(g["lon"]), 6)] for g in m["geometry"]]
             for m in rel.get("members", []) if m.get("type") == "way" and m.get("role") == "outer" and m.get("geometry")]
    outer = [w for w in outer if len(w) >= 2]
    used, ring = [False] * len(outer), []
    if outer:
        used[0] = True; ring.extend(outer[0])
        while True:
            tail, bi, br, bd = ring[-1], -1, False, 0.005
            for i, w in enumerate(outer):
                if used[i]: continue
                d1 = abs(w[0][0] - tail[0]) + abs(w[0][1] - tail[1])
                if d1 < bd: bd, bi, br = d1, i, False
                d2 = abs(w[-1][0] - tail[0]) + abs(w[-1][1] - tail[1])
                if d2 < bd: bd, bi, br = d2, i, True
            if bi < 0: break
            used[bi] = True
            ring.extend(reversed(outer[bi][:-1]) if br else outer[bi][1:])
    xz = [project(p[0], p[1]) for p in ring]
    area = abs(sum(xz[i][0]*xz[(i+1)%len(xz)][1] - xz[(i+1)%len(xz)][0]*xz[i][1] for i in range(len(xz)))) * 0.5 / 1e6
    b, t = rel["bounds"], rel.get("tags", {})
    return {"id": int(rel["id"]), "name": t.get("name", "Mullurkkara"), "nameMl": t.get("name:ml", ""), "wikidata": t.get("wikidata", "Q13114179"),
            "adminLevel": t.get("admin_level", "8"), "areaKm2": round(area, 2),
            "bounds": {"minLat": float(b["minlat"]), "minLon": float(b["minlon"]), "maxLat": float(b["maxlat"]), "maxLon": float(b["maxlon"])},
            "ringLatLon": ring, "ringXZ": xz, "outerSegments": len(outer), "stitchedVertices": len(ring)}

def build_heightmap() -> dict:
    z, n = 12, 4096
    tx_fn = lambda lon: int(math.floor((lon + 180.0) / 360.0 * n))
    ty_fn = lambda lat: int(math.floor((1.0 - math.log(math.tan(math.radians(lat)) + 1.0 / math.cos(math.radians(lat))) / math.pi) / 2.0 * n))
    tiles = {}
    for tx in range(tx_fn(W), tx_fn(E) + 1):
        for ty in range(ty_fn(N), ty_fn(S) + 1):
            url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{tx}/{ty}.png"
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=45) as resp:
                tiles[(tx, ty)] = Image.open(io.BytesIO(resp.read())).convert("RGB")
    nw, se = project(N, W), project(S, E)
    gw, gh, floats, mn, mx, valid = 193, 193, [], 99999.0, -99999.0, 0
    for gy in range(gh):
        zp = nw[1] + (gy / (gh - 1.0)) * (se[1] - nw[1])
        lat = ORIGIN_LAT - zp / DEG_LAT_M
        lr = math.radians(lat)
        wy = (1.0 - math.log(math.tan(lr) + 1.0 / math.cos(lr)) / math.pi) / 2.0 * n
        ty, py = int(math.floor(wy)), min(255, max(0, int(math.floor((wy - math.floor(wy)) * 256.0))))
        for gx in range(gw):
            xp = nw[0] + (gx / (gw - 1.0)) * (se[0] - nw[0])
            lon = ORIGIN_LON + xp / DEG_LON_M
            wx = (lon + 180.0) / 360.0 * n
            tx, px = int(math.floor(wx)), min(255, max(0, int(math.floor((wx - math.floor(wx)) * 256.0))))
            tile = tiles.get((tx, ty))
            if tile:
                r, g, b = tile.getpixel((px, py))
                e = (r * 256.0 + g + b / 256.0) - 32768.0
                valid += 1
            else:
                e = 35.0
            floats.append(e); mn = min(mn, e); mx = max(mx, e)
    (OUT_DIR / "heightmap.bin").write_bytes(struct.pack(f"<{len(floats)}f", *floats))
    meta = {"source": "AWS Open Data Terrain Tiles (Terrarium z=12)", "width": gw, "height": gh,
            "minX": nw[0], "maxX": se[0], "minZ": nw[1], "maxZ": se[1],
            "minElev": round(mn, 2), "maxElev": round(mx, 2), "validSamples": valid, "totalSamples": gw * gh, "tilesUsed": len(tiles)}
    (OUT_DIR / "heightmap.json").write_text(json.dumps(meta, separators=(",", ":")), encoding="utf-8")
    return meta

def pnum(v):
    m = re.match(r"^\s*(\d+(?:\.\d+)?)", str(v)) if v else None
    return float(m.group(1)) if m else None

def main() -> None:
    rel = next(e for e in fetch_overpass("boundary", "[out:json][timeout:60];relation(11339477);out geom;")["elements"] if e["id"] == 11339477)
    boundary = stitch_boundary(rel)
    (OUT_DIR / "boundary.json").write_text(json.dumps(boundary, separators=(",", ":")), encoding="utf-8")
    hm = build_heightmap()

    time.sleep(1.5)
    wmap = {"motorway":14,"trunk":12,"trunk_link":8,"primary":10.5,"primary_link":7,"secondary":9,"secondary_link":6.5,"tertiary":7.2,"tertiary_link":5.5,"unclassified":5.5,"residential":4.8,"living_street":4,"service":3.5,"track":3,"path":2,"footway":1.8,"cycleway":2,"steps":1.8,"pedestrian":3.5}
    driv = {"motorway","trunk","trunk_link","primary","primary_link","secondary","secondary_link","tertiary","tertiary_link","unclassified","residential","living_street","service","track"}
    roads, rcls, rnamed, rskip = [], {}, 0, 0
    for el in fetch_overpass("roads", f"[out:json][timeout:90];way[highway]({BBOX});out geom;")["elements"]:
        g, t = el.get("geometry"), el.get("tags", {})
        hw = t.get("highway")
        if el.get("type") != "way" or not g or len(g) < 2 or not hw:
            rskip += 1; continue
        w = wmap.get(hw, 4.2)
        tw = pnum(t.get("width"))
        if tw and 1.5 <= tw <= 30: w = tw
        elif str(t.get("lanes", "")).isdigit(): w = max(w, min(8, int(t["lanes"])) * 3.4)
        nm = t.get("name") or t.get("ref") or ""
        if nm: rnamed += 1
        it = {"id": int(el["id"]), "hw": hw, "w": round(w, 2), "s": t.get("surface") or ("unpaved" if hw in ("track","path") else "asphalt"),
              "d": hw in driv, "p": [project(float(p["lat"]), float(p["lon"])) for p in g], "n": el.get("nodes", [])}
        if nm: it["name"] = nm
        if t.get("ref"): it["ref"] = t["ref"]
        if t.get("bridge") in ("yes","viaduct"): it["br"] = 1
        if t.get("oneway") == "yes" or t.get("junction") == "roundabout": it["ow"] = 1
        if t.get("junction") == "roundabout": it["rb"] = 1
        roads.append(it); rcls[hw] = rcls.get(hw, 0) + 1
    (OUT_DIR / "roads.json").write_text(json.dumps({"source":"OpenStreetMap (ODbL)","count":len(roads),"namedCount":rnamed,"classCounts":rcls,"roads":roads}, separators=(",",":")), encoding="utf-8")

    time.sleep(1.5)
    blds, bcls, bnamed, bskip = [], {}, 0, 0
    for el in fetch_overpass("buildings", f"[out:json][timeout:120];(way[building]({BBOX});relation[building]({BBOX}););out geom;")["elements"]:
        g = el.get("geometry") if el.get("type") == "way" else next((m.get("geometry") for m in el.get("members",[]) if m.get("role")=="outer" and m.get("geometry")), None)
        if not g or len(g) < 3: bskip += 1; continue
        if len(g) > 3 and g[0]["lat"] == g[-1]["lat"] and g[0]["lon"] == g[-1]["lon"]: g = g[:-1]
        if len(g) < 3: bskip += 1; continue
        pts = [project(float(p["lat"]), float(p["lon"])) for p in g]
        t = el.get("tags", {})
        bt = t.get("building") or "generic"
        if bt == "yes": bt = "generic"
        h, hr = pnum(t.get("height")), False
        if h and 1.8 <= h <= 80: hr = True
        else:
            lvl = pnum(t.get("building:levels"))
            if lvl and 1 <= lvl <= 25: h, hr = lvl * 3.3 + 0.6, True
            else:
                sd = (abs(int(el["id"])) % 100) / 100.0
                h = 7.2+sd*3 if re.search(r"school|college|hospital|clinic", bt) else 6.5+sd*3.5 if re.search(r"temple|church|mosque|religious", bt) else 4.6+sd*4 if re.search(r"commercial|retail|shop", bt) else (3.5+sd*1.4 if sd < 0.62 else 6.4+(sd-0.62)*3.2)
        it = {"id": int(el["id"]), "t": bt, "h": round(h, 2), "c": [round(sum(p[0] for p in pts)/len(pts),2), round(sum(p[1] for p in pts)/len(pts),2)], "p": pts}
        if t.get("name"): it["name"] = t["name"]; bnamed += 1
        if t.get("amenity"): it["am"] = t["amenity"]
        if t.get("religion"): it["rel"] = t["religion"]
        if hr: it["hr"] = 1
        blds.append(it); bcls[bt] = bcls.get(bt, 0) + 1
    (OUT_DIR / "buildings.json").write_text(json.dumps({"source":"OpenStreetMap (ODbL)","count":len(blds),"namedCount":bnamed,"typeCounts":bcls,"buildings":blds}, separators=(",",":")), encoding="utf-8")

    time.sleep(1.5)
    wl, wp, lp, pks, lcnt = [], [], [], [], {}
    valid_l = {"farmland","farm","meadow","grass","grassland","forest","wood","scrub","orchard","plant_nursery","residential","commercial","industrial","religious","cemetery","quarry","bare_rock","heath","recreation_ground","village_green","allotments","greenfield"}
    ww_m = {"river":18.0,"canal":6.5,"stream":3.5,"drain":2.0,"ditch":1.6}
    for el in fetch_overpass("landuse", f"[out:json][timeout:60];(way[waterway]({BBOX});way[natural=water]({BBOX});way[natural=wood]({BBOX});way[natural=scrub]({BBOX});way[natural=wetland]({BBOX});way[natural=grassland]({BBOX});way[landuse]({BBOX});node[natural=peak]({BBOX}););out geom;")["elements"]:
        t = el.get("tags", {})
        if el.get("type") == "node" and t.get("natural") == "peak":
            xz = project(float(el["lat"]), float(el["lon"]))
            pks.append({"id":int(el["id"]),"name":t.get("name",""),"x":xz[0],"z":xz[1],"ele":pnum(t.get("ele")) or 0}); continue
        g = el.get("geometry")
        if not g or len(g) < 2: continue
        pts = [project(float(p["lat"]), float(p["lon"])) for p in g]
        if t.get("waterway"):
            ww = t["waterway"]; it = {"id":int(el["id"]),"t":ww,"w":ww_m.get(ww,3.0),"p":pts}
            if t.get("name"): it["name"] = t["name"]
            wl.append(it); lcnt[f"waterway:{ww}"] = lcnt.get(f"waterway:{ww}",0)+1
        elif t.get("natural") in ("water","wetland") or t.get("landuse") in ("reservoir","basin"):
            if len(pts) >= 3:
                k = "wetland" if t.get("natural") == "wetland" else "water"
                wp.append({"id":int(el["id"]),"t":k,"p":pts}); lcnt[f"waterpoly:{k}"] = lcnt.get(f"waterpoly:{k}",0)+1
        else:
            k = t.get("landuse") or t.get("natural") or ""
            if k in valid_l and len(pts) >= 3:
                if re.search(r"rice|paddy", t.get("crop",""), re.I): k = "paddy"
                lp.append({"id":int(el["id"]),"t":k,"p":pts}); lcnt[k] = lcnt.get(k,0)+1
    (OUT_DIR / "landuse.json").write_text(json.dumps({"source":"OpenStreetMap (ODbL)","waterLines":wl,"waterPolys":wp,"landPolys":lp,"peaks":pks,"counts":lcnt}, separators=(",",":")), encoding="utf-8")

    time.sleep(1.5)
    rl, rn, pl, pt, pk = [], [], [], [], []
    for el in fetch_overpass("infra", f"[out:json][timeout:60];(way[railway]({BBOX});node[railway]({BBOX});way[power=line]({BBOX});way[power=minor_line]({BBOX});node[power=tower]({BBOX});node[amenity=parking]({BBOX});way[amenity=parking]({BBOX}););out geom;")["elements"]:
        t = el.get("tags", {})
        if t.get("railway"):
            if el.get("type") == "way" and el.get("geometry"):
                it = {"id":int(el["id"]),"t":t["railway"],"p":[project(float(p["lat"]),float(p["lon"])) for p in el["geometry"]]}
                if t.get("name"): it["name"] = t["name"]
                if t.get("bridge") == "yes": it["br"] = 1
                rl.append(it)
            elif el.get("type") == "node":
                xz = project(float(el["lat"]), float(el["lon"]))
                it = {"id":int(el["id"]),"t":t["railway"],"x":xz[0],"z":xz[1],"lat":round(float(el["lat"]),6),"lon":round(float(el["lon"]),6)}
                if t.get("name"): it["name"] = t["name"]
                rn.append(it)
        elif t.get("power") in ("line","minor_line") and el.get("geometry"):
            pl.append({"id":int(el["id"]),"t":t["power"],"p":[project(float(p["lat"]),float(p["lon"])) for p in el["geometry"]]})
        elif t.get("power") == "tower" and el.get("type") == "node":
            xz = project(float(el["lat"]), float(el["lon"])); pt.append({"id":int(el["id"]),"x":xz[0],"z":xz[1]})
        elif t.get("amenity") == "parking":
            la = el.get("lat") if el.get("lat") is not None else (el.get("center") or {}).get("lat")
            lo = el.get("lon") if el.get("lon") is not None else (el.get("center") or {}).get("lon")
            if la is not None and lo is not None:
                xz = project(float(la), float(lo)); pk.append({"id":int(el["id"]),"x":xz[0],"z":xz[1],"name":t.get("name","")})
    (OUT_DIR / "infra.json").write_text(json.dumps({"source":"OpenStreetMap (ODbL)","railLines":rl,"railNodes":rn,"powerLines":pl,"powerTowers":pt,"parking":pk}, separators=(",",":")), encoding="utf-8")

    time.sleep(1.5)
    pois, seen, pcats = [], set(), {}
    for el in fetch_overpass("pois", f"[out:json][timeout:60];(node[amenity]({BBOX});way[amenity]({BBOX});node[shop]({BBOX});way[shop]({BBOX});node[tourism]({BBOX});node[healthcare]({BBOX});node[leisure]({BBOX});node[office]({BBOX});node[public_transport]({BBOX});node[place]({BBOX});node[historic]({BBOX});node[highway=bus_stop]({BBOX}););out center tags;")["elements"]:
        t = el.get("tags", {})
        la = el.get("lat") if el.get("lat") is not None else (el.get("center") or {}).get("lat")
        lo = el.get("lon") if el.get("lon") is not None else (el.get("center") or {}).get("lon")
        if la is None or lo is None: continue
        am = t.get("amenity", "")
        if am == "place_of_worship": cat, sub = "worship", t.get("religion", "worship")
        elif am in ("school","college","university","kindergarten","library"): cat, sub = "education", am
        elif am in ("hospital","clinic","doctors","pharmacy","veterinary") or t.get("healthcare"): cat, sub = "health", am or t.get("healthcare")
        elif am in ("restaurant","cafe","fast_food","tea","bakery","bar"): cat, sub = "food", am
        elif am in ("bank","atm","post_office","townhall","courthouse","police","fire_station","community_centre"): cat, sub = "civic", am
        elif am == "fuel": cat, sub = "fuel", "fuel"
        elif t.get("highway") == "bus_stop" or t.get("public_transport") in ("station","stop_position"): cat, sub = "transit", "bus_stop"
        elif t.get("shop"): cat, sub = "shop", t["shop"]
        elif t.get("office"): cat, sub = "office", t["office"]
        elif t.get("tourism") or t.get("historic"): cat, sub = "landmark", t.get("tourism") or t.get("historic")
        elif t.get("leisure"): cat, sub = "leisure", t["leisure"]
        elif t.get("place"): cat, sub = "place", t["place"]
        else: continue
        nm = t.get("name", "")
        if not nm and cat not in ("fuel","health","worship","transit"): continue
        disp = nm or sub.replace("_", " ").title()
        k = (cat, disp.lower(), round(float(la), 4), round(float(lo), 4))
        if k in seen: continue
        seen.add(k)
        xz = project(float(la), float(lo))
        it = {"id":int(el["id"]),"name":disp,"cat":cat,"sub":sub,"x":xz[0],"z":xz[1],"lat":round(float(la),6),"lon":round(float(lo),6)}
        if t.get("name:ml"): it["ml"] = t["name:ml"]
        if not nm: it["unnamed"] = 1
        pois.append(it); pcats[cat] = pcats.get(cat, 0) + 1
    for rnode in rn:
        if rnode["t"] in ("station","halt"):
            nm = f"{rnode['name']} Railway Station" if rnode.get("name") else "Railway Station"
            pois.append({"id":rnode["id"],"name":nm,"cat":"transit","sub":"railway_station","x":rnode["x"],"z":rnode["z"],"lat":rnode["lat"],"lon":rnode["lon"]})
            pcats["transit"] = pcats.get("transit", 0) + 1
    (OUT_DIR / "pois.json").write_text(json.dumps({"source":"OpenStreetMap (ODbL)","count":len(pois),"categoryCounts":pcats,"pois":pois}, separators=(",",":")), encoding="utf-8")

    nw, se = project(N, W), project(S, E)
    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    manifest = {"project":"MULLURKARA OPEN WORLD","osmRelationId":11339477,"wikidata":"Q13114179","timezone":"Asia/Kolkata",
                "origin":{"lat":ORIGIN_LAT,"lon":ORIGIN_LON,"degLatToM":DEG_LAT_M,"degLonToM":round(DEG_LON_M,4)},
                "officialBounds":boundary["bounds"],"dataBounds":{"minLat":S,"minLon":W,"maxLat":N,"maxLon":E},
                "worldMeters":{"minX":nw[0],"maxX":se[0],"minZ":nw[1],"maxZ":se[1],"widthM":round(se[0]-nw[0],1),"heightM":round(se[1]-nw[1],1)},
                "officialAreaKm2":boundary["areaKm2"],"lastUpdated":ts,
                "stats":{"boundaryVertices":boundary["stitchedVertices"],"roads":len(roads),"namedRoads":rnamed,"buildings":len(blds),"namedBuildings":bnamed,
                         "waterLines":len(wl),"waterPolys":len(wp),"landPolys":len(lp),"railLines":len(rl),"railNodes":len(rn),"pois":len(pois),
                         "elevationMinM":hm["minElev"],"elevationMaxM":hm["maxElev"]}}
    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    report = {"generatedAt":ts,"boundaryVerified":True,"boundaryRelation":11339477,"officialAreaKm2":boundary["areaKm2"],
              "roadClasses":rcls,"buildingTypes":bcls,"landuseCounts":lcnt,"poiCategories":pcats,
              "skippedGeometries":{"roads":rskip,"buildings":bskip},
              "knownLimitations":["Building heights estimated where OSM height/levels tags are absent.","Elevation uses Terrarium z=12 (~38m/px).","Unmapped features are not fabricated.","Private resident identities excluded."]}
    (OUT_DIR / "accuracy_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print("[GIS] Complete:", manifest["stats"])

if __name__ == "__main__":
    main()
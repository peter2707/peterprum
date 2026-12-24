"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Crosshair, LocateFixed, Orbit, Plane, Radio, Satellite, ZoomIn, ZoomOut } from "lucide-react";
import Link from "next/link";
import "cesium/Build/Cesium/Widgets/widgets.css";
import "./earth.css";

type Flight = { icao24: string; callsign: string; longitude: number; latitude: number; altitude: number; heading: number; velocity: number };
type SatelliteData = { name: string; tle1: string; tle2: string };

export default function EarthExplorer() {
  const container = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<import("cesium").Viewer | null>(null);
  const satellitesFetched = useRef(false);
  const flightRefreshRef = useRef(120);
  const [status, setStatus] = useState("INITIALIZING GLOBE");
  const [flights, setFlights] = useState<Flight[]>([]);
  const [satellites, setSatellites] = useState<SatelliteData[]>([]);
  const [flightOn, setFlightOn] = useState(true);
  const [orbitOn, setOrbitOn] = useState(true);
  const [terrainReady, setTerrainReady] = useState(false);
  const [flightRefreshSeconds, setFlightRefreshSeconds] = useState(120);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setInterval>;
    let removeVisibilityListener = () => {};
    async function init() {
      if (!container.current) return;
      (window as Window & { CESIUM_BASE_URL?: string }).CESIUM_BASE_URL = "/cesium/";
      const Cesium = await import("cesium");
      Cesium.Ion.defaultAccessToken = "";
      const viewer = new Cesium.Viewer(container.current, {
        animation: false, baseLayerPicker: false, fullscreenButton: false,
        geocoder: false, homeButton: false, infoBox: false, sceneModePicker: false,
        selectionIndicator: false, timeline: false, navigationHelpButton: false,
        baseLayer: Cesium.ImageryLayer.fromProviderAsync(Promise.resolve(new Cesium.UrlTemplateImageryProvider({
          url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
          credit: "© OpenStreetMap contributors", maximumLevel: 19,
        }))),
      });
      if (cancelled) { viewer.destroy(); return; }
      viewerRef.current = viewer;
      viewer.scene.globe.enableLighting = true;
      viewer.scene.globe.showGroundAtmosphere = true;
      viewer.scene.globe.depthTestAgainstTerrain = true;
      viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(108, 12, 14500000) });
      setStatus("GLOBE ONLINE");
      void (async () => {
        try {
          const response = await fetch("/api/earth/config", { cache: "no-store" });
          if (!response.ok) throw new Error("Earth settings could not be loaded.");
          const config = await response.json() as { ionToken?: string };
          const ionToken = config.ionToken ?? "";
          if (cancelled) return;
          if (!ionToken) {
            setStatus("ADD ION TOKEN FOR TERRAIN");
            return;
          }
          Cesium.Ion.defaultAccessToken = ionToken;
          const terrain = Cesium.Terrain.fromWorldTerrain();
          terrain.errorEvent.addEventListener(() => {
            if (!cancelled) setError("World Terrain could not load. Check that this token can access the Cesium World Terrain asset.");
          });
          viewer.scene.setTerrain(terrain);
          setTerrainReady(true);
          setStatus("WORLD TERRAIN ACTIVE");
          const buildings = await Cesium.createOsmBuildingsAsync();
          if (!cancelled) viewer.scene.primitives.add(buildings);
        } catch {
          if (!cancelled) setError("Terrain or buildings could not load. Check the Cesium token and its asset permissions.");
        }
      })();

      async function refresh() {
        if (document.hidden) return;
        const [flightResult, satelliteResult] = await Promise.allSettled([
          fetch("/api/earth/flights", { cache: "no-store" }).then(r => r.ok ? r.json() : Promise.reject()),
          satellitesFetched.current ? Promise.resolve(null) : fetch("/api/earth/satellites").then(r => r.ok ? r.json() : Promise.reject()),
        ]);
        if (cancelled) return;
        if (flightResult.status === "fulfilled") {
          setFlights(flightResult.value.flights ?? []);
          const seconds = flightResult.value.refreshSeconds ?? 120;
          flightRefreshRef.current = seconds;
          setFlightRefreshSeconds(seconds);
          setStatus("FLIGHT DATA LIVE");
        }
        else setStatus("FLIGHT DATA UNAVAILABLE · RETRYING");
        if (satelliteResult.status === "fulfilled" && satelliteResult.value) {
          satellitesFetched.current = true;
          setSatellites(satelliteResult.value.satellites ?? []);
        }
      }
      await refresh();
      function onVisibilityChange() {
        clearInterval(timer);
        if (!document.hidden) {
          void refresh();
          timer = setInterval(refresh, flightRefreshRef.current * 1000);
        }
      }
      if (!document.hidden) timer = setInterval(refresh, flightRefreshRef.current * 1000);
      document.addEventListener("visibilitychange", onVisibilityChange);
      removeVisibilityListener = () => document.removeEventListener("visibilitychange", onVisibilityChange);
    }
    void init().catch((cause: unknown) => {
      console.error("Earth globe initialization failed", cause);
      const message = cause instanceof Error ? cause.message : "";
      const safeMessage = message.replace(/(access_token|token)=([^&\s]+)/gi, "$1=REDACTED").slice(0, 100);
      setError(safeMessage ? `Globe startup error: ${safeMessage}` : "Globe could not initialize. Check browser WebGL support, then reload.");
    });
    return () => {
      cancelled = true;
      clearInterval(timer);
      removeVisibilityListener();
      viewerRef.current?.destroy();
      viewerRef.current = null;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function plot() {
      const viewer = viewerRef.current;
      if (!viewer) return;
      const Cesium = await import("cesium");
      if (cancelled) return;
      const group = viewer.entities;
      group.removeAll();
      if (flightOn) for (const flight of flights) {
        group.add({ position: Cesium.Cartesian3.fromDegrees(flight.longitude, flight.latitude, Math.max(0, flight.altitude)), point: { pixelSize: 4, color: Cesium.Color.fromCssColorString("#73e1c2"), outlineColor: Cesium.Color.fromCssColorString("#0a1820"), outlineWidth: 1 },
          label: flight.callsign ? { text: flight.callsign, font: "11px monospace", fillColor: Cesium.Color.WHITE, outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(7, -6), distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 3500000) } : undefined,
          description: `${flight.callsign || flight.icao24}<br/>${Math.round(flight.altitude).toLocaleString()} m · ${Math.round(flight.velocity * 3.6)} km/h` });
      }
      if (orbitOn && satellites.length) {
        const satellite = await import("satellite.js");
        const now = new Date();
        for (const item of satellites) {
          try {
            const satrec = satellite.twoline2satrec(item.tle1, item.tle2);
            const position = satellite.propagate(satrec, now)?.position;
            if (!position || typeof position === "boolean") continue;
            const geo = satellite.eciToGeodetic(position, satellite.gstime(now));
            group.add({ position: Cesium.Cartesian3.fromRadians(geo.longitude, geo.latitude, geo.height * 1000), point: { pixelSize: 5, color: Cesium.Color.fromCssColorString("#f5c776"), outlineColor: Cesium.Color.BLACK, outlineWidth: 1 }, label: { text: item.name, font: "11px monospace", fillColor: Cesium.Color.fromCssColorString("#ffe2a6"), outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(8, -7), distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 15000000) } });
          } catch { /* Skip malformed orbital elements. */ }
        }
      }
    }
    void plot();
    const orbitTimer = setInterval(() => { void plot(); }, 15000);
    return () => { cancelled = true; clearInterval(orbitTimer); };
  }, [flights, satellites, flightOn, orbitOn]);

  function zoom(multiplier: number) {
    const camera = viewerRef.current?.camera;
    if (camera) camera.zoomIn(camera.positionCartographic.height * (1 - multiplier));
  }
  function home() { void import("cesium").then(C => viewerRef.current?.camera.flyTo({ destination: C.Cartesian3.fromDegrees(108, 12, 14500000), duration: 1.4 })); }

  return <main className="earth-page">
    <div ref={container} className="earth-globe" aria-label="Interactive three-dimensional globe" />
    <header className="earth-topbar">
      <Link href="/" className="earth-back"><ArrowLeft size={15} /> PORTFOLIO</Link>
      <div className="earth-brand"><span className="earth-brand-icon"><Orbit size={17} /></span><span>EARTH<span className="earth-brand-light"> / LIVE</span></span></div>
      <div className="earth-live"><i /> LIVE DATA <span>·</span> {status}</div>
    </header>
    <aside className="earth-title"><div className="earth-kicker"><span /> PLANETARY OBSERVATORY</div><h1>The world,<br/><em>in motion.</em></h1><p>From mountain ranges to flight paths<br/>and the orbital layer above.</p></aside>
    <section className="earth-controls" aria-label="Globe layers">
      <div className="earth-panel-head"><span>LAYERS</span><Crosshair size={14} /></div>
      <button className={terrainReady ? "earth-layer is-on" : "earth-layer"} onClick={() => setError(terrainReady ? "Terrain is enabled." : "Set CESIUM_ION_TOKEN to load high-resolution terrain and 3D buildings.")}><span className="earth-layer-icon"><LocateFixed size={16}/></span><span><b>Terrain + buildings</b><small>{terrainReady ? "CESIUM WORLD TERRAIN" : "TOKEN NEEDED"}</small></span><i className="earth-switch" /></button>
      <button className={flightOn ? "earth-layer is-on" : "earth-layer"} onClick={() => setFlightOn(!flightOn)}><span className="earth-layer-icon"><Plane size={16}/></span><span><b>Aircraft</b><small>{flights.length ? `${flights.length.toLocaleString()} TRACKED` : "OPEN SKY NETWORK"}</small></span><i className="earth-switch" /></button>
      <button className={orbitOn ? "earth-layer is-on" : "earth-layer"} onClick={() => setOrbitOn(!orbitOn)}><span className="earth-layer-icon"><Satellite size={16}/></span><span><b>Satellites</b><small>{satellites.length ? `${satellites.length} IN ORBIT` : "CELESTRAK · STATIONS"}</small></span><i className="earth-switch" /></button>
      <div className="earth-panel-foot"><Radio size={13} /> FLIGHT REFRESH · {flightRefreshSeconds >= 60 ? `${Math.round(flightRefreshSeconds / 60)} MIN` : `${flightRefreshSeconds} SEC`}</div>
    </section>
    <div className="earth-zoom"><button aria-label="Zoom in" onClick={() => zoom(0.25)}><ZoomIn size={17}/></button><button aria-label="Zoom out" onClick={() => zoom(-0.25)}><ZoomOut size={17}/></button><span/><button aria-label="Reset view" onClick={home}><LocateFixed size={16}/></button></div>
    <footer className="earth-footer"><span>WGS 84 · 3D GLOBE</span><span>DRAG TO ROTATE <i/> SCROLL TO ZOOM</span><span>DATA: OPENSKY · CELESTRAK</span></footer>
    {error && <button className="earth-toast" onClick={() => setError("")}>{error} <span>×</span></button>}
    <div className="earth-vignette" aria-hidden="true" />
  </main>;
}

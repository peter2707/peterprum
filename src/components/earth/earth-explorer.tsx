"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Crosshair, LocateFixed, Orbit, Plane, Radio, Satellite, ZoomIn, ZoomOut } from "lucide-react";
import Link from "next/link";
import "cesium/Build/Cesium/Widgets/widgets.css";
import "./earth.css";

type Flight = { icao24: string; callsign: string; registration: string; aircraftType: string; category: string; longitude: number; latitude: number; altitude: number; heading: number; velocity: number };
type TrackPoint = { longitude: number; latitude: number; altitude: number };
type SatelliteData = { name: string; tle1: string; tle2: string };
type Airport = { name?: string; iata_code?: string; icao_code?: string; municipality?: string; latitude?: number; longitude?: number };
type FlightRoute = { airline: string; origin: Airport | null; destination: Airport | null; airports: Airport[]; airportCodes: string };
const aircraftSize = (category: string) => ({ A1: "Light", A2: "Small", A3: "Large", A4: "Large · high vortex", A5: "Heavy", A6: "High performance", A7: "Rotorcraft" } as Record<string, string>)[category] ?? (category || "Unavailable");
const airportLabel = (airport: Airport) => `${airport.iata_code || airport.icao_code || "Unknown"} · ${airport.municipality || airport.name || "Airport unavailable"}`;
const svgIcon = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
const planeIcon = (category: string) => {
  const body = category === "A7"
    ? '<path d="M12 8v8l-7 3v2l7-2v3l-2 2v1l2-.6 2 .6v-1l-2-2v-3l7 2v-2l-7-3V8l1-3-1-2-1 2z"/><path d="M3 6h18M12 6v3" fill="none" stroke="#101820" stroke-width="1.5" stroke-linecap="round"/>'
    : '<path d="M12 2 14 10l8 5v2l-8-2v5l3 2v1l-5-1-5 1v-1l3-2v-5l-8 2v-2l8-5z"/>';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#09131b" fill-opacity=".92" stroke="#73e1c2" stroke-width="1.2"/><g fill="#8af0d2" stroke="#09131b" stroke-width=".45" stroke-linejoin="round">${body}</g></svg>`;
  return svgIcon(svg);
};
const satelliteIcon = svgIcon('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#16130d" fill-opacity=".94" stroke="#f5c776" stroke-width="1.2"/><g fill="#ffdda0" stroke="#211a0d" stroke-width=".8" stroke-linejoin="round"><path d="m9 9 6 6-3 3-6-6z"/><path d="m7 10-4-4 3-3 4 4zm7 7 4 4 3-3-4-4z"/><path d="m14 4 2-2 6 6-2 2zm-4 16-2 2-2-2 2-2z"/><path d="m11 8 5-5 5 5-5 5z"/></g></svg>');

export default function EarthExplorer() {
  const container = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<import("cesium").Viewer | null>(null);
  const satellitesFetched = useRef(false);
  const flightIndexRef = useRef(new Map<string, Flight>());
  const selectedFlightRef = useRef<Flight | null>(null);
  const flightTracksRef = useRef(new Map<string, Array<[number, number, number]>>());
  const flightRefreshRef = useRef(120);
  const [status, setStatus] = useState("INITIALIZING GLOBE");
  const [flights, setFlights] = useState<Flight[]>([]);
  const [selectedFlight, setSelectedFlight] = useState<Flight | null>(null);
  const [selectedTrack, setSelectedTrack] = useState<TrackPoint[]>([]);
  const [loadedTrack, setLoadedTrack] = useState<string | null>(null);
  const [loadedRoute, setLoadedRoute] = useState<{ callsign: string; route: FlightRoute | null } | null>(null);
  // A lookup is loading until its result matches the aircraft that is selected now.
  const selectedHex = selectedFlight?.icao24;
  const selectedCallsign = selectedFlight?.callsign.trim();
  const trackLoading = Boolean(selectedHex) && loadedTrack !== selectedHex;
  const routeLoading = Boolean(selectedCallsign) && loadedRoute?.callsign !== selectedCallsign;
  const selectedRoute = selectedCallsign && loadedRoute?.callsign === selectedCallsign ? loadedRoute.route : null;
  const [satellites, setSatellites] = useState<SatelliteData[]>([]);
  const [flightOn, setFlightOn] = useState(true);
  const [orbitOn, setOrbitOn] = useState(true);
  const [terrainStatus, setTerrainStatus] = useState<"loading" | "ready" | "missing-token" | "unavailable">("loading");
  const terrainReady = terrainStatus === "ready";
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
        requestRenderMode: true, maximumRenderTimeChange: Number.POSITIVE_INFINITY,
        baseLayer: Cesium.ImageryLayer.fromProviderAsync(Promise.resolve(new Cesium.UrlTemplateImageryProvider({
          url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
          credit: "© OpenStreetMap contributors", maximumLevel: 19,
        }))),
      });
      if (cancelled) { viewer.destroy(); return; }
      viewerRef.current = viewer;
      viewer.scene.requestRenderMode = true;
      viewer.scene.maximumRenderTimeChange = Number.POSITIVE_INFINITY;
      viewer.screenSpaceEventHandler.setInputAction((event: { position: import("cesium").Cartesian2 }) => {
        const picked = viewer.scene.pick(event.position) as { id?: { id?: unknown } } | undefined;
        const id = picked?.id?.id;
        const selected = typeof id === "string" && id.startsWith("flight:") ? flightIndexRef.current.get(id.slice(7)) ?? null : null;
        selectedFlightRef.current = selected;
        flightTracksRef.current.clear();
        const initialTrack = selected ? [{ longitude: selected.longitude, latitude: selected.latitude, altitude: Math.max(0, selected.altitude) }] : [];
        if (selected) flightTracksRef.current.set(selected.icao24, initialTrack.map(point => [point.longitude, point.latitude, point.altitude]));
        setSelectedTrack(initialTrack);
        setSelectedFlight(selected);
      }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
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
            setTerrainStatus("missing-token");
            return;
          }
          Cesium.Ion.defaultAccessToken = ionToken;
          const terrain = Cesium.Terrain.fromWorldTerrain();
          terrain.errorEvent.addEventListener(() => {
            if (!cancelled) {
              setTerrainStatus("unavailable");
              setError("World Terrain could not load. Check that this token can access the Cesium World Terrain asset.");
            }
          });
          viewer.scene.setTerrain(terrain);
          const buildings = await Cesium.createOsmBuildingsAsync();
          if (!cancelled) {
            viewer.scene.primitives.add(buildings);
            setTerrainStatus("ready");
            setStatus("WORLD TERRAIN ACTIVE");
            viewer.scene.requestRender();
          }
        } catch {
          if (!cancelled) {
            setTerrainStatus("unavailable");
            setError("Terrain or buildings could not load. Check the Cesium token and its asset permissions.");
          }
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
          const nextFlights = (flightResult.value.flights ?? []) as Flight[];
          flightIndexRef.current = new Map(nextFlights.map((flight) => [flight.icao24, flight]));
          const currentSelectedId = selectedFlightRef.current?.icao24;
          const activeIds = new Set(currentSelectedId ? [currentSelectedId] : []);
          for (const id of flightTracksRef.current.keys()) if (!activeIds.has(id)) flightTracksRef.current.delete(id);
          for (const flight of nextFlights) if (flight.icao24 === currentSelectedId) {
            const track = flightTracksRef.current.get(flight.icao24) ?? [];
            const previous = track[track.length - 1];
            if (!previous || Math.abs(previous[0] - flight.longitude) > .002 || Math.abs(previous[1] - flight.latitude) > .002) {
              track.push([flight.longitude, flight.latitude, Math.max(0, flight.altitude)]);
              if (track.length > 800) track.shift();
              flightTracksRef.current.set(flight.icao24, track);
              setSelectedTrack(track.map(([longitude, latitude, altitude]) => ({ longitude, latitude, altitude })));
            }
          }
          setFlights(nextFlights);
          const updatedSelected = currentSelectedId ? flightIndexRef.current.get(currentSelectedId) ?? null : null;
          selectedFlightRef.current = updatedSelected;
          setSelectedFlight(updatedSelected);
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
      setTerrainStatus("unavailable");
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
    const hex = selectedHex;
    if (!hex) return;
    const controller = new AbortController();
    void fetch(`/api/earth/track?hex=${encodeURIComponent(hex)}`, { signal: controller.signal, cache: "no-store" })
      .then((response) => response.ok ? response.json() as Promise<{ points?: TrackPoint[] }> : Promise.resolve({ points: [] }))
      .then(({ points }) => {
        if (controller.signal.aborted) return;
        const current = selectedFlightRef.current;
        if (!current || current.icao24 !== hex) return;
        const track = (points ?? []).filter((point) => Number.isFinite(point.longitude) && Number.isFinite(point.latitude)).map((point) => [point.longitude, point.latitude, Math.max(0, point.altitude)] as [number, number, number]);
        const radians = (degrees: number) => degrees * Math.PI / 180;
        const distanceFromCurrent = (point: [number, number, number]) => {
          const latitudeDelta = radians(point[1] - current.latitude);
          const longitudeDelta = radians(point[0] - current.longitude);
          const a = Math.sin(latitudeDelta / 2) ** 2 + Math.cos(radians(current.latitude)) * Math.cos(radians(point[1])) * Math.sin(longitudeDelta / 2) ** 2;
          return 12742000 * Math.asin(Math.sqrt(Math.min(1, a)));
        };
        let closestIndex = -1;
        let closestDistance = Number.POSITIVE_INFINITY;
        track.forEach((point, index) => {
          const distance = distanceFromCurrent(point);
          if (distance < closestDistance) { closestDistance = distance; closestIndex = index; }
        });
        // Trace files can briefly lead the global snapshot. Drop those later points so the
        // observed line cannot run past the live aircraft marker and then double back.
        if (closestIndex >= 0 && closestDistance <= 120000) track.splice(closestIndex + 1);
        else track.length = 0;
        const last = track[track.length - 1];
        if (!last || distanceFromCurrent(last) > 250) {
          track.push([current.longitude, current.latitude, Math.max(0, current.altitude)]);
        }
        const limitedTrack = track.slice(-800);
        flightTracksRef.current.set(hex, limitedTrack);
        setSelectedTrack(limitedTrack.map(([longitude, latitude, altitude]) => ({ longitude, latitude, altitude })));
      })
      .catch(() => { /* Live position sampling remains available if trace history is offline. */ })
      .finally(() => { if (!controller.signal.aborted) setLoadedTrack(hex); });
    return () => { controller.abort(); setLoadedTrack(null); };
  }, [selectedHex]);

  useEffect(() => {
    const callsign = selectedCallsign;
    if (!callsign) return;
    const controller = new AbortController();
    void fetch(`/api/earth/route?callsign=${encodeURIComponent(callsign)}`, { signal: controller.signal, cache: "force-cache" })
      .then((response) => response.ok ? response.json() as Promise<{ route: FlightRoute | null }> : Promise.resolve({ route: null }))
      .then((result) => { if (!controller.signal.aborted) setLoadedRoute({ callsign, route: result.route }); })
      .catch(() => { if (!controller.signal.aborted) setLoadedRoute({ callsign, route: null }); });
    return () => controller.abort();
  }, [selectedCallsign]);

  useEffect(() => {
    let cancelled = false;
    async function plot() {
      const viewer = viewerRef.current;
      if (!viewer) return;
      const Cesium = await import("cesium");
      if (cancelled) return;
      const group = viewer.entities;
      for (const entity of [...group.values]) {
        if (typeof entity.id === "string" && (entity.id.startsWith("flight:") || entity.id.startsWith("actual-track:") || entity.id.startsWith("route:") || entity.id === "flight-planned-route" || entity.id === "flight-planned-route-outline" || entity.id === "estimated-origin-connector")) group.remove(entity);
      }
      if (flightOn) for (const flight of flights) {
        const track = flight.icao24 === selectedFlight?.icao24 ? selectedTrack : [];
        if (track.length > 1) group.add({ id: `actual-track:${flight.icao24}`, polyline: { positions: Cesium.Cartesian3.fromDegreesArrayHeights(track.flatMap(point => [point.longitude, point.latitude, point.altitude])), width: 3, material: Cesium.Color.fromCssColorString("#f5c776").withAlpha(.95), arcType: Cesium.ArcType.GEODESIC } });
        const iconSize = ({ A1: 14, A2: 16, A3: 18, A4: 20, A5: 23, A6: 18, A7: 17 } as Record<string, number>)[flight.category] ?? 17;
        group.add({ id: `flight:${flight.icao24}`, position: Cesium.Cartesian3.fromDegrees(flight.longitude, flight.latitude, Math.max(0, flight.altitude)), billboard: { image: planeIcon(flight.category), width: iconSize, height: iconSize, rotation: -Cesium.Math.toRadians(flight.heading), alignedAxis: Cesium.Cartesian3.ZERO, verticalOrigin: Cesium.VerticalOrigin.CENTER },
          label: flight.callsign ? { text: flight.callsign, font: "11px monospace", fillColor: Cesium.Color.WHITE, outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(7, -6), distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 3500000) } : undefined,
          description: `${flight.callsign || flight.icao24}<br/>${flight.aircraftType || "Aircraft type unknown"} · ${flight.registration || flight.icao24}<br/>${Math.round(flight.altitude).toLocaleString()} m · ${Math.round(flight.velocity * 3.6)} km/h` });
      }
      const origin = selectedRoute?.origin;
      const destination = selectedRoute?.destination;
      if (selectedFlight && origin && selectedTrack.length > 1 && typeof origin.latitude === "number" && typeof origin.longitude === "number") {
        const firstObserved = selectedTrack[0];
        const geodesic = new Cesium.EllipsoidGeodesic(Cesium.Cartographic.fromDegrees(origin.longitude, origin.latitude), Cesium.Cartographic.fromDegrees(firstObserved.longitude, firstObserved.latitude));
        if (geodesic.surfaceDistance > 1000) {
          const connector: import("cesium").Cartesian3[] = [];
          for (let step = 0; step <= 32; step++) {
            const point = geodesic.interpolateUsingFraction(step / 32);
            connector.push(Cesium.Cartesian3.fromRadians(point.longitude, point.latitude, 18000));
          }
          group.add({ id: "estimated-origin-connector", polyline: { positions: connector, width: 3, material: Cesium.Color.fromCssColorString("#f5c776").withAlpha(.95), arcType: Cesium.ArcType.GEODESIC } });
        }
      }
      if (selectedFlight && origin && destination && typeof origin.latitude === "number" && typeof origin.longitude === "number" && typeof destination.latitude === "number" && typeof destination.longitude === "number") {
        const routeAirports = selectedRoute.airports.length ? selectedRoute.airports : [origin, destination];
        const routeIndex = routeAirports.reduce((closestIndex, airport, index) => {
          if (typeof airport.latitude !== "number" || typeof airport.longitude !== "number") return closestIndex;
          const current = Cesium.Cartesian3.fromDegrees(selectedFlight.longitude, selectedFlight.latitude);
          const candidate = Cesium.Cartesian3.fromDegrees(airport.longitude, airport.latitude);
          const closest = routeAirports[closestIndex];
          if (typeof closest?.latitude !== "number" || typeof closest.longitude !== "number") return index;
          return Cesium.Cartesian3.distance(current, candidate) < Cesium.Cartesian3.distance(current, Cesium.Cartesian3.fromDegrees(closest.longitude, closest.latitude)) ? index : closestIndex;
        }, 0);
        const upcomingAirports = routeAirports.slice(Math.min(routeIndex + 1, routeAirports.length - 1));
        const routePoints: Array<{ latitude: number; longitude: number }> = [
          { latitude: selectedFlight.latitude, longitude: selectedFlight.longitude },
          ...upcomingAirports.flatMap((airport) => typeof airport.latitude === "number" && typeof airport.longitude === "number" ? [{ latitude: airport.latitude, longitude: airport.longitude }] : []),
        ];
        const positions: import("cesium").Cartesian3[] = [];
        positions.push(Cesium.Cartesian3.fromDegrees(selectedFlight.longitude, selectedFlight.latitude, Math.max(0, selectedFlight.altitude)));
        for (let leg = 0; leg < routePoints.length - 1; leg++) {
          const start = routePoints[leg];
          const end = routePoints[leg + 1];
          const geodesic = new Cesium.EllipsoidGeodesic(Cesium.Cartographic.fromDegrees(start.longitude, start.latitude), Cesium.Cartographic.fromDegrees(end.longitude, end.latitude));
          for (let step = 1; step <= 24; step++) {
            const fraction = step / 24;
            const point = geodesic.interpolateUsingFraction(fraction);
            const height = leg === 0 ? Math.max(0, selectedFlight.altitude) + (18000 - Math.max(0, selectedFlight.altitude)) * fraction : 18000;
            positions.push(Cesium.Cartesian3.fromRadians(point.longitude, point.latitude, height));
          }
        }
        if (positions.length > 1) {
          group.add({ id: "flight-planned-route-outline", polyline: { positions, width: 8, material: new Cesium.PolylineDashMaterialProperty({ color: Cesium.Color.BLACK.withAlpha(.95), dashLength: 8 }) } });
          group.add({ id: "flight-planned-route", polyline: { positions, width: 4, material: new Cesium.PolylineDashMaterialProperty({ color: Cesium.Color.fromCssColorString("#73e1c2").withAlpha(.98), dashLength: 8 }) } });
        }
        for (const [index, airport] of upcomingAirports.entries()) {
          if (typeof airport.latitude !== "number" || typeof airport.longitude !== "number") continue;
          const code = airport.iata_code || airport.icao_code || String(index + 1);
          const id = index === upcomingAirports.length - 1 ? "destination" : `stop-${index}`;
          group.add({ id: `route:${id}`, position: Cesium.Cartesian3.fromDegrees(airport.longitude!, airport.latitude!, 18000), point: { pixelSize: 7, color: Cesium.Color.fromCssColorString("#73e1c2"), outlineColor: Cesium.Color.fromCssColorString("#191919"), outlineWidth: 2 }, label: { text: code, font: "10px monospace", fillColor: Cesium.Color.fromCssColorString("#a5f4df"), outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(8, -5), distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 18000000) } });
        }
      }
      viewer.scene.requestRender();
    }
    void plot();
    return () => { cancelled = true; };
  }, [flights, flightOn, selectedFlight, selectedRoute, selectedTrack]);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    async function plotSatellites() {
      const viewer = viewerRef.current;
      if (!viewer) return;
      const Cesium = await import("cesium");
      if (cancelled) return;
      for (const entity of [...viewer.entities.values]) if (typeof entity.id === "string" && entity.id.startsWith("satellite:")) viewer.entities.remove(entity);
      if (orbitOn && satellites.length) {
        const satellite = await import("satellite.js");
        const now = new Date();
        for (const item of satellites) {
          try {
            const satrec = satellite.twoline2satrec(item.tle1, item.tle2);
            const position = satellite.propagate(satrec, now)?.position;
            if (!position || typeof position === "boolean") continue;
            const geo = satellite.eciToGeodetic(position, satellite.gstime(now));
            viewer.entities.add({ id: `satellite:${item.name}`, position: Cesium.Cartesian3.fromRadians(geo.longitude, geo.latitude, geo.height * 1000), billboard: { image: satelliteIcon, width: 18, height: 18, verticalOrigin: Cesium.VerticalOrigin.CENTER }, label: { text: item.name, font: "11px monospace", fillColor: Cesium.Color.fromCssColorString("#ffe2a6"), outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(8, -7), distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 15000000) } });
          } catch { /* Skip malformed orbital elements. */ }
        }
      }
      viewer.scene.requestRender();
    }
    void plotSatellites();
    if (orbitOn && satellites.length) timer = setInterval(() => { void plotSatellites(); }, 30000);
    return () => { cancelled = true; if (timer) clearInterval(timer); };
  }, [orbitOn, satellites]);

  function zoom(multiplier: number) {
    const camera = viewerRef.current?.camera;
    if (camera) camera.zoomIn(camera.positionCartographic.height * (1 - multiplier));
  }
  function home() { void import("cesium").then(C => viewerRef.current?.camera.flyTo({ destination: C.Cartesian3.fromDegrees(108, 12, 14500000), duration: 1.4 })); }

  return <main className={`earth-page${selectedFlight ? " has-flight-detail" : ""}`}>
    <div ref={container} className="earth-globe" aria-label="Interactive three-dimensional globe" />
    <header className="earth-topbar">
      <Link href="/" className="earth-back"><ArrowLeft size={15} /> PORTFOLIO</Link>
      <div className="earth-brand"><span className="earth-brand-icon"><Orbit size={17} /></span><span>EARTH<span className="earth-brand-light"> / LIVE</span></span></div>
      <div className="earth-live"><i /> LIVE DATA <span>·</span> {status}</div>
    </header>
    <aside className="earth-title"><div className="earth-kicker"><span /> PLANETARY OBSERVATORY</div><h1>The world,<br/><em>in motion.</em></h1><p>From mountain ranges to flight paths<br/>and the orbital layer above.</p></aside>
    <section className="earth-controls" aria-label="Globe layers">
      <div className="earth-panel-head"><span>LAYERS</span><Crosshair size={14} /></div>
      <button className={terrainReady ? "earth-layer is-on" : "earth-layer"} onClick={() => setError(terrainReady ? "Terrain is enabled." : "Set CESIUM_ION_TOKEN to load high-resolution terrain and 3D buildings.")}><span className="earth-layer-icon"><LocateFixed size={16}/></span><span><b>Terrain + buildings</b><small>{terrainReady ? "CESIUM WORLD TERRAIN" : terrainStatus === "loading" ? "LOADING TERRAIN" : terrainStatus === "missing-token" ? "TOKEN NEEDED" : "TERRAIN UNAVAILABLE"}</small></span><i className="earth-switch" /></button>
      <button className={flightOn ? "earth-layer is-on" : "earth-layer"} onClick={() => setFlightOn(!flightOn)}><span className="earth-layer-icon"><Plane size={16}/></span><span><b>Aircraft</b><small>{flights.length ? `${flights.length.toLocaleString()} TRACKED` : "OPEN SKY NETWORK"}</small></span><i className="earth-switch" /></button>
      <button className={orbitOn ? "earth-layer is-on" : "earth-layer"} onClick={() => setOrbitOn(!orbitOn)}><span className="earth-layer-icon"><Satellite size={16}/></span><span><b>Satellites</b><small>{satellites.length ? `${satellites.length} IN ORBIT` : "CELESTRAK · STATIONS"}</small></span><i className="earth-switch" /></button>
      <div className="earth-panel-foot"><Radio size={13} /> WORLDWIDE · {flightRefreshSeconds >= 60 ? `${Math.round(flightRefreshSeconds / 60)} MIN` : `${flightRefreshSeconds} SEC`}</div>
    </section>
    {terrainStatus !== "ready" && <div className={`earth-terrain-banner is-${terrainStatus}`} role="status" aria-live="polite">
      {terrainStatus === "loading" && <span className="earth-terrain-spinner" aria-hidden="true" />}
      <div><strong>{terrainStatus === "loading" ? "Preparing the globe" : terrainStatus === "missing-token" ? "Terrain is not configured" : "Terrain could not load"}</strong>
        <small>{terrainStatus === "loading" ? "Loading high-resolution terrain and 3D buildings…" : terrainStatus === "missing-token" ? "Add CESIUM_ION_TOKEN in Vercel to enable terrain and 3D buildings." : "The base globe is available. Check the Cesium token and reload."}</small>
      </div>
    </div>}
    {selectedFlight && <aside className="earth-flight-card" aria-label="Selected aircraft details">
      <button className="earth-flight-close" aria-label="Close aircraft details" onClick={() => { selectedFlightRef.current = null; flightTracksRef.current.clear(); setSelectedTrack([]); setSelectedFlight(null); }}>×</button>
      <span className="earth-flight-kicker">LIVE AIRCRAFT</span>
      <h2>{selectedFlight.callsign || selectedFlight.icao24}</h2>
      <p className="earth-flight-airline">{selectedRoute?.airline || (routeLoading ? "Looking up airline and route…" : "Airline unavailable")}</p>
      <dl>
        <div><dt>TYPE</dt><dd>{selectedFlight.aircraftType || "Unknown"}</dd></div>
        <div><dt>REGISTRATION</dt><dd>{selectedFlight.registration || "Unavailable"}</dd></div>
        <div><dt>SIZE CLASS</dt><dd>{aircraftSize(selectedFlight.category)}</dd></div>
        <div><dt>ALTITUDE</dt><dd>{Math.round(selectedFlight.altitude).toLocaleString()} m</dd></div>
        <div><dt>GROUND SPEED</dt><dd>{Math.round(selectedFlight.velocity * 3.6)} km/h</dd></div>
        <div><dt>HEADING</dt><dd>{Math.round(selectedFlight.heading)}°</dd></div>
      </dl>
      {selectedRoute?.origin && selectedRoute.destination && <div className="earth-flight-route-labels"><div><small>FROM</small><span title={airportLabel(selectedRoute.origin)}>{airportLabel(selectedRoute.origin)}</span></div><i /><div><small>TO</small><span title={airportLabel(selectedRoute.destination)}>{airportLabel(selectedRoute.destination)}</span></div></div>}
      <div className="earth-track-legend"><span><i className="earth-track-solid" /> GOLD · OBSERVED + ORIGIN CONNECTOR</span><span><i className="earth-track-dashed" /> TEAL · CALLSIGN ROUTE ESTIMATE</span></div>
      <p>{trackLoading ? "Loading observed flight history… " : selectedTrack.length > 1 ? `${selectedTrack.length.toLocaleString()} observed positions · ` : "Waiting for observed positions · "}Gold follows recorded ADS-B positions; if the trace starts after departure, a same-style estimated connector links the reported origin to the first observed point. The teal line is the callsign route estimate.</p>
    </aside>}
    <div className="earth-zoom"><button aria-label="Zoom in" onClick={() => zoom(0.25)}><ZoomIn size={17}/></button><button aria-label="Zoom out" onClick={() => zoom(-0.25)}><ZoomOut size={17}/></button><span/><button aria-label="Reset view" onClick={home}><LocateFixed size={16}/></button></div>
    <footer className="earth-footer"><span>WGS 84 · 3D GLOBE</span><span>DRAG TO ROTATE <i/> SCROLL TO ZOOM</span><span>DATA: ADSB.LOL · VRS · ADSBDB · CELESTRAK</span></footer>
    {error && <button className="earth-toast" onClick={() => setError("")}>{error} <span>×</span></button>}
    <div className="earth-vignette" aria-hidden="true" />
  </main>;
}

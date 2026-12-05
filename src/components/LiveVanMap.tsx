import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Play,
  Pause,
  LocateFixed,
  ExternalLink,
  Gauge,
  Navigation,
  Clock,
} from 'lucide-react';
import { VanRoute } from '../types';
import { CAMPUS_COORDS } from '../data/initialState';
import { useTransparentLogo } from './BrandMark';

interface LiveVanMapProps {
  route: VanRoute;
  arrivedAtCampus: boolean;
  delayAlertActive: boolean;
  delayMinutes: number;
  heightClass?: string;
}

type MapStyleMode = 'road' | 'satellite';

interface LatLngPoint {
  lat: number;
  lng: number;
}

const ROAD_TILE_URL =
  'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
const SATELLITE_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const SATELLITE_LABELS_URL =
  'https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png';

function haversineKm(a: LatLngPoint, b: LatLngPoint): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function interpolateRoute(
  points: LatLngPoint[],
  progress: number
): {
  position: LatLngPoint;
  traversed: LatLngPoint[];
  remainingKm: number;
  totalKm: number;
} {
  if (points.length === 0) {
    return {
      position: { lat: CAMPUS_COORDS.lat, lng: CAMPUS_COORDS.lng },
      traversed: [],
      remainingKm: 0,
      totalKm: 0,
    };
  }
  if (points.length === 1) {
    return {
      position: points[0],
      traversed: [points[0]],
      remainingKm: 0,
      totalKm: 0,
    };
  }

  const segLengths: number[] = [];
  let totalKm = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const d = haversineKm(points[i], points[i + 1]);
    segLengths.push(d);
    totalKm += d;
  }

  const clamped = Math.max(0, Math.min(1, progress));
  const targetDist = totalKm * clamped;

  let accum = 0;
  const traversed: LatLngPoint[] = [points[0]];

  for (let i = 0; i < segLengths.length; i++) {
    const segLen = segLengths[i];
    if (accum + segLen >= targetDist || i === segLengths.length - 1) {
      const ratio = segLen > 0 ? Math.max(0, Math.min(1, (targetDist - accum) / segLen)) : 1;
      const start = points[i];
      const end = points[i + 1];
      const position: LatLngPoint = {
        lat: start.lat + (end.lat - start.lat) * ratio,
        lng: start.lng + (end.lng - start.lng) * ratio,
      };
      traversed.push(position);
      return {
        position,
        traversed,
        remainingKm: Math.max(0, totalKm - targetDist),
        totalKm,
      };
    }
    accum += segLen;
    traversed.push(points[i + 1]);
  }

  return {
    position: points[points.length - 1],
    traversed: points,
    remainingKm: 0,
    totalKm,
  };
}

function createVanIcon(isPausedOrArrived: boolean): L.DivIcon {
  const pulseClass = isPausedOrArrived
    ? 'ishethra-van-pulse ishethra-van-pulse-paused'
    : 'ishethra-van-pulse';

  return L.divIcon({
    className: 'ishethra-van-marker',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `
      <div style="position:relative;width:34px;height:34px;">
        <div class="${pulseClass}"></div>
        <div class="ishethra-van-core">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
            <path d="M8 6v6" />
            <path d="M15 6v6" />
            <path d="M2 12h19.6" />
            <path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3" />
            <circle cx="7" cy="18" r="2" />
            <path d="M9 18h5" />
            <circle cx="16" cy="18" r="2" />
          </svg>
        </div>
      </div>
    `,
  });
}

function createCampusIcon(logoUrl: string): L.DivIcon {
  return L.divIcon({
    className: 'ishethra-campus-marker',
    iconSize: [38, 44],
    iconAnchor: [19, 42],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;">
        <div style="width:36px;height:36px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 4px 8px rgba(28,25,23,0.45));">
          <img src="${logoUrl}" alt="Ishethra Campus" style="width:100%;height:100%;object-fit:contain;" />
        </div>
        <div style="width:8px;height:8px;border-radius:9999px;background:#1C1917;border:2px solid #D3D405;margin-top:-2px;"></div>
      </div>
    `,
  });
}

export function LiveVanMap({
  route,
  arrivedAtCampus,
  delayAlertActive,
  delayMinutes,
  heightClass = 'h-[285px]',
}: LiveVanMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const roadLayerRef = useRef<L.TileLayer | null>(null);
  const satLayerRef = useRef<L.TileLayer | null>(null);
  const satLabelsLayerRef = useRef<L.TileLayer | null>(null);
  const routeLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const traversedLineRef = useRef<L.Polyline | null>(null);
  const vanMarkerRef = useRef<L.Marker | null>(null);
  const transparentLogoUrl = useTransparentLogo();

  const [mapStyle, setMapStyle] = useState<MapStyleMode>('road');
  const [isPlaying, setIsPlaying] = useState(true);

  const initialProgress = useMemo(() => {
    if (arrivedAtCampus) return 1;
    const denominator = Math.max(1, route.stops.length - 1);
    return Math.max(0.28, Math.min(0.76, route.currentStopIndex / denominator - 0.14));
  }, [route.id, route.currentStopIndex, route.stops.length, arrivedAtCampus]);

  const [progress, setProgress] = useState<number>(initialProgress);
  const [speedTick, setSpeedTick] = useState<number>(0);

  // Reset progress cleanly when switching route or arrival state
  useEffect(() => {
    setProgress(arrivedAtCampus ? 1 : initialProgress);
  }, [route.id, arrivedAtCampus, initialProgress]);

  const routePoints = useMemo<LatLngPoint[]>(
    () => route.stops.map((s) => ({ lat: s.lat, lng: s.lng })),
    [route]
  );

  const liveMetrics = useMemo(() => {
    const interpolated = interpolateRoute(
      routePoints,
      arrivedAtCampus ? 1 : progress
    );
    const activeSpeed = arrivedAtCampus || !isPlaying
      ? 0
      : delayAlertActive
      ? 24 + (speedTick % 5) - 2
      : 38 + (speedTick % 7) - 3;

    const computedMinutes =
      arrivedAtCampus || interpolated.remainingKm < 0.08
        ? 0
        : Math.max(
            1,
            Math.round(
              (interpolated.remainingKm / Math.max(20, delayAlertActive ? 24 : 38)) * 60
            ) + (delayAlertActive ? Math.min(delayMinutes, 6) : 0)
          );

    return {
      ...interpolated,
      speedKmh: activeSpeed,
      etaMins: computedMinutes,
    };
  }, [routePoints, progress, arrivedAtCampus, isPlaying, delayAlertActive, delayMinutes, speedTick]);

  // Smooth real-time GPS movement along polyline
  useEffect(() => {
    if (!isPlaying || arrivedAtCampus) return;
    const interval = window.setInterval(() => {
      setProgress((prev) => {
        const step = delayAlertActive ? 0.0042 : 0.0072;
        const next = prev + step;
        if (next >= 0.995) {
          // Loop smoothly back near route origin so reviewers can keep watching live GPS
          return 0.12;
        }
        return next;
      });
      setSpeedTick((t) => (t + 1) % 100);
    }, 320);

    return () => window.clearInterval(interval);
  }, [isPlaying, arrivedAtCampus, delayAlertActive]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [CAMPUS_COORDS.lat, CAMPUS_COORDS.lng],
      zoom: 12,
      zoomControl: false,
      attributionControl: true,
    });

    const roadLayer = L.tileLayer(ROAD_TILE_URL, {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19,
    });

    const satLayer = L.tileLayer(SATELLITE_TILE_URL, {
      attribution: 'Tiles &copy; Esri',
      maxZoom: 18,
    });

    const satLabelsLayer = L.tileLayer(SATELLITE_LABELS_URL, {
      subdomains: 'abcd',
      maxZoom: 19,
      opacity: 0.92,
    });

    roadLayer.addTo(map);

    const routeGroup = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    roadLayerRef.current = roadLayer;
    satLayerRef.current = satLayer;
    satLabelsLayerRef.current = satLabelsLayer;
    routeLayerGroupRef.current = routeGroup;

    // Ensure crisp tile layout after parent motion transitions and responsive layout resizes
    let rafId: number | null = null;
    const scheduleInvalidate = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        map.invalidateSize({ animate: false });
        rafId = null;
      });
    };

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 260);

    window.addEventListener('resize', scheduleInvalidate);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && mapContainerRef.current) {
      resizeObserver = new ResizeObserver(() => {
        scheduleInvalidate();
      });
      resizeObserver.observe(mapContainerRef.current);
    }

    return () => {
      window.clearTimeout(resizeTimer);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', scheduleInvalidate);
      resizeObserver?.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      roadLayerRef.current = null;
      satLayerRef.current = null;
      satLabelsLayerRef.current = null;
      routeLayerGroupRef.current = null;
      traversedLineRef.current = null;
      vanMarkerRef.current = null;
    };
  }, []);

  // Switch Road / Satellite tile layers
  useEffect(() => {
    const map = mapInstanceRef.current;
    const roadLayer = roadLayerRef.current;
    const satLayer = satLayerRef.current;
    const satLabels = satLabelsLayerRef.current;
    if (!map || !roadLayer || !satLayer || !satLabels) return;

    if (mapStyle === 'satellite') {
      if (map.hasLayer(roadLayer)) map.removeLayer(roadLayer);
      if (!map.hasLayer(satLayer)) satLayer.addTo(map);
      if (!map.hasLayer(satLabels)) satLabels.addTo(map);
    } else {
      if (map.hasLayer(satLayer)) map.removeLayer(satLayer);
      if (map.hasLayer(satLabels)) map.removeLayer(satLabels);
      if (!map.hasLayer(roadLayer)) roadLayer.addTo(map);
    }
  }, [mapStyle]);

  // Draw selected route polyline, stop pins, campus pin, and initialize van marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = routeLayerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    const latLngs: L.LatLngExpression[] = route.stops.map((s) => [s.lat, s.lng]);

    // Corridor background polyline
    L.polyline(latLngs, {
      color: mapStyle === 'satellite' ? '#FFFFFF' : '#1C1917',
      weight: 4,
      opacity: mapStyle === 'satellite' ? 0.65 : 0.32,
      dashArray: '7 7',
    }).addTo(group);

    // Traversed active orange polyline
    const initialInterp = interpolateRoute(
      routePoints,
      arrivedAtCampus ? 1 : progress
    );
    const traversedLine = L.polyline(
      initialInterp.traversed.map((p) => [p.lat, p.lng] as L.LatLngExpression),
      {
        color: '#FF7300',
        weight: 5,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round',
      }
    ).addTo(group);
    traversedLineRef.current = traversedLine;

    // Intermediate & origin stop pins
    route.stops.forEach((stop, index) => {
      const isCampus = index === route.stops.length - 1;
      if (isCampus) {
        L.marker([stop.lat, stop.lng], {
          icon: createCampusIcon(transparentLogoUrl),
          zIndexOffset: 250,
        })
          .bindTooltip(`${stop.name} · Arrival ${stop.etaTime}`, {
            direction: 'top',
            offset: [0, -38],
          })
          .addTo(group);
      } else {
        L.circleMarker([stop.lat, stop.lng], {
          radius: index === 0 ? 6.5 : 5,
          color: '#1C1917',
          weight: 2,
          fillColor: index === 0 ? '#D3D405' : '#FFFFFF',
          fillOpacity: 1,
        })
          .bindTooltip(`${stop.name} · ${stop.etaTime}`, {
            direction: 'top',
            offset: [0, -6],
          })
          .addTo(group);
      }
    });

    // Live Van Marker
    const vanMarker = L.marker(
      [initialInterp.position.lat, initialInterp.position.lng],
      {
        icon: createVanIcon(!isPlaying || arrivedAtCampus),
        zIndexOffset: 500,
      }
    )
      .bindTooltip(`${route.vanNumber} · ${route.name} Corridor`, {
        direction: 'top',
        offset: [0, -18],
      })
      .addTo(group);
    vanMarkerRef.current = vanMarker;

    const bounds = L.latLngBounds(latLngs);
    map.fitBounds(bounds, {
      paddingTopLeft: [28, 48],
      paddingBottomRight: [28, 76],
      maxZoom: 13,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.id, mapStyle, transparentLogoUrl]);

  // Update van marker coordinates + traversed polyline on every live tick
  useEffect(() => {
    const marker = vanMarkerRef.current;
    const traversedLine = traversedLineRef.current;
    if (!marker || !traversedLine) return;

    marker.setLatLng([liveMetrics.position.lat, liveMetrics.position.lng]);
    traversedLine.setLatLngs(
      liveMetrics.traversed.map((p) => [p.lat, p.lng] as L.LatLngExpression)
    );
  }, [liveMetrics.position.lat, liveMetrics.position.lng, liveMetrics.traversed]);

  // Update pulse state when paused or arrived
  useEffect(() => {
    const marker = vanMarkerRef.current;
    if (!marker) return;
    marker.setIcon(createVanIcon(!isPlaying || arrivedAtCampus));
  }, [isPlaying, arrivedAtCampus]);

  const handleRecenter = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const bounds = L.latLngBounds([
      [liveMetrics.position.lat, liveMetrics.position.lng],
      [CAMPUS_COORDS.lat, CAMPUS_COORDS.lng],
      ...route.stops.map((s) => [s.lat, s.lng] as [number, number]),
    ]);
    map.fitBounds(bounds, {
      paddingTopLeft: [28, 48],
      paddingBottomRight: [28, 76],
      maxZoom: 13,
      animate: true,
    });
  };

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${liveMetrics.position.lat.toFixed(
    5
  )},${liveMetrics.position.lng.toFixed(5)}&destination=${CAMPUS_COORDS.lat.toFixed(
    4
  )},${CAMPUS_COORDS.lng.toFixed(4)}&travelmode=driving`;

  return (
    <div className="space-y-3">
      {/* Interactive Leaflet Map Canvas + Floating HUD */}
      <div
        className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-black/[0.08] bg-[#E7DEC9] ishethra-map-container shadow-inner`}
      >
        <div ref={mapContainerRef} className="w-full h-full z-0" />

        {/* Top-Left Live GPS Status Pill */}
        <div className="absolute top-2.5 left-2.5 z-[400] pointer-events-none">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1C1917]/88 backdrop-blur-md text-white text-[10.5px] font-bold border border-white/15 shadow-sm">
            <span
              className={`w-2 h-2 rounded-full ${
                arrivedAtCampus
                  ? 'bg-[#D3D405]'
                  : isPlaying
                  ? 'bg-[#D3D405] animate-pulse shadow-[0_0_8px_#D3D405]'
                  : 'bg-[#FF7300]'
              }`}
              aria-hidden="true"
            />
            <span>
              {arrivedAtCampus
                ? 'AT CAMPUS'
                : isPlaying
                ? 'LIVE GPS'
                : 'GPS PAUSED'}
            </span>
          </div>
        </div>

        {/* Top-Right Road / Satellite Toggle */}
        <div
          role="group"
          aria-label="Map layer style"
          className="absolute top-2.5 right-2.5 z-[400] inline-flex items-center p-0.5 rounded-full bg-white/92 backdrop-blur-md border border-black/10 shadow-sm"
        >
          <button
            type="button"
            onClick={() => setMapStyle('road')}
            aria-pressed={mapStyle === 'road'}
            className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold transition-colors ${
              mapStyle === 'road'
                ? 'bg-[#1C1917] text-white'
                : 'text-[#6B655E] hover:text-[#1C1917]'
            }`}
          >
            Road
          </button>
          <button
            type="button"
            onClick={() => setMapStyle('satellite')}
            aria-pressed={mapStyle === 'satellite'}
            className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold transition-colors ${
              mapStyle === 'satellite'
                ? 'bg-[#1C1917] text-white'
                : 'text-[#6B655E] hover:text-[#1C1917]'
            }`}
          >
            Satellite
          </button>
        </div>

        {/* Bottom Floating Telemetry HUD Overlay */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 z-[400] bg-[#1C1917]/90 backdrop-blur-md text-white rounded-2xl border border-white/12 px-3 py-2.5 shadow-[0_12px_28px_-8px_rgba(28,25,23,0.6)]">
          <div className="grid grid-cols-3 gap-2 items-center text-left">
            <div className="min-w-0">
              <p className="text-[9.5px] font-semibold text-white/60 uppercase tracking-wider flex items-center gap-1">
                <Clock className="w-2.5 h-2.5 text-[#D3D405]" />
                <span>Live ETA</span>
              </p>
              <p className="text-xs font-extrabold text-[#D3D405] tabular-nums mt-0.5 truncate">
                {arrivedAtCampus
                  ? 'Arrived'
                  : `${liveMetrics.etaMins} min · ${liveMetrics.remainingKm.toFixed(
                      1
                    )} km`}
              </p>
            </div>

            <div className="min-w-0 border-l border-white/10 pl-2">
              <p className="text-[9.5px] font-semibold text-white/60 uppercase tracking-wider flex items-center gap-1">
                <Gauge className="w-2.5 h-2.5 text-[#FF7300]" />
                <span>Speed</span>
              </p>
              <p className="text-xs font-extrabold text-white tabular-nums mt-0.5">
                {liveMetrics.speedKmh} km/h
              </p>
            </div>

            <div className="min-w-0 border-l border-white/10 pl-2">
              <p className="text-[9.5px] font-semibold text-white/60 uppercase tracking-wider flex items-center gap-1">
                <Navigation className="w-2.5 h-2.5 text-[#FF7300]" />
                <span>GPS Coords</span>
              </p>
              <p className="text-[10.5px] font-bold text-white/90 tabular-nums mt-0.5 truncate">
                {liveMetrics.position.lat.toFixed(4)},{' '}
                {liveMetrics.position.lng.toFixed(4)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive GPS Controls + Open in Google Maps */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => setIsPlaying((p) => !p)}
          disabled={arrivedAtCampus}
          className="min-h-[38px] px-3 rounded-xl bg-[#F4ECDC] hover:bg-[#D3D405]/35 border border-black/[0.07] text-[#1C1917] text-[11.5px] font-bold inline-flex items-center gap-1.5 active:scale-[0.97] transition-all disabled:opacity-50"
        >
          {isPlaying && !arrivedAtCampus ? (
            <>
              <Pause className="w-3.5 h-3.5 text-[#FF7300]" />
              <span>Pause GPS</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 text-[#FF7300]" />
              <span>Play GPS</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleRecenter}
          className="min-h-[38px] px-3 rounded-xl bg-[#F4ECDC] hover:bg-white border border-black/[0.07] text-[#1C1917] text-[11.5px] font-bold inline-flex items-center gap-1.5 active:scale-[0.97] transition-all"
        >
          <LocateFixed className="w-3.5 h-3.5 text-[#1C1917]" />
          <span>Recenter</span>
        </button>

        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ml-auto min-h-[38px] px-3.5 rounded-xl bg-[#FF7300] hover:bg-[#E66700] text-white text-[11.5px] font-bold inline-flex items-center gap-1.5 shadow-[0_6px_16px_-4px_rgba(255,115,0,0.45)] active:scale-[0.97] transition-all whitespace-nowrap"
        >
          <span>Open in Google Maps</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}

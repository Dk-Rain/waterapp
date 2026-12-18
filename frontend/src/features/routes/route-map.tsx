import "mapbox-gl/dist/mapbox-gl.css";

import { useEffect, useState } from "react";
import type { AnalysedRoute } from "@/lib/route-analysis";

const accessToken = import.meta.env["VITE_MAPBOX_ACCESS_TOKEN"];

export function RouteMap({ route }: { route?: AnalysedRoute }) {
  const [Mapbox, setMapbox] = useState<null | typeof import("react-map-gl/mapbox")>(null);

  useEffect(() => {
    if (accessToken && route) void import("react-map-gl/mapbox").then(setMapbox);
  }, [route]);

  if (!route)
    return (
      <div className="grid h-full place-items-center bg-slate-100 p-6 text-center text-sm text-slate-500">
        Run a route analysis to load the live Mapbox route and weather corridor.
      </div>
    );
  if (!accessToken)
    return (
      <div className="grid h-full place-items-center bg-slate-100 p-6 text-center text-sm text-rose-700">
        Mapbox token is unavailable. Restart the development server after updating .env.
      </div>
    );
  if (!Mapbox)
    return (
      <div className="grid h-full place-items-center bg-slate-100 text-sm text-slate-500">
        Loading live map…
      </div>
    );

  const Map = Mapbox.default;
  const routeFeature = {
    type: "Feature" as const,
    properties: {},
    geometry: { type: "LineString" as const, coordinates: route.geometry },
  };
  const weatherFeature = {
    type: "FeatureCollection" as const,
    features: route.checkpoints.map((point) => ({
      type: "Feature" as const,
      properties: { risk: point.risk },
      geometry: { type: "Point" as const, coordinates: point.coordinate },
    })),
  };
  const start = route.geometry[0]!;
  const end = route.geometry.at(-1)!;

  return (
    <Map
      mapboxAccessToken={accessToken}
      initialViewState={{ longitude: start[0], latitude: start[1], zoom: 6 }}
      mapStyle="mapbox://styles/mapbox/light-v11"
      attributionControl={false}
      style={{ width: "100%", height: "100%" }}
    >
      <Mapbox.NavigationControl position="top-right" showCompass={false} />
      <Mapbox.Source id="weather-risk" type="geojson" data={weatherFeature}>
        <Mapbox.Layer
          id="weather-heat"
          type="heatmap"
          paint={{
            "heatmap-weight": ["get", "risk"],
            "heatmap-radius": 50,
            "heatmap-opacity": 0.6,
            "heatmap-color": [
              "interpolate",
              ["linear"],
              ["heatmap-density"],
              0,
              "rgba(16,185,129,0)",
              0.4,
              "#fbbf24",
              0.7,
              "#f97316",
              1,
              "#e11d48",
            ],
          }}
        />
        <Mapbox.Layer
          id="weather-points"
          type="circle"
          paint={{
            "circle-radius": 8,
            "circle-color": [
              "step",
              ["get", "risk"],
              "#10b981",
              0.35,
              "#f59e0b",
              0.5,
              "#f97316",
              0.7,
              "#e11d48",
              0.9,
              "#881337",
            ],
            "circle-stroke-width": 3,
            "circle-stroke-color": "#fff",
          }}
        />
      </Mapbox.Source>
      <Mapbox.Source id="route" type="geojson" data={routeFeature}>
        <Mapbox.Layer
          id="route-casing"
          type="line"
          paint={{ "line-color": "#fff", "line-width": 10 }}
        />
        <Mapbox.Layer
          id="route-line"
          type="line"
          paint={{ "line-color": "#0f766e", "line-width": 5 }}
        />
      </Mapbox.Source>
      <Mapbox.Marker longitude={start[0]} latitude={start[1]} color="#12335b" />
      <Mapbox.Marker longitude={end[0]} latitude={end[1]} color="#12335b" />
    </Map>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";

const AGE_BUCKETS = ["18-24", "25-34", "35-44", "45-54", "55-64", "65+"];
const BAY_CENTER = [37.7749, -122.4194];
const GEOJSON_PATH = "/geo/ca_places.geojson"; // full CA dataset

function getSessionId() {
  const key = "bay_poll_session_id";
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(key, id);
  }
  return id;
}

export default function BayAreaMap() {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const geoLayerRef = useRef(null);

  const [geoData, setGeoData] = useState(null);
  const [results, setResults] = useState({});
  const [selected, setSelected] = useState(null);
  const [city, setCity] = useState("");
  const [ageBucket, setAgeBucket] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Init the Leaflet map exactly once, into the div rendered below.
  useEffect(() => {
    if (mapRef.current || !containerRef.current) return;

    const map = L.map(containerRef.current, {
      center: BAY_CENTER,
      zoom: 9,
    });

    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      attribution: "&copy; OpenStreetMap &copy; CARTO",
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Fetch GeoJSON + current results once on mount.
  useEffect(() => {
    fetch(GEOJSON_PATH).then((r) => r.json()).then(setGeoData);
    refreshResults();
  }, []);

  function refreshResults() {
    fetch("/api/results").then((r) => r.json()).then(setResults);
  }

  function colorFor(regionId) {
    const r = results[regionId];
    if (!r || r.total === 0) return "#3a3f4b";
    const pct = r.pctYes;
    const g = Math.round(120 + pct * 100);
    const red = Math.round(120 + (1 - pct) * 100);
    return `rgb(${red}, ${g}, 90)`;
  }

  // (Re)draw the GeoJSON layer whenever data or vote results change.
  useEffect(() => {
    if (!mapRef.current || !geoData) return;

    if (geoLayerRef.current) {
      geoLayerRef.current.remove();
    }

    geoLayerRef.current = L.geoJSON(geoData, {
      style: (feature) => ({
        fillColor: colorFor(feature.properties.GEOID),
        fillOpacity: 0.65,
        color: "#0f1115",
        weight: 1,
      }),
      onEachFeature: (feature, layer) => {
        layer.on("click", () => {
          setSelected({ id: feature.properties.GEOID, name: feature.properties.NAME });
        });
      },
    }).addTo(mapRef.current);
  }, [geoData, results]);

  async function castVote(inBayArea) {
    if (!selected) return;
    setSubmitting(true);
    try {
      await fetch("/api/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          regionId: selected.id,
          regionName: selected.name,
          inBayArea,
          sessionId: getSessionId(),
          city: city || null,
          ageBucket: ageBucket || null,
        }),
      });
      refreshResults();
      setSelected(null);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="map-wrap">
      <div ref={containerRef} style={{ height: "100%", width: "100%" }} />

      <div className="panel">
        <h2>Is it the Bay Area?</h2>
        <p>Click a city on the map, then vote. One vote per city, per person.</p>

        {selected ? (
          <>
            <strong>{selected.name}</strong>
            {results[selected.id] && (
              <p style={{ marginTop: 4 }}>
                {results[selected.id].yes} yes · {results[selected.id].no} no
              </p>
            )}

            <label htmlFor="city">City you live in (optional)</label>
            <input id="city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. San Jose" />

            <label htmlFor="age">Age range (optional)</label>
            <select id="age" value={ageBucket} onChange={(e) => setAgeBucket(e.target.value)}>
              <option value="">Prefer not to say</option>
              {AGE_BUCKETS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>

            <div className="vote-buttons">
              <button className="vote-yes" disabled={submitting} onClick={() => castVote(true)}>
                Yes, Bay Area
              </button>
              <button className="vote-no" disabled={submitting} onClick={() => castVote(false)}>
                No
              </button>
            </div>
          </>
        ) : (
          <p>No city selected yet.</p>
        )}

        <div className="disclosure">
          We record a one-way hash of your IP address (not the IP itself) to prevent duplicate
          voting. Votes, hashed IPs, and any city/age you provide will be published as an open
          dataset in de-identified, bucketed form.
        </div>
      </div>
    </div>
  );
}
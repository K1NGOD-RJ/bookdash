import { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, GeoJSON } from 'react-leaflet';
import type { Layer, PathOptions } from 'leaflet';
import type { Feature } from 'geojson';
import type { Book } from '../lib/types';
import { computeCountryData, groupBooksByCountry } from '../lib/aggregations';
import { isoForCountry } from '../lib/countryMap';
import { stars } from '../lib/format';

// The geojson is a large FeatureCollection we only pass through to <GeoJSON/>.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type GeoJson = any;

export default function MapPanel({ books }: { books: Book[] }) {
  const [geo, setGeo] = useState<GeoJson | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const pinnedRef = useRef<string | null>(null);

  useEffect(() => {
    fetch('/countries.geojson').then((r) => r.json()).then(setGeo).catch(() => setGeo(null));
  }, []);

  const isoCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of computeCountryData(books)) if (c.iso) m.set(c.iso, c.count);
    return m;
  }, [books]);

  const booksByCountry = useMemo(() => groupBooksByCountry(books), [books]);

  // Which country name is active (for the side panel).
  const panelBooks = active ? (booksByCountry[active] ?? []) : [];

  function featureIso(f: Feature): string | undefined {
    const p = (f.properties ?? {}) as Record<string, unknown>;
    // countries.geojson exposes the ISO alpha-2 as "ISO3166-1-Alpha-2"
    return (p['ISO3166-1-Alpha-2'] ?? p.ISO_A2) as string | undefined;
  }

  function style(f?: Feature): PathOptions {
    const iso = f ? featureIso(f) : undefined;
    const has = iso ? isoCounts.has(iso) : false;
    return {
      fillColor: has ? '#e63946' : '#20232a',
      fillOpacity: has ? 0.85 : 0.6,
      color: '#0f0f13',
      weight: 0.5,
    };
  }

  function onEach(f: Feature, layer: Layer) {
    layer.on({
      mouseover: () => {
        if (pinnedRef.current) return;
        const iso = featureIso(f);
        const name = countryNameForIso(iso);
        if (name) setActive(name);
      },
      click: () => {
        const iso = featureIso(f);
        const name = countryNameForIso(iso);
        if (!name) return;
        pinnedRef.current = pinnedRef.current === name ? null : name;
        setActive(pinnedRef.current ?? name);
      },
    });
  }

  // Reverse lookup: pick the country name present in our data whose ISO matches.
  function countryNameForIso(iso?: string): string | null {
    if (!iso) return null;
    for (const name of Object.keys(booksByCountry)) {
      if (isoForCountry(name) === iso) return name;
    }
    return null;
  }

  return (
    <div className="map-section">
      <div className="map-wrapper">
        <MapContainer center={[15, 0]} zoom={2} style={{ height: 420 }} worldCopyJump>
          {geo && <GeoJSON data={geo} style={style} onEachFeature={onEach} />}
        </MapContainer>
      </div>
      <div className="map-side-panel">
        {!active ? (
          <div className="panel-empty">Passe o mouse sobre um país para ver os livros.</div>
        ) : (
          <div className="panel-content">
            <div className="country-title">{active}</div>
            <div className="country-stats">{panelBooks.length} livro(s)</div>
            <div className="book-list">
              {panelBooks.map((b) => (
                <div key={b.id} className="book-item">
                  {b.cover_url ? <img className="book-cover-img" src={b.cover_url} alt={b.title} />
                    : <div className="book-cover-placeholder">{b.title.slice(0, 1)}</div>}
                  <div className="book-item-details">
                    <div className="book-title">{b.title}</div>
                    <div className="book-author">{b.author_name}</div>
                    <div className="book-meta">{stars(b.rating)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

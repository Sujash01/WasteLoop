import { useEffect, useRef, useState } from 'react';
import { Message } from './ui';
import './route-preview.css';

const waypoints = [
  [30.8935, 75.8230], [30.8962, 75.8295], [30.8995, 75.8360],
  [30.9025, 75.8450], [30.9058, 75.8520], [30.9088, 75.8585],
  [30.9055, 75.8635], [30.9020, 75.8670], [30.8995, 75.8690]
];
const lastWaypoint = waypoints.length - 1;
let leaflet;

function loadLeaflet() {
  leaflet ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = '/media/leaflet/leaflet.js';
    script.onload = () => resolve(window.L);
    script.onerror = () => {
      script.remove();
      reject(new Error('The map could not load. Close the preview and try again.'));
    };
    document.head.append(script);
  }).catch(error => {
    leaflet = undefined;
    throw error;
  });
  return leaflet;
}

function PreviewMap() {
  const container = useRef(null);
  const markers = useRef(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let map;
    loadLeaflet().then(L => {
      if (!active) return;
      map = L.map(container.current);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
      }).on('tileerror', () => setError('Map tiles could not load. The sample route is still shown.')).addTo(map);
      const route = L.polyline(waypoints, { color: '#145f9b', weight: 5 }).addTo(map);
      L.circleMarker(waypoints[lastWaypoint], { radius: 7, color: '#145f9b', fillOpacity: 1 })
        .bindTooltip('Sample destination').addTo(map);
      const vehicle = L.circleMarker(waypoints[0], { radius: 9, color: '#17663f', fillOpacity: 1 })
        .bindTooltip('Sample vehicle').addTo(map);
      map.fitBounds(route.getBounds(), { padding: [24, 24] });
      markers.current = { vehicle };
      setReady(true);
    }).catch(() => {
      if (active) setError('The map could not load. Close the preview and try again.');
    });
    return () => {
      active = false;
      markers.current = null;
      map?.remove();
    };
  }, []);

  useEffect(() => {
    markers.current?.vehicle.setLatLng(waypoints[step]);
    if (!ready || !playing || step === lastWaypoint) return;
    const timer = setTimeout(() => setStep(step + 1), 700);
    return () => clearTimeout(timer);
  }, [playing, ready, step]);

  return <>
    <link rel="stylesheet" href="/media/leaflet/leaflet.css" />
    <div className="route-preview-map" ref={container} role="region" aria-label="Map of the sample collection route in Ludhiana" />
    <Message error={error}>{!ready ? 'Loading map…' : ''}</Message>
    <div className="form-actions">
      <button className="btn btn-primary" disabled={!ready} onClick={() => {
        if (step === lastWaypoint) setStep(0);
        setPlaying(step === lastWaypoint || !playing);
      }}>{step === lastWaypoint ? 'Replay route' : playing ? 'Pause' : step > 0 ? 'Resume' : 'Play route'}</button>
      <label>Route progress <progress value={step} max={lastWaypoint}>{step} of {lastWaypoint}</progress></label>
    </div>
  </>;
}

export function RoutePreview() {
  const [open, setOpen] = useState(false);
  return <section className="section section-muted"><div className="container">
    <h2>Collection route simulation</h2>
    <p>Preview a sample collection route in Ludhiana. Your pickup status appears above.</p>
    <button className="btn btn-secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
      {open ? 'Close map' : 'Open route map'}
    </button>
    {open && <PreviewMap />}
  </div></section>;
}

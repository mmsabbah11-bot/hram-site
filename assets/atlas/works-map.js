/* HRAM Works Page — Pinned Galilee Atlas Map */
(() => {
  const container = document.getElementById('works-map');
  if (!container || typeof maplibregl === 'undefined') return;
  const abs = p => new URL(p, location.href).href.replaceAll('%7B', '{').replaceAll('%7D', '}');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const statusEl = document.getElementById('works-map-status');

  const pins = [
    { id: 'work-1', lon: 35.105, lat: 32.659, label: '01 · הסדרי תנועה זמניים — אזור יקנעם' },
    { id: 'work-2', lon: 35.250, lat: 32.927, label: '02 · כבישים ומעגלי תנועה — הגליל המערבי' },
    { id: 'work-3', lon: 35.289, lat: 32.609, label: '03 · נספח תנועה וחניה — עמק יזרעאל' },
    { id: 'work-4', lon: 35.335, lat: 32.860, label: '04 · גיאומטריה וניקוז — הגליל התחתון' },
    { id: 'work-5', lon: 35.025, lat: 32.815, label: '05 · בטיחות והסדרי ביצוע — מפרץ חיפה' },
    { id: 'work-6', lon: 35.377, lat: 32.775, label: '06 · המשרד ומכון ההעתקות — טורעאן' }
  ];

  let map = null;
  const markerEls = {};

  function selectWork(id, scrollToCard) {
    document.querySelectorAll('.work-card').forEach(c => c.classList.toggle('active-pin', c.id === id));
    Object.entries(markerEls).forEach(([k, el]) => el.classList.toggle('active', k === id));
    const pin = pins.find(p => p.id === id);
    if (pin && statusEl) statusEl.textContent = pin.label;
    if (pin && map) {
      map.flyTo({ center: [pin.lon, pin.lat], zoom: 11.1, pitch: 44, duration: reduced ? 0 : 1200 });
    }
    if (scrollToCard) {
      const card = document.getElementById(id);
      if (card) card.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    }
  }

  try {
    map = new maplibregl.Map({
      container: 'works-map',
      center: [35.24, 32.77],
      zoom: 9.6,
      pitch: 36,
      bearing: -8,
      minZoom: 9.1,
      maxZoom: 12.0,
      maxBounds: [[34.72, 32.35], [35.72, 33.15]],
      attributionControl: false,
      style: {
        version: 8,
        sources: {
          dem: { type: 'raster-dem', tiles: [abs('/concept-b/tiles/dem/{z}/{x}/{y}.png')], tileSize: 256, encoding: 'terrarium', minzoom: 9, maxzoom: 11, bounds: [34.45, 32.10, 35.95, 33.42] },
          sat: { type: 'raster', tiles: [abs('/concept-b/tiles/sat/{z}/{x}/{y}.jpg')], tileSize: 256, minzoom: 9, maxzoom: 11, bounds: [34.45, 32.10, 35.95, 33.42] }
        },
        terrain: { source: 'dem', exaggeration: 1.8 },
        layers: [
          { id: 'bg', type: 'background', paint: { 'background-color': '#26332f' } },
          { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-opacity': .92, 'raster-saturation': -.2 } }
        ]
      }
    });

    map.on('style.load', () => {
      pins.forEach((p, idx) => {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'marker' + (idx === 0 ? ' active' : '');
        el.setAttribute('aria-label', p.label);
        el.title = p.label;
        el.addEventListener('click', () => selectWork(p.id, true));
        new maplibregl.Marker({ element: el }).setLngLat([p.lon, p.lat]).addTo(map);
        markerEls[p.id] = el;
      });
    });
  } catch (e) {
    if (statusEl) statusEl.textContent = 'מפת האזור אינה זמינה בדפדפן זה — כל העבודות מוצגות מטה.';
  }

  document.querySelectorAll('[data-pin]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-pin');
      selectWork(id, false);
      container.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    });
  });
})();

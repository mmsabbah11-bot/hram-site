/* HRAM Homepage 3D Living Map of the Galilee (Concept B) */
(() => {
  const $ = s => document.querySelector(s);
  const abs = p => new URL(p, location.href).href.replaceAll('%7B', '{').replaceAll('%7D', '}');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(max-width: 860px)').matches;
  const params = new URLSearchParams(location.search);

  const stops = [
    {
      lon: 35.377, lat: 32.775,
      service: 'המשרד ומכון ההעתקות · טורעאן',
      short: 'המשרד',
      title: 'כאן מתחיל כל גיליון.',
      text: 'במשרד שלנו בגליל התחתון מתכננים תוכניות תנועה, חניה וכבישים ומדפיסים אותן בפלוטר רחב. אפשר להגיע עם מדידה או תוכנית אדריכלית.',
      photo: '/img/real/copy-office-1200.webp',
      caption: 'מכון ההעתקות במשרד',
      plan: 'rb',
      link: '/about/',
      cta: 'אודות המשרד',
      bearing: -22
    },
    {
      lon: 35.105, lat: 32.659,
      service: 'הסדרי תנועה זמניים · אזור יקנעם',
      short: 'הסדרים זמניים',
      title: 'העבודה מתחילה.
התנועה ממשיכה.',
      text: 'תכנון הסטות תנועה, סגירת נתיבים ושלבי ביצוע לפי ספר הסדרי תנועה זמניים, כולל תמרור 901/902 וליווי אישור רשות ומשטרה.',
      photo: '/img/real/road-barriers-1200-r2.webp',
      caption: 'תיחום עבודות בציר בין־עירוני',
      plan: 'temp',
      link: '/services/#temp-traffic',
      cta: 'לשירות הסדרי תנועה',
      bearing: 18
    },
    {
      lon: 35.250, lat: 32.927,
      service: 'כבישים, צמתים וכיכרות · הגליל המערבי',
      short: 'כבישים וצמתים',
      title: 'תוכנית שמתאימה
לפני השטח.',
      text: 'תכנון גיאומטרי של דרכים, צמתים ומעגלי תנועה בהתאם להנחיות משרד התחבורה, כולל חתכים, סימון ותמרור.',
      photo: '/img/real/road-works-1200-r2.webp',
      caption: 'כביש בעבודות פיתוח',
      plan: 'road',
      link: '/works/',
      cta: 'לתיקי העבודות',
      bearing: -35
    },
    {
      lon: 35.289, lat: 32.609,
      service: 'נספחי תנועה וחניה · עמק יזרעאל',
      short: 'תנועה וחניה',
      title: 'כל מקום חניה
נבדק מראש.',
      text: 'נספחי תנועה וחניה להיתר בנייה, מאזן חניה, בדיקת תמרון רכב תכן ורמפות בהתאמה לתוכנית האדריכלית ולתקנות.',
      photo: '/img/real/drainage-1200-r2.webp',
      caption: 'פיתוח ותשתית בשטח',
      plan: 'parking',
      link: '/services/#parking-appendix',
      cta: 'לנספחי תנועה וחניה',
      bearing: 28
    },
    {
      lon: 35.000, lat: 32.805,
      service: 'הדפסת תוכניות וסריקה · מפרץ חיפה והצפון',
      short: 'הדפסות וסריקות',
      title: 'מהקובץ
אל שולחן העבודה.',
      text: 'הדפסת תוכניות בפלוטר רחב עד 914 מ״מ וסריקה רחבה עד A0. מעלים קובץ, מחשבים מחיר מיידי ובוחרים איסוף או משלוח.',
      photo: '/img/real/scanner-1200-r2.webp',
      caption: 'סורק רחב פורמט במשרד',
      plan: 'junction',
      link: '/plan-printing/',
      cta: 'למחשבון ההדפסות',
      bearing: -12
    }
  ];

  let map = null, ready = false, index = 0, playing = !reduced, timer = null, unfoldFrame = 0, initialized = false;
  let markers = [];
  const timeline = $('.timeline'), panel = $('.panel'), list = $('#stops');
  if (!timeline || !panel || !list) return;

  stops.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'stop';
    b.innerHTML = '<span class="n">' + String(i + 1).padStart(2, '0') + '</span><strong>' + s.short + '</strong><i class="bar"></i>';
    b.setAttribute('aria-label', 'תחנה ' + (i + 1) + ': ' + s.service);
    b.addEventListener('click', () => { setPlaying(false); go(i); });
    list.appendChild(b);
  });

  function setPlaying(on) {
    playing = on;
    clearTimeout(timer);
    timeline.classList.toggle('paused', !on);
    $('#play').textContent = on ? 'השהיה' : 'הפעלה';
    $('#play').setAttribute('aria-label', on ? 'השהיית המסע' : 'הפעלת המסע');
    $('#tour-status').textContent = on ? 'מסע אוטומטי בין עבודות המשרד' : 'המסע מושהה · אפשר לבחור תחנה';
    if (on) timer = setTimeout(() => go((index + 1) % stops.length), 6500);
    const v = $('#mobile-video');
    if (v && !$('#fallback').hidden) {
      if (on && !reduced) v.play().catch(() => {});
      else v.pause();
    }
  }

  function coords(s, t = 1) {
    const dx = (mobile ? .032 : .060), dy = (mobile ? .018 : .034);
    const height = dy * 2 * Math.max(.015, t);
    return [[s.lon - dx, s.lat + dy], [s.lon + dx, s.lat + dy], [s.lon + dx, s.lat + dy - height], [s.lon - dx, s.lat + dy - height]];
  }

  function showOverlay(i) {
    if (!map || !ready) return;
    cancelAnimationFrame(unfoldFrame);
    const s = stops[i];
    const url = abs('/concept-assets/' + s.plan + '-overlay.webp');
    const src = map.getSource('plan');
    if (!src) {
      map.addSource('plan', { type: 'image', url, coordinates: coords(s, reduced ? 1 : .05) });
      map.addLayer({ id: 'plan', type: 'raster', source: 'plan', paint: { 'raster-opacity': reduced ? .96 : 0, 'raster-fade-duration': 0 } });
    } else {
      src.updateImage({ url, coordinates: coords(s, reduced ? 1 : .05) });
    }
    if (reduced) {
      map.setPaintProperty('plan', 'raster-opacity', .96);
      return;
    }
    const start = performance.now();
    const step = now => {
      const p = Math.min(1, (now - start) / 1100);
      const ease = 1 - Math.pow(1 - p, 3);
      const current = map.getSource('plan');
      if (current) current.setCoordinates(coords(s, ease));
      if (map.getLayer('plan')) map.setPaintProperty('plan', 'raster-opacity', Math.min(.96, Math.max(0, ease * 1.1)));
      if (p < 1) unfoldFrame = requestAnimationFrame(step);
    };
    unfoldFrame = requestAnimationFrame(step);
  }

  function updatePanel(i, immediate) {
    const s = stops[i];
    const apply = () => {
      $('#stop-label').textContent = 'תחנה 0' + (i + 1) + ' / 0' + stops.length;
      $('#sheet').textContent = 'HRAM · 00' + (i + 1);
      $('#service-name').textContent = s.service;
      $('#stop-title').innerHTML = s.title.replace('\n', '<br>');
      $('#stop-text').textContent = s.text;
      const img = $('#stop-photo');
      img.src = s.photo;
      img.alt = s.caption;
      $('#photo-caption').textContent = s.caption;
      $('#stop-plan').src = '/concept-assets/' + s.plan + '-ink.webp';
      $('#stop-link').href = s.link;
      $('#stop-link-label').textContent = s.cta;
      panel.classList.remove('changing');
    };
    if (immediate || reduced) apply();
    else { panel.classList.add('changing'); setTimeout(apply, 160); }
    document.querySelectorAll('.stop').forEach((b, k) => {
      b.classList.remove('active');
      if (k === i) { void b.offsetWidth; b.classList.add('active'); }
    });
    markers.forEach((m, k) => m.classList.toggle('active', k === i));
  }

  function go(i, immediate = false) {
    index = (i + stops.length) % stops.length;
    updatePanel(index, immediate);
    if (map && ready) {
      const s = stops[index];
      const opts = {
        center: [s.lon, s.lat],
        zoom: mobile ? 10.6 : 11.25,
        pitch: mobile ? 44 : 55,
        bearing: s.bearing,
        padding: mobile ? { top: 0, bottom: 0, left: 0, right: 0 } : { top: 20, bottom: 130, left: 80, right: 240 }
      };
      if (immediate || reduced) {
        map.jumpTo(opts);
        showOverlay(index);
      } else {
        if (map.getLayer('plan')) map.setPaintProperty('plan', 'raster-opacity', 0);
        map.flyTo({ ...opts, duration: 2400, essential: true, curve: 1.3 });
        map.once('moveend', () => showOverlay(index));
      }
    }
    clearTimeout(timer);
    if (playing) timer = setTimeout(() => go((index + 1) % stops.length), 6500);
  }

  function useFallback() {
    $('#fallback').hidden = false;
    $('#map').hidden = true;
    $('.map-tools').hidden = true;
    $('#map-status').classList.add('hidden');
    const v = $('#mobile-video');
    if (v && !reduced) v.play().catch(() => {});
  }

  function initMap() {
    if (initialized) return;
    initialized = true;
    $('#fallback').hidden = true;
    $('#map').hidden = false;
    $('.map-tools').hidden = false;
    const status = $('#map-status');
    status.classList.remove('hidden');
    status.textContent = 'טוען את נתוני השטח…';

    try {
      map = new maplibregl.Map({
        container: 'map',
        center: [stops[0].lon, stops[0].lat],
        zoom: 11.25,
        pitch: 55,
        bearing: stops[0].bearing,
        minZoom: 9.2,
        maxZoom: 12.2,
        maxBounds: [[34.72, 32.35], [35.72, 33.15]],
        attributionControl: false,
        antialias: true,
        style: {
          version: 8,
          sources: {
            dem: { type: 'raster-dem', tiles: [abs('/concept-b/tiles/dem/{z}/{x}/{y}.png')], tileSize: 256, encoding: 'terrarium', minzoom: 9, maxzoom: 11, bounds: [34.45, 32.10, 35.95, 33.42] },
            sat: { type: 'raster', tiles: [abs('/concept-b/tiles/sat/{z}/{x}/{y}.jpg')], tileSize: 256, minzoom: 9, maxzoom: 11, bounds: [34.45, 32.10, 35.95, 33.42] },
            hill: { type: 'raster-dem', tiles: [abs('/concept-b/tiles/dem/{z}/{x}/{y}.png')], tileSize: 256, encoding: 'terrarium', minzoom: 9, maxzoom: 11, bounds: [34.45, 32.10, 35.95, 33.42] }
          },
          terrain: { source: 'dem', exaggeration: 2.3 },
          layers: [
            { id: 'background', type: 'background', paint: { 'background-color': '#26332f' } },
            { id: 'hillshade', type: 'hillshade', source: 'hill', paint: { 'hillshade-shadow-color': '#35485d', 'hillshade-highlight-color': '#fbf9ef', 'hillshade-accent-color': '#7f8c7a', 'hillshade-exaggeration': .82, 'hillshade-illumination-direction': 315 } },
            { id: 'satellite', type: 'raster', source: 'sat', paint: { 'raster-opacity': .92, 'raster-saturation': -.18, 'raster-contrast': .06, 'raster-brightness-min': .04 } }
          ]
        }
      });
    } catch (e) {
      useFallback();
      return;
    }

    map.on('error', e => {
      if (e && e.error && /webgl/i.test(String(e.error.message || e.error))) useFallback();
    });

    const onReady = () => {
      if (ready) return;
      ready = true;
      status.classList.add('hidden');
      stops.forEach((s, i) => {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'marker' + (i === index ? ' active' : '');
        el.setAttribute('aria-label', s.service);
        el.addEventListener('click', () => { setPlaying(false); go(i); });
        new maplibregl.Marker({ element: el }).setLngLat([s.lon, s.lat]).addTo(map);
        markers.push(el);
      });
      [
        ['הים התיכון', 34.86, 32.86],
        ['הכנרת', 35.58, 32.82],
        ['הגליל התחתון', 35.34, 32.78],
        ['הגליל העליון', 35.34, 33.00],
        ['עמק יזרעאל', 35.24, 32.62],
        ['מפרץ חיפה', 35.04, 32.82]
      ].forEach(([name, lon, lat]) => {
        const el = document.createElement('div');
        el.className = 'place-label';
        el.textContent = name;
        new maplibregl.Marker({ element: el }).setLngLat([lon, lat]).addTo(map);
      });
      go(index, true);
      showOverlay(index);
    };

    map.on('style.load', onReady);
    map.on('load', onReady);
    setTimeout(onReady, 2200);
    map.on('dragstart', () => setPlaying(false));
    map.on('wheel', () => setPlaying(false));
  }

  $('#prev').addEventListener('click', () => { setPlaying(false); go(index - 1); });
  $('#next').addEventListener('click', () => { setPlaying(false); go(index + 1); });
  $('#play').addEventListener('click', () => setPlaying(!playing));
  $('#enable-map').addEventListener('click', initMap);
  $('#zoom-in').addEventListener('click', () => { if (map) { setPlaying(false); map.zoomIn({ duration: reduced ? 0 : 400 }); } });
  $('#zoom-out').addEventListener('click', () => { if (map) { setPlaying(false); map.zoomOut({ duration: reduced ? 0 : 400 }); } });
  $('#north').addEventListener('click', () => { if (map) { setPlaying(false); map.easeTo({ bearing: 0, pitch: 40, duration: reduced ? 0 : 800 }); } });

  let satellite = true;
  $('#basemap').addEventListener('click', () => {
    if (!map || !ready) return;
    satellite = !satellite;
    map.setLayoutProperty('satellite', 'visibility', satellite ? 'visible' : 'none');
    map.setPaintProperty('background', 'background-color', satellite ? '#26332f' : '#d5d4c3');
    if (map.getLayer('plan')) map.moveLayer('plan');
    $('#stage').classList.toggle('satellite', satellite);
    $('#basemap').textContent = satellite ? 'תבליט' : 'לוויין';
    $('#basemap').setAttribute('aria-pressed', String(satellite));
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearTimeout(timer);
    else if (playing) { clearTimeout(timer); timer = setTimeout(() => go((index + 1) % stops.length), 6500); }
  });

  new ResizeObserver(() => { if (map) map.resize(); }).observe($('#stage'));

  const observer = new IntersectionObserver(entries => {
    const visible = entries[0].isIntersecting;
    if (!visible && playing) { clearTimeout(timer); timeline.classList.add('paused'); }
    if (visible && playing) { clearTimeout(timer); timeline.classList.remove('paused'); timer = setTimeout(() => go((index + 1) % stops.length), 6500); }
  }, { threshold: .15 });
  observer.observe($('#stage'));

  window.hramMap = { go: i => { setPlaying(false); go(i); }, get map() { return map; }, get index() { return index; }, setPlaying };
  if (mobile && !params.has('interactive')) useFallback();
  else initMap();
  go(0, true);
  setPlaying(playing);
})();

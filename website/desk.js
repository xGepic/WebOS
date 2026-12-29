// webOS website: the Desktop of the story, drawn by script in the app's look (src/styles/tokens.css). What it shows is
// sample data, except the time and the date, which are the visitor's. Lengths are desk units: the Desktop is DW x DH of them.
export const DW = 960, DH = 600, K = 2;   // K: the drawings' pixels per desk unit
const FONT = '"Inter Variable", system-ui, sans-serif';
const INK = '#e4e8f5', SOFT = 'rgba(228,232,245,.55)', FAINT = 'rgba(228,232,245,.3)', ACCENT = '#6f8fdc', EDGE = 'rgba(150,175,250,.13)';
const clamp = v => Math.min(1, Math.max(0, v)), ease = t => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;

// What lies on the Desktop, in the order it comes onto it. The first is there from the start.
export const ITEMS = [
  { id: 'clock', x: 330, y: 40, w: 300, h: 112 },
  { id: 'search', x: 330, y: 162, w: 300, h: 40 },
  { id: 'sites', x: 366, y: 226, w: 228, h: 64 },
  { id: 'dock', x: 372, y: 524, w: 216, h: 60 },
  { id: 'worldclock', x: 16, y: 40, w: 150, h: 170 },
  { id: 'weather', x: 176, y: 40, w: 140, h: 170 },
  { id: 'calendar', x: 644, y: 40, w: 150, h: 170 },
  { id: 'newtabs', x: 804, y: 40, w: 140, h: 170 },
  { id: 'today', x: 16, y: 222, w: 190, h: 210 },
  { id: 'todos', x: 216, y: 222, w: 140, h: 210 },
  { id: 'system', x: 644, y: 222, w: 150, h: 130 },
  { id: 'countdown', x: 804, y: 222, w: 140, h: 130 },
];
export const SHELL = 3, WIDGETS = ITEMS.length - 1 - SHELL;   // after the clock: three parts of the shell, then the Widgets
const WINDOW = { x: 230, y: 70, w: 500, h: 400 }, ICON = { x: 380, y: 532, w: 44, h: 44 };   // the Notes Window, and its icon in the Dock
const SWAP = ['weather', 'newtabs'];   // the two Widgets that change places in Edit Mode

/**
 * Where everything is for a state of the story: `land` (how many items after the clock have come), `swap` (0..1, the two
 * Widgets changing places), `open` (0..1, the Window). Each item gets its place, its height over the Desktop (z) and its opacity.
 */
export function arrange({ land = 0, swap = 0, open = 0 }) {
  const items = ITEMS.map((it, i) => {
    const t = i ? clamp(land - (i - 1)) : 1, g = ease(t), at = SWAP.indexOf(it.id);
    let { x, y } = it, z = (1 - g) * 220;
    if (it.id === 'dock') { y += (1 - g) * 50; z = 0; }   // the Dock comes up from the edge
    if (at >= 0) { x = lerp(x, ITEMS.find(o => o.id === SWAP[1 - at]).x, ease(clamp(swap))); z += Math.sin(Math.PI * clamp(swap)) * (at ? 45 : 95); if (!at) y += Math.sin(Math.PI * clamp(swap)) * 96; }   // the first passes below the second
    return { ...it, x, y, z, a: clamp(t * 2.5) };
  });
  const o = ease(clamp(open));
  return { items, window: { x: lerp(ICON.x, WINDOW.x, o), y: lerp(ICON.y, WINDOW.y, o), w: lerp(ICON.w, WINDOW.w, o), h: lerp(ICON.h, WINDOW.h, o), a: clamp(open * 4) }, scrim: o * .62 };
}

export function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return [c, c.getContext('2d')]; }
function rr(x, l, t, w, h, r) { x.beginPath(); x.roundRect(l, t, w, h, r); }
function text(x, s, l, t, size, weight = 400, color = INK, align = 'left', track = 0) {
  x.font = `${weight} ${size}px ${FONT}`; x.fillStyle = color; x.textAlign = align; x.textBaseline = 'alphabetic';
  if ('letterSpacing' in x) x.letterSpacing = `${track}px`;
  x.fillText(s, l, t);
}
// A drawing of w x h desk units; `draw` works in those units.
function sheet(w, h, draw) { const [c, x] = canvas(w * K, h * K); x.scale(K, K); draw(x); return c; }
// A Widget: dark glass with its name in small capitals over a hairline.
function widget(it, title, body) {
  return sheet(it.w, it.h, x => {
    rr(x, .5, .5, it.w - 1, it.h - 1, 16); x.fillStyle = 'rgba(8,11,22,.9)'; x.fill(); x.strokeStyle = EDGE; x.lineWidth = 1; x.stroke();
    text(x, title.toUpperCase(), 15, 25, 8.5, 600, SOFT, 'left', .9);
    x.fillStyle = 'rgba(150,175,250,.09)'; x.fillRect(15, 34, it.w - 30, 1);
    body(x);
  });
}

/** Every drawing the Desktop is made of, for a language and a moment. */
export function faces(de, now = new Date()) {
  const lang = de ? 'de-AT' : 'en-GB', fmt = (o, d = now) => new Intl.DateTimeFormat(lang, o).format(d);
  const time = fmt({ hour: '2-digit', minute: '2-digit', hour12: false }), hour = now.getHours();
  const zone = timeZone => fmt({ hour: '2-digit', minute: '2-digit', hour12: false, timeZone });
  const by = Object.fromEntries(ITEMS.map(it => [it.id, it])), f = {};

  f.wall = sheet(DW, DH, x => {
    rr(x, 0, 0, DW, DH, 14); x.clip();
    x.fillStyle = '#010208'; x.fillRect(0, 0, DW, DH);
    const g = x.createRadialGradient(DW / 2, -120, 40, DW / 2, -120, 640);   // the Wallpaper's light falls from the top
    g.addColorStop(0, 'rgba(80,120,240,.6)'); g.addColorStop(.45, 'rgba(70,110,230,.2)'); g.addColorStop(1, 'rgba(70,110,230,0)'); x.fillStyle = g; x.fillRect(0, 0, DW, DH);
    x.fillStyle = 'rgba(2,4,12,.55)'; x.fillRect(0, 0, DW, 24); x.fillStyle = 'rgba(150,175,250,.08)'; x.fillRect(0, 24, DW, 1);
    x.strokeStyle = INK; x.lineWidth = 1.4; x.beginPath(); x.arc(20, 12, 4.6, 0, 7); x.stroke();   // the webOS mark: half a disc
    x.fillStyle = INK; x.beginPath(); x.arc(20, 12, 4.6, -Math.PI / 2, Math.PI / 2); x.fill();
    text(x, 'webOS', 32, 16, 10.5, 600); text(x, time, DW - 14, 16, 10.5, 500, INK, 'right');
    rr(x, .5, .5, DW - 1, DH - 1, 14); x.strokeStyle = 'rgba(150,175,250,.16)'; x.lineWidth = 1; x.stroke();
  });
  f.dots = sheet(DW, DH, x => { x.fillStyle = 'rgba(150,175,250,.3)'; for (let px = 16; px <= DW - 16; px += 32) for (let py = 40; py <= 520; py += 32) x.fillRect(px - .75, py - .75, 1.5, 1.5); });
  f.scrim = sheet(DW, DH, x => { rr(x, 0, 0, DW, DH, 14); x.fillStyle = '#000105'; x.fill(); });   // dims the Desktop behind the Window
  f.shadow = sheet(64, 64, x => { x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 12 * K; x.fillStyle = 'rgba(0,0,0,.85)'; rr(x, 16, 16, 32, 32, 6); x.fill(); });

  f.clock = sheet(by.clock.w, by.clock.h, x => {
    const greeting = de ? ['Gute Nacht', 'Guten Morgen', 'Guten Tag', 'Guten Abend'] : ['Good night', 'Good morning', 'Good afternoon', 'Good evening'];
    text(x, greeting[hour < 5 ? 0 : hour < 12 ? 1 : hour < 18 ? 2 : hour < 23 ? 3 : 0], 150, 20, 14, 400, SOFT, 'center');
    text(x, time, 150, 78, 58, 200, INK, 'center', -2.5);
    text(x, fmt({ weekday: 'long', day: 'numeric', month: 'long' }), 150, 102, 11.5, 400, SOFT, 'center');
  });
  f.search = sheet(by.search.w, by.search.h, x => {
    rr(x, .5, .5, 299, 39, 13); x.fillStyle = 'rgba(8,11,22,.8)'; x.fill(); x.strokeStyle = EDGE; x.stroke();
    x.strokeStyle = SOFT; x.lineWidth = 1.4; x.beginPath(); x.arc(22, 19, 4.5, 0, 7); x.moveTo(25.5, 22.5); x.lineTo(29, 26); x.stroke();
    text(x, de ? 'Mit DuckDuckGo suchen' : 'Search with DuckDuckGo', 40, 24, 11.5, 400, SOFT);
  });
  f.sites = sheet(by.sites.w, by.sites.h, x => ['GitHub', 'Angular', 'MDN', 'ORF', 'Lichess'].forEach((name, i) => {
    const cx = 22 + i * 46;
    rr(x, cx - 15, 2, 30, 30, 9); x.fillStyle = 'rgba(12,16,32,.95)'; x.fill(); x.strokeStyle = EDGE; x.lineWidth = 1; x.stroke();
    text(x, name[0], cx, 22, 11.5, 700, INK, 'center'); text(x, name, cx, 50, 8, 500, INK, 'center');
  }));
  f.dock = sheet(by.dock.w, by.dock.h, x => {
    rr(x, .5, .5, 215, 59, 18); x.fillStyle = 'rgba(8,11,22,.88)'; x.fill(); x.strokeStyle = EDGE; x.lineWidth = 1; x.stroke();
    for (let i = 0; i < 4; i++) {
      const l = 8 + i * 52, g = x.createLinearGradient(0, 8, 0, 52); g.addColorStop(0, '#16204a'); g.addColorStop(1, '#070c1e');
      rr(x, l, 8, 44, 44, 12); x.fillStyle = g; x.fill(); x.strokeStyle = 'rgba(150,175,250,.2)'; x.stroke();
      x.strokeStyle = INK; x.fillStyle = INK; x.lineWidth = 2; x.lineCap = 'round'; x.beginPath();
      if (i === 0) for (const y of [22, 30, 38]) { x.moveTo(l + 14, y); x.lineTo(l + (y === 38 ? 24 : 30), y); }                 // Notes
      if (i === 1) { x.roundRect(l + 13, 16, 18, 22, 3); x.moveTo(l + 18, 16); x.lineTo(l + 26, 16); }                            // Clipboard
      if (i === 2) { x.moveTo(l + 17, 24); x.lineTo(l + 11, 30); x.lineTo(l + 17, 36); x.moveTo(l + 27, 24); x.lineTo(l + 33, 30); x.lineTo(l + 27, 36); x.moveTo(l + 24, 21); x.lineTo(l + 20, 39); }   // Dev Utilities
      if (i === 3) for (const [y, at] of [[23, 27], [30, 17], [37, 25]]) { x.moveTo(l + 12, y); x.lineTo(l + 32, y); x.moveTo(l + at + 2.6, y); x.arc(l + at, y, 2.6, 0, 7); }   // Settings
      x.stroke();
    }
  });

  f.worldclock = widget(by.worldclock, de ? 'Weltuhr' : 'World Clock', x => [['New York', 'America/New_York'], [de ? 'Tokio' : 'Tokyo', 'Asia/Tokyo'], ['Sydney', 'Australia/Sydney']].forEach(([city, tz], i) => {
    text(x, city, 15, 62 + i * 40, 12, 600); text(x, zone(tz), 135, 62 + i * 40, 12, 400, INK, 'right');
    if (i) { x.fillStyle = 'rgba(150,175,250,.07)'; x.fillRect(15, 39 + i * 40, 120, 1); }
  }));
  f.weather = widget(by.weather, de ? 'Wetter' : 'Weather', x => {
    text(x, de ? 'Wien' : 'Vienna', 70, 62, 11.5, 400, SOFT, 'center'); text(x, '0°', 74, 112, 46, 200, INK, 'center', -2);
    text(x, de ? 'Teilweise bewölkt' : 'Partly cloudy', 70, 136, 10, 400, SOFT, 'center'); text(x, de ? 'H 2° · T -5°' : 'H 2° · L -5°', 70, 152, 10, 400, SOFT, 'center');
  });
  f.calendar = widget(by.calendar, fmt({ month: 'long' }), x => {
    const first = new Date(now.getFullYear(), now.getMonth(), 1), days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
    (de ? 'MDMDFSS' : 'MTWTFSS').split('').forEach((d, i) => text(x, d, 24 + i * 17, 52, 7.5, 600, SOFT, 'center'));
    for (let d = 1; d <= days; d++) {
      const col = (lead + d - 1) % 7, row = Math.floor((lead + d - 1) / 7), cx = 24 + col * 17, cy = 68 + row * 17;
      if (d === now.getDate()) { x.fillStyle = ACCENT; x.beginPath(); x.arc(cx, cy - 3.4, 8, 0, 7); x.fill(); }
      text(x, String(d), cx, cy, 9, d === now.getDate() ? 700 : 500, col > 4 && d !== now.getDate() ? SOFT : INK, 'center');
    }
  });
  f.newtabs = widget(by.newtabs, de ? 'Neue Tabs' : 'New Tabs', x => {
    text(x, '12', 15, 78, 30, 300, INK, 'left', -1); text(x, de ? 'heute' : 'today', 54, 78, 11.5, 400, SOFT);
    [.42, .7, .3, .55, .86, .62, .4].forEach((v, i) => { rr(x, 15 + i * 16.5, 150 - v * 52, 9, v * 52, 2.5); x.fillStyle = i === 6 ? ACCENT : 'rgba(228,232,245,.2)'; x.fill(); });
  });
  f.today = widget(by.today, de ? 'Heute' : 'Today', x => {
    text(x, fmt({ weekday: 'long' }), 15, 64, 16, 700, INK, 'left', -.3); text(x, fmt({ day: 'numeric', month: 'long', year: 'numeric' }), 15, 80, 9.5, 400, SOFT);
    [['9:00 – 9:45', de ? 'Morgenlauf' : 'Morning run', '#4ccf8f'], ['12:30 – 13:30', de ? 'Mittagessen' : 'Lunch', '#5bb8f2'], ['18:00 – 19:30', de ? 'Schachabend' : 'Chess night', '#5bb8f2']].forEach(([when, what, color], i) => {
      const t = 100 + i * 34; x.fillStyle = color; rr(x, 15, t, 2.5, 25, 1); x.fill();
      text(x, when, 24, t + 9, 8.5, 400, SOFT); text(x, what, 24, t + 22, 11, 600);
    });
  });
  f.todos = widget(by.todos, 'To-dos', x => (de ? ['Fahrrad zum Service', 'Tickets buchen', 'Buch zurückbringen'] : ['Bike to the service', 'Book the tickets', 'Return the book']).forEach((todo, i) => {
    x.strokeStyle = FAINT; x.lineWidth = 1.2; x.beginPath(); x.arc(21, 58 + i * 30, 5.5, 0, 7); x.stroke(); text(x, todo, 34, 61.5 + i * 30, 10, 500);
  }));
  f.system = widget(by.system, 'System', x => {
    text(x, 'CPU', 15, 58, 9, 500, SOFT); text(x, '17 %', 15, 82, 19, 300); text(x, de ? 'Arbeitsspeicher' : 'Memory', 68, 58, 9, 500, SOFT); text(x, '39 %', 68, 82, 19, 300);
    rr(x, 68, 94, 66, 4, 2); x.fillStyle = 'rgba(228,232,245,.12)'; x.fill(); rr(x, 68, 94, 26, 4, 2); x.fillStyle = ACCENT; x.fill();
    text(x, de ? '12,5 GB von 32 GB' : '12.5 GB of 32 GB', 68, 113, 8, 400, SOFT);
  });
  f.countdown = widget(by.countdown, 'Countdown', x => {
    text(x, '24', 15, 78, 30, 300, INK, 'left', -1); text(x, de ? 'Tage' : 'days', 54, 78, 11.5, 400, SOFT); text(x, de ? 'Urlaub' : 'Holiday', 15, 100, 12, 600);
  });
  // the one Window: the Notes App with its Pinned Note
  f.window = sheet(WINDOW.w, WINDOW.h, x => {
    rr(x, .5, .5, WINDOW.w - 1, WINDOW.h - 1, 16); x.fillStyle = 'rgba(7,10,20,.97)'; x.fill(); x.strokeStyle = 'rgba(150,175,250,.2)'; x.lineWidth = 1; x.stroke();
    x.fillStyle = 'rgba(150,175,250,.09)'; x.fillRect(1, 40, WINDOW.w - 2, 1); x.fillRect(160, 41, 1, WINDOW.h - 42);
    x.fillStyle = FAINT; x.beginPath(); x.arc(22, 20, 5, 0, 7); x.fill(); text(x, de ? 'Notizen' : 'Notes', WINDOW.w / 2, 25, 12, 600, INK, 'center');
    rr(x, 10, 52, 140, 30, 8); x.fillStyle = 'rgba(150,175,250,.12)'; x.fill();
    (de ? ['Willkommen in webOS', 'Einkauf', 'Ideen'] : ['Welcome to webOS', 'Groceries', 'Ideas']).forEach((n, i) => text(x, n, 22, 71 + i * 34, 10.5, i ? 400 : 600, i ? SOFT : INK));
    text(x, de ? 'Willkommen in webOS' : 'Welcome to webOS', 184, 84, 21, 700, INK, 'left', -.6);
    (de ? ['Das ist die echte App, nur mit Beispieldaten.', '', '•  Rechtsklick oder Bearbeiten: Widgets verschieben', '•  Unten im Dock: die Apps', '•  Einstellungen: Hintergrund und Sprache']
      : ['This is the real app, only with sample data.', '', '•  Right-click or Edit: move the Widgets', '•  In the Dock below: the Apps', '•  Settings: Wallpaper and Language']).forEach((l, i) => text(x, l, 184, 116 + i * 22, 11.5, 400, i ? SOFT : INK));
  });
  return f;
}

/** The Desktop as a flat picture: `view` is the part of it to show, in desk units (the whole of it by default). */
export function drawFlat(ctx, k, state, f, view = { x: 0, y: 0 }) {
  const { items, window: win, scrim } = arrange(state);
  const put = (img, x, y, w, h, a = 1) => { ctx.globalAlpha = a; ctx.drawImage(img, (x - view.x) * k, (y - view.y) * k, w * k, h * k); ctx.globalAlpha = 1; };
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  put(f.wall, 0, 0, DW, DH); put(f.dots, 0, 0, DW, DH, state.edit || 0);
  const tile = it => {   // a lifted item is nearer, so larger, and its shadow lies further off
    const s = 1 + it.z / 1700, w = it.w * s, h = it.h * s, x = it.x - (w - it.w) / 2, y = it.y - (h - it.h) / 2;
    if (it.z > 2) put(f.shadow, x - w * .5 + it.z * .1, y - h * .5 + it.z * .22, w * 2, h * 2, Math.min(.7, it.z / 90) * it.a);
    put(f[it.id], x, y, w, h, it.a);
  };
  for (const it of [...items].sort((a, b) => a.z - b.z)) if (it.a > 0 && it.id !== 'dock') tile(it);
  put(f.scrim, 0, 0, DW, DH, scrim);
  const dock = items.find(it => it.id === 'dock'); if (dock.a > 0) tile(dock);
  if (win.a > 0) { put(f.shadow, win.x - win.w * .5, win.y - win.h * .5 + 14, win.w * 2, win.h * 2, .8 * win.a); put(f.window, win.x, win.y, win.w, win.h, win.a); }
}

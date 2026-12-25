/* One thing to play with per subject. Each one answers to touch, mouse and keyboard. */
import { useEffect, useRef, useState } from 'react';

const calm = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const num = (n, digits, lang) => n.toLocaleString(lang === 'en' ? 'en-US' : 'es-AR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).replace('-', '−');

const COPY = {
  es: { sin: 'sen', circle: 'Girá el punto. Su altura, una al lado de la otra, dibuja la onda.', angle: 'Ángulo', play: 'Girar solo', pause: 'Pausar',
        balls: 'Cada bolita cae para cualquier lado. Juntás {n} y aparece la distribución normal.', drop: 'Soltar 60 bolitas', ballsAria: 'Las bolitas caen entre clavijas y se apilan formando una campana.',
        market: 'Mové la demanda y mirá dónde se cruza con la oferta.', demand: 'Demanda', supply: 'Oferta', price: 'Precio de equilibrio', qty: 'Cantidad',
        interest: 'Mil pesos, diez años. Movés la tasa y ves cuánto trabaja el interés compuesto.', rate: 'Tasa anual', total: 'Al {r}% terminás con', },
  en: { sin: 'sin', circle: 'Spin the point. Its height, side by side, draws the wave.', angle: 'Angle', play: 'Keep spinning', pause: 'Pause',
        balls: 'Each ball bounces either way. Gather {n} and the normal distribution shows up.', drop: 'Drop 60 balls', ballsAria: 'Balls fall through pegs and pile up into a bell shape.',
        market: 'Move demand and see where it meets supply.', demand: 'Demand', supply: 'Supply', price: 'Equilibrium price', qty: 'Quantity',
        interest: 'A thousand dollars, ten years. Move the rate and watch compound interest work.', rate: 'Yearly rate', total: 'At {r}% you end up with', },
};

/* Runs only while the element is on screen. */
function useOnScreen(ref) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { threshold: 0.15 });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, [ref]);
  return on;
}

/* ═══════════ Math: a circle draws a wave ═══════════ */
export function CircleDemo({ lang }) {
  const t = COPY[lang] || COPY.es;
  const svg = useRef(null);
  const drag = useRef(null);
  const visible = useOnScreen(svg);
  const [a, setA] = useState(0.75);
  const [play, setPlay] = useState(() => !calm());

  useEffect(() => {
    if (!play || !visible) return undefined;
    let raf, last = performance.now();
    const tick = (now) => {
      if (!drag.current) setA((v) => v + Math.min(50, now - last) * 0.0007);
      last = now; raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [play, visible]);

  const at = (e) => { const r = svg.current.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 900, ((e.clientY - r.top) / r.height) * 340]; };
  const R = 135, cx = 165, cy = 170, start = 370;
  const down = (e) => { const [x, y] = at(e); drag.current = { x, circle: x < 335 }; if (x < 335) setA(Math.atan2(cy - y, x - cx)); };
  const move = (e) => {
    if (!drag.current) return;
    const [x, y] = at(e);
    if (drag.current.circle) setA(Math.atan2(cy - y, x - cx));
    else { const d = (x - drag.current.x) / 88; setA((v) => v + d); }
    drag.current.x = x;
  };
  const up = () => { drag.current = null; };

  const n = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const deg = Math.round((n * 180) / Math.PI) % 360;
  const px = cx + R * Math.cos(a), py = cy - R * Math.sin(a);
  let wave = '';
  for (let x = start; x <= 900; x += 5) wave += (wave ? 'L' : 'M') + x + ' ' + (cy - R * Math.sin(a - (x - start) / 88)).toFixed(1);
  return (
    <div className="demo">
      <svg ref={svg} className="demo-drag" viewBox="0 0 900 340" aria-hidden="true" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up}>
        <g fill="none" stroke="currentColor">
          <path d={`M0 ${cy}H900M${cx} 14V326`} strokeWidth="1.5" />
          <circle cx={cx} cy={cy} r={R} strokeWidth="3" />
          <path d={wave} strokeWidth="8" />
          <path d={`M${px} ${py}H${start}`} strokeWidth="1.5" strokeDasharray="3 7" />
          <path d={`M${cx} ${cy}L${px} ${py}`} strokeWidth="3" />
          <path d={`M${px} ${cy}V${py}`} stroke="#fff" strokeWidth="9" />
        </g>
        <circle cx={px} cy={py} r="16" fill="currentColor" />
        <circle cx={start} cy={py} r="10" fill="#fff" stroke="currentColor" strokeWidth="4" />
      </svg>
      <div className="demo-foot">
        <p className="demo-read"><i>{t.sin}</i> {deg}° = {num(Math.sin(a), 2, lang)}</p>
        <p>{t.circle}</p>
        <button type="button" className="btn" onClick={() => setPlay(!play)}>{play ? t.pause : t.play}</button>
      </div>
      <input className="chalk-range" type="range" min="0" max="359" value={deg} aria-label={t.angle} style={{ '--thumb': '#111' }}
        onChange={(e) => { setPlay(false); setA((Number(e.target.value) * Math.PI) / 180); }} />
    </div>
  );
}

/* ═══════════ Statistics: a Galton board ═══════════ */
const ROWS = 10, GAP = 78, TOP = 40, RH = 46, FLOOR = 900, COLORS = ['#ffa63f', '#ffffff', '#6fe3ab', '#7fdcf2'];
const START = [0, 2, 7, 18, 31, 36, 30, 17, 7, 2, 0];
const coin = () => (Math.random() < 0.5 ? 0 : 1);

export function BallsDemo({ lang }) {
  const t = COPY[lang] || COPY.es;
  const cv = useRef(null);
  const visible = useOnScreen(cv);
  const sim = useRef(null);
  if (!sim.current) sim.current = { bins: START.map((c, i) => Array.from({ length: c }, (_, k) => (i * 3 + k * 7 + (k >> 2)) % 4)), live: [] };
  const [count, setCount] = useState(START.reduce((x, y) => x + y, 0));

  const draw = () => {
    const g = cv.current?.getContext('2d');
    if (!g) return;
    const { bins, live } = sim.current, cx = 500;
    const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    g.clearRect(0, 0, 1000, FLOOR);
    for (let r = 0; r < ROWS; r++) for (let i = 0; i <= r; i++) dot(cx + (i - r / 2) * GAP, TOP + r * RH, 9, 'rgba(255,255,255,.5)');
    g.fillStyle = 'rgba(255,255,255,.28)';
    for (let i = 0; i <= 11; i++) g.fillRect(cx + (i - 5.5) * GAP - 2, 560, 4, 340);
    bins.forEach((b, i) => b.forEach((c, k) => dot(cx + (i - 5) * GAP + ((k % 4) - 1.5) * 17, FLOOR - 11 - Math.floor(k / 4) * 17, 8.3, COLORS[c])));
    const total = Math.max(1, bins.reduce((s, b) => s + b.length, 0)), sd = Math.sqrt(ROWS) / 2;
    g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; g.setLineDash([1, 14]); g.beginPath();
    for (let u = 0; u <= 10; u += 0.1) g.lineTo(cx + (u - 5) * GAP, FLOOR - 14 - ((total * Math.exp(-((u - 5) ** 2) / (2 * sd * sd))) / (sd * 2.5066) / 4) * 17);
    g.stroke(); g.setLineDash([]);
    live.forEach((b) => {
      if (b.t < 0) return;
      const p = b.t;
      dot(cx + (b.k - b.r / 2 + (b.dir - 0.5) * p) * GAP, TOP + b.r * RH - 19 + RH * p * p - Math.sin(p * Math.PI) * 12, 10, COLORS[b.c]);
    });
  };

  const drop = (n) => {
    const s = sim.current;
    if (s.bins.reduce((x, b) => x + b.length, 0) + s.live.length + n > 280) { s.bins = START.map(() => []); s.live = []; }
    for (let i = 0; i < n; i++) {
      const c = Math.floor(Math.random() * 4);
      if (calm()) { let k = 0; for (let j = 0; j < ROWS; j++) k += coin(); s.bins[k].push(c); }
      else s.live.push({ t: -i * 0.42, r: 0, k: 0, c, dir: coin() });
    }
    setCount(s.bins.reduce((x, b) => x + b.length, 0) + s.live.length);
    draw();
  };

  const greeted = useRef(false);
  useEffect(() => {
    draw();
    if (!visible) return undefined;
    if (!greeted.current) { greeted.current = true; if (!calm()) drop(24); }
    let raf, last = performance.now();
    const tick = (now) => {
      const dt = Math.min(50, now - last) / 185; last = now;
      const s = sim.current;
      if (s.live.length) {
        s.live = s.live.filter((b) => {
          b.t += dt;
          if (b.t < 1) return true;
          b.t -= 1; b.k += b.dir; b.r += 1; b.dir = coin();
          if (b.r >= ROWS) { s.bins[b.k].push(b.c); return false; }
          return true;
        });
        draw();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  return (
    <div className="demo demo-balls">
      <canvas ref={cv} width="1000" height={FLOOR} role="img" aria-label={t.ballsAria} onClick={() => drop(60)} />
      <div className="demo-foot">
        <p>{t.balls.replace('{n}', count)}</p>
        <button type="button" className="btn" onClick={() => drop(60)}>{t.drop}</button>
      </div>
    </div>
  );
}

/* ═══════════ Economics: supply meets demand ═══════════ */
export function MarketDemo({ lang }) {
  const t = COPY[lang] || COPY.es;
  const [d, setD] = useState(9);
  const q = (d - 2) / 1.3, p = 2 + 0.6 * q;           // supply: P = 2 + 0.6Q · demand: P = d − 0.7Q
  const X = (v) => 60 + v * 62, Y = (v) => 350 - v * 26;
  return (
    <div className="demo">
      <svg viewBox="0 0 760 390" aria-hidden="true">
        <g className="chalk" stroke="currentColor">
          <path d="M60 14V350H740" strokeWidth="4" />
          <path d={`M${X(0)} ${Y(2)}L${X(10)} ${Y(8)}`} strokeWidth="6" />
        </g>
        <path d={`M${X(0)} ${Y(9)}L${X(10)} ${Y(2)}`} stroke="currentColor" strokeOpacity=".35" strokeWidth="3" strokeDasharray="4 10" />
        <path d={`M${X(0)} ${Y(d)}L${X(10)} ${Y(d - 7)}`} stroke="#ffb65f" strokeWidth="7" strokeLinecap="round" clipPath="url(#mk)" />
        <clipPath id="mk"><rect x="60" y="0" width="700" height="350" /></clipPath>
        <path d={`M60 ${Y(p)}H${X(q)}V350`} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3 7" />
        <circle cx={X(q)} cy={Y(p)} r="13" fill="#fff" stroke="#ffb65f" strokeWidth="6" />
        <g fontFamily="var(--font-chalk)" fontSize="30" fill="currentColor">
          <text x="690" y={Y(8) + 8}>{t.supply}</text>
          <text x="86" y={Y(d) - 8 + (d > 11.6 ? 60 : 0)} fill="#ffc27a">{t.demand}</text>
        </g>
      </svg>
      <input className="chalk-range" type="range" min="6" max="12.5" step="0.1" value={d} aria-label={t.demand} aria-valuetext={`${t.price} ${num(p, 1, lang)}`} onChange={(e) => setD(Number(e.target.value))} />
      <div className="demo-foot">
        <p className="demo-read">{t.price}: ${num(p, 1, lang)}<br />{t.qty}: {num(q * 10, 0, lang)}</p>
        <p>{t.market}</p>
      </div>
    </div>
  );
}

/* ═══════════ Finance: compound interest ═══════════ */
export function InterestDemo({ lang }) {
  const t = COPY[lang] || COPY.es;
  const [r, setR] = useState(14);
  const years = Array.from({ length: 11 }, (_, y) => 1000 * (1 + r / 100) ** y);
  return (
    <div className="demo">
      <div className="demo-bars" aria-hidden="true">
        {years.map((v, y) => <div key={y}><i style={{ height: ((v - 1000) / 6200) * 100 + '%' }} /><b style={{ height: (1000 / 6200) * 100 + '%' }} /><span>{y}</span></div>)}
      </div>
      <input className="chalk-range" type="range" min="1" max="20" step="1" value={r} aria-label={t.rate} aria-valuetext={r + '%'} onChange={(e) => setR(Number(e.target.value))} />
      <div className="demo-foot">
        <p className="demo-read">{t.total.replace('{r}', r)} ${num(years[10], 0, lang)}</p>
        <p>{t.interest}</p>
      </div>
    </div>
  );
}

export const DEMOS = { math: CircleDemo, stats: BallsDemo, econ: MarketDemo, finance: InterestDemo };

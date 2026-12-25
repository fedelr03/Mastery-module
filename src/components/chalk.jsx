/* The blackboard: chalk texture, subject drawings and the tangent demo. */
import { useState } from 'react';

/* One texture for the whole page; anything with class "chalk" uses it (url(#chalk)). */
export function ChalkDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <filter id="chalk" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="4" result="d" />
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5 3.6" result="g" />
        <feComposite in="d" in2="g" operator="in" />
      </filter>
    </svg>
  );
}

const plot = (f, from, to, step = 6) => {
  let d = '';
  for (let x = from; x <= to; x += step) d += (d ? 'L' : 'M') + x + ' ' + f(x).toFixed(1);
  return d;
};

/* [class, path] in drawing order, on a 640×170 board. */
const DOODLES = {
  general: [1, 2, 3, 4].map((k) => [k === 4 ? 'hot' : 'soft', plot((x) => 85 - k * 17 * Math.sin(x / 62), 10, 630)]),
  math: [
    ['soft', 'M40 14V152M22 140H618'],
    ['', plot((x) => 82 - 52 * Math.sin((x - 60) / 82), 60, 590)],
    ['hot', 'M96 30H282'],
  ],
  stats: [
    ['soft', 'M30 148H610'],
    ...[-3, -2, -1, 0, 1, 2, 3].map((i) => ['soft', `M${320 + i * 62} 148V${(148 - 112 * Math.exp(-i * i / 3.4)).toFixed(1)}`]),
    ['hot', plot((x) => 146 - 122 * Math.exp(-(((x - 320) / 114) ** 2)), 40, 600)],
  ],
  econ: [
    ['soft', 'M120 12V150H540'],
    ['', 'M150 28C240 84 350 122 510 134'],
    ['hot', 'M150 134C290 126 410 92 500 26'],
  ],
  finance: [
    ['soft', 'M60 150H590'],
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => [i === 6 ? 'hot' : '', `M${84 + i * 72} 150V${(150 - 17 * 1.4 ** i).toFixed(1)}h40V150`]),
  ],
};

export function Doodle({ subject = 'general', loop }) {
  const paths = DOODLES[subject] || DOODLES.general;
  return (
    <svg key={subject} className={'doodle chalk' + (loop ? ' is-loop' : '')} data-subject={subject} viewBox="0 0 640 170" aria-hidden="true">
      {paths.map(([cls, d], i) => <path key={i} className={cls} d={d} pathLength="1" style={{ '--i': i }} />)}
    </svg>
  );
}

/* ═══════════ Drag the chalk along the curve: the slope is the derivative ═══════════ */
const f = (x) => 2.55 + 1.7 * Math.sin(0.78 * x - 0.5) + 0.1 * x;
const df = (x) => 1.326 * Math.cos(0.78 * x - 0.5) + 0.1;
const X = (x) => 42 + x * 59;
const Y = (y) => 403 - y * 68;
const CURVE = plot((px) => Y(f((px - 42) / 59)), 42, 632, 5);

const TANGENT = {
  es: { slope: 'pendiente', aria: 'Punto sobre la curva', help: 'Mové la tiza. Eso que cambia es la derivada.',
        flat: 'Acá casi no cambia: estás en un pico o en un valle.', fast: 'Acá sube rápido, como un delantero arrancando al arco.',
        up: 'Acá sigue subiendo, pero más despacio.', down: 'Acá baja de a poco.', dive: 'Acá baja en picada.' },
  en: { slope: 'slope', aria: 'Point on the curve', help: 'Move the chalk. What changes is the derivative.',
        flat: 'Barely changing here: you are at a peak or in a valley.', fast: 'Climbing fast, like a striker sprinting at goal.',
        up: 'Still climbing, just slower.', down: 'Easing down here.', dive: 'Dropping fast here.' },
};

export function TangentBoard({ lang }) {
  const t = TANGENT[lang] || TANGENT.es;
  const [x, setX] = useState(1.5);
  const m = df(x);
  const half = 1.9 / Math.hypot(1, m * 68 / 59);
  const right = x > 5.2;
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setX(Math.max(0.4, Math.min(9.6, ((e.clientX - r.left) / r.width * 660 - 42) / 59)));
  };
  const slope = (Math.abs(m) < 0.05 ? 0 : m).toFixed(1).replace('-', '−');
  return (
    <div className="board tangent">
      <svg viewBox="0 0 660 420" onPointerMove={move} onPointerDown={move} aria-hidden="true">
        <g className="chalk">
          <path d="M42 20C40 150 43 290 41 414M22 402C200 405 420 400 640 403M32 36 42 18 53 37M624 392 642 403 624 414" stroke="var(--text)" strokeWidth="4" />
          <path d={CURVE} stroke="var(--text)" strokeWidth="6" />
        </g>
        <path d={`M${X(x)} ${Y(f(x))}V403`} stroke="#8fd3e8" strokeWidth="2.5" strokeDasharray="7 11" />
        <path className="chalk" d={`M${X(x - half)} ${Y(f(x) - m * half)}L${X(x + half)} ${Y(f(x) + m * half) + 0.01}`} stroke="var(--accent)" strokeWidth="7" style={{ filter: 'none' }} />
        <circle cx={X(x)} cy={Y(f(x))} r="13" fill="var(--accent)" stroke="var(--board)" strokeWidth="4" />
        <text x={right ? 66 : 604} y="376" textAnchor={right ? 'start' : 'end'} fill="var(--accent-text)" fontFamily="var(--font-chalk)" fontSize="36">
          {t.slope} = {lang === 'en' ? slope : slope.replace('.', ',')}
        </text>
      </svg>
      <p className="chalk-note" aria-live="polite">{Math.abs(m) < 0.16 ? t.flat : m > 0.9 ? t.fast : m > 0 ? t.up : m < -0.8 ? t.dive : t.down}</p>
      <input className="chalk-range" type="range" min="0.4" max="9.6" step="0.05" value={x} aria-label={t.aria} aria-valuetext={t.slope + ' ' + slope}
        onChange={(e) => setX(Number(e.target.value))} />
      <p className="help">{t.help}</p>
    </div>
  );
}

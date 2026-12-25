/* ═══════════════════════════════════════════════════
   theme.js — one source of truth for colors.

   The real values live in src/styles/app.css as CSS variables
   (light under :root, dark under [data-theme="dark"]).
   TH maps the old token names to those variables so any inline
   style follows the active theme without re-rendering.
   ═══════════════════════════════════════════════════ */

export const TH = {
  bg: 'var(--bg)', bgAlt: 'var(--bg-alt)', surface: 'var(--surface)',
  border: 'var(--border)', borderLight: 'var(--border-light)', borderAccent: 'var(--accent-border)',
  text: 'var(--text)', textSecondary: 'var(--text-2)', textMuted: 'var(--text-3)', textFaint: 'var(--text-4)',
  accent: 'var(--accent)', accentLight: 'var(--accent-light)', accentBg: 'var(--accent-bg)',
  accentBgStrong: 'var(--accent-bg-strong)', accentText: 'var(--accent-text)', onAccent: 'var(--on-accent)',
  purple: 'var(--purple)', green: 'var(--green)', red: 'var(--red)', pink: 'var(--pink)', cyan: 'var(--cyan)',
  greenText: 'var(--green-text)', redText: 'var(--red-text)', greenBg: 'var(--green-bg)', redBg: 'var(--red-bg)',
  topBar: 'var(--bar-bg)', shadow: 'var(--shadow-sm)', cardShadow: 'var(--shadow-card)',
};

/* A color at N% opacity. Works with CSS variables (hex+alpha suffixes don't). */
export const alpha = (color, pct) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;

/* ── Subjects ── */
export const SUBJECT_IDS = ['math', 'stats', 'econ', 'finance', 'general'];

export const SUBJECT_NAME = {
  es: { math: 'Matemática', stats: 'Estadística', econ: 'Economía', finance: 'Finanzas', general: 'General' },
  en: { math: 'Math', stats: 'Statistics', econ: 'Economics', finance: 'Finance', general: 'General' },
};

export const subjectName = (id, lang) =>
  (SUBJECT_NAME[lang] || SUBJECT_NAME.en)[id] || (SUBJECT_NAME[lang] || SUBJECT_NAME.en).general;


import { useState, useEffect, useRef } from 'react';
import { loadSupabase } from './lib/supabaseLazy';
import { usePrefs } from './lib/prefs';
import { wipe } from './lib/transition';
import { Doodle, TangentBoard } from './components/chalk';
import { IconSun, IconMoon } from './components/icons';
import { DEMOS } from './landing/demos';
import './styles/landing.css';

/* ═══════════ COPY ═══════════ */
const T = {
  es: {
    menu: 'Páginas', navSubjects: 'Materias', navHow: 'Cómo funciona', navHw: 'Tu tarea', navFaq: 'Preguntas',
    seeHow: 'Ver cómo funciona', seeSubjects: 'Probar una demo de cada una',
    subjectsLead: 'Cada materia tiene una demo para tocar: movés algo y ves qué cambia.',
    homeworkLead: 'Dos formas de usarla con lo que te dieron en clase.', next: 'Siguiente paso', again: 'Empezar de nuevo',
    login: 'Iniciar sesión', signup: 'Crear cuenta',
    heroTitle: 'Entendé cada tema como para explicárselo a un amigo.',
    heroSub: 'Escribís un tema de matemática, estadística, economía o finanzas. Mastery Module te lo explica desde cero, a tu nivel y con ejemplos de lo que te gusta, y después te toma un quiz para ver si quedó.',
    heroCta: 'Crear cuenta gratis',
    heroNote: 'Gratis, en español o en inglés.',
    tourTitle: 'Así se ve por dentro',
    tourLead: 'Estas capturas son de la app, con una cuenta de prueba. Es lo mismo que vas a ver vos.',
    tour: [
      { key: 'home', title: 'Escribís el tema', desc: 'Lo que tenés que estudiar, con tus palabras. Si querés, sumás algo que te guste y los ejemplos salen de ahí. Elegís si tenés 2 minutos o media hora.', alt: 'Pantalla de inicio: el tema «Elasticidad precio de la demanda» escrito en la barra, con fútbol como interés y el modo Rápido elegido.' },
      { key: 'explain', title: 'Leés la explicación', desc: 'Arranca con una analogía, sigue con la definición y la fórmula, y cierra con un ejercicio resuelto paso a paso. Si algo no te cierra, tocás «No entendí» y te lo explica más simple.', alt: 'Explicación de Derivadas: analogía con un delantero, definición, fórmula del límite y un ejemplo resuelto.' },
      { key: 'quiz', title: 'Te tomás el quiz', desc: 'Cada respuesta se corrige al toque y te dice por qué. Después viene un examen más largo y, al final, te pide que lo expliques vos con tus palabras.', alt: 'Quiz corregido: una respuesta bien, otra mal, con la explicación de cada una.' },
      { key: 'review', title: 'Lo repasás antes de olvidarlo', desc: 'Cuando un tema está por olvidarse, la app te hace una pregunta nueva sobre él. Respondés de memoria, comparás con la respuesta modelo y calificás cómo te fue: eso decide cuándo vuelve.', alt: 'Tarjeta de repaso de Inflación: la respuesta del estudiante al lado de la respuesta modelo.' },
      { key: 'map', title: 'Ves todo en tu mapa', desc: 'Cada tema cuelga de su materia, con un color según cuánto lo sabés. Las líneas punteadas unen temas de materias distintas que comparten ideas, como derivadas y elasticidad.', alt: 'Mapa de conocimiento: materias con sus temas y una línea que une Derivadas con Elasticidad precio.' },
    ],
    demoTitle: 'Los ejemplos salen de lo que te gusta',
    demoLead: 'La misma idea, la derivada, explicada para tres personas distintas. Tocá un interés.',
    demoTopic: 'Derivada',
    demo: [
      { key: 'futbol', label: 'Fútbol', text: 'Un delantero arranca a correr hacia el arco y su posición cambia todo el tiempo. La derivada te dice qué tan rápido está cambiando en un instante exacto: la velocidad que marcaría un radar justo en el momento en que patea.' },
      { key: 'cocina', label: 'Cocina', text: 'Ponés agua a hervir y anotás la temperatura cada minuto. La derivada es qué tan rápido sube la temperatura en un momento puntual, por ejemplo cuántos grados gana por segundo justo antes de que empiece a burbujear.' },
      { key: 'musica', label: 'Música', text: 'Una canción va subiendo de volumen. La derivada mide qué tan rápido crece el volumen en cada instante: en el fade-in del principio es chica, y cuando entra el estribillo se dispara.' },
    ],
    subjectsTitle: 'Qué podés estudiar',
    subjects: [
      { id: 'math', name: 'Matemática', topics: ['Derivadas', 'Integrales', 'Álgebra de matrices', 'Logaritmos'] },
      { id: 'stats', name: 'Estadística', topics: ['Distribución normal', 'Teorema de Bayes', 'Test de hipótesis', 'Regresión'] },
      { id: 'econ', name: 'Economía', topics: ['Oferta y demanda', 'Elasticidad', 'Política monetaria', 'Estructuras de mercado'] },
      { id: 'finance', name: 'Finanzas', topics: ['Valuación por DCF', 'Ratios financieros', 'Valuación de opciones', 'Teoría de portfolio'] },
    ],
    homeworkTitle: 'Para la tarea de esta semana',
    hwPdfTitle: 'Subí la guía de ejercicios',
    hwPdfDesc: 'La app lee el PDF, agrupa los ejercicios por tipo y te enseña el método de cada grupo. Así el próximo lo resolvés solo.',
    hwPdfFile: 'Guia_3_Derivadas.pdf', hwPdfMeta: '40 ejercicios',
    hwPdfFound: 'Encontró 4 tipos de problema',
    hwPdfTypes: [['Regla de la potencia', 'ej. 1 a 12'], ['Regla de la cadena', 'ej. 13 a 24'], ['Producto y cociente', 'ej. 25 a 33'], ['Recta tangente', 'ej. 34 a 40']],
    hwExTitle: 'Pegá el ejercicio que no te sale',
    hwExDesc: 'Lo escribís tal cual está en la guía y te lo resuelve paso a paso, diciendo por qué se hace cada cosa.',
    hwExInput: 'Derivá f(x) = (3x² + 1)⁵',
    hwExSteps: [
      'Es una función adentro de otra: (algo)⁵, y adentro 3x² + 1. Va regla de la cadena.',
      'Derivás la de afuera dejando la de adentro igual: 5(3x² + 1)⁴.',
      'Multiplicás por la derivada de la de adentro: 6x.',
      'f′(x) = 30x(3x² + 1)⁴',
    ],
    depthTitle: 'Elegís cuánto tiempo tenés',
    depths: [
      { name: 'Lite', desc: 'Unos 2 minutos: la idea central, dos conceptos clave y tres preguntas.' },
      { name: 'Rápido', desc: 'Explicación completa, quiz y un examen de 5 preguntas.' },
      { name: 'Profundo', desc: 'Análisis a fondo, examen de 10 preguntas, desafíos y slides de resumen.' },
    ],
    faqTitle: 'Preguntas frecuentes',
    faq: [
      { q: '¿Es gratis?', a: 'Sí. Te registrás con tu email y empezás. Hay un límite de uso diario para que el servicio alcance para todos, y se renueva todos los días a las 21 h (hora de Argentina).' },
      { q: '¿Tengo que saber algo antes?', a: 'No. En tu perfil elegís si sos principiante, intermedio o avanzado, y las explicaciones se ajustan: con principiante usa analogías con cosas cotidianas, y con avanzado va directo a la notación formal.' },
      { q: '¿Qué es la técnica Feynman?', a: 'Un método de estudio que se le atribuye al físico Richard Feynman: intentás explicar un tema con palabras simples y, donde te trabás, ahí está lo que te falta entender. Por eso, después de cada explicación, la app te pide que lo expliques vos.' },
      { q: '¿En qué idioma está?', a: 'En español rioplatense o en inglés. Lo cambiás cuando quieras desde tu perfil o desde arriba de esta página.' },
      { q: '¿La IA se puede equivocar?', a: 'Sí, puede pasar, sobre todo en cuentas largas. Por eso los ejemplos vienen resueltos paso a paso, para que puedas seguirlos y verificarlos.' },
    ],
    finalTitle: 'Probalo con el tema que tenés que estudiar ahora',
    finalSub: 'Crear la cuenta lleva menos de un minuto.',
    themeDark: 'Activar modo oscuro', themeLight: 'Activar modo claro', langLabel: 'Idioma',
    /* auth form */
    welcomeBack: 'Hola de nuevo', createAccount: 'Crear cuenta',
    loginSub: 'Iniciá sesión para seguir estudiando.', signupSub: 'Con tu email, en menos de un minuto.',
    username: 'Nombre de usuario', usernamePH: 'Cómo te van a ver los demás',
    email: 'Email', password: 'Contraseña', confirmPW: 'Repetí la contraseña',
    pwPH: 'Mínimo 8 caracteres', confirmPH: 'La misma de arriba',
    loginBtn: 'Iniciar sesión', signupBtn: 'Crear cuenta gratis',
    toSignup: '¿No tenés cuenta? Creá una', toLogin: '¿Ya tenés cuenta? Iniciá sesión',
    forgotPW: 'Me olvidé la contraseña', forgotTitle: 'Recuperar contraseña',
    forgotSub: 'Poné tu email y te mandamos un link para crear una nueva.',
    sendReset: 'Mandar link', resetSent: 'Listo. Revisá tu email, ahí está el link para cambiar la contraseña.',
    backToLogin: 'Volver a iniciar sesión',
    notYou: '¿No sos vos? Usar otra cuenta',
    emailExists: 'Ya hay una cuenta con este email. Probá iniciar sesión.',
    signupOk: 'Cuenta creada. Te mandamos un email para confirmarla; después ya podés iniciar sesión.',
    pwMismatch: 'Las contraseñas no coinciden.',
    emailConfirmed: 'Email confirmado. Ya podés iniciar sesión.',
    linkExpired: 'Ese link venció o ya se usó. Si era para cambiar la contraseña, pedí uno nuevo.',
    errInvalid: 'El email o la contraseña no son correctos.',
    errNotConfirmed: 'Todavía no confirmaste tu email. Buscá el mensaje que te mandamos (fijate en spam).',
    errRate: 'Hiciste varios intentos seguidos. Esperá un minuto y probá de nuevo.',
    errNetwork: 'No hay conexión con el servidor. Revisá tu internet y probá de nuevo.',
    errGeneric: 'Algo falló. Probá de nuevo en un momento.',
  },
  en: {
    menu: 'Pages', navSubjects: 'Subjects', navHow: 'How it works', navHw: 'Your homework', navFaq: 'Questions',
    seeHow: 'See how it works', seeSubjects: 'Try a demo of each one',
    subjectsLead: 'Each subject has a demo to touch: move something and see what changes.',
    homeworkLead: 'Two ways to use it with what you got in class.', next: 'Next step', again: 'Start over',
    login: 'Log in', signup: 'Sign up',
    heroTitle: 'Understand every topic well enough to explain it to a friend.',
    heroSub: 'Type a topic in math, statistics, economics or finance. Mastery Module explains it from scratch, at your level and with examples from things you like, then quizzes you to check it stuck.',
    heroCta: 'Create a free account',
    heroNote: 'Free, in English or Spanish.',
    tourTitle: 'What it looks like inside',
    tourLead: 'These are screenshots of the app with a test account. It is exactly what you will see.',
    tour: [
      { key: 'home', title: 'Type a topic', desc: 'Whatever you need to study, in your own words. Add something you like if you want, and the examples come from there. Pick whether you have 2 minutes or half an hour.', alt: 'Home screen: the topic "Price elasticity of demand" typed in, with football as the interest and Fast mode selected.' },
      { key: 'explain', title: 'Read the explanation', desc: 'It opens with an analogy, then the definition and the formula, and ends with a worked example step by step. If something does not click, tap "I didn\'t get it" for a simpler version.', alt: 'Derivatives explanation: a striker analogy, the definition, the limit formula and a worked example.' },
      { key: 'quiz', title: 'Take the quiz', desc: 'Every answer is graded on the spot and tells you why. Then comes a longer exam and, at the end, it asks you to explain the topic in your own words.', alt: 'Graded quiz: one answer right, one wrong, with the explanation for each.' },
      { key: 'review', title: 'Review it before you forget', desc: 'When a topic is about to slip, the app asks you a new question about it. You answer from memory, compare with the model answer and rate how it went: that decides when it comes back.', alt: 'Inflation review card: the student answer next to the model answer.' },
      { key: 'map', title: 'See everything on your map', desc: 'Each topic hangs from its subject, colored by how well you know it. Dashed lines join topics from different subjects that share ideas, like derivatives and elasticity.', alt: 'Knowledge map: subjects with their topics and a line linking Derivatives with Price elasticity.' },
    ],
    demoTitle: 'Examples come from what you like',
    demoLead: 'The same idea, the derivative, explained for three different people. Tap an interest.',
    demoTopic: 'Derivative',
    demo: [
      { key: 'futbol', label: 'Football', text: 'A striker sprints toward goal and his position keeps changing. The derivative tells you how fast it is changing at one exact instant: the speed a radar would show right as he shoots.' },
      { key: 'cocina', label: 'Cooking', text: 'You put water on to boil and write down the temperature every minute. The derivative is how fast the temperature is rising at one moment, say how many degrees per second it gains just before it starts to bubble.' },
      { key: 'musica', label: 'Music', text: 'A song keeps getting louder. The derivative measures how fast the volume grows at each instant: small during the slow fade-in, then it shoots up when the chorus kicks in.' },
    ],
    subjectsTitle: 'What you can study',
    subjects: [
      { id: 'math', name: 'Math', topics: ['Derivatives', 'Integrals', 'Matrix algebra', 'Logarithms'] },
      { id: 'stats', name: 'Statistics', topics: ['Normal distribution', "Bayes' theorem", 'Hypothesis testing', 'Regression'] },
      { id: 'econ', name: 'Economics', topics: ['Supply and demand', 'Elasticity', 'Monetary policy', 'Market structures'] },
      { id: 'finance', name: 'Finance', topics: ['DCF valuation', 'Financial ratios', 'Options pricing', 'Portfolio theory'] },
    ],
    homeworkTitle: "For this week's homework",
    hwPdfTitle: 'Upload your problem set',
    hwPdfDesc: 'The app reads the PDF, groups the exercises by type and teaches you the method for each group, so you can solve the next one yourself.',
    hwPdfFile: 'Problem_set_3_Derivatives.pdf', hwPdfMeta: '40 exercises',
    hwPdfFound: 'Found 4 kinds of problem',
    hwPdfTypes: [['Power rule', 'ex. 1 to 12'], ['Chain rule', 'ex. 13 to 24'], ['Product and quotient', 'ex. 25 to 33'], ['Tangent line', 'ex. 34 to 40']],
    hwExTitle: 'Paste the exercise you are stuck on',
    hwExDesc: 'Type it exactly as it is in the problem set and it gets solved step by step, saying why each step happens.',
    hwExInput: 'Differentiate f(x) = (3x² + 1)⁵',
    hwExSteps: [
      'It is a function inside another: (something)⁵, with 3x² + 1 inside. Chain rule.',
      'Differentiate the outside and keep the inside as is: 5(3x² + 1)⁴.',
      'Multiply by the derivative of the inside: 6x.',
      'f′(x) = 30x(3x² + 1)⁴',
    ],
    depthTitle: 'Pick how much time you have',
    depths: [
      { name: 'Lite', desc: 'About 2 minutes: the core idea, two key concepts and three questions.' },
      { name: 'Fast', desc: 'Full explanation, a quiz and a 5-question exam.' },
      { name: 'Deep', desc: 'In-depth analysis, a 10-question exam, challenges and summary slides.' },
    ],
    faqTitle: 'Questions',
    faq: [
      { q: 'Is it free?', a: 'Yes. Sign up with your email and start. There is a daily usage limit so the service stays available for everyone; it resets every day at midnight UTC.' },
      { q: 'Do I need to know anything first?', a: 'No. In your profile you choose beginner, intermediate or advanced and explanations adapt: beginner uses everyday analogies, advanced goes straight to formal notation.' },
      { q: 'What is the Feynman technique?', a: 'A study method attributed to physicist Richard Feynman: you try to explain a topic in plain words, and wherever you get stuck is what you still need to understand. That is why, after each explanation, the app asks you to explain it yourself.' },
      { q: 'Which languages?', a: 'English or Rioplatense Spanish. Switch any time from your profile or from the top of this page.' },
      { q: 'Can the AI make mistakes?', a: 'Yes, it can happen, especially in long calculations. That is why examples are worked out step by step, so you can follow and check them.' },
    ],
    finalTitle: 'Try it with the topic you need to study right now',
    finalSub: 'Creating an account takes less than a minute.',
    themeDark: 'Switch to dark mode', themeLight: 'Switch to light mode', langLabel: 'Language',
    welcomeBack: 'Welcome back', createAccount: 'Create account',
    loginSub: 'Log in to keep studying.', signupSub: 'With your email, in under a minute.',
    username: 'Username', usernamePH: 'How others will see you',
    email: 'Email', password: 'Password', confirmPW: 'Repeat password',
    pwPH: 'At least 8 characters', confirmPH: 'Same as above',
    loginBtn: 'Log in', signupBtn: 'Create free account',
    toSignup: 'No account yet? Create one', toLogin: 'Already have an account? Log in',
    forgotPW: 'I forgot my password', forgotTitle: 'Reset password',
    forgotSub: 'Enter your email and we will send you a link to set a new one.',
    sendReset: 'Send link', resetSent: 'Done. Check your email for the link to change your password.',
    backToLogin: 'Back to log in',
    notYou: 'Not you? Use another account',
    emailExists: 'There is already an account with this email. Try logging in.',
    signupOk: 'Account created. We sent you an email to confirm it; after that you can log in.',
    pwMismatch: "Passwords don't match.",
    emailConfirmed: 'Email confirmed. You can log in now.',
    linkExpired: 'That link expired or was already used. If it was for changing your password, request a new one.',
    errInvalid: 'The email or password is not correct.',
    errNotConfirmed: "You haven't confirmed your email yet. Look for the message we sent you (check spam).",
    errRate: 'Too many attempts in a row. Wait a minute and try again.',
    errNetwork: "Can't reach the server. Check your connection and try again.",
    errGeneric: 'Something went wrong. Try again in a moment.',
  },
};

/* Supabase auth errors come in English; show them in the user's language. */
/* Browsers with storage blocked throw on access; the page must still load. */
const readStored = (k) => { try { return localStorage.getItem(k); } catch { return null; } };

function authErrorText(err, t) {
  const m = String(err?.message || '');
  if (/invalid login credentials/i.test(m)) return t.errInvalid;
  if (/email not confirmed/i.test(m)) return t.errNotConfirmed;
  if (/rate limit|too many/i.test(m)) return t.errRate;
  if (/failed to fetch|network|load failed/i.test(m)) return t.errNetwork;
  if (/password should be at least/i.test(m)) return t.pwPH;
  return t.errGeneric;
}

/* ═══════════ PAGES ═══════════
   Each entry of the menu is a page with its own address, in both languages. */
const PAGES = ['home', 'subjects', 'how', 'homework', 'faq', 'enter'];
const PATHS = {
  es: { home: '/', subjects: '/materias', how: '/como-funciona', homework: '/tarea', faq: '/preguntas', enter: '/entrar' },
  en: { home: '/', subjects: '/subjects', how: '/how-it-works', homework: '/homework', faq: '/questions', enter: '/enter' },
};
const pageAt = (path) => PAGES.find((p) => PATHS.es[p] === path || PATHS.en[p] === path) || 'home';

/* Covers of the four volumes, drawn with straight lines and curves. */
const COVERS = (() => {
  let math = '', stats = '', econ = '', finance = '';
  for (let i = 0; i < 11; i++) math += `M${10 + i * 9} ${182 - i * 5}H${210 - i * 4}V${12 + i * 11}z`;
  for (let k = 1; k <= 6; k++) for (let i = 0; i <= 44; i++) stats += (i ? 'L' : 'M') + i * 5 + ' ' + (180 - k * 28 * Math.exp(-(((i - 22) / 7) ** 2) / 2)).toFixed(1);
  for (let i = 0; i < 9; i++) econ += `M8 ${8 + i * 20}L${30 + i * 22} 182M212 ${8 + i * 20}L${190 - i * 22} 182`;
  for (let i = 0; i < 9; i++) finance += `M${6 + i * 23} 182V${(182 - 14 * 1.36 ** i).toFixed(1)}h17V182z`;
  return { math, stats, econ, finance };
})();

export default function LandingPage({ confirmedEmail, linkError, initialForm }) {
  const { lang, dark, setLang: changeLang, setDark } = usePrefs();
  const t = T[lang] || T.es;

  /* A link from an email (confirmation, expired link) goes straight to the form that explains it. */
  const [page, setPage] = useState(() => (confirmedEmail || linkError || initialForm ? 'enter' : pageAt(window.location.pathname)));
  const [isReturning, setIsReturning] = useState(() => readStored('mm_returning') === '1');
  const [rememberedEmail, setRememberedEmail] = useState(() => readStored('mm_last_email') || '');
  const handleClearReturning = () => { setIsReturning(false); setRememberedEmail(''); };
  const [authMode, setAuthMode] = useState(() => (isReturning && !initialForm ? 'login' : initialForm || 'signup'));
  const [authForgot, setAuthForgot] = useState(false);
  const mainRef = useRef(null);

  const show = (next) => wipe(() => { setPage(next); window.scrollTo({ top: 0, behavior: 'instant' }); });

  useEffect(() => {
    const onPop = () => show(pageAt(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const names = { subjects: t.navSubjects, how: t.navHow, homework: t.navHw, faq: t.navFaq, enter: t.login };
  const title = names[page];
  useEffect(() => {
    const original = document.title;
    if (title) document.title = title + ' | Mastery Module';
    return () => { document.title = original; };
  }, [title]);

  /* Real links, so they can be opened in a new tab; a plain click changes the page without reloading. */
  const link = (to, mode) => ({
    href: PATHS[lang][to],
    onClick: (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      if (mode) { setAuthForgot(false); setAuthMode(mode); }
      if (window.location.pathname !== PATHS[lang][to]) window.history.pushState(null, '', PATHS[lang][to]);
      show(to);
      mainRef.current?.focus({ preventScroll: true });
    },
  });

  const cta = <a className="btn cta" {...link('enter', 'signup')}>{t.heroCta}</a>;
  const end = (
    <section className="lp-end on-cover">
      <div className="lp-wrap">
        <h2 className="lp-h2">{t.finalTitle}</h2>
        <div className="lp-ctas">{cta}<span>{t.finalSub}</span></div>
      </div>
    </section>
  );
  const top = (heading, lead) => (
    <section className="lp-top on-cover">
      <div className="lp-wrap">
        <h1 className="lp-h1">{heading}</h1>
        {lead && <p className="lp-lead">{lead}</p>}
      </div>
    </section>
  );

  return (
    <div className={'lp' + (page === 'enter' ? ' is-enter' : '')}>
      <header className="lp-nav">
        <div className="lp-wrap lp-nav-in">
          <a className="lp-logo" {...link('home')}>Mastery Module</a>
          <nav className="lp-links" aria-label={t.menu}>
            {['subjects', 'how', 'homework', 'faq'].map((p) => (
              <a key={p} {...link(p)} aria-current={page === p ? 'page' : undefined}>{names[p]}</a>
            ))}
          </nav>
          <div className="lp-tools">
            <button type="button" onClick={() => changeLang(lang === 'es' ? 'en' : 'es')} aria-label={lang === 'es' ? 'Switch to English' : 'Cambiar a español'}>{lang === 'es' ? 'EN' : 'ES'}</button>
            <button type="button" onClick={() => setDark(!dark)} aria-label={dark ? t.themeLight : t.themeDark} title={dark ? t.themeLight : t.themeDark}>{dark ? <IconSun /> : <IconMoon />}</button>
          </div>
          <a className="lp-enter" {...link('enter', 'login')}>{t.login}</a>
        </div>
      </header>

      <main ref={mainRef} tabIndex={-1} style={{ outline: 'none' }}>
        {page === 'home' && <Home t={t} lang={lang} cta={cta} link={link} />}
        {page === 'subjects' && (
          <>
            {top(t.subjectsTitle, t.subjectsLead)}
            {t.subjects.map((s) => {
              const Demo = DEMOS[s.id];
              return (
                <section key={s.id} className="band" data-subject={s.id}>
                  <div className="lp-wrap band-grid">
                    <div>
                      <h2 className="lp-h2">{s.name}</h2>
                      <ul>{s.topics.map((x) => <li key={x}>{x}</li>)}</ul>
                    </div>
                    <Demo lang={lang} />
                  </div>
                </section>
              );
            })}
            {end}
          </>
        )}
        {page === 'how' && (
          <>
            {top(t.tourTitle, t.tourLead)}
            <div className="lp-wrap">
              {t.tour.map((st, i) => (
                <section key={st.key} className="step">
                  <div>
                    <span className="step-num" aria-hidden="true">{i + 1}</span>
                    <h2>{st.title}</h2>
                    <p>{st.desc}</p>
                  </div>
                  <Shot name={st.key} dark={dark} lang={lang} alt={st.alt} eager={i === 0} />
                </section>
              ))}
            </div>
            <section className="lp-end on-cover">
              <div className="lp-wrap">
                <h2 className="lp-h2">{t.depthTitle}</h2>
                <div className="depths">{t.depths.map((d) => <div key={d.name}><b>{d.name}</b><p>{d.desc}</p></div>)}</div>
                <div className="lp-ctas" style={{ marginTop: 48 }}>{cta}<span>{t.finalSub}</span></div>
              </div>
            </section>
          </>
        )}
        {page === 'homework' && (
          <>
            {top(t.homeworkTitle, t.homeworkLead)}
            <section className="lp-sec">
              <div className="lp-wrap hw">
                <div>
                  <h2>{t.hwPdfTitle}</h2>
                  <p className="d">{t.hwPdfDesc}</p>
                  <div className="sheet">
                    <p className="file">{t.hwPdfFile}</p>
                    <p>{t.hwPdfMeta}</p>
                    <p className="found">{t.hwPdfFound}</p>
                    <ul>{t.hwPdfTypes.map(([name, range]) => <li key={name}>{name}<i aria-hidden="true" /><span>{range}</span></li>)}</ul>
                  </div>
                </div>
                <div>
                  <h2>{t.hwExTitle}</h2>
                  <p className="d">{t.hwExDesc}</p>
                  <WorkedExample key={lang} t={t} />
                </div>
              </div>
            </section>
            {end}
          </>
        )}
        {page === 'faq' && (
          <>
            {top(t.faqTitle)}
            <section className="lp-sec" style={{ paddingTop: 56 }}>
              <div className="lp-wrap"><div className="faq">
                {t.faq.map((f, i) => <details key={f.q} open={i === 0}><summary>{f.q}</summary><p>{f.a}</p></details>)}
              </div></div>
            </section>
            {end}
          </>
        )}
        {page === 'enter' && (
          <div className="enter">
            <div className="enter-side on-cover">
              <h1 className="lp-h2">{authMode === 'login' ? t.heroTitle : t.finalTitle}</h1>
              <p className="lp-lead">{t.heroNote}</p>
              <div className="board cover-board"><Doodle subject="math" loop /></div>
            </div>
            <div className="enter-form">
              <AuthForm t={t}
                confirmedEmail={confirmedEmail} linkError={linkError}
                mode={authMode} setMode={setAuthMode}
                forgot={authForgot} setForgot={setAuthForgot}
                isReturning={isReturning} rememberedEmail={rememberedEmail}
                onClearReturning={handleClearReturning} />
            </div>
          </div>
        )}
      </main>

      {page !== 'enter' && (
        <footer className="lp-foot">
          <div className="lp-wrap">
            <span>Mastery Module, {new Date().getFullYear()}</span>
            {['subjects', 'how', 'homework', 'faq'].map((p) => <a key={p} {...link(p)}>{names[p]}</a>)}
          </div>
        </footer>
      )}
    </div>
  );
}

function Home({ t, lang, cta, link }) {
  const [interest, setInterest] = useState('futbol');
  const demo = t.demo.find((d) => d.key === interest) || t.demo[0];
  return (
    <>
      <section className="lp-hero on-cover">
        <div className="lp-wrap lp-hero-grid">
          <div className="lp-hero-copy">
            <h1>{t.heroTitle}</h1>
            <p className="lp-lead">{t.heroSub}</p>
            <div className="lp-ctas">{cta}<span>{t.heroNote}</span></div>
          </div>
          <TangentBoard lang={lang} />
        </div>
      </section>

      <section className="lp-sec">
        <div className="lp-wrap">
          <h2 className="lp-h2">{t.subjectsTitle}</h2>
          <div className="vols">
            {t.subjects.map((s) => (
              <a key={s.id} className="vol" data-subject={s.id} {...link('subjects')}>
                <b>{s.name}</b>
                <svg viewBox="0 0 220 190" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d={COVERS[s.id]} /></svg>
                <span>{s.topics.join(', ')}</span>
              </a>
            ))}
          </div>
          <div className="lp-ctas"><a className="btn btn-ghost btn-lg" {...link('subjects')}>{t.seeSubjects}</a></div>
        </div>
      </section>

      <section className="lp-sec" style={{ paddingTop: 0 }}>
        <div className="lp-wrap like">
          <div>
            <h2 className="lp-h2">{t.demoTitle}</h2>
            <p className="lp-lead">{t.demoLead}</p>
            <div className="like-tabs" role="group" aria-label={t.demoTitle}>
              {t.demo.map((d) => <button key={d.key} type="button" aria-pressed={interest === d.key} onClick={() => setInterest(d.key)}>{d.label}</button>)}
            </div>
          </div>
          <div className="board">
            <h3>{t.demoTopic}</h3>
            <p className="f">f&prime;(x) = lim<sub>h&rarr;0</sub> (f(x+h) &minus; f(x)) / h</p>
            <p key={interest + lang} className="txt" aria-live="polite">{demo.text}</p>
          </div>
        </div>
      </section>

      <section className="lp-end on-cover">
        <div className="lp-wrap">
          <h2 className="lp-h2">{t.finalTitle}</h2>
          <div className="lp-ctas">{cta}<a className="lp-enter" style={{ minHeight: 60, fontSize: 18 }} {...link('how')}>{t.seeHow}</a></div>
        </div>
      </section>
    </>
  );
}

/* The exercise is solved on the board one step at a time, as in the app. */
function WorkedExample({ t }) {
  const [shown, setShown] = useState(1);
  const all = t.hwExSteps;
  const done = shown >= all.length;
  return (
    <div className="board">
      <p className="xb-context">{t.hwExInput}</p>
      <ol className="steps" aria-live="polite">
        {all.slice(0, shown).map((st, i) => (
          <li key={i} className={i === all.length - 1 ? 'is-result' : ''}><span className="step-n" aria-hidden="true">{i === all.length - 1 ? '=' : i + 1}</span><p>{st}</p></li>
        ))}
      </ol>
      <div className="steps-foot">
        <button type="button" className={'btn ' + (done ? 'btn-ghost' : 'btn-primary')} onClick={() => setShown(done ? 1 : shown + 1)}>{done ? t.again : t.next}</button>
      </div>
    </div>
  );
}

/* ═══════════ SCREENSHOT ═══════════
   Real screenshots of the app (scripts/shots/capture.py makes them), in the visitor's theme and language. */
function Shot({ name, dark, lang, alt, eager }) {
  const [w, h] = SHOT_SIZE[name];
  return (
    <figure className="shot">
      <img src={`/screens/${name}-${dark ? 'dark' : 'light'}${lang === 'en' ? '-en' : ''}.webp`}
        width={w} height={h} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
    </figure>
  );
}
const SHOT_SIZE = { home: [1400, 1000], explain: [1400, 1000], quiz: [1400, 1000], review: [1400, 1000], map: [1400, 1000] };

/* ═══════════ AUTH FORM ═══════════ */
function AuthForm({ t, confirmedEmail, linkError, mode, setMode, forgot, setForgot, isReturning, rememberedEmail, onClearReturning }) {
  const isLogin = mode === 'login';
  const isForgot = !!forgot;

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState(rememberedEmail || '');
  const [password, setPassword] = useState('');
  const [confirmPW, setConfirmPW] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  /* Result of the email link that opened the page, until the form has something newer to say. */
  const [linkNote, setLinkNote] = useState(true);
  const shownError = error || (linkNote && linkError && !success ? t.linkExpired : '');
  const shownSuccess = success || (linkNote && confirmedEmail && !error ? t.emailConfirmed : '');

  useEffect(() => {
    if (isReturning && isLogin && !isForgot && email && passwordRef.current) {
      passwordRef.current.focus({ preventScroll: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { setError(''); setSuccess(''); }, [mode, forgot]);

  const handleNotYou = () => {
    localStorage.removeItem('mm_returning');
    localStorage.removeItem('mm_last_email');
    setEmail(''); setPassword('');
    onClearReturning?.();
    setTimeout(() => emailRef.current?.focus(), 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLinkNote(false);
    setLoading(true); setError(''); setSuccess('');
    try {
      if (isForgot) {
        const { error } = await (await loadSupabase()).auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
        if (error) throw error;
        setSuccess(t.resetSent);
      } else if (isLogin) {
        const { error } = await (await loadSupabase()).auth.signInWithPassword({ email, password });
        if (error) throw error;
        localStorage.setItem('mm_returning', '1');
        localStorage.setItem('mm_last_email', email);
      } else {
        if (password !== confirmPW) { setError(t.pwMismatch); setLoading(false); return; }
        const { data, error } = await (await loadSupabase()).auth.signUp({ email, password });
        if (error) throw error;
        if (data?.user?.identities?.length === 0) {
          setError(t.emailExists);
        } else {
          if (username.trim()) localStorage.setItem('mm_pending_username', JSON.stringify({ name: username.trim(), email: email.trim() }));
          localStorage.setItem('mm_last_email', email);
          setSuccess(t.signupOk);
        }
      }
    } catch (err) {
      setError(authErrorText(err, t));
    }
    setLoading(false);
  };

  const showNotYou = isReturning && isLogin && !isForgot && email && email === rememberedEmail;

  const heading = isForgot ? t.forgotTitle : isLogin ? t.welcomeBack : t.createAccount;

  return (
    <div className="auth">
      <h2>{heading}</h2>
      <p className="s">{isForgot ? t.forgotSub : isLogin ? t.loginSub : t.signupSub}</p>

      <form onSubmit={handleSubmit}>
        {!isLogin && !isForgot && (
          <div className="field">
            <label className="label" htmlFor="mm-username">{t.username}</label>
            <input className="input" id="mm-username" type="text" maxLength={40} autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder={t.usernamePH} />
          </div>
        )}
        <div className="field">
          <label className="label" htmlFor="mm-email">{t.email}</label>
          <input className="input" id="mm-email" ref={emailRef} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="vos@email.com" />
        </div>
        {!isForgot && (
          <div className="field">
            <label className="label" htmlFor="mm-password">{t.password}</label>
            <input className="input" id="mm-password" ref={passwordRef} type="password" autoComplete={isLogin ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} required
              placeholder={isLogin ? '' : t.pwPH} minLength={isLogin ? undefined : 8} />
          </div>
        )}
        {!isLogin && !isForgot && (
          <div className="field">
            <label className="label" htmlFor="mm-confirm">{t.confirmPW}</label>
            <input className="input" id="mm-confirm" type="password" autoComplete="new-password" value={confirmPW} onChange={(e) => setConfirmPW(e.target.value)} required
              placeholder={t.confirmPH} minLength={8} />
          </div>
        )}

        {shownError && <div role="alert" className="alert alert-error">{shownError}</div>}
        {shownSuccess && <div role="status" className="alert alert-ok">{shownSuccess}</div>}

        <button type="submit" disabled={loading} className="btn btn-primary">
          {loading ? '…' : isForgot ? t.sendReset : isLogin ? t.loginBtn : t.signupBtn}
        </button>
      </form>

      <div className="auth-alt">
        {isForgot ? (
          <button type="button" className="link-btn" onClick={() => { setForgot(false); setMode('login'); }}>{t.backToLogin}</button>
        ) : (
          <>
            <button type="button" className="link-btn" onClick={() => { setMode(isLogin ? 'signup' : 'login'); setUsername(''); setConfirmPW(''); }}>
              {isLogin ? t.toSignup : t.toLogin}
            </button>
            {isLogin && <button type="button" className="link-btn" onClick={() => setForgot(true)}>{t.forgotPW}</button>}
            {showNotYou && <button type="button" className="link-btn" onClick={handleNotYou}>{t.notYou}</button>}
          </>
        )}
      </div>
    </div>
  );
}

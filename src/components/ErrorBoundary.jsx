/* If a screen crashes, show a way out instead of leaving the whole page blank.
   Also covers a tab left open during an update: the old screen files no longer exist
   on the server, so the page reloads itself once to get the new ones. */
import { Component } from 'react';

const COPY = {
  es: { title: 'Algo falló en esta pantalla', text: 'Tu progreso está guardado. Recargá la página para seguir.', reload: 'Recargar' },
  en: { title: 'Something broke on this screen', text: 'Your progress is saved. Reload the page to continue.', reload: 'Reload' },
};
const CHUNK_ERROR = /dynamically imported module|importing a module script|failed to load module|Unable to preload CSS/i;

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) { return { error }; }

  componentDidCatch(error) {
    console.error('Screen crashed:', error);
    if (!CHUNK_ERROR.test(String(error?.message))) return;
    try {
      const last = Number(sessionStorage.getItem('mm_reloaded_at')) || 0;
      if (Date.now() - last < 60000) return; // already tried: don't loop
      sessionStorage.setItem('mm_reloaded_at', String(Date.now()));
      window.location.reload();
    } catch { /* storage blocked: the button is still there */ }
  }

  render() {
    if (!this.state.error) return this.props.children;
    const t = COPY[document.documentElement.lang === 'en' ? 'en' : 'es'];
    return (
      <div className="page">
        <div className="empty" role="alert">
          <div className="empty-mark" aria-hidden="true">!</div>
          <h2>{t.title}</h2>
          <p>{t.text}</p>
          <button type="button" className="btn btn-primary" style={{ marginTop: 22 }} onClick={() => window.location.reload()}>{t.reload}</button>
        </div>
      </div>
    );
  }
}

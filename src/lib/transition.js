/* Runs a state change as a page wipe (View Transitions). Without support, or with
   reduced motion, the change just happens. */
import { flushSync } from 'react-dom';

export function wipe(change) {
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || calm) { change(); return; }
  document.startViewTransition(() => flushSync(change));
}

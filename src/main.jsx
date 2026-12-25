import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/besley';
import '@fontsource-variable/besley/wght-italic.css';
import '@fontsource-variable/hanken-grotesk';
import '@fontsource/caveat-brush';
import './styles/app.css';
import './lib/prefs'; // applies the saved theme and language before the first paint
import App from './App';
import { ChalkDefs } from './components/chalk';
import ErrorBoundary from './components/ErrorBoundary';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ChalkDefs />
    <ErrorBoundary><App /></ErrorBoundary>
  </React.StrictMode>
);

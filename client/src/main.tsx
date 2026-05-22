import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { applyTheme, useThemeStore } from './store/theme';

applyTheme(useThemeStore.getState().mode);
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  applyTheme(useThemeStore.getState().mode);
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

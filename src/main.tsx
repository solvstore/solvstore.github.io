import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { initPwa } from './lib/pwa';
import './style.css';

initPwa();
createRoot(document.getElementById('root')!).render(<App />);

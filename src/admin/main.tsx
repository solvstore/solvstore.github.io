import React from 'react';
import { createRoot } from 'react-dom/client';
import { AdminApp } from './Admin';
import '../style.css';

createRoot(document.getElementById('admin-root')!).render(<AdminApp />);

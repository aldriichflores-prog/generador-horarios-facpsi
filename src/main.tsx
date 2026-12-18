import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './estilos/base.css';
import './estilos/privacidad.css';
import './estilos/cortina.css';
import './estilos/portada.css';
import './estilos/espacio.css';
import './estilos/normativa.css'; // después de espacio.css, porque ajusta sus estilos
import 'bootstrap'; // activa menús, paneles plegables y ventanas (data-bs-*)
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

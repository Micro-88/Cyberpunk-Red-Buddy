import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { MaintenancePage } from './pages/maintenance/MaintenancePage';
import './styles/global.css';

// VITE_MAINTENANCE_MODE is injected only by the GitHub Actions build step.
// When running locally with `pnpm dev`, this variable is undefined → false,
// so the full application renders as normal.
const isMaintenanceMode = import.meta.env.VITE_MAINTENANCE_MODE === 'true';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    {isMaintenanceMode ? <MaintenancePage /> : <App />}
  </React.StrictMode>
);

import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AppErrorBoundary } from './components/AppErrorBoundary.tsx';
import { installGlobalErrorGuards } from './utils/safeRuntime.ts';
import './index.css';

installGlobalErrorGuards();

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary scope="Royal Goat Farm">
    <App />
  </AppErrorBoundary>
);

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import { supabase } from './lib/supabase';
import './index.css';

// Supabase password-recovery links land on the root URL: send the user to the admin screen.
supabase.auth.onAuthStateChange((event) => {
  if (event === 'PASSWORD_RECOVERY') {
    import('./admin/AdminApp').then((m) => { m.recoveryState.active = true; window.location.hash = '#/admin'; });
  }
});

// HashRouter: works on GitHub Pages (no server rewrites) and never puts form data in the path.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
);

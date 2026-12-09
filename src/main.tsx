import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { Cloud } from './cloud/cloud';
import { createFirebaseAdapter } from './cloud/firebase';
import { setSavedHook } from './store';
import { applyTheme } from './lib/themes';
import { getState } from './store';
import './styles.css';
import './themes.css';

applyTheme(getState().prefs.theme); // thème enregistré, appliqué avant le premier affichage

// synchronisation cloud : chaque sauvegarde locale déclenche un envoi (anti-rebond)
setSavedHook(() => Cloud.touch());
window.addEventListener('online', () => Cloud.touch());
try {
  // `window.__cloudAdapter` : point d'injection pour les tests ; sinon Firebase.
  Cloud.init(window.__cloudAdapter ?? createFirebaseAdapter());
} catch (e) {
  console.warn('Firebase indisponible :', e);
  Cloud.init(null);
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);

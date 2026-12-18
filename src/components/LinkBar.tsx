import { useEffect } from 'react';
import { linkMode, useLinkMode } from '../ui';
import { useAppState } from '../store';

/** Bandeau du mode « liaison » : le prochain succès cliqué devient un prérequis. */
export function LinkBar() {
  const S = useAppState(), id = useLinkMode();
  useEffect(() => {
    if (!id) return;
    const kd = (e: KeyboardEvent) => { if (e.key === 'Escape') linkMode.set(null); };
    window.addEventListener('keydown', kd); return () => window.removeEventListener('keydown', kd);
  }, [id]);
  useEffect(() => { if (id && !S.nodes[id]) linkMode.set(null); }, [id, S.nodes]);
  if (!id || !S.nodes[id]) return null;
  return (
    <div id="linkbar" role="status">
      🔗 Clique sur le succès qui doit être réalisé <b>avant</b> « {S.nodes[id].title} »
      <button className="btn mini" onClick={() => linkMode.set(null)}>Annuler</button>
    </div>
  );
}

import { bookURL } from '../lib/sprites';
import { useAppState } from '../store';
import { openModal } from '../ui';

/** Tuile « livre enchanté » : ouvre la fenêtre des recettes. */
export function RecipeBook() {
  const S = useAppState();
  const n = S.recipes.length;
  return (
    <button id="recipebook" type="button" title="Ouvrir mes recettes" onClick={() => openModal({ kind: 'recipes' })}>
      <img src={bookURL()} alt="" draggable={false} />
      <div className="rbt">Recettes</div>
      <div className="rbs">{n} recette{n > 1 ? 's' : ''}</div>
    </button>
  );
}

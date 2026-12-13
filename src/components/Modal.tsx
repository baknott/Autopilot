import { useUI } from '../ui';
import { NodeEditor, QuestEditor, ShopEditor } from './Editors';
import { RecipeEditor, RecipeList } from './Recipes';
import { History } from './History';
import { Shop } from './Shop';

export function Modal() {
  const { modal: m } = useUI();
  if (!m) return null;
  // la clé force la remise à zéro du formulaire quand on change d'élément édité
  const key = m.kind + ':' + JSON.stringify(m);
  return (
    <div id="modal" style={{ display: 'flex' }}>
      <div id="panel">
        {m.kind === 'node' && <NodeEditor key={key} mode={m.mode} id={m.id} target={m.target} zone={m.zone} />}
        {m.kind === 'quest' && <QuestEditor key={key} id={m.id} period={m.period} />}
        {m.kind === 'shop' && <Shop key={key} />}
        {m.kind === 'history' && <History key={key} />}
        {m.kind === 'recipes' && <RecipeList key={key} />}
        {m.kind === 'recipe' && <RecipeEditor key={key} id={m.id} />}
        {m.kind === 'shopEdit' && <ShopEditor key={key} id={m.id} />}
      </div>
    </div>
  );
}

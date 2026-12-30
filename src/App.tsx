import { useEffect } from 'react';
import { Cloud } from './cloud/cloud';
import { LinkBar } from './components/LinkBar';
import { Menu } from './components/Menu';
import { Body } from './components/Body';
import { Gifts } from './components/Gifts';
import { Ideas } from './components/Ideas';
import { RemindBar, Reminders } from './components/Reminders';
import { Groceries } from './components/Groceries';
import { Money } from './components/Money';
import { Counter, MALICE_CFG, SMOKE_CFG } from './components/Smoke';
import { Modal } from './components/Modal';
import { Floats, Toasts, Tooltip } from './components/Overlays';
import { Pop } from './components/Pop';
import { Quests } from './components/Quests';
import { RecipeBook } from './components/RecipeBook';
import { Tabs } from './components/Tabs';
import { Todos } from './components/Todos';
import { TopBar } from './components/TopBar';
import { TreeView } from './components/TreeView';
import { bgStyle } from './lib/sprites';
import { applyTheme } from './lib/themes';
import { count } from './lib/tree';
import { useAppState } from './store';
import { closeModal, closePop, useUI, useView } from './ui';

function Header() {
  const S = useAppState();
  const root = S.active ? S.nodes[S.active] : null;
  let txt = '', pct = 0;
  if (root) {
    const [d, t] = count(S, root.id);
    let gd = 0, gt = 0;
    S.roots.forEach(r => { const [a, b] = count(S, r); gd += a; gt += b; });
    txt = `${d}/${t}` + (S.roots.length > 1 ? `  (total ${gd}/${gt})` : '');
    pct = t ? Math.round(d / t * 100) : 0;
  }
  return (
    <div id="titlebar">
      <div id="wtitle">{root ? 'Succès – ' + root.title : 'Succès'}</div>
      <div id="wprog"><span id="ptxt">{txt}</span><div id="bar"><div id="barfill" style={{ width: pct + '%' }} /></div></div>
    </div>
  );
}

export default function App() {
  const { modal } = useUI();
  const page = useView();

  const theme = useAppState().prefs.theme;
  useEffect(() => { applyTheme(theme); }, [theme]); // le thème peut changer depuis un autre appareil
  useEffect(() => { // fond « terre » de la page
    Object.assign(document.body.style, bgStyle('dirt', .78, 'fixed,fixed'));
  }, []);
  useEffect(() => {
    const kd = (e: KeyboardEvent) => { if (e.key === 'Escape') { closePop(); closeModal(); } };
    document.addEventListener('keydown', kd);
    return () => document.removeEventListener('keydown', kd);
  }, []);
  useEffect(() => { if (!modal) Cloud.flush(); }, [modal]); // applique une version du cloud arrivée pendant qu'une fenêtre était ouverte

  return (
    <>
      <TopBar />
      <RemindBar />
      {page === 'gifts' ? <Gifts /> : page === 'body' ? <Body /> : <>
      <div id="win">
        <Tabs />
        <div id="frame">
          <Header />
          <div id="main">
            <TreeView />
            <div id="side"><Quests /><Todos /></div>
          </div>
          <div id="groc"><Groceries /><RecipeBook /></div>
          <Menu />
          <div id="duo"><Ideas /><Reminders /></div>
          <Money />
          <Counter cfg={SMOKE_CFG} />
          <Counter cfg={MALICE_CFG} />
        </div>
      </div>
      <div id="foot">Clique sur un succès : V = réalisé, X = abandonné · Glisse un succès sur un autre : au centre = sous-succès, bord haut/bas = même niveau · Glisse le fond pour te déplacer · Quêtes : clique pour cocher, elles se réinitialisent seules · Chaque réalisation rapporte des Kekocoins à dépenser dans la boutique</div>
      </>}
      <LinkBar /><Tooltip /><Pop /><Modal /><Toasts /><Floats />
    </>
  );
}

import { useEffect, useRef, useState } from 'react';
import { exportData, importFile, openShop, resetAll } from '../actions';
import { Cloud, useCloudStatus } from '../cloud/cloud';
import { giftURL, spriteURL } from '../lib/sprites';
import { useAppState } from '../store';
import { closePop, dnd, openModal, setView, tip, useBumps, useView } from '../ui';
import { Coin } from './Icons';
import { ThemeWheel } from './ThemeWheel';

function Wallet() {
  const S = useAppState();
  const bump = useBumps();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { // petit rebond à chaque gain / dépense
    const w = ref.current; if (!w || !bump) return;
    w.classList.remove('bump'); void w.offsetWidth; w.classList.add('bump');
  }, [bump]);
  return (
    <div id="wallet" ref={ref} title="Ouvrir la boutique de récompenses" onClick={openShop}>
      <Coin size={40} />
      <span id="wnum" style={S.coins < 0 ? { color: '#ff6b6b' } : undefined}>{S.coins.toLocaleString('fr-FR')}</span>
      <small>Kekocoins</small>
    </div>
  );
}

function BurgerMenu() {
  const cs = useCloudStatus();
  const [open, setOpen] = useState(false);
  const cur = useView();
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const pd = (e: PointerEvent) => { if (!(e.target as Element).closest('#burgerwrap')) setOpen(false); };
    const kd = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', pd); document.addEventListener('keydown', kd);
    return () => { document.removeEventListener('pointerdown', pd); document.removeEventListener('keydown', kd); };
  }, []);

  const local = location.protocol === 'file:';
  const hh = cs.last ? cs.last.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
  const who = (cs.user && (cs.user.email || cs.user.name)) || '';
  let txt = '', btn = '';
  if (cs.state === 'load') txt = '☁ Chargement de la synchronisation…';
  else if (cs.state === 'na') txt = '☁ Synchronisation indisponible' + (local ? ' : ouvre la page depuis son adresse web pour te connecter.' : ' (pas de connexion ?).');
  else if (cs.state === 'out') { txt = '☁ Non connecté : tes données restent sur cet appareil.'; btn = 'Se connecter avec Google'; }
  else {
    if (cs.state === 'sync') txt = '☁ Synchronisation… ' + who;
    else if (cs.state === 'ok') txt = '☁ Synchronisé' + (hh ? ' à ' + hh : '') + (who ? ' · ' + who : '');
    else txt = '☁ Erreur : ' + cs.msg + ' (nouvel essai automatique)';
    btn = 'Se déconnecter';
  }
  const disabled = cs.state === 'out' && local;
  if (disabled) txt += ' (impossible depuis un fichier local)';

  return (
    <div id="burgerwrap">
      <button className="btn" id="burger" title="Menu" aria-label="Menu" aria-expanded={open} aria-controls="menu" data-sync={cs.state}
        onClick={e => { e.stopPropagation(); closePop(); setOpen(o => !o); }}><span className="bars" /></button>
      <div id="menu" hidden={!open} onClick={e => { const t = e.target as Element; if (t.closest('button') && !t.closest('.wheel')) setOpen(false); }}>
        <div id="syncbox">
          <div id="synctxt">{txt}</div>
          <button className="btn gold" id="bAuth" hidden={!btn} disabled={disabled} onClick={() => { if (cs.user) void Cloud.signOut(); else void Cloud.signIn(); }}>{btn}</button>
        </div>
        <ThemeWheel />
        {cur !== 'main' && <button className="btn" id="bHome" onClick={() => setView('main')}>🏠 Page principale</button>}
        {cur !== 'gifts' && <button className="btn" id="bGifts" onClick={() => setView('gifts')}>🎄 Liste du lutin sérieux</button>}
        {cur !== 'body' && <button className="btn" id="bBody" onClick={() => setView('body')}>⚖️ Suivi poids &amp; taille</button>}
        <button className="btn" id="bHistory" onClick={() => openModal({ kind: 'history' })}>📜 Historique</button>
        <button className="btn" id="bExport" onClick={exportData}>💾 Exporter</button>
        <button className="btn" id="bImport" onClick={() => file.current?.click()}>📂 Importer</button>
        <button className="btn danger" id="bReset" onClick={resetAll}>🗑 Tout effacer</button>
      </div>
      <input ref={file} type="file" id="fImport" accept="application/json,.json" hidden
        onChange={e => { const f = e.target.files?.[0]; const inp = e.target; if (f) importFile(f, () => { inp.value = ''; }); }} />
    </div>
  );
}

export function TopBar() {
  return (
    <div id="topbar">
      <div id="brand">⛏ <b>Autopilot</b></div>
      <div id="newblock" draggable title="Glisse ce bloc sur un succès pour créer un nouveau succès à cet endroit (ou sur un onglet)"
        onDragStart={e => { dnd.cur = { kind: 'new' }; e.dataTransfer.setData('text/plain', 'new'); e.dataTransfer.effectAllowed = 'copy'; tip.hide(); closePop(); }}>
        <div className="node static"><div className="face"><div className="ico"><img className="pix" draggable={false} alt="" src={spriteURL('star')} /></div></div></div>
        <span>Glisse-moi sur un<br />succès pour en créer</span>
      </div>
      <Wallet />
      <button className="btn shopbtn" id="bShop" title="Boutique de récompenses" aria-label="Boutique de récompenses" onClick={openShop}>
        <span className="gift"><img className="cn" width={48} height={48} alt="" src={giftURL()} /><Coin size={24} className="gc" /></span>
      </button>
      <div id="spacer" />
      <BurgerMenu />
    </div>
  );
}

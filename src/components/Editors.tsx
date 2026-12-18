import { useRef, useState } from 'react';
import { removeLink } from '../actions';
import type { Frame, Icon, Period, ThemeKey, Zone } from '../types';
import { mutate, useAppState } from '../store';
import { PER, PERIODS } from '../lib/periods';
import { REW } from '../lib/state';
import { THEMES, THEME_KEYS } from '../lib/sprites';
import { attach, rootOf } from '../lib/tree';
import { uid } from '../lib/util';
import { closeModal, openModal } from '../ui';
import { Block, shake } from './Icons';
import { IconPicker } from './IconPicker';

/* ---------- succès ---------- */
export function NodeEditor({ mode, id, target, zone }: { mode: 'new' | 'edit'; id?: string; target?: string; zone?: Zone }) {
  const S = useAppState();
  const n = mode === 'edit' && id ? S.nodes[id] : null;
  const edit = !!n;
  const isRoot = edit ? !n!.parent : !target;
  const [title, setTitle] = useState(n ? n.title : '');
  const [desc, setDesc] = useState(n ? n.desc : '');
  const [icon, setIcon] = useState<Icon>(n ? { ...n.icon } : { t: 'px', v: 'star' });
  const [frame, setFrame] = useState<Frame>(n ? n.frame : 'task');
  const [rewardTxt, setRewardTxt] = useState(String(n ? n.reward : REW.task));
  const [bg, setBg] = useState<ThemeKey>(n ? n.bg : 'stone');
  const ti = useRef<HTMLInputElement>(null);

  const save = () => {
    const t = title.trim();
    if (!t) { shake(ti.current); return; }
    const d = desc.trim();
    const reward = Math.max(0, Math.min(99999, Math.floor(Number(rewardTxt) || 0)));
    mutate(D => {
      if (edit && id && D.nodes[id]) {
        const x = D.nodes[id];
        Object.assign(x, { title: t, desc: d, icon, frame, reward: x.parent ? reward : 0 });
        if (isRoot) x.bg = bg;
      } else if (!edit) {
        const nid = uid();
        D.nodes[nid] = { id: nid, title: t, desc: d, icon, frame, status: 'todo', doneAt: null, parent: null, children: [], bg, paid: 0, needs: [], reward: target ? reward : 0 };
        if (target && D.nodes[target]) attach(D, nid, target, zone || 'child'); else D.roots.push(nid);
        D.active = rootOf(D, nid);
      }
    });
    closeModal();
  };
  const frames: Array<[Frame, string]> = [['task', 'Tâche'], ['goal', 'Objectif'], ['challenge', 'Défi']];
  return (
    <>
      <h2>{edit ? 'Modifier le succès' : (isRoot ? 'Nouvelle branche' : 'Nouveau succès')}</h2>
      <div className="prevrow">
        <Block icon={icon} frame={frame} />
        <div style={{ flex: 1 }}>
          <label>Titre</label>
          <input ref={ti} className="mc" maxLength={80} value={title} autoFocus placeholder="Ex. : Courir 5 km"
            onChange={e => setTitle(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }} />
        </div>
      </div>
      <label>Description (affichée au survol)</label>
      <textarea className="mc" maxLength={600} value={desc} onChange={e => setDesc(e.target.value)} />
      <label>Forme du bloc</label>
      <div className="frames">
        {frames.map(([k, l]) => <button key={k} type="button" className={'btn' + (k === frame ? ' sel' : '')} onClick={() => setFrame(k)}>{l}</button>)}
      </div>
      {!isRoot && <><label>Kekocoins à gagner</label>
      <input id="rewardIn" className="mc" type="number" min={0} max={99999} step={1} value={rewardTxt} style={{ maxWidth: 140 }}
        onChange={e => setRewardTxt(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }} /></>}
      {edit && n && n.needs.length > 0 && <>
        <label>Prérequis supplémentaires (liaisons)</label>
        <div className="needs">{n.needs.map(i => S.nodes[i] && <span key={i} className="need">🔗 {S.nodes[i].title}<button type="button" title="Retirer la liaison" aria-label="Retirer la liaison" onClick={() => removeLink(n.id, i)}>✕</button></span>)}</div>
      </>}
      {isRoot && (
        <>
          <label>Décor de fond de cet arbre</label>
          <select className="mc" value={bg} onChange={e => setBg(e.target.value as ThemeKey)}>
            {THEME_KEYS.map(k => <option key={k} value={k}>{THEMES[k].n}</option>)}
          </select>
        </>
      )}
      <IconPicker icon={icon} onChange={setIcon} />
      <div className="mbtns">
        <button className="btn" onClick={closeModal}>Annuler</button>
        <button className="btn gold" onClick={save}>Enregistrer</button>
      </div>
    </>
  );
}

/* ---------- quêtes ---------- */
export function QuestEditor({ id, period }: { id?: string; period?: Period }) {
  const S = useAppState();
  const q = id ? S.quests.find(x => x.id === id) : undefined;
  const edit = !!q;
  const [title, setTitle] = useState(q ? q.title : '');
  const [desc, setDesc] = useState(q ? q.desc : '');
  const [icon, setIcon] = useState<Icon>(q ? { ...q.icon } : { t: 'px', v: 'flame' });
  const [per, setPer] = useState<Period>(q ? q.period : (period || 'daily'));
  const ti = useRef<HTMLInputElement>(null);

  const save = () => {
    const t = title.trim();
    if (!t) { shake(ti.current); return; }
    mutate(D => {
      if (edit) {
        const x = D.quests.find(y => y.id === id);
        if (x) {
          if (x.period !== per) { x.last = null; x.streak = 0; x.pLast = null; x.pStreak = 0; }
          Object.assign(x, { title: t, desc: desc.trim(), icon, period: per });
        }
      } else {
        D.quests.push({ id: uid(), title: t, desc: desc.trim(), icon, period: per, last: null, streak: 0, pLast: null, pStreak: 0, total: 0 });
      }
    });
    closeModal();
  };
  const del = () => {
    if (q && confirm(`Supprimer la quête « ${q.title} » ?`)) { mutate(D => { D.quests = D.quests.filter(x => x.id !== q.id); }); closeModal(); }
  };
  return (
    <>
      <h2>{edit ? 'Modifier la quête' : 'Nouvelle quête'}</h2>
      <div className="prevrow">
        <Block icon={icon} />
        <div style={{ flex: 1 }}>
          <label>Titre</label>
          <input ref={ti} className="mc" maxLength={80} value={title} autoFocus placeholder="Ex. : Boire 2 L d’eau"
            onChange={e => setTitle(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }} />
        </div>
      </div>
      <label>Description (affichée au survol)</label>
      <textarea className="mc" maxLength={600} value={desc} onChange={e => setDesc(e.target.value)} />
      <label>Fréquence</label>
      <div className="frames">
        {PERIODS.map(k => <button key={k} type="button" className={'btn' + (k === per ? ' sel' : '')} onClick={() => setPer(k)}>{PER[k].s}</button>)}
      </div>
      <div style={{ fontSize: 19, color: '#505050', marginTop: 6 }}>Se réinitialise {PER[per].r}.</div>
      <IconPicker icon={icon} onChange={setIcon} />
      <div className="mbtns">
        {edit && <button className="btn danger" style={{ marginRight: 'auto' }} onClick={del}>🗑 Supprimer</button>}
        <button className="btn" onClick={closeModal}>Annuler</button>
        <button className="btn gold" onClick={save}>Enregistrer</button>
      </div>
    </>
  );
}

/* ---------- récompenses de la boutique ---------- */
export function ShopEditor({ id }: { id?: string }) {
  const S = useAppState();
  const it = id ? S.shop.find(x => x.id === id) : undefined;
  const edit = !!it;
  const [title, setTitle] = useState(it ? it.title : '');
  const [desc, setDesc] = useState(it ? it.desc : '');
  const [price, setPrice] = useState(String(it ? it.price : 10));
  const [icon, setIcon] = useState<Icon>(it ? { ...it.icon } : { t: 'emoji', v: '🎁' });
  const ti = useRef<HTMLInputElement>(null), pr = useRef<HTMLInputElement>(null);
  const back = () => openModal({ kind: 'shop' });

  const save = () => {
    const t = title.trim();
    if (!t) { shake(ti.current); return; }
    const p = Math.floor(Number(price));
    if (!(p >= 1)) { shake(pr.current); return; }
    const v = { title: t, desc: desc.trim(), icon, price: Math.min(99999, p) };
    mutate(D => {
      const x = id ? D.shop.find(s => s.id === id) : undefined;
      if (x) Object.assign(x, v); else D.shop.push({ id: uid(), count: 0, ...v });
    });
    back();
  };
  const del = () => {
    if (it && confirm(`Supprimer « ${it.title} » de la boutique ?`)) { mutate(D => { D.shop = D.shop.filter(x => x.id !== it.id); }); back(); }
  };
  return (
    <>
      <h2>{edit ? 'Modifier la récompense' : 'Nouvelle récompense'}</h2>
      <div className="prevrow">
        <Block icon={icon} frame="goal" />
        <div style={{ flex: 1 }}>
          <label>Récompense</label>
          <input ref={ti} className="mc" maxLength={80} value={title} autoFocus placeholder="Ex. : Un bon resto"
            onChange={e => setTitle(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }} />
        </div>
      </div>
      <label>Description (facultative)</label>
      <textarea className="mc" maxLength={300} value={desc} onChange={e => setDesc(e.target.value)} />
      <label>Prix en Kekocoins</label>
      <input ref={pr} className="mc" type="number" min={1} max={99999} step={1} value={price} style={{ maxWidth: 140 }}
        onChange={e => setPrice(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); save(); } }} />
      <IconPicker icon={icon} onChange={setIcon} />
      <div className="mbtns">
        {edit && <button className="btn danger" style={{ marginRight: 'auto' }} onClick={del}>🗑 Supprimer</button>}
        <button className="btn" onClick={back}>Annuler</button>
        <button className="btn gold" onClick={save}>Enregistrer</button>
      </div>
    </>
  );
}

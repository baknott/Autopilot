import { useRef, useState } from 'react';
import type { Icon } from '../types';
import { EMOJIS, SPR } from '../lib/sprites';
import { IconView } from './Icons';

const same = (a: Icon, b: Icon) => a.t === b.t && a.v === b.v;

export function IconPicker({ icon, onChange }: { icon: Icon; onChange: (i: Icon) => void }) {
  const [custom, setCustom] = useState<Icon | null>(icon.t === 'img' ? icon : null);
  const fileRef = useRef<HTMLInputElement>(null);

  const upload = (f: File) => {
    const rd = new FileReader();
    rd.onload = () => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas'); c.width = c.height = 32;
        const g = c.getContext('2d')!;
        const s = Math.max(32 / im.width, 32 / im.height), w = im.width * s, h = im.height * s;
        g.drawImage(im, (32 - w) / 2, (32 - h) / 2, w, h);
        const ic: Icon = { t: 'img', v: c.toDataURL('image/png') };
        setCustom(ic); onChange(ic);
      };
      im.src = String(rd.result);
    };
    rd.readAsDataURL(f);
  };
  const btn = (ic: Icon, key: string) => (
    <button key={key} type="button" className={'ib' + (same(ic, icon) ? ' sel' : '')} onClick={() => onChange(ic)}><IconView icon={ic} /></button>
  );
  return (
    <>
      <label>Icône</label>
      <div className="grid">
        {Object.keys(SPR).map(k => btn({ t: 'px', v: k }, 'p' + k))}
        {EMOJIS.map(k => btn({ t: 'emoji', v: k }, 'e' + k))}
        {custom && btn(custom, 'custom')}
      </div>
      <button type="button" className="btn" style={{ marginTop: 8 }} onClick={() => fileRef.current?.click()}>Importer ma propre image…</button>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={e => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
    </>
  );
}

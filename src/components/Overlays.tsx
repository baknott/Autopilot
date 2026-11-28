import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { kc } from '../lib/state';
import { removeToast, useFloats, useTip, useToasts, type ToastItem } from '../ui';
import { Block, Coin } from './Icons';

export function Tooltip() {
  const t = useTip();
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const e = ref.current; if (!e || t.content == null) return;
    const w = e.offsetWidth, h = e.offsetHeight;
    let x = t.x + 18, y = t.y + 10;
    if (x + w > innerWidth - 8) x = t.x - w - 14;
    if (y + h > innerHeight - 8) y = innerHeight - h - 8;
    e.style.left = Math.max(4, x) + 'px'; e.style.top = Math.max(4, y) + 'px';
  }, [t]);
  return <div id="tip" ref={ref} style={{ display: t.content != null ? 'block' : 'none' }}>{t.content}</div>;
}

function ToastView({ t }: { t: ToastItem }) {
  const [out, setOut] = useState(false);
  useEffect(() => {
    const a = setTimeout(() => setOut(true), 3800), b = setTimeout(() => removeToast(t.id), 4200);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [t.id]);
  const g = t.gain;
  return (
    <div className={'toast' + (out ? ' out' : '')}>
      <Block icon={t.node.icon} frame={t.node.frame || 'task'} done />
      <div className="tx">
        <div className="t1">{t.label}</div>
        <div className="t2">{t.node.title}</div>
        {g ? <div className="t3">{(g > 0 ? '+' : '−') + Math.abs(g)}<Coin size={22} />{kc(g)}</div> : null}
      </div>
    </div>
  );
}
export function Toasts() {
  const list = useToasts();
  return <div id="toasts">{list.map(t => <ToastView key={t.id} t={t} />)}</div>;
}

/** +N / −N flottants au-dessus de l'élément cliqué. */
export function Floats() {
  const list = useFloats();
  return <>{list.map(f => (
    <div key={f.id} className={'fcoin' + (f.g < 0 ? ' neg' : '')} style={{ left: f.left, top: f.top }}>{(f.g > 0 ? '+' : '−') + Math.abs(f.g)}<Coin size={26} /></div>
  ))}</>;
}

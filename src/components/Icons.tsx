import type { ReactNode } from 'react';
import type { Frame, Icon } from '../types';
import { coinURL, okIcon, spriteURL } from '../lib/sprites';

export function IconView({ icon }: { icon: Icon }) {
  const ic = okIcon(icon);
  if (ic.t === 'emoji') return <span className="emo">{ic.v}</span>;
  return <img className="pix" draggable={false} alt="" src={ic.t === 'px' ? spriteURL(ic.v) : ic.v} />;
}

export function Coin({ size, className }: { size: number; className?: string }) {
  return <img className={'cn' + (className ? ' ' + className : '')} width={size} height={size} src={coinURL()} alt="" draggable={false} />;
}

export function RewardLine({ text }: { text: string }) {
  return <div className="rwl"><Coin size={22} />{text}</div>;
}

/** Bloc de succès « statique » (aperçus, quêtes, toasts, boutique). */
export function Block({ icon, frame = 'task', done, small, children }: { icon: Icon; frame?: Frame; done?: boolean; small?: boolean; children?: ReactNode }) {
  return (
    <div className={'node static' + (small ? ' sm' : '') + ' ' + frame + (done ? ' done' : '')}>
      <div className="face"><div className="ico"><IconView icon={icon} /></div>{children}</div>
    </div>
  );
}

export function shake(e: HTMLElement | null) {
  if (!e) return;
  e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); e.focus();
}

import { buyItem } from '../actions';
import { kc } from '../lib/state';
import { useAppState } from '../store';
import { closeModal, openModal } from '../ui';
import { Block, Coin } from './Icons';

export function Shop() {
  const S = useAppState();
  return (
    <>
      <h2>Boutique de récompenses</h2>
      <div id="shopbal" style={S.coins < 0 ? { color: '#b02020' } : undefined}>
        <Coin size={40} /><span>{S.coins.toLocaleString('fr-FR') + ' ' + kc(S.coins)}</span>
      </div>
      <div className="shophint">Dépense tes Kekocoins pour t’offrir les récompenses que tu as choisies toi-même.</div>
      {!S.shop.length && <div className="shophint">La boutique est vide : ajoute ta première récompense !</div>}
      {S.shop.map(it => {
        const ok = S.coins >= it.price;
        return (
          <div className="shopitem" key={it.id}>
            <Block icon={it.icon} frame="goal" small />
            <div className="si">
              <div className="sn">{it.title}</div>
              {it.desc && <div className="sd">{it.desc}</div>}
              {it.count > 0 && <div className="sc">Obtenue {it.count} fois</div>}
            </div>
            <div className="price">{it.price}<Coin size={24} /></div>
            <button className="btn gold" disabled={!ok} title={ok ? '' : 'Pas assez de Kekocoins'} onClick={() => buyItem(it.id)}>Acheter</button>
            <button className="qedit" title="Modifier" onClick={() => openModal({ kind: 'shopEdit', id: it.id })}>✎</button>
          </div>
        );
      })}
      {S.log.length > 0 && (
        <>
          <label>Dernières récompenses obtenues</label>
          {S.log.slice(-6).reverse().map(l => (
            <div className="logl" key={l.id}>{new Date(l.t).toLocaleDateString('fr-FR') + ' · ' + l.title + ' (−' + l.price + ')'}</div>
          ))}
        </>
      )}
      <div className="mbtns">
        <button className="btn gold" onClick={() => openModal({ kind: 'shopEdit' })}>+ Nouvelle récompense</button>
        <button className="btn" onClick={closeModal}>Fermer</button>
      </div>
    </>
  );
}

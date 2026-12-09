import { setTheme } from '../actions';
import { THEME_LIST } from '../lib/themes';
import { useAppState } from '../store';

/** Roue de choix du thème : un clic sur une pastille change le thème (enregistré sur le compte). */
export function ThemeWheel() {
  const S = useAppState();
  const cur = THEME_LIST.find(t => t.id === S.prefs.theme) ?? THEME_LIST[0];
  const R = 46, C = 66; // rayon et centre (px)
  return (
    <div className="wheelbox">
      <div className="wheelhead">Thème</div>
      <div className="wheel" role="radiogroup" aria-label="Thème graphique">
        {THEME_LIST.map((t, i) => {
          const a = -Math.PI / 2 + i * 2 * Math.PI / THEME_LIST.length;
          return (
            <button key={t.id} type="button" role="radio" aria-checked={t.id === cur.id} aria-label={t.name} title={t.name}
              className={t.id === cur.id ? 'on' : ''} data-theme-id={t.id}
              style={{ left: C + R * Math.cos(a), top: C + R * Math.sin(a), background: `linear-gradient(135deg,${t.swatch[0]} 0 50%,${t.swatch[1]} 50% 100%)` }}
              onClick={() => setTheme(t.id)} />
          );
        })}
      </div>
      <div className="wheelname">{cur.name}</div>
    </div>
  );
}

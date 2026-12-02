import type { Ingredient, Recipe } from '../types';
import { ingId, mkIngredient } from './ingredients';
import { hash } from './util';

/* Recettes de départ (nettoyées à partir de ta liste). Chaque accompagnement est une recette à part :
   pour « frites + moules », coche simplement « Frites » et « Moules ». Modifie-les librement dans l'appli. */
const RAW: Array<[string, string[]]> = [
  ['Frites', ['frites']],
  ['Mozza sticks et compagnie', ['mozzarella sticks']],
  ['Poulet pané', ['poulet pané']],
  ['Poulet rôti', ['poulet rôti']],
  ['Rôti de bœuf', ['rôti de bœuf']],
  ['Moules', ['moules']],
  ['Purée de pommes de terre', ['pommes de terre']],
  ['Boudin noir, sauce jus d’oignons', ['boudin noir', 'oignons']],
  ['Boudin blanc, sauce jus d’oignons', ['boudin blanc', 'oignons']],
  ['Poulet aux champignons', ['poulet', 'champignons']],
  ['Haricots à la crème', ['haricots verts', 'crème fraîche']],
  ['Purée de patate douce', ['patate douce']],
  ['Poisson pané', ['poisson pané']],
  ['Émincé végétal', ['émincé végétal']],
  ['Burger maison', ['pains à burger', 'steak haché']],
  ['Pizza maison', ['crème fraîche', 'jambon', 'herbes', 'olives', 'mozzarella', 'champignons']],
  ['Pâtes bolognaise', ['pâtes', 'viande hachée', 'sauce tomate']],
  ['Pâtes carbonara', ['pâtes', 'lardons', 'crème fraîche']],
  ['Pâtes pesto', ['pâtes', 'pesto']],
  ['Pâtes sauce tomate, olives et ail', ['pâtes', 'sauce tomate', 'olives noires', 'olives vertes', 'ail']],
  ['Pâtes truite et asperges', ['pâtes', 'truite', 'asperges']],
  ['Ratatouille', ['tomates', 'courgettes', 'aubergines', 'oignons', 'ail']],
  ['Riz et poisson', ['riz', 'poisson']],
  ['Semoule et poisson', ['semoule', 'poisson']],
  ['Semoule et poisson pané', ['semoule', 'poisson pané']],
  ['Riz cantonais (restes)', ['riz', 'œufs', 'petits pois', 'jambon']],
  ['Riz aux crevettes', ['riz', 'ail', 'crevettes', 'oignons verts', 'petits pois']],
  ['Croûtons maison', ['pain']],
  ['Soupe de maïs', ['maïs']],
  ['Soupe de légumes', ['légumes pour soupe']],
  ['Soupe à l’oignon', ['oignons', 'fromage râpé']],
  ['Soupe à la tomate', ['tomates']],
  ['Quenelles', ['quenelles', 'champignons', 'riz']],
  ['Bouchées à la reine', ['quenelles', 'poulet', 'champignons', 'croûtes feuilletées', 'crème fraîche', 'bouillon']],
  ['Rouleaux de printemps', ['feuilles de riz', 'salade', 'concombre', 'carottes', 'menthe', 'crevettes']],
  ['Soupe pékinoise', ['sauce soja claire', 'sauce soja foncée', 'vermicelles de riz', 'champignons noirs', 'shiitakés', 'œufs', 'maïzena']],
  ['Salade de mâche', ['mâche', 'moutarde', 'huile', 'maggi', 'paprika', 'persillade']],
  ['Cheese bread', ['pain', 'fromage râpé']],
  ['Courgettes farcies', ['courgettes', 'farce', 'mozzarella', 'riz']],
  ['Baguette flambée', ['baguette', 'crème épaisse', 'fromage blanc', 'lardons', 'oignons']],
  ['Feuilleté flambé', ['pâte feuilletée', 'crème épaisse', 'fromage blanc', 'lardons', 'oignons']],
  ['Poisson beurre blanc et riz', ['poisson', 'beurre blanc', 'riz']],
  ['Tartare de bœuf', ['viande à tartare', 'œufs', 'échalotes', 'cornichons']],
  ['Risotto', ['riz à risotto', 'champignons', 'jambon fumé', 'crevettes', 'petits pois']],
  ['Riz sauté aux crevettes', ['riz', 'beurre d’ail', 'crevettes', 'petits pois', 'oignons verts', 'poireau']],
];

/** Recettes + catalogue d'ingrédients de départ (identifiants déterminés par le contenu : identiques sur tous les appareils). */
export function seedData(): { recipes: Recipe[]; ingredients: Ingredient[] } {
  const ing = new Map<string, Ingredient>();
  const recipes = RAW.map(([title, names]): Recipe => {
    const ids = names.map(n => { const i = mkIngredient(n); if (!ing.has(i.id)) ing.set(i.id, i); return i.id; });
    return { id: 'r-' + hash(title), title, ingredients: [...new Set(ids)] };
  });
  return { recipes, ingredients: [...ing.values()] };
}
export { ingId };

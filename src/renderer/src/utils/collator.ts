/**
 * Comparateur alphabétique français, créé une seule fois.
 * `a.localeCompare(b, 'fr')` reconstruit les règles de tri à chaque appel :
 * trier ~500 sorts en fait des milliers, ce qui coûte cher sur téléphone.
 */
const collator = new Intl.Collator('fr')

export const compareFr = (a: string, b: string): number => collator.compare(a, b)

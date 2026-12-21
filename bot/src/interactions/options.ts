const MAX_OPTIONS = 25;
const MAX_OPTION_LENGTH = 100;

const transliterations: Record<string, string[]> = {
  а: ['a'],
  б: ['b'],
  в: ['v'],
  г: ['g'],
  ѓ: ['g', 'gj'],
  д: ['d'],
  е: ['e'],
  ж: ['z', 'zh'],
  з: ['z'],
  ѕ: ['z', 'dz'],
  и: ['i'],
  ј: ['j'],
  к: ['k'],
  ќ: ['k', 'kj'],
  л: ['l'],
  љ: ['l', 'lj'],
  м: ['m'],
  н: ['n'],
  њ: ['n', 'nj'],
  о: ['o'],
  п: ['p'],
  р: ['r'],
  с: ['s'],
  т: ['t'],
  у: ['u'],
  ф: ['f'],
  х: ['h'],
  ц: ['c'],
  ч: ['c', 'ch'],
  џ: ['d', 'dz', 'dzh', 'dj'],
  ш: ['s', 'sh'],
};

const matchesFromStart = (text: string, term: string): boolean => {
  if (term === '') {
    return true;
  }

  const letter = text.at(0);

  return (
    letter !== undefined &&
    [letter, ...(transliterations[letter] ?? [])].some(
      (variant) =>
        variant.startsWith(term) ||
        (term.startsWith(variant) &&
          matchesFromStart(text.slice(1), term.slice(variant.length))),
    )
  );
};

export const matchesTerm = (text: string, term: string) => {
  const normalizedText = text.toLowerCase();
  const normalizedTerm = term.trim().toLowerCase();

  return (
    normalizedTerm === '' ||
    Array.from(normalizedText).some((_, index) =>
      matchesFromStart(normalizedText.slice(index), normalizedTerm),
    )
  );
};

export const createOptions = (names: string[], term: string) => {
  const matches = names
    .filter((name) => matchesTerm(name, term))
    .map((name) => name.slice(0, MAX_OPTION_LENGTH));

  return [...new Set(matches)]
    .slice(0, MAX_OPTIONS)
    .map((name) => ({ name, value: name }));
};

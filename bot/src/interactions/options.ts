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

export const matchesTerm = (text: string, term: string) => {
  const normalizedTerm = term.trim().toLowerCase();

  if (normalizedTerm === '') {
    return true;
  }

  // How much of the term each match in progress has consumed. Tracking these
  // together keeps ambiguous transliterations from backtracking.
  let offsets = new Set<number>();

  for (const letter of text.toLowerCase()) {
    const nextOffsets = new Set<number>();

    // A match can start at any letter.
    offsets.add(0);

    for (const offset of offsets) {
      const remaining = normalizedTerm.slice(offset);

      for (const variant of [letter, ...(transliterations[letter] ?? [])]) {
        if (variant.startsWith(remaining)) {
          return true;
        }

        if (remaining.startsWith(variant)) {
          nextOffsets.add(offset + variant.length);
        }
      }
    }

    offsets = nextOffsets;
  }

  return false;
};

export const createOptions = (names: string[], term: string) => {
  const matches = names
    .filter((name) => matchesTerm(name, term))
    .map((name) => name.slice(0, MAX_OPTION_LENGTH));

  return [...new Set(matches)]
    .slice(0, MAX_OPTIONS)
    .map((name) => ({ name, value: name }));
};

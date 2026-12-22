import { type AutocompleteInteraction } from 'discord.js';
import { setTimeout } from 'node:timers/promises';

import { getQuestionNames } from '../data/questions.js';
import { errors } from '../translations/errors.js';
import { logError } from '../utils/logger.js';
import { createOptions } from './options.js';

// Discord drops autocomplete responses after 3 seconds.
const RESPONSE_TIMEOUT = 2_000;

const loadNames = async () => {
  try {
    return await getQuestionNames();
  } catch (error) {
    logError(errors.autocompleteError('question'), error);

    return [];
  }
};

export const handleFaqAutocomplete = async (
  interaction: AutocompleteInteraction,
) => {
  const timeout = new AbortController();
  // A slow request keeps loading in the background and fills the cache.
  const names = await Promise.race([
    loadNames(),
    setTimeout<string[]>(RESPONSE_TIMEOUT, [], { signal: timeout.signal }),
  ]);
  timeout.abort();

  await interaction.respond(
    createOptions(names, interaction.options.getFocused()),
  );
};

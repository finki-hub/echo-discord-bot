import { type AutocompleteInteraction } from 'discord.js';

import { getQuestionNames } from '../data/questions.js';
import { createOptions } from './options.js';

export const handleFaqAutocomplete = async (
  interaction: AutocompleteInteraction,
) => {
  const names = await getQuestionNames();

  await interaction.respond(
    createOptions(names, interaction.options.getFocused()),
  );
};

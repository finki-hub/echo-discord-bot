import {
  type AutocompleteInteraction,
  type ChatInputCommandInteraction,
} from 'discord.js';

import { errors } from '../translations/errors.js';
import { labels } from '../translations/labels.js';
import { getCommand } from '../utils/commands.js';
import { logError, logger } from '../utils/logger.js';
import { handleFaqAutocomplete } from './questions.js';

export const handleChatInputCommand = async (
  interaction: ChatInputCommandInteraction,
) => {
  try {
    await interaction.deferReply();
  } catch (error) {
    logError(errors.commandExecutionFailed(interaction.commandName), error);

    return;
  }

  logger.info(
    `[${labels.chat}] ${interaction.user.tag}: ${interaction.toString()} [${
      interaction.channel === null || interaction.channel.isDMBased()
        ? labels.dm
        : labels.guild
    }]`,
  );

  try {
    const command = await getCommand(interaction.commandName);

    if (command === undefined) {
      await interaction.editReply(errors.commandError);

      return;
    }

    await command.execute(interaction);
  } catch (error) {
    logError(errors.commandExecutionFailed(interaction.commandName), error);

    try {
      await interaction.editReply(errors.commandError);
    } catch (replyError) {
      logError(
        errors.commandExecutionFailed(interaction.commandName),
        replyError,
      );
    }
  }
};

const autocompleteHandlers: Record<
  string,
  (argument: AutocompleteInteraction) => Promise<void>
> = {
  question: handleFaqAutocomplete,
};

export const handleAutocompleteCommand = async (
  interaction: AutocompleteInteraction,
) => {
  const option = interaction.options.getFocused(true);

  logger.info(
    `[${labels.autocomplete}] ${interaction.user.tag}: ${option.name} [${
      interaction.channel === null || interaction.channel.isDMBased()
        ? labels.dm
        : labels.guild
    }]`,
  );

  try {
    await autocompleteHandlers[option.name]?.(interaction);
  } catch (error) {
    logError(errors.autocompleteError(option.name), error);
  }
};

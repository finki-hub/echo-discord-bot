import {
  type ChatInputCommandInteraction,
  SlashCommandBuilder,
} from 'discord.js';

import { getAllQuestionNames } from '../data/questions.js';
import { commands } from '../translations/commands.js';
import { errors } from '../translations/errors.js';
import { logError } from '../utils/logger.js';
import { splitLines } from '../utils/messages.js';

const name = 'list';

export const data = new SlashCommandBuilder()
  .setName(name)
  .setDescription(commands[name]);

export const execute = async (interaction: ChatInputCommandInteraction) => {
  const names = await getAllQuestionNames();

  const [firstMessage, ...remainingMessages] = splitLines(
    names.map((question, index) => `${index + 1}. ${question}`),
  );

  await interaction.editReply(firstMessage ?? errors.noQuestions);

  try {
    for (const message of remainingMessages) {
      await interaction.followUp(message);
    }
  } catch (error) {
    // Keep the messages that were already sent.
    logError(errors.commandExecutionFailed(name), error);
  }
};

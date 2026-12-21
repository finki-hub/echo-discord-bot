import {
  type ChatInputCommandInteraction,
  SlashCommandBuilder,
} from 'discord.js';

import { getAllQuestions } from '../data/questions.js';
import { commands } from '../translations/commands.js';
import { errors } from '../translations/errors.js';
import { splitLines } from '../utils/messages.js';

const name = 'list';

export const data = new SlashCommandBuilder()
  .setName(name)
  .setDescription(commands[name]);

export const execute = async (interaction: ChatInputCommandInteraction) => {
  const questions = await getAllQuestions();

  const [firstMessage, ...remainingMessages] = splitLines(
    questions.map((question, index) => `${index + 1}. ${question.name}`),
  );

  await interaction.editReply(firstMessage ?? errors.noQuestions);

  for (const message of remainingMessages) {
    await interaction.followUp(message);
  }
};

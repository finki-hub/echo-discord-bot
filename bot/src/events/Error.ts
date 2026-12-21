import { type ClientEvents, Events } from 'discord.js';

import { errors } from '../translations/errors.js';
import { logError } from '../utils/logger.js';

export const name = Events.Error;

export const execute = (...[error]: ClientEvents[typeof name]) => {
  logError(errors.clientError, error);
};

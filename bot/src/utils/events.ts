import { type ClientEvents } from 'discord.js';

import { type ClientEvent } from '../types/ClientEvent.js';
import { client } from './client.js';
import { getModuleFiles } from './modules.js';

const loadEvent = async (file: string) =>
  import(`../events/${file}`) as Promise<ClientEvent<keyof ClientEvents>>;

export const attachEventListeners = async () => {
  for (const file of getModuleFiles('events')) {
    const event = await loadEvent(file);

    if (event.once) {
      client.once(event.name, (...args) => event.execute(...args));
    } else {
      client.on(event.name, (...args) => event.execute(...args));
    }
  }
};

import {
  type AutocompleteInteraction,
  type ChatInputCommandInteraction,
} from 'discord.js';
import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';

import { execute as list } from '../src/commands/list.js';
import {
  getAllQuestions,
  getQuestionByName,
  getQuestionNames,
} from '../src/data/questions.js';
import {
  handleAutocompleteCommand,
  handleChatInputCommand,
} from '../src/interactions/handlers.js';
import { createOptions, matchesTerm } from '../src/interactions/options.js';
import { errors } from '../src/translations/errors.js';
import { getCommand } from '../src/utils/commands.js';
import { logger } from '../src/utils/logger.js';
import { splitLines } from '../src/utils/messages.js';

const previousUrl = process.env['STRAPI_URL'];

const offline = /Offline/u;
const pageSize = 100;

const mockQuestions = (names: string[]) =>
  mock.method(globalThis, 'fetch', (input: URL) => {
    const page = Number(input.searchParams.get('pagination[page]') ?? 1);
    const data = names
      .slice((page - 1) * pageSize, page * pageSize)
      .map((name) => ({ content: 'content', links: null, name }));
    const pageCount = Math.ceil(names.length / pageSize);

    return Promise.resolve(
      Response.json({
        data,
        meta: {
          pagination: { page, pageCount, pageSize, total: names.length },
        },
      }),
    );
  });

beforeEach(() => {
  process.env['STRAPI_URL'] = 'https://example.invalid';
});

afterEach(() => {
  mock.restoreAll();
  mock.timers.reset();

  if (previousUrl === undefined) {
    Reflect.deleteProperty(process.env, 'STRAPI_URL');
  } else {
    process.env['STRAPI_URL'] = previousUrl;
  }
});

test('all pages of questions are fetched', async () => {
  const names = Array.from({ length: 250 }, (_, index) => `Question ${index}`);
  const fetchMock = mockQuestions(names);
  const questions = await getAllQuestions();

  assert.deepEqual(
    questions.map((question) => question.name),
    names,
  );
  assert.equal(fetchMock.mock.callCount(), 3);
});

test('an exact name is preferred over partial matches', async () => {
  mockQuestions(['About VPN', 'VPN', 'vpn']);
  const sameCase = await getQuestionByName('vpn');
  const otherCase = await getQuestionByName('Vpn');
  const partial = await getQuestionByName('about');

  assert.equal(sameCase?.name, 'vpn');
  assert.equal(otherCase?.name, 'VPN');
  assert.equal(partial?.name, 'About VPN');
});

test('question names are cached, but failures are not', async () => {
  mock.timers.enable({ apis: ['Date'], now: Date.now() + 1_000_000 });
  mock.method(globalThis, 'fetch', () => Promise.reject(new Error('Offline')));
  await assert.rejects(getQuestionNames(), offline);

  const fetchMock = mockQuestions(['First']);
  assert.deepEqual(await getQuestionNames(), ['First']);
  assert.deepEqual(await getQuestionNames(), ['First']);
  assert.equal(fetchMock.mock.callCount(), 1);

  mock.timers.tick(60_000);
  await getQuestionNames();
  assert.equal(fetchMock.mock.callCount(), 2);
  mock.timers.tick(60_000);
});

test('terms match in Cyrillic, Latin and mixed case', () => {
  for (const term of ['', 'kako', 'КАКО', 'zapisham', 'zapisam', 'da se']) {
    assert.ok(matchesTerm('Како да се запишам', term), term);
  }

  assert.ok(matchesTerm('Џез', 'dzhez'));
  assert.ok(matchesTerm('VPN', 'vpn'));
  assert.equal(matchesTerm('Како да се запишам', 'vpn'), false);
  assert.equal(matchesTerm('Ш'.repeat(200), `${'s'.repeat(100)}x`), false);
});

test('options respect Discord limits and contain no duplicates', () => {
  const names = Array.from({ length: 30 }, (_, index) => `Question ${index}`);

  assert.equal(createOptions(names, 'question').length, 25);
  assert.deepEqual(createOptions(['A', 'A'], ''), [{ name: 'A', value: 'A' }]);
  assert.equal(createOptions(['a'.repeat(150)], '')[0]?.value.length, 100);
});

test('long lists are sent as multiple messages', async () => {
  const names = Array.from({ length: 30 }, () => 'a'.repeat(200));
  mockQuestions(names);
  const messages: string[] = [];
  const send = (message: string) => {
    messages.push(message);

    return Promise.resolve();
  };
  await list({
    editReply: send,
    followUp: send,
  } as unknown as ChatInputCommandInteraction);

  assert.ok(messages.length > 1);
  assert.ok(messages.every((message) => message.length <= 2_000));
  assert.equal(messages.join('\n').split('\n').length, 30);
  assert.deepEqual(splitLines([]), []);
});

test('an empty list is reported', async () => {
  mockQuestions([]);
  const messages: string[] = [];
  await list({
    editReply: (message: string) => {
      messages.push(message);

      return Promise.resolve();
    },
  } as unknown as ChatInputCommandInteraction);

  assert.deepEqual(messages, [errors.noQuestions]);
});

test('commands load directly from the source directory', async () => {
  for (const name of ['ask', 'faq', 'list', 'question']) {
    const command = await getCommand(name);
    assert.equal(command?.data.name, name);
  }
});

test('interaction failures are logged and never rejected', async () => {
  mock.timers.enable({ apis: ['Date'], now: Date.now() + 9_000_000 });
  mock.method(globalThis, 'fetch', () => Promise.reject(new Error('Offline')));
  const logged = mock.method(logger, 'error', () => logger);
  mock.method(logger, 'info', () => logger);
  const common = { channel: null, user: { tag: 'synthetic' } };

  await handleAutocompleteCommand({
    ...common,
    options: { getFocused: () => ({ name: 'question', value: '' }) },
  } as unknown as AutocompleteInteraction);
  await handleChatInputCommand({
    ...common,
    commandName: 'list',
    deferReply: () => Promise.resolve(),
    editReply: () => Promise.reject(new Error('Unknown interaction')),
  } as unknown as ChatInputCommandInteraction);
  await handleChatInputCommand({
    ...common,
    commandName: 'list',
    deferReply: () => Promise.reject(new Error('Expired')),
  } as unknown as ChatInputCommandInteraction);

  assert.equal(logged.mock.callCount(), 4);
});

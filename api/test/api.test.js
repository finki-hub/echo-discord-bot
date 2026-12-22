const { createStrapi } = require('@strapi/strapi');
const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');

const UID = 'api::question.question';
const PORT = '13371';
const url = `http://127.0.0.1:${PORT}`;

// Always use a separate database, because the tests delete all questions.
Object.assign(process.env, {
  ADMIN_JWT_SECRET: 'test',
  API_TOKEN_SALT: 'test',
  APP_KEYS: 'test1,test2',
  DATABASE_CLIENT: 'postgres',
  DATABASE_NAME: 'strapi_test',
  DATABASE_URL: '',
  ENCRYPTION_KEY: 'test',
  HOST: '127.0.0.1',
  JWT_SECRET: 'test',
  PORT,
  STRAPI_TELEMETRY_DISABLED: 'true',
  TRANSFER_TOKEN_SALT: 'test',
});

let strapi;

const publish = (data) =>
  strapi
    .documents(UID)
    .create({ data: { content: 'Content', ...data }, status: 'published' });

before(async () => {
  strapi = await createStrapi({ distDir: './dist' }).load();
  await strapi.db.query(UID).deleteMany({ where: {} });
  await strapi.start();
});

after(async () => {
  await strapi?.destroy();
});

test('the server is healthy', async () => {
  const response = await fetch(`${url}/_health`);

  assert.equal(response.status, 204);
});

test('published questions can be read, but not changed, without authentication', async () => {
  const links = { Docs: 'example.com/docs', Website: 'https://example.com' };
  await publish({ links, name: 'Readable' });

  const response = await fetch(
    `${url}/api/questions?populate=files&filters[name][$eqi]=readable`,
  );
  const { data } = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.length, 1);
  assert.equal(data[0].name, 'Readable');
  assert.deepEqual(data[0].links, links);
  assert.deepEqual(data[0].files, []);

  const creation = await fetch(`${url}/api/questions`, {
    body: JSON.stringify({ data: { content: 'Content', name: 'Forbidden' } }),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
  });
  assert.equal(creation.status, 403);
});

test('questions that Discord would reject cannot be saved', async () => {
  const tooManyLinks = Object.fromEntries(
    Array.from({ length: 26 }, (_, index) => [`Link ${index}`, 'example.com']),
  );

  for (const data of [
    { name: 'n'.repeat(101) },
    { content: 'c'.repeat(1_893), name: 'Long content' },
    { links: ['https://example.com'], name: 'Array' },
    { links: { Website: 1 }, name: 'Number' },
    { links: { Website: 'not a url' }, name: 'Invalid URL' },
    { links: { '': 'https://example.com' }, name: 'Empty link name' },
    { links: { ['l'.repeat(81)]: 'https://example.com' }, name: 'Long link' },
    { links: tooManyLinks, name: 'Too many links' },
  ]) {
    await assert.rejects(publish(data), { name: 'ValidationError' }, data.name);
  }
});

test('invalid links are also rejected when updating', async () => {
  const { documentId } = await publish({ name: 'Updated' });

  await assert.rejects(
    strapi.documents(UID).update({ data: { links: 'example.com' }, documentId }),
    { name: 'ValidationError' },
  );
});

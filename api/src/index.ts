import type { Core } from '@strapi/strapi';

const PUBLIC_ACTION = 'api::question.question.find';

// The bot reads questions without authentication. Access is granted only once,
// so an administrator can still revoke it.
const grantPublicAccess = async (strapi: Core.Strapi) => {
  const store = strapi.store({ type: 'core', name: 'question' });

  if (await store.get({ key: 'public_access_granted' })) {
    return;
  }

  const role = await strapi.db
    .query('plugin::users-permissions.role')
    .findOne({ where: { type: 'public' }, populate: ['permissions'] });

  if (!role) {
    strapi.log.warn('The Public role is missing, so the bot cannot read questions');

    return;
  }

  if (!role.permissions.some(({ action }) => action === PUBLIC_ACTION)) {
    await strapi.db
      .query('plugin::users-permissions.permission')
      .create({ data: { action: PUBLIC_ACTION, role: role.id } });
  }

  await store.set({ key: 'public_access_granted', value: true });
};

export default {
  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await grantPublicAccess(strapi);
  },
};

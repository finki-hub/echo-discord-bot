import { errors } from '@strapi/utils';

// Discord allows 25 buttons per message, with these limits for each of them.
const MAX_LINKS = 25;
const MAX_NAME_LENGTH = 80;
const MAX_URL_LENGTH = 512;

const isValidUrl = (value: unknown) => {
  if (typeof value !== 'string') {
    return false;
  }

  // The bot adds the protocol when it is missing.
  const url = /^https?:\/\//i.test(value) ? value : `https://${value}`;

  return url.length <= MAX_URL_LENGTH && URL.canParse(url);
};

const validateLinks = (links: unknown) => {
  if (links === undefined || links === null) {
    return;
  }

  if (typeof links !== 'object' || Array.isArray(links)) {
    throw new errors.ValidationError(
      'Links must be an object of names and URLs, such as {"Website": "https://example.com"}',
    );
  }

  const entries = Object.entries(links);

  if (entries.length > MAX_LINKS) {
    throw new errors.ValidationError(`There can be at most ${MAX_LINKS} links`);
  }

  for (const [name, url] of entries) {
    if (name.trim() === '' || name.length > MAX_NAME_LENGTH) {
      throw new errors.ValidationError(
        `Link names must have between 1 and ${MAX_NAME_LENGTH} characters`,
      );
    }

    if (!isValidUrl(url)) {
      throw new errors.ValidationError(`The link "${name}" has an invalid URL`);
    }
  }
};

export default {
  beforeCreate: ({ params }) => validateLinks(params.data.links),
  beforeUpdate: ({ params }) => validateLinks(params.data.links),
};

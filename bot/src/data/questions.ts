import { getStrapiUrl } from '../config/environment.js';
import {
  StrapiQuestionNamesSchema,
  StrapiQuestionSchema,
} from '../schemas/QuestionSchema.js';

// Matches the API's configured maxLimit.
const PAGE_SIZE = 100;
const REQUEST_TIMEOUT = 5_000;
const NAMES_TTL = 60_000;

const fetchQuestions = async (parameters: Record<string, string>) => {
  const url = new URL(`${getStrapiUrl()}/api/questions`);
  url.searchParams.set('sort', 'name:asc');
  url.searchParams.set('pagination[pageSize]', String(PAGE_SIZE));

  for (const [key, value] of Object.entries(parameters)) {
    url.searchParams.set(key, value);
  }

  const response = await fetch(url, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT),
  });

  if (!response.ok) {
    throw new Error(`Question API request failed (${response.status})`);
  }

  return response.json();
};

export const getQuestionByTerm = async (term: string) => {
  const response = await fetchQuestions({
    'filters[name][$containsi]': term,
    'pagination[pageSize]': '1',
    populate: 'files',
  });

  return StrapiQuestionSchema.parse(response).data[0];
};

export const getQuestionByName = async (name: string) => {
  const response = await fetchQuestions({
    'filters[name][$eqi]': name,
    populate: 'files',
  });
  const { data: exactMatches } = StrapiQuestionSchema.parse(response);
  const exactMatch =
    exactMatches.find((question) => question.name === name) ?? exactMatches[0];

  return exactMatch ?? getQuestionByTerm(name);
};

// Requests names only, so one invalid question cannot break the whole list.
export const getAllQuestionNames = async () => {
  const names: string[] = [];
  let page = 1;
  let pageCount: number;

  do {
    const response = await fetchQuestions({
      'fields[0]': 'name',
      'pagination[page]': String(page),
    });
    const { data, meta } = StrapiQuestionNamesSchema.parse(response);

    names.push(...data.map((question) => question.name));
    pageCount = meta.pagination.pageCount;
    page += 1;
  } while (page <= pageCount);

  return names;
};

const namesCache: { expiresAt: number; names?: Promise<string[]> } = {
  expiresAt: 0,
};

export const getQuestionNames = async () => {
  if (namesCache.names === undefined || namesCache.expiresAt <= Date.now()) {
    namesCache.names = getAllQuestionNames();
    namesCache.expiresAt = Date.now() + NAMES_TTL;
  }

  try {
    return await namesCache.names;
  } catch (error) {
    // Do not keep serving a failed request until the cache expires.
    namesCache.expiresAt = 0;

    throw error;
  }
};

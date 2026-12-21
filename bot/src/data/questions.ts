import { getStrapiUrl } from '../config/environment.js';
import {
  type Question,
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

  return StrapiQuestionSchema.parse(await response.json());
};

export const getQuestionsByTerm = async (term: string) => {
  const { data } = await fetchQuestions({
    'filters[name][$containsi]': term,
    populate: 'files',
  });

  return data;
};

export const getQuestionByName = async (name: string) => {
  const questions = await getQuestionsByTerm(name);
  const normalizedName = name.toLowerCase();

  return (
    questions.find((question) => question.name === name) ??
    questions.find(
      (question) => question.name.toLowerCase() === normalizedName,
    ) ??
    questions[0]
  );
};

export const getAllQuestions = async () => {
  const questions: Question[] = [];
  let page = 1;
  let pageCount: number;

  do {
    const { data, meta } = await fetchQuestions({
      'pagination[page]': String(page),
    });

    questions.push(...data);
    pageCount = meta.pagination.pageCount;
    page += 1;
  } while (page <= pageCount);

  return questions;
};

const namesCache: { expiresAt: number; names?: Promise<string[]> } = {
  expiresAt: 0,
};

const fetchQuestionNames = async () => {
  const questions = await getAllQuestions();

  return questions.map((question) => question.name);
};

export const getQuestionNames = async () => {
  if (namesCache.names === undefined || namesCache.expiresAt <= Date.now()) {
    namesCache.names = fetchQuestionNames();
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

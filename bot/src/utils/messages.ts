const MAX_MESSAGE_LENGTH = 2_000;

export const splitLines = (lines: string[]) => {
  const chunks: string[] = [];
  let current = '';

  for (const line of lines) {
    const next = current === '' ? line : `${current}\n${line}`;

    if (next.length > MAX_MESSAGE_LENGTH) {
      chunks.push(current);
      current = line;
    } else {
      current = next;
    }
  }

  if (current !== '') {
    chunks.push(current);
  }

  return chunks;
};

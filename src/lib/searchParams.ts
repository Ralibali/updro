/**
 * Plain query strings, as the app has always used them: every value is a string.
 * TanStack's default would turn ?check_email=true into a boolean and write it back as
 * %22true%22, which breaks code that compares against the string "true".
 */
export const parseSearch = (search: string): Record<string, string> =>
  Object.fromEntries(new URLSearchParams(search.replace(/^\?/, "")));

export const stringifySearch = (search: Record<string, unknown>): string => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (value !== undefined && value !== null) params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
};

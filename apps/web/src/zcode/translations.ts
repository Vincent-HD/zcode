type LoadTranslations = (locale: string) => Promise<unknown>;

const forkCatalogs = import.meta.glob<{ default: Record<string, unknown> }>(
  "./translations/*.json",
);

/** Adds the fork's translations to a locale's catalog, so upstream's catalog files stay untouched. */
export const withZcodeTranslations =
  (load: LoadTranslations): LoadTranslations =>
  async (locale) => {
    const loadFork = forkCatalogs[`./translations/${locale}.json`];
    const [upstream, fork] = await Promise.all([load(locale), loadFork?.()]);
    return fork ? { ...(upstream as Record<string, unknown>), ...fork.default } : upstream;
  };

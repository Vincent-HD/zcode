import { describe, expect, it } from "vite-plus/test";

import { withZcodeTranslations } from "./translations";

describe("withZcodeTranslations", () => {
  it("adds the fork's keys to a locale's catalog and leaves English alone", async () => {
    const load = withZcodeTranslations(async (locale) =>
      locale === "en" ? {} : { upstream: "x" },
    );
    const french = (await load("fr")) as Record<string, unknown>;
    expect(french.upstream).toBe("x");
    expect(french["3ea6878553d0fba2"]).toBe("Initialiser avec jj");
    expect(await load("en")).toEqual({});
  });
});

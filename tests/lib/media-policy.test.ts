import { expect, test } from "vitest";

import nextConfig from "../../next.config";
import { ayahAudioUrl } from "../../src/data/quran";

test("the security policy lets verse recitations play", async () => {
  const rules = await nextConfig.headers!();
  const policy = rules
    .flatMap((rule) => rule.headers)
    .find((header) => header.key === "Content-Security-Policy")!.value;
  const mediaSrc = policy.split("; ").find((part) => part.startsWith("media-src "))!.split(" ");
  expect(mediaSrc).toContain(new URL(ayahAudioUrl(1, 1)).origin);
});

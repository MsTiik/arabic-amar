import { expect, test } from "vitest";

import { isSignInLinkLanding } from "../../src/lib/supabase-progress";

test("only an emailed sign-in link counts as one", () => {
  expect(isSignInLinkLanding("https://x.app/#access_token=abc&type=magiclink")).toBe(true);
  expect(isSignInLinkLanding("https://x.app/#error=access_denied")).toBe(false);
  expect(isSignInLinkLanding("https://x.app/start/family?utm_source=share&utm_campaign=family")).toBe(false);
});

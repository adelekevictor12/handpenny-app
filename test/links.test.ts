import { existsSync, readFileSync } from "node:fs";
import { TESTNET } from "@handsel/sdk";
import { expect, test } from "vitest";
import { AGENT_PACKAGE, CONTRACT, EXPLORER, FILM, SDK_PACKAGE } from "../src/lib/links.ts";

test("the home page names the contract that the SDK uses", () => {
  expect(CONTRACT).toBe(TESTNET.contract);
  expect(EXPLORER).toBe(TESTNET.explorer);
});

test("the site tells people to install the same packages that it was built with", () => {
  const { dependencies } = JSON.parse(readFileSync("package.json", "utf8"));
  expect(AGENT_PACKAGE).toBe(dependencies["@handsel/agent"]);
  expect(SDK_PACKAGE).toBe(dependencies["@handsel/sdk"]);
});

test("the film is there", () => {
  expect(existsSync(`public${FILM}`)).toBe(true);
});

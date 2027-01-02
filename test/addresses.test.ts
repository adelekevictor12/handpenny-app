import { describe, expect, it } from "vitest";
import { keptFrom, readAddresses } from "../src/lib/addresses.ts";

describe("the addresses of other agents", () => {
  it("are read one by one, without the slash at the end", () => {
    expect(readAddresses(" https://chairs.example/agent/ \n\nhttps://more.example\n")).toEqual([
      "https://chairs.example/agent",
      "https://more.example",
    ]);
  });

  it("may leave out how they start", () => {
    expect(readAddresses("chairs.example localhost:8787, 127.0.0.1:8788")).toEqual([
      "https://chairs.example",
      "http://localhost:8787",
      "http://127.0.0.1:8788",
    ]);
  });

  it("count once", () => {
    expect(readAddresses("https://a.example\nhttps://a.example/")).toHaveLength(1);
  });

  it.each([
    ["", "enter the address"],
    ["  \n ", "enter the address"],
    ["http://chairs.example", "has to start with https://"],
    ["http://192.168.1.20:8787", "has to start with https://"],
    ["ftp://chairs.example", "has to start with https://"],
    ["http://localhost.evil.example", "has to start with https://"],
    ["https://", "is not an address"],
    ["https://[oops", "is not an address"],
  ])("%j is refused with a reason", (text, reason) => {
    expect(() => readAddresses(text)).toThrow(reason);
  });
});

describe("an agent on this computer that does not answer", () => {
  const SITE = "handpenny.github.io";
  const HERE = "http://localhost:8787";
  /** A browser that knows some of the permissions. */
  const browser = (known: Record<string, PermissionState>) => ({
    query: async ({ name }: { name: string }) => {
      const state = known[name];
      if (!state) throw new TypeError(`${name} is not a permission`);
      return { state } as PermissionStatus;
    },
  });

  it("may be out of reach because the visitor has not allowed it", async () => {
    for (const state of ["prompt", "denied"] as const) {
      expect(await keptFrom(HERE, SITE, browser({ "loopback-network": state }))).toBe(true);
      expect(await keptFrom(HERE, SITE, browser({ "local-network-access": state }))).toBe(true);
    }
  });

  it("is not there, if the visitor did allow it or the browser never asks", async () => {
    expect(await keptFrom(HERE, SITE, browser({ "loopback-network": "granted" }))).toBe(false);
    expect(await keptFrom(HERE, SITE, browser({}))).toBe(false);
  });

  it("has nothing to do with agents elsewhere, or with a site on this computer", async () => {
    const shut = browser({ "loopback-network": "denied" });
    expect(await keptFrom("https://chairs.example", SITE, shut)).toBe(false);
    expect(await keptFrom(HERE, "localhost", shut)).toBe(false);
  });
});

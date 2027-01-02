import { describe, expect, it } from "vitest";
import { readAddresses } from "../src/lib/addresses.ts";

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

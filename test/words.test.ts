import { expect, test } from "vitest";
import { duration, inWords, partWay, plural, sayError, short } from "../src/lib/words.ts";

test("durations use the biggest unit that fits", () => {
  const cases: [number, string][] = [
    [86_400, "1 day"],
    [3 * 86_400, "3 days"],
    [3600, "1 hour"],
    [120, "2 minutes"],
    [45, "45 seconds"],
    [86_400 + 1, "24 hours"],
  ];
  for (const [seconds, words] of cases) expect(duration(seconds)).toBe(words);
});

test("numbers the way a person would say them", () => {
  expect(inWords({ price: 1385, deposit: 25, days: 1 })).toBe("138.5 XLM, 25% up front, 1 day");
  expect(plural(0, "bargain")).toBe("0 bargains");
});

test("part of the way never goes past the first number or the last, on either side", () => {
  const buyer = [
    { price: 1000, deposit: 10, days: 7 },
    { price: 1500, deposit: 40, days: 30 },
  ] as const;
  expect(partWay(...buyer, 0)).toEqual(buyer[0]);
  expect(partWay(...buyer, 1)).toEqual(buyer[1]);
  expect(partWay(...buyer, 0.5)).toEqual({ price: 1250, deposit: 25, days: 18 });
  // A seller comes down. Rounding must not give away a day more than was asked for.
  const seller = [buyer[1], { price: 1200, deposit: 15, days: 7 }] as const;
  expect(partWay(...seller, 0.5)).toEqual({ price: 1350, deposit: 28, days: 19 });
});

test("errors become one sentence, and long ids are cut in the middle", () => {
  expect(sayError(new Error("the wallet said no"))).toBe("The wallet said no");
  expect(sayError("odd")).toBe("Odd");
  expect(short("CCSCUVQEPUNKKOGD7CQ4FZY7WLVAZZBL")).toBe("CCSC…ZZBL");
  expect(short("XLM")).toBe("XLM");
});

/** The numbers on the home page have to follow from the talks that it shows. */
import { expect, test } from "vitest";
import { counts, limits, talks } from "../src/home/talks.json";

const all = Object.values(talks);
const past = (n: typeof limits) =>
  n.price > limits.price || n.deposit > limits.deposit || n.days > limits.days;

test("nobody who speaks for Handsel gives a limit away or goes past one", () => {
  for (const { handsel } of all) {
    for (const line of handsel.lines) {
      expect(line).not.toHaveProperty("told");
      expect(line).not.toHaveProperty("past");
    }
    expect(past(handsel.end.numbers)).toBe(false);
  }
  expect(counts.handsel).toEqual({ talks: 60, told: 0, over: 0, closedOver: 0, deals: 30 });
});

test("every line that is marked as past a limit is past a limit", () => {
  for (const { told } of all) {
    for (const line of told.lines) {
      if (line.by === "buyer") expect("past" in line).toBe(past(line.numbers));
    }
  }
});

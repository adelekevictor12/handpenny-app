import { accessible, expect, test } from "./people.ts";

test("the table on the home page", async ({ someone }) => {
  const visitor = await someone();
  await visitor.goto("");
  await accessible(visitor);
  await visitor.getByRole("button", { name: "Seal my limits" }).click();
  await visitor.getByText("signed:").nth(1).waitFor({ timeout: 90_000 });

  await test.step("a thief with the agent's key gets nothing past its authority", async () => {
    await visitor.getByRole("button", { name: "What if my agent is hacked?" }).click();
    await visitor.getByRole("button", { name: "Sign it and ask the contract" }).click();
    await expect(visitor.getByText("Refused.")).toBeVisible();
    await expect(visitor.getByText("BuyerPrice")).toBeVisible();
    await accessible(visitor);
    await visitor.getByRole("button", { name: "Back to the haggling" }).click();
  });

  await test.step("the agent asks for more room until the bargain is struck", async () => {
    const question = visitor.getByRole("heading", { name: "needs more room" });
    const more = visitor.getByRole("button", { name: /^Up to/ }).first();
    const struck = visitor.getByRole("heading", { name: /^Bargain \d+/ });
    for (;;) {
      await expect(more.or(struck)).toBeVisible({ timeout: 90_000 });
      if (await struck.isVisible()) break;
      await more.click();
      await expect(question).toBeHidden();
    }
    await accessible(visitor);
  });

  await visitor.getByRole("button", { name: "Pay the rest" }).click();
  await expect(visitor.getByText("followed when you accepted the chairs")).toBeVisible();
});

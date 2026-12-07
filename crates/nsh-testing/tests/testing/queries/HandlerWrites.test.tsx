import { expect, open, test } from "nsh/test";

test("a touch handler reads its own writes at once with resolvedStyle and measureNow", async () => {
  const app = await open("./HandlerWrites.tsx");
  await app.drag("id:pad", { y: 10 });
  expect(app.texts()).toContain("Touch: 40 70");
});

test("a Rust component's event handler reads its own writes at once", async () => {
  const app = await open("./HandlerWrites.tsx");
  await app.press("Agree");
  expect(app.texts()).toContain("Change: 60 90");
});

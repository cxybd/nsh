import { expect, open, test } from "nsh/test";

test("tintColor currentColor follows the text color the image inherits", async () => {
  const app = await open("./TintCurrent.tsx");
  const tints = async () => {
    await app.press("Read");
    return JSON.parse(app.texts().find((t) => t.startsWith("["))!);
  };
  expect(await tints()).toEqual(["#ff0000ff", "#ff0000ff"]);
  await app.press("Switch");
  expect(await tints()).toEqual(["#00ff00ff", "#00ff00ff"]);
});

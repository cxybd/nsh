import { expect, open, test } from "nsh/test";

test("ref.resolvedStyle() reads what app.viewStyle and app.spanStyle read, in the turn", async () => {
  const app = await open("./ResolvedStyles.tsx");
  await app.press("Read");
  const read = JSON.parse(app.texts().find((t) => t.startsWith("{"))!);
  // The class the press changed counts already.
  expect(Math.round(read.card.opacity * 100)).toBe(40);
  const card = app.viewStyle("id:card")!;
  expect(read.card).toEqual({
    backgroundColor: card.backgroundColor,
    opacity: card.opacity,
    effectiveOpacity: card.effectiveOpacity,
    display: "flex",
    position: "absolute",
    overflow: "hidden",
    visibility: "visible",
    zIndex: 10,
    transform: [{ translateX: 8 }],
  });
  expect(read.plain).toEqual({
    opacity: 1,
    effectiveOpacity: 0.5,
    display: "flex",
    position: "relative",
    overflow: "visible",
    visibility: "visible",
    zIndex: 0,
  });
  // A span: its characters' style, no box of its own.
  expect(read.guide.text).toEqual(app.spanStyle("id:guide"));
  expect(read.guide.display).toBeUndefined();
  // A block: its own style, which its unstyled characters have.
  expect(read.paragraph.text.fontSize).toBe(14);
  expect(read.paragraph.text).toEqual(app.spanStyle("text:See"));
});

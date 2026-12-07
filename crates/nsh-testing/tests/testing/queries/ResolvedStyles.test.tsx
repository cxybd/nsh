import { expect, open, test } from "nsh/test";

test("ref.resolvedStyle() reads what app.viewStyle and app.spanStyle read, in the turn", async () => {
  const app = await open("./ResolvedStyles.tsx");
  await app.press("Read");
  const read = JSON.parse(app.texts().find((t) => t.startsWith("{"))!);
  // What the press changed counts already, on every target (a handler's
  // writes apply at once, the web's too): the class, and the height
  // `measureNow()` lays out.
  expect(Math.round(read.card.opacity * 100)).toBe(40);
  expect(read.grown).toBe(30);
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
    // A view's text: what the text inside it inherits.
    text: app.spanStyle("text:Card"),
  });
  const plain = app.viewStyle("id:plain")!;
  expect(read.plain).toEqual({
    opacity: plain.opacity,
    effectiveOpacity: plain.effectiveOpacity,
    display: "flex",
    position: "relative",
    overflow: "visible",
    visibility: "visible",
    zIndex: 0,
    text: app.spanStyle("text:Plain"),
  });
  expect(read.plain.text.fontSize).toBe(14);
  expect(read.plain.text.color).not.toBe(read.card.text.color);
  // A fixed view is shown in its root view: its effective opacity is that
  // of the views around it there, as app.viewStyle reports it.
  const fixed = app.viewStyle("id:fixed")!;
  expect(read.fixed.position).toBe("fixed");
  expect(read.fixed.opacity).toBe(fixed.opacity);
  expect(read.fixed.effectiveOpacity).toBe(fixed.effectiveOpacity);
  // The view's own transform, as CSS's: not the parent's perspective drawn
  // with it.
  expect(read.tilted.transform).toEqual([{ rotateY: 30 }]);
  // A span: its characters' style, no box of its own.
  expect(read.guide.text).toEqual(app.spanStyle("id:guide"));
  expect(read.guide.display).toBeUndefined();
  // A block: its own style, which its unstyled characters have.
  expect(read.paragraph.text.fontSize).toBe(14);
  expect(read.paragraph.text).toEqual(app.spanStyle("text:See"));
});

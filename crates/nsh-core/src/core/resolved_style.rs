//! A view's style as the core resolved it, for `ref.resolvedStyle()`: what
//! the platform was given (`MountItem::ViewStyle`, the mounted text's
//! runs), the values `nsh/test`'s `app.viewStyle` and `app.spanStyle` read
//! from the screen, read from the core instead.

use super::{Core, Key, Kind, LeafContext, NO_KEY, scaled};
use crate::{
    JsonValue, Measurement, ops::NodeId, style::Color, text::ResolvedTextStyle,
    transform::TransformKind,
};

/// What a synchronous read of a view answers once the turn's changes so far
/// are laid out ([`Core::lay_out_now`]): `ref.measureNow()` or
/// `ref.resolvedStyle()`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ReadNow {
    /// Where the view is ([`Core::measure`]).
    Measure,
    /// Its resolved style ([`Core::resolved_style`]).
    Style,
}

impl<M: crate::text::TextEngine> Core<M> {
    /// The JS value of `what` for view `id`; `None` (null) when it is not
    /// in the tree.
    pub fn read_now(&self, id: NodeId, what: ReadNow) -> Option<JsonValue> {
        match what {
            ReadNow::Measure => self.measure(id).map(Measurement::to_json),
            ReadNow::Style => self.resolved_style(id),
        }
    }

    /// View `id`'s style as it was mounted (`ref.resolvedStyle()`): the
    /// view's own fields, and `text`: for a `<Text>` (a block or a span)
    /// the style of its characters, for another view the style the text
    /// inside it inherits. Values are those the app set, an
    /// animation's end value while it runs. `None` when the view is not in
    /// the tree.
    pub fn resolved_style(&self, id: NodeId) -> Option<JsonValue> {
        let key = self.key(id).ok()?;
        if key != self.root && !self.in_tree(key) {
            return None;
        }
        let node = &self.nodes[key as usize];
        let view = self.mounted_view_style(key);
        // Its own opacity times every view's around it in the native tree,
        // as `app.viewStyle`'s `effectiveOpacity` (the screen's mounted
        // parents): an overlay (a `position: fixed` view included) is in
        // the root view hosting it (`OverlayState::host`), not its parent.
        let mut effective = view.opacity;
        let mut k = key;
        loop {
            let n = &self.nodes[k as usize];
            let next = if n.is_overlay() {
                self.overlay(k)
                    .and_then(|o| o.host)
                    .and_then(|id| self.key(id).ok())
            } else {
                Some(n.parent).filter(|&p| p != NO_KEY)
            };
            let Some(p) = next else { break };
            effective *= self.nodes[p as usize].view_style.opacity;
            k = p;
        }
        let mut out = serde_json::json!({
            // Widened to f64 as `nsh/test` does (`f64::from`), so the
            // numbers are the same: serde writes an f32 by its shortest
            // f32 form (0.4), JS reads it as the nearest f64.
            "opacity": f64::from(view.opacity),
            "effectiveOpacity": f64::from(effective),
            "overflow": if view.overflow_hidden { "hidden" } else { "visible" },
            "visibility": if view.hidden { "hidden" } else { "visible" },
            "zIndex": node.z_index,
        });
        if view.background_color.0 & 0xff != 0 {
            out["backgroundColor"] = css(view.background_color).into();
        }
        // An image's `tintColor`, `currentColor` filled in.
        if let Some(tint) = view.tint_color {
            out["tintColor"] = css(tint).into();
        }
        // Spans and raw text have no box of their own.
        if let Some(layout) = node.layout {
            use taffy::{Display, Position};
            let style = self.layout.style(layout);
            out["display"] = match style.display {
                Display::Flex => "flex",
                Display::Grid => "grid",
                Display::Block => "block",
                Display::FlowRoot => "flow-root",
                Display::None => "none",
            }
            .into();
            // `fixed` and `sticky` are laid out as other positions
            // (`Pending`); the node says which it was given.
            out["position"] = if node.wants_fixed {
                "fixed"
            } else if node.sticky.is_some() {
                "sticky"
            } else {
                match style.position {
                    Position::Static => "static",
                    Position::Relative => "relative",
                    Position::Absolute => "absolute",
                    Position::Fixed => "fixed",
                    Position::Sticky => "sticky",
                }
            }
            .into();
        }
        // The view's own steps, as CSS's `transform`: without the
        // perspective its parent composes in (`Core::mounted_view_style`),
        // a fraction of its size in points (`Node::mounted_view_style`).
        let transform = node.mounted_view_style().transform;
        if !transform.is_identity() {
            // Steps as the `transform` style takes them, angles in degrees.
            let steps: Vec<JsonValue> = transform
                .ops()
                .iter()
                .map(|op| {
                    let step = (
                        transform_key(op.kind).to_owned(),
                        JsonValue::from(f64::from(op.value)),
                    );
                    JsonValue::Object(std::iter::once(step).collect())
                })
                .collect();
            out["transform"] = steps.into();
        }
        if let Some(text) = self.resolved_text(key) {
            out["text"] = text_json(&text);
        }
        Some(out)
    }

    /// The style a `<Text>`'s characters were mounted with, as
    /// `app.spanStyle` reads it: a block's own (its paragraph's), a span's
    /// first character's (fitted font sizes included). For another view,
    /// the style the text inside it inherits ([`Core::inherited_text_style`]
    /// and its own text style, as a text block's own starts from), as a
    /// browser's `getComputedStyle` gives a `div`'s `color`. `None` for raw
    /// text and for a span with no characters.
    fn resolved_text(&self, key: Key) -> Option<ResolvedTextStyle> {
        let node = &self.nodes[key as usize];
        match node.kind {
            Kind::Text => {}
            Kind::RawText => return None,
            // At the user's text size, as the text inside has it
            // (`rebuild_text`'s multiplier).
            _ => {
                let style = self.inherited_text_style(key).inherit(&node.text_style);
                return Some(scaled(
                    style,
                    node.paragraph.font_multiplier(self.font_scale),
                ));
            }
        }
        // The block a span is shown in: the text around it.
        let mut block = key;
        while self.nodes[block as usize].inline {
            block = self.nodes[block as usize].parent;
            if block == NO_KEY || self.nodes[block as usize].kind != Kind::Text {
                return None;
            }
        }
        let layout = self.nodes[block as usize].layout?;
        let Some(LeafContext::Text(cx)) = self.layout.get_node_context(layout) else {
            return None;
        };
        let text = cx.laid_out.as_ref().map_or(&cx.text, |l| &l.text);
        if block == key {
            return Some(text.paragraph_strut_or_first());
        }
        let id = self.nodes[key as usize].id;
        let &(_, start, end) = cx.spans.iter().find(|s| s.0 == id)?;
        if start == end {
            return None;
        }
        text.span_at(start).map(|s| s.style)
    }
}

/// `#rrggbbaa`, as `nsh/test` reports colors.
fn css(color: Color) -> String {
    format!("#{:08x}", color.0)
}

/// The `transform` style's key for a step.
fn transform_key(kind: TransformKind) -> &'static str {
    use TransformKind::*;
    match kind {
        TranslateX | TranslateXFraction => "translateX",
        TranslateY | TranslateYFraction => "translateY",
        Scale => "scale",
        ScaleX => "scaleX",
        ScaleY => "scaleY",
        Rotate => "rotate",
        RotateX => "rotateX",
        RotateY => "rotateY",
        SkewX => "skewX",
        SkewY => "skewY",
        Perspective => "perspective",
    }
}

/// A text style as `app.spanStyle` returns it, numbers widened to f64 as
/// it widens them.
fn text_json(style: &ResolvedTextStyle) -> JsonValue {
    let mut out = serde_json::json!({
        "color": css(style.color),
        "fontSize": f64::from(style.font_size.0),
        "fontWeight": style.font_weight,
        "letterSpacing": f64::from(style.letter_spacing.0),
        "italic": style.italic,
        "underline": style.decoration.underline,
        "lineThrough": style.decoration.line_through,
    });
    if let Some(background) = style.background {
        out["backgroundColor"] = css(background.color).into();
    }
    // Absent for the font's natural line height.
    if style.line_height.0 > 0.0 {
        out["lineHeight"] = f64::from(style.line_height.0).into();
    }
    if let Some(family) = style.font_family {
        out["fontFamily"] = family.name().to_string().into();
    }
    out
}

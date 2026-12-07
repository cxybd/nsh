import { mount, signal, Text, View, type ViewRef } from "nsh";
import { Checkbox } from "nsh/base";
import { Window } from "nsh/desktop";

// A touch handler and a Rust component's event handler each write, then
// read what they wrote with `resolvedStyle()` and `measureNow()`: a
// handler's writes apply at once, on every target.
const touched = signal(false);
const checked = signal(false);
const touchRead = signal("none");
const changeRead = signal("none");
let pad!: ViewRef;
let box!: ViewRef;

const reads = (view: ViewRef) =>
  `${Math.round(view.resolvedStyle()!.opacity * 100)} ${view.measureNow()?.bounds.size.height}`;

mount(() => <Window id="main">{() => (
  <View>
    <View
      ref={pad}
      testID="pad"
      class={touched() ? "opacity-40" : "opacity-100"}
      style={{ height: touched() ? 70 : 50 }}
      onTouchStart={() => {
        if (touched()) return;
        touched.set(true);
        touchRead.set(reads(pad));
      }}
    >
      <Text>Pad</Text>
    </View>
    <View ref={box} class={checked() ? "opacity-60" : "opacity-100"} style={{ height: checked() ? 90 : 30 }} />
    <Checkbox
      checked={checked()}
      onChange={({ checked: next }) => {
        checked.set(next);
        changeRead.set(reads(box));
      }}
    >
      <Text>Agree</Text>
    </Checkbox>
    <Text>{`Touch: ${touchRead()}`}</Text>
    <Text>{`Change: ${changeRead()}`}</Text>
  </View>
)}</Window>);

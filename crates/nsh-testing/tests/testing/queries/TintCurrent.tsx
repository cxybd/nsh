import { Image, mount, signal, Text, View, type ViewRef } from "nsh";
import { Window } from "nsh/desktop";

// A one-color icon: tinted, it is drawn in the tint.
const ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'%3E%3Crect width='16' height='16'/%3E%3C/svg%3E";

const green = signal(false);
const read = signal("");
let styled!: ViewRef;
let classed!: ViewRef;

mount(() => <Window id="main">{() => (
  <View>
    <View class={green() ? "text-[#00ff00]" : "text-[#ff0000]"}>
      {/* The color reaches the icons through a view that sets none. */}
      <View>
        <Image ref={styled} src={ICON} style={{ width: 16, height: 16, tintColor: "currentColor" }} />
        <Image ref={classed} src={ICON} class="size-4 tint-current" />
      </View>
    </View>
    <View onPress={() => green.set(!green())}><Text>Switch</Text></View>
    <View
      onPress={() =>
        read.set(JSON.stringify([styled.resolvedStyle()?.tintColor, classed.resolvedStyle()?.tintColor]))}
    >
      <Text>Read</Text>
    </View>
    <Text>{read()}</Text>
  </View>
)}</Window>);

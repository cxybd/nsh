import { mount, signal, Text, View, type ViewRef } from "nsh";
import { Window } from "nsh/desktop";

const dimmed = signal(false);
const read = signal("");
let card!: ViewRef;
let paragraph!: ViewRef;
let guide!: ViewRef;
let plain!: ViewRef;

mount(() => <Window id="main">{() => (
  <View testID="panel" style={{ opacity: 0.5 }}>
    <View
      ref={card}
      testID="card"
      class={dimmed() ? "opacity-40" : "opacity-100"}
      style={{
        backgroundColor: "#336699",
        position: "absolute",
        zIndex: 10,
        overflow: "hidden",
        transform: [{ translateX: 8 }],
      }}
    >
      <Text>Card</Text>
    </View>
    <Text ref={paragraph} testID="paragraph" style={{ fontSize: 14 }}>
      See{" "}
      <Text
        ref={guide}
        testID="guide"
        class="font-bold italic underline"
        style={{ color: "#123456", backgroundColor: "#fedcba", fontSize: 18, lineHeight: 27 }}
      >
        guide
      </Text>
    </Text>
    <View ref={plain} testID="plain"><Text>Plain</Text></View>
    <View
      onPress={() => {
        // Read in the press's turn, after the class changed.
        dimmed.set(true);
        read.set(JSON.stringify({
          card: card.resolvedStyle(),
          paragraph: paragraph.resolvedStyle(),
          guide: guide.resolvedStyle(),
          plain: plain.resolvedStyle(),
        }));
      }}
    >
      <Text>Read</Text>
    </View>
    <Text>{read()}</Text>
  </View>
)}</Window>);

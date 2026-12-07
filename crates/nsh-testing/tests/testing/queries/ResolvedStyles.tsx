import { mount, signal, Text, View, type ViewRef } from "nsh";
import { Window } from "nsh/desktop";

const dimmed = signal(false);
const tall = signal(10);
const read = signal("");
let card!: ViewRef;
let paragraph!: ViewRef;
let guide!: ViewRef;
let plain!: ViewRef;
let tilted!: ViewRef;
let fixed!: ViewRef;
let box!: ViewRef;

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
    <View ref={plain} testID="plain" class="text-red-500 text-sm">
      <Text>Plain</Text>
    </View>
    <View style={{ opacity: 0.8 }}>
      <View
        ref={fixed}
        testID="fixed"
        style={{ position: "fixed", opacity: 0.6, top: 0, right: 0, width: 10, height: 10 }}
      />
    </View>
    <View ref={box} style={{ height: tall() }} />
    <View style={{ perspective: 800 }}>
      <View ref={tilted} style={{ width: 40, height: 40, transform: [{ rotateY: 30 }] }} />
    </View>
    <View
      onPress={() => {
        // Read in the press's turn, after the class changed.
        dimmed.set(true);
        tall.set(30);
        read.set(JSON.stringify({
          card: card.resolvedStyle(),
          paragraph: paragraph.resolvedStyle(),
          guide: guide.resolvedStyle(),
          plain: plain.resolvedStyle(),
          tilted: tilted.resolvedStyle(),
          fixed: fixed.resolvedStyle(),
          grown: box.measureNow()?.bounds.size.height,
        }));
      }}
    >
      <Text>Read</Text>
    </View>
    <Text>{read()}</Text>
  </View>
)}</Window>);

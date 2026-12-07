// A case of the API's test suite (docs/dev/compatibility.md):
// `ref.resolvedStyle()`. A press changes a view's class and reads the
// view's style and a span's in the press's turn; what it read shows as
// text. Its script checks it.
import { Text, View, signal } from "nsh";
import type { ViewRef } from "nsh";

function App() {
  let card: ViewRef | undefined;
  let span: ViewRef | undefined;
  const dimmed = signal(false);
  const read = signal("none");
  return (
    <View style={{ flex: 1, paddingTop: 64 }}>
      <View
        ref={(node) => (card = node)}
        class={dimmed() ? "opacity-40" : "opacity-100"}
        style={{ width: 100, height: 20, zIndex: 3 }}
      />
      <Text>
        Plain <Text ref={(node) => (span = node)} style={{ fontWeight: "bold" }}>bold</Text>
      </Text>
      <Text>Read: {read()}</Text>
      <View
        testID="dim"
        onPress={() => {
          dimmed.set(true);
          const view = card?.resolvedStyle();
          const text = span?.resolvedStyle()?.text;
          read.set(`${Math.round((view?.opacity ?? 0) * 100)} ${view?.zIndex} ${view?.display} ${text?.fontWeight}`);
        }}
      >
        <Text>Dim</Text>
      </View>
    </View>
  );
}

export default App;

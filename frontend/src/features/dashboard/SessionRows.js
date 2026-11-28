import { View } from "react-native";
import { Txt } from "../../shared/components/UI";
import styles from "../../shared/styles";
import { sampleSessions } from "./demoData";

export default function SessionRows() {
  return sampleSessions.map(([name, duration, alerts]) => (
    <View key={name} style={styles.session}>
      <Txt style={{ flex: 1, fontSize: 12 }}>
        {alerts ? "🔴" : "🟢"} {name}
      </Txt>
      <Txt style={styles.muted}>
        {duration} · {alerts} alerts
      </Txt>
    </View>
  ));
}

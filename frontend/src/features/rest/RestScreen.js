import { View } from "react-native";
import { Button, Card, Txt } from "../../shared/components/UI";
import styles from "../../shared/styles";

export default function RestScreen({ seconds, isBreakActive, toggleBreak }) {
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <>
      <Txt style={styles.heading}>Nghỉ ngơi</Txt>
      <Txt style={[styles.muted, { marginBottom: 18 }]}>
        Dành vài phút thư giãn mắt sau khi giám sát.
      </Txt>
      <Card title="Nghỉ ngắn 5 phút">
        <View style={styles.focus}>
          <Txt style={styles.focusValue}>{isBreakActive ? time : "5:00"}</Txt>
          <Txt style={styles.muted}>{isBreakActive ? "Đang nghỉ" : "Sẵn sàng"}</Txt>
        </View>
        <Button onPress={toggleBreak}>
          {isBreakActive ? "Kết thúc nghỉ" : "Bắt đầu nghỉ"}
        </Button>
      </Card>
    </>
  );
}

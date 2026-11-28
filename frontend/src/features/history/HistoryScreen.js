import { demo } from "../dashboard/demoData";
import SessionRows from "../dashboard/SessionRows";
import { Card, Txt } from "../../shared/components/UI";
import styles from "../../shared/styles";

export default function HistoryScreen() {
  return (
    <>
      <Txt style={styles.heading}>Thống kê & lịch sử</Txt>
      <Txt style={styles.demo}>{demo}</Txt>
      <Card title="Thống kê minh họa">
        <Txt style={styles.muted}>9 phiên giám sát · 18 cảnh báo · 12 giờ 35 phút</Txt>
      </Card>
      <Card title="Lịch sử phiên gần đây">
        <SessionRows />
      </Card>
    </>
  );
}

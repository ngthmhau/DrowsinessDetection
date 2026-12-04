import { Card, Txt } from "../../shared/components/UI";
import styles from "../../shared/styles";

export default function ReportingScreen() {
  return (
    <>
      <Txt style={[styles.heading, { marginBottom: 20, lineHeight: 36 }]}>Reporting</Txt>
      <Card title="Reports">
        <Txt style={styles.muted}>
          Reports will be available when a monitoring history API is connected.
        </Txt>
      </Card>
    </>
  );
}

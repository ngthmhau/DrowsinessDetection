import { useState } from "react";
import { View } from "react-native";
import { C } from "../../shared/theme";
import { demo } from "./demoData";
import styles from "../../shared/styles";
import { Button, Card, Txt } from "../../shared/components/UI";
import SessionRows from "./SessionRows";

export default function Dashboard({ goLive, setPage, layout, seconds, isBreakActive, toggleBreak }) {
  const { wide } = layout;
  const [period, setPeriod] = useState("Tuần này");
  const bars =
    period === "Tuần này" ? [1, 2, 3, 5, 3, 2, 2] : [3, 2, 4, 3, 2, 1, 2];
  return (
    <>
      <View style={styles.headingRow}>
        <View>
          <Txt style={styles.eyebrow}>SLEEPALERT / OVERVIEW</Txt>
          <Txt style={styles.heading}>Welcome!</Txt>
        </View>
        <Button onPress={goLive}>▣ Start Monitoring</Button>
      </View>
      <Txt style={styles.demo}>{demo}</Txt>
      <View style={styles.kpis}>
        {[
          ["Total Monitoring Time", "12h 35m", "+18%"],
          ["Drowsiness Alerts", "18", "−24%"],
          ["Monitoring Sessions", "9", "3 active"],
          ["Avg Session Duration", "1h 24m", "Optimal"],
        ].map(([label, value, tag], i) => (
          <View
            key={label}
            style={[
              styles.kpi,
              i === 0 && styles.kpiFeatured,
              { width: layout.kpiWidth },
            ]}
          >
            <Txt style={[styles.kpiLabel, i === 0 && styles.white]}>
              {label}
            </Txt>
            <Txt style={[styles.kpiValue, i === 0 && styles.white]}>
              {period === "30 ngày" && i === 0
                ? "48h 20m"
                : period === "30 ngày" && i === 1
                  ? "64"
                  : value}
            </Txt>
            <Txt style={[styles.pill, i === 0 && styles.pillLight]}>{tag}</Txt>
          </View>
        ))}
      </View>
      <View style={[styles.columns, wide && { flexDirection: "row" }]}>
        <View style={{ flex: wide ? layout.mainColumnFlex : undefined }}>
          <Card
            title="Weekly Alert Analytics"
            subtitle="Drowsiness events by day · sample"
          >
            <View style={styles.segment}>
              {["Tuần này", "30 ngày"].map((x) => (
                <Button
                  key={x}
                  secondary={period !== x}
                  onPress={() => setPeriod(x)}
                  style={{ flex: 1, marginHorizontal: 3 }}
                >
                  {x}
                </Button>
              ))}
            </View>
            <View style={styles.chart}>
              {bars.map((v, i) => (
                <View key={i} style={styles.chartCol}>
                  <Txt style={styles.chartNumber}>{v}</Txt>
                  <View
                    style={[
                      styles.bar,
                      {
                        height: 24 + v * 22,
                        backgroundColor:
                          i === 3 ? C.dark : i === 2 ? "#68dfac" : "#b9efd1",
                      },
                    ]}
                  />
                  <Txt style={styles.axis}>
                    {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}
                  </Txt>
                </View>
              ))}
            </View>
          </Card>
          <Card
            title="Peak Drowsiness Hours"
            subtitle="Sample time-of-day distribution"
          >
            <Txt style={styles.critical}>● Critical Window: 13:00 – 15:00</Txt>
            <View style={styles.peakBars}>
              {[16, 23, 37, 64, 98, 72, 42, 29, 18].map((n, i) => (
                <View
                  key={i}
                  style={{
                    flex: 1,
                    backgroundColor: i === 4 ? C.red : C.green,
                    height: n,
                    borderTopLeftRadius: 7,
                    borderTopRightRadius: 7,
                    marginHorizontal: 3,
                  }}
                />
              ))}
            </View>
            <View style={styles.rowBetween}>
              <Txt style={styles.axis}>09:00</Txt>
              <Txt style={styles.axis}>13:00</Txt>
              <Txt style={styles.axis}>19:00</Txt>
            </View>
            <Txt style={styles.insight}>
              Sample insight: 62% of illustrative events occur between 1 PM and
              3 PM.
            </Txt>
          </Card>
          <Card
            title="Recent Monitoring Sessions"
            subtitle="Sample logs — not saved from your camera"
          >
            <SessionRows />
            <Button secondary onPress={() => setPage("History")}>
              View All History →
            </Button>
          </Card>
        </View>
        <View style={{ flex: wide ? layout.sideColumnFlex : undefined }}>
          <Card title="Live AI Sentinel" style={styles.sentinel}>
            <Txt
              style={[styles.muted, { color: "#bdebd2", marginVertical: 18 }]}
            >
              YOLOv8 · Eye closure alert ≥ 2 seconds
            </Txt>
            <Button onPress={goLive}>Start Monitoring</Button>
          </Card>
          <Card title="Focus Rate" subtitle="Last 7 days · sample">
            <View style={styles.focus}>
              <Txt style={styles.focusValue}>92%</Txt>
              <Txt style={styles.muted}>Alert-Free Time</Txt>
            </View>
            <Txt style={styles.muted}>
              Tỷ lệ thời gian không có cảnh báo; không phải phép đo mức độ tập
              trung.
            </Txt>
            <Txt style={[styles.muted, { marginTop: 10 }]}>
              ● Optimal 88.5% ● Mild 8.2% ● Severe 3.3%
            </Txt>
          </Card>
          <Card title="Smart Break Alert">
            <Txt style={[styles.muted, { marginVertical: 14 }]}>
              Give your eyes a moment to rest.
            </Txt>
            <Button
              secondary
              onPress={toggleBreak}
            >
              {isBreakActive
                ? `Cancel break · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
                : "☕ Initiate 5-Min Microbreak"}
            </Button>
          </Card>
        </View>
      </View>
    </>
  );
}

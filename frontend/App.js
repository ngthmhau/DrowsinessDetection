import { useCallback, useState } from "react";
import {
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  View,
  useWindowDimensions,
} from "react-native";
import styles from "./src/shared/styles";
import { getLayout } from "./src/shared/platformStyles";
import {
  BottomNavigation,
  SidebarNavigation,
} from "./src/features/navigation/Navigation";
import Dashboard from "./src/features/dashboard/DashboardScreen";
import History from "./src/features/history/HistoryScreen";
import Live from "./src/features/live/LiveScreen";
import Reporting from "./src/features/reporting/ReportingScreen";
import Rest from "./src/features/rest/RestScreen";
import Settings from "./src/features/settings/SettingsScreen";
import { useAlarmSettings } from "./src/features/settings/useAlarmSettings";
import { useBreakTimer } from "./src/features/rest/useBreakTimer";
import { useBackendUrl } from "./src/features/settings/useBackendUrl";
import { C } from "./src/shared/theme";

export default function App() {
  const { width } = useWindowDimensions();
  const layout = getLayout(width);
  const { wide } = layout;
  const [page, setPage] = useState("Dashboard");
  const [monitoringRequested, setMonitoringRequested] = useState(false);
  const { apiUrl, changeApiUrl, suggestedUrl } = useBackendUrl();
  const { alarmId, customAlarm, changeAlarm, saveCustomAlarm } =
    useAlarmSettings();
  const { seconds, isBreakActive, toggleBreak } = useBreakTimer();
  const nativeCameraMode = Platform.OS !== "web" && !wide && page === "Live";

  const navigate = useCallback((nextPage) => {
    if (nextPage !== "Live") setMonitoringRequested(false);
    setPage(nextPage);
  }, []);

  const goLiveAndStart = useCallback(() => {
    setPage("Live");
    setMonitoringRequested(true);
  }, []);

  const toggleCamera = useCallback(() => {
    if (page !== "Live") {
      setPage("Live");
      setMonitoringRequested(true);
      return;
    }
    setMonitoringRequested((current) => !current);
  }, [page]);

  const liveProps = {
    apiUrl,
    alarmId,
    customAlarm,
    cameraMode: nativeCameraMode,
    monitoringRequested,
    onMonitoringRequest: setMonitoringRequested,
    onExitCamera: () => navigate("Dashboard"),
    onToggleMonitoring: () => setMonitoringRequested((current) => !current),
  };

  const pageContent =
    page === "Dashboard" ? (
      <Dashboard
        goLive={goLiveAndStart}
        setPage={navigate}
        layout={layout}
        seconds={seconds}
        isBreakActive={isBreakActive}
        toggleBreak={toggleBreak}
      />
    ) : page === "Live" ? (
      <Live {...liveProps} />
    ) : page === "History" ? (
      <History />
    ) : page === "Reporting" ? (
      <Reporting />
    ) : page === "Rest" ? (
      <Rest seconds={seconds} isBreakActive={isBreakActive} toggleBreak={toggleBreak} />
    ) : (
      <Settings
        apiUrl={apiUrl}
        onApiUrlChange={changeApiUrl}
        suggestedUrl={suggestedUrl}
        alarmId={alarmId}
        onAlarmChange={changeAlarm}
        customAlarm={customAlarm}
        onCustomAlarm={saveCustomAlarm}
      />
    );

  return (
    <SafeAreaView
      style={[
        styles.safe,
        Platform.OS === "android" && { paddingTop: StatusBar.currentHeight || 24 },
      ]}
    >
      <StatusBar
        barStyle="dark-content"
        backgroundColor={C.pale}
      />
      <View style={styles.layout}>
        {wide && <SidebarNavigation page={page} onNavigate={navigate} />}
        <View style={{ flex: 1 }}>
          {nativeCameraMode ? (
            <View style={{ flex: 1 }}>{pageContent}</View>
          ) : (
            <ScrollView
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
            >
              {pageContent}
            </ScrollView>
          )}
          {!wide && !nativeCameraMode && (
            <BottomNavigation
              page={page}
              onNavigate={navigate}
              monitoring={monitoringRequested}
              onToggleCamera={toggleCamera}
            />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}
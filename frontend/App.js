import { useCallback, useEffect, useState } from "react";
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold, Inter_900Black } from "@expo-google-fonts/inter";
import {
  Platform,
  ScrollView,
  StatusBar,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import styles from "./src/shared/styles";
import { getLayout } from "./src/shared/platformStyles";
import {
  BottomNavigation,
  SidebarNavigation,
} from "./src/features/navigation/Navigation";
import Dashboard from "./src/features/dashboard/DashboardScreen";
import AuthScreen from "./src/features/auth/AuthScreen";
import { useAuth } from "./src/features/auth/useAuth";
import History from "./src/features/history/HistoryScreen";
import { useHistory } from "./src/features/history/useHistory";
import { useMonitoringSession } from "./src/features/history/useMonitoringSession";
import Live from "./src/features/live/LiveScreen";
import ModeSelectionScreen from "./src/features/live/ModeSelectionScreen";
import Reporting from "./src/features/reporting/ReportingScreen";
import Rest from "./src/features/rest/RestScreen";
import Settings from "./src/features/settings/SettingsScreen";
import { useAlarmSettings } from "./src/features/settings/useAlarmSettings";
import { useBreakTimer } from "./src/features/rest/useBreakTimer";
import { useBreakCompletionAlarm } from "./src/features/rest/useBreakCompletionAlarm";
import { useBackendUrl } from "./src/features/settings/useBackendUrl";
import { C } from "./src/shared/theme";
import { LanguageProvider } from "./src/shared/i18n/LanguageProvider";
import { requestLocationPermission } from "./src/features/live/location";

export default function App() {
  return (
    <LanguageProvider>
      <SafeAreaProvider>
        <AppContent />
      </SafeAreaProvider>
    </LanguageProvider>
  );
}

function AppContent() {
  useEffect(() => {
    if (Platform.OS === "web" && window.isSecureContext) {
      requestLocationPermission().catch(() => {});
    }
  }, []);

  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold, Inter_900Black });
  const { width } = useWindowDimensions();
  const layout = getLayout(width);
  const { wide } = layout;
  const [page, setPage] = useState("Dashboard");
  const [monitoringRequested, setMonitoringRequested] = useState(false);
  const [monitoringMode, setMonitoringMode] = useState(null);
  const { apiUrl, changeApiUrl, suggestedUrl, ready: backendUrlReady } = useBackendUrl();
  const auth = useAuth(apiUrl, backendUrlReady);
  const history = useHistory(apiUrl, auth.token);
  const [sessionRunning, setSessionRunning] = useState(false);
  const [sessionPaused, setSessionPaused] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const sessionHistory = useMonitoringSession({
    running: sessionRunning, paused: sessionPaused, monitoringMode, apiUrl,
    token: auth.token, onHistoryChange: history.refresh, onError: setHistoryError,
    onInterrupt: () => {
      setSessionRunning(false);
      setSessionPaused(false);
      setMonitoringRequested(false);
    },
  });
  const onRunningChange = useCallback((running) => {
    setSessionRunning(running);
    if (running) setSessionPaused(false);
  }, []);
  const { alarmId, customAlarm, changeAlarm, saveCustomAlarm } =
    useAlarmSettings();
  const breakAlarmSettings = useAlarmSettings("break");
  const breakTimer = useBreakTimer();
  const breakAlarm = useBreakCompletionAlarm(
    breakTimer.status, breakAlarmSettings.alarmId, breakAlarmSettings.customAlarm,
  );
  const { seconds, isBreakActive } = breakTimer;
  const toggleBreak = () => {
    if (breakTimer.status !== "running" && breakTimer.status !== "paused") {
      breakAlarm.prepareSound();
    }
    breakTimer.toggleBreak();
  };
  const nativeCameraMode = Platform.OS !== "web" && !wide && page === "Live" && Boolean(monitoringMode);

  const navigate = useCallback((nextPage) => {
    setSessionPaused(false);
    setSessionRunning(false);
    setMonitoringRequested(false);
    setMonitoringMode(null);
    setPage(nextPage);
  }, []);

  const goLiveAndStart = useCallback(() => navigate("Live"), [navigate]);

  const startSelectedMode = useCallback((mode) => {
    if (mode !== "driving" && mode !== "study") return;
    setMonitoringMode(mode);
    setMonitoringRequested(true);
  }, []);

  const toggleCamera = useCallback(() => {
    if (page !== "Live") {
      navigate("Live");
      return;
    }
    if (monitoringMode) {
      setMonitoringRequested((current) => !current);
    }
  }, [page, monitoringMode, navigate]);

  const liveProps = {
    monitoringMode,
    apiUrl,
    alarmId,
    customAlarm,
    token: auth.token,
    onHistoryChange: history.refresh,
    sessionHistory, historyError, onRunningChange,
    onRest: () => {
      sessionHistory.pause();
      setSessionPaused(sessionRunning);
      setSessionRunning(false);
      setMonitoringRequested(false);
      setPage("Rest");
    },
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
        historySummary={history.summary}
        recentSessions={history.sessions}
        historyLoading={history.loading}
        historyError={history.error}
      />
    ) : page === "Live" ? (
      monitoringMode ? (
        <Live {...liveProps} />
      ) : (
        <ModeSelectionScreen
          onStart={startSelectedMode}
          onBack={() => navigate("Dashboard")}
        />
      )
    ) : page === "History" ? (
      <History summary={history.summary} apiUrl={apiUrl} token={auth.token} loading={history.loading} error={history.error} />
    ) : page === "Reporting" ? (
      <Reporting apiUrl={apiUrl} token={auth.token} onViewHistory={() => navigate("History")} summary={history.summary} loading={history.loading} error={history.error}
        onRefresh={history.refresh} onStart={goLiveAndStart} />
    ) : page === "Rest" ? (
      <Rest
        {...breakTimer}
        startBreak={() => {
          breakAlarm.prepareSound();
          breakTimer.startBreak();
        }}
        resumeBreak={() => {
          breakAlarm.prepareSound();
          breakTimer.resumeBreak();
        }}
        extendBreak={() => {
          if (breakTimer.status !== "running" && breakTimer.status !== "paused") {
            breakAlarm.prepareSound();
          }
          breakTimer.extendBreak();
        }}
        completionAlarmError={breakAlarm.error}
        onReplayCompletionAlarm={breakAlarm.replay}
        onContinue={() => {
          breakTimer.stopBreak();
          if (sessionPaused && monitoringMode) {
            setPage("Live");
            setMonitoringRequested(true);
          } else {
            navigate("Live");
          }
        }}
      />
    ) : (
      <Settings
        apiUrl={apiUrl}
        onApiUrlChange={changeApiUrl}
        suggestedUrl={suggestedUrl}
        alarmId={alarmId}
        onAlarmChange={changeAlarm}
        customAlarm={customAlarm}
        onCustomAlarm={saveCustomAlarm}
        breakAlarmSettings={breakAlarmSettings}
        user={auth.user}
        onLogout={auth.logout}
      />
    );

  if (!fontsLoaded || auth.loading) return null;
  if (!auth.user) {
    return (
      <SafeAreaView
        style={styles.safe}
      >
        <StatusBar barStyle="dark-content" backgroundColor={C.pale} />
        <AuthScreen
          apiUrl={apiUrl}
          onApiUrlChange={changeApiUrl}
          onAuthenticate={auth.authenticate}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={styles.safe}
      edges={wide ? ["top", "left", "right", "bottom"] : ["top", "left", "right"]}
    >
      <StatusBar
        barStyle="dark-content"
        backgroundColor={C.pale}
      />
      <View style={styles.layout}>
        {wide && <SidebarNavigation page={page} onNavigate={navigate} />}
        <View style={{ flex: 1, minHeight: 0 }}>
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

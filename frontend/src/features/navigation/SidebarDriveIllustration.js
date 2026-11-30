import { StyleSheet, View } from "react-native";
import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";

export default function SidebarDriveIllustration() {
  return (
    <View style={styles.wrapper}>
      <Svg width="100%" height="100%" viewBox="0 0 230 190">
        <Circle cx="181" cy="30" r="18" fill="#fff0c7" />
        <Path d="M0 112 C35 79 69 82 105 108 C139 76 178 78 230 111 L230 190 L0 190Z" fill="#dcecff" />
        <Path d="M0 143 C37 111 77 116 107 141 C147 108 184 113 230 140 L230 190 L0 190Z" fill="#c7e9e3" />
        <Path d="M-18 195 C28 167 60 178 93 155 C133 127 149 104 193 98 C207 96 223 98 246 108" fill="none" stroke="#b4d0f2" strokeWidth="46" />
        <Path d="M-18 195 C28 167 60 178 93 155 C133 127 149 104 193 98 C207 96 223 98 246 108" fill="none" stroke="#ffffff" strokeWidth="3" />
        <Path d="M-18 195 C28 167 60 178 93 155 C133 127 149 104 193 98 C207 96 223 98 246 108" fill="none" stroke="#ffffff" strokeWidth="2" strokeDasharray="8 10" />
        <Ellipse cx="73" cy="160" rx="30" ry="7" fill="#7b9fc833" />
        <Rect x="48" y="139" width="49" height="21" rx="8" fill="#4a86ef" />
        <Path d="M56 140 L63 130 L85 130 L92 140Z" fill="#8bb9fb" />
        <Rect x="61" y="133" width="10" height="7" rx="2" fill="#eaf4ff" />
        <Rect x="74" y="133" width="10" height="7" rx="2" fill="#eaf4ff" />
        <Rect x="43" y="146" width="7" height="5" rx="2" fill="#ffd27d" />
        <Rect x="95" y="146" width="5" height="5" rx="2" fill="#ffd27d" />
        <Circle cx="59" cy="160" r="5" fill="#334968" />
        <Circle cx="86" cy="160" r="5" fill="#334968" />
        <Circle cx="59" cy="160" r="2" fill="#e8f1ff" />
        <Circle cx="86" cy="160" r="2" fill="#e8f1ff" />
        <Path d="M21 129 C19 115 23 104 31 99 C39 105 43 116 40 129Z" fill="#5fc5a7" />
        <Path d="M31 128 L31 145 M31 136 L25 130 M31 139 L37 132" stroke="#438e7f" strokeWidth="2" strokeLinecap="round" />
        <Path d="M198 136 C195 125 198 116 205 111 C213 117 216 127 213 136Z" fill="#6acdb1" />
        <Path d="M205 135 L205 151 M205 142 L200 137 M205 145 L211 139" stroke="#438e7f" strokeWidth="2" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    height: 190,
    width: "100%",
    marginTop: "auto",
    marginBottom: -22,
    opacity: 0.95,
  },
});
import { TouchableOpacity, View } from "react-native";
import { Check, Languages } from "lucide-react-native";
import { Card, Txt } from "../../shared/components/UI";
import { LANGUAGE_OPTIONS, useLanguage } from "../../shared/i18n/LanguageProvider";
import { C } from "../../shared/theme";

export default function LanguageSelector() {
  const { language, changeLanguage, saveError, t } = useLanguage();
  return (
    <Card title="Ngôn ngữ" subtitle="Chọn ngôn ngữ hiển thị. Lựa chọn được lưu trên thiết bị này.">
      <View accessibilityRole="radiogroup" accessibilityLabel={t("Ngôn ngữ")} style={{ gap: 10, marginTop: 12 }}>
        {LANGUAGE_OPTIONS.map((option) => {
          const selected = language === option.value;
          return (
            <TouchableOpacity
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked: selected }}
              onPress={() => changeLanguage(option.value)}
              style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 50, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: selected ? C.primary : C.border, backgroundColor: selected ? "#eaf2ff" : "white" }}
            >
              <Languages size={20} color={selected ? C.primary : C.muted} />
              <Txt translate={false} style={{ flex: 1, fontWeight: selected ? "700" : "500" }}>{option.label}</Txt>
              {selected && <Check size={20} color={C.primary} />}
            </TouchableOpacity>
          );
        })}
      </View>
      {saveError && <Txt accessibilityRole="alert" style={{ color: C.red, marginTop: 10 }}>Không lưu được ngôn ngữ. Vui lòng thử lại.</Txt>}
    </Card>
  );
}

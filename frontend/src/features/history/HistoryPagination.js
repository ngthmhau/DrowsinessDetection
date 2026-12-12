import { blockTypography } from "../../shared/typography";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { Txt } from "../../shared/components/UI";
import { useLanguage } from "../../shared/i18n/LanguageProvider";
import { C } from "../../shared/theme";

export default function HistoryPagination({ page, pageSize, total, loading, onPageChange, onPageSizeChange }) {
  const { t } = useLanguage();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const start = total ? (page - 1) * pageSize + 1 : 0;
  const end = Math.min(page * pageSize, total);
  return <View style={s.container}>
    <View style={s.row}>
      <Txt style={s.label}>Số mục mỗi trang</Txt>
      <View style={s.options}>
        {[10, 20, 50].map(size => <TouchableOpacity key={size} onPress={() => onPageSizeChange(size)}
          accessibilityRole="button" accessibilityLabel={`${size} ${t("mục mỗi trang")}`}
          accessibilityState={{ selected: pageSize === size }}
          style={[s.option, pageSize === size && s.selected]}>
          <Txt style={[s.optionText, pageSize === size && { color: C.primary }]}>{size}</Txt>
        </TouchableOpacity>)}
      </View>
      <Txt style={s.label}>{start}–{end} / {total} {t("phiên")}</Txt>
    </View>
    <View style={s.navigation}>
      <TouchableOpacity onPress={() => onPageChange(page - 1)} disabled={loading || page <= 1}
        accessibilityRole="button" accessibilityLabel={t("Trang trước")}
        accessibilityState={{ disabled: loading || page <= 1 }} style={[s.navButton, (loading || page <= 1) && s.disabled]}>
        <ChevronLeft size={16} color={C.text} /><Txt style={s.navText}>Trước</Txt>
      </TouchableOpacity>
      <Txt style={s.page}>{t("Trang")} {page} / {pages}</Txt>
      <TouchableOpacity onPress={() => onPageChange(page + 1)} disabled={loading || page >= pages}
        accessibilityRole="button" accessibilityLabel={t("Trang sau")}
        accessibilityState={{ disabled: loading || page >= pages }} style={[s.navButton, (loading || page >= pages) && s.disabled]}>
        <Txt style={s.navText}>Sau</Txt><ChevronRight size={16} color={C.text} />
      </TouchableOpacity>
    </View>
  </View>;
}

const s = StyleSheet.create({
  container: { borderTopWidth: 1, borderTopColor: "#edf0f4", marginTop: 16, paddingVertical: 14, gap: 14 },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12 },
  label: { ...blockTypography.label },
  options: { flexDirection: "row", gap: 5 },
  option: { minWidth: 37, minHeight: 34, paddingHorizontal: 10, alignItems: "center", justifyContent: "center", borderRadius: 8, borderWidth: 1, borderColor: "#e5eaf1" },
  selected: { backgroundColor: "#eef5ff", borderColor: "#a5c9fb" },
  optionText: { ...blockTypography.section },
  navigation: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: 12 },
  navButton: { minHeight: 36, flexDirection: "row", gap: 4, alignItems: "center", paddingHorizontal: 10, borderWidth: 1, borderColor: "#e1e7ef", borderRadius: 9 },
  navText: { ...blockTypography.label },
  page: { ...blockTypography.label },
  disabled: { opacity: 0.35 },
});

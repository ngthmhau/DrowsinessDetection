import { View } from "react-native";
import { Txt } from "../../shared/components/UI";

export default function DetectionOverlay({ detections, source, frameSize, mirrored = true, resizeMode = "cover" }) {
  if (
    !frameSize?.width ||
    !frameSize?.height ||
    !source?.width ||
    !source?.height
  ) return null;
  const scale = (resizeMode === "contain" ? Math.min : Math.max)(frameSize.width / source.width, frameSize.height / source.height);
  const offsetX = (frameSize.width - source.width * scale) / 2;
  const offsetY = (frameSize.height - source.height * scale) / 2;
  return (
    <View pointerEvents="none" style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, overflow: "hidden" }}>
      {detections.map((item, index) => {
        const [x1, y1, x2, y2] = item.bbox || [];
        if (![x1, y1, x2, y2].every(Number.isFinite)) return null;
        const left = offsetX + x1 * scale;
        const top = offsetY + y1 * scale;
        const width = (x2 - x1) * scale;
        const height = (y2 - y1) * scale;
        const boxLeft = mirrored ? frameSize.width - left - width : left;
        const color = item.class === "close_eye" || item.class === "eye_closed" || item.class === "yawn" || item.class === "head_dropped" ? "#ef4444" : "#22c55e";
        return (
          <View key={`${item.class}-${index}`} style={{ position: "absolute", left: boxLeft, top, width, height, borderWidth: 2, borderColor: color }}>
            <Txt style={{ position: "absolute", top: -22, left: 0, color: "white", backgroundColor: color, fontSize: 11, paddingHorizontal: 4 }}>
              {item.class} {Math.round(item.confidence * 100)}%
            </Txt>
          </View>
        );
      })}
    </View>
  );
}

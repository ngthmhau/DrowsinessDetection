import { forwardRef, useImperativeHandle, useRef } from "react";
import { CameraView } from "expo-camera";
import { File } from "expo-file-system";
import styles from "../../shared/styles";

const CameraPreview = forwardRef(function CameraPreview({ onReady, onError }, ref) {
  const camera = useRef(null);
  useImperativeHandle(ref, () => ({
    async captureFrame() {
      const picture = await camera.current.takePictureAsync({
        quality: 0.4,
        skipProcessing: false,
        shutterSound: false,
      });
      return {
        uri: picture.uri,
        width: picture.width,
        height: picture.height,
        cleanup: () => {
          if (picture.uri?.startsWith("file:")) new File(picture.uri).delete();
        },
      };
    },
  }));
  return (
    <CameraView
      ref={camera}
      style={styles.camera}
      facing="front"
      zoom={0}
      animateShutter={false}
      mirror
      onCameraReady={onReady}
      onMountError={onError}
    />
  );
});

export default CameraPreview;

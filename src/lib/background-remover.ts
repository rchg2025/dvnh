/**
 * Background Remover & Blue Card Background Replacer
 * Uses MediaPipe Selfie Segmentation in the browser to isolate the portrait
 * and composite it onto standard Student ID Blue background without altering person pixels.
 */

export interface SegmentationOptions {
  bgColor?: string; // e.g. '#1b75bc'
  bgGradientTop?: string; // e.g. '#1a62ad'
  bgGradientBottom?: string; // e.g. '#277ac7'
  bgType?: "gradient" | "solid" | "transparent" | "original";
}

// Vietnamese Student Card standard blue presets
export const BLUE_PRESETS = [
  {
    id: "standard-blue",
    name: "Xanh chuẩn Thẻ SV",
    top: "#1a62ad",
    bottom: "#277ac7",
    color: "#1b75bc",
    type: "gradient" as const,
  },
  {
    id: "deep-blue",
    name: "Xanh dương đậm",
    top: "#0f3d75",
    bottom: "#18569c",
    color: "#0f3d75",
    type: "gradient" as const,
  },
  {
    id: "soft-blue",
    name: "Xanh dương dịu",
    top: "#2563eb",
    bottom: "#3b82f6",
    color: "#2563eb",
    type: "gradient" as const,
  },
  {
    id: "original",
    name: "Nền ảnh gốc",
    top: "",
    bottom: "",
    color: "",
    type: "original" as const,
  },
];

let selfieSegmentationInstance: any = null;
let scriptLoadingPromise: Promise<any> | null = null;

/**
 * Dynamically loads MediaPipe Selfie Segmentation from CDN in client browser
 */
export async function loadMediaPipeSelfieSegmentation(): Promise<any> {
  if (typeof window === "undefined") return null;

  if ((window as any).SelfieSegmentation) {
    return (window as any).SelfieSegmentation;
  }

  if (scriptLoadingPromise) {
    return scriptLoadingPromise;
  }

  scriptLoadingPromise = new Promise((resolve, reject) => {
    // Check if script element already exists
    const existing = document.getElementById("mediapipe-selfie-script") as HTMLScriptElement;
    if (existing) {
      if ((window as any).SelfieSegmentation) {
        resolve((window as any).SelfieSegmentation);
        return;
      }
      existing.addEventListener("load", () => resolve((window as any).SelfieSegmentation));
      existing.addEventListener("error", (e) => reject(e));
      return;
    }

    const script = document.createElement("script");
    script.id = "mediapipe-selfie-script";
    script.src = "https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/selfie_segmentation.js";
    script.crossOrigin = "anonymous";
    script.async = true;

    script.onload = () => {
      resolve((window as any).SelfieSegmentation);
    };

    script.onerror = (err) => {
      console.warn("Failed to load MediaPipe from jsDelivr, trying unpkg...", err);
      // Fallback CDN
      const fallbackScript = document.createElement("script");
      fallbackScript.src = "https://unpkg.com/@mediapipe/selfie_segmentation/selfie_segmentation.js";
      fallbackScript.crossOrigin = "anonymous";
      fallbackScript.async = true;
      fallbackScript.onload = () => resolve((window as any).SelfieSegmentation);
      fallbackScript.onerror = (fallbackErr) => reject(fallbackErr);
      document.head.appendChild(fallbackScript);
    };

    document.head.appendChild(script);
  });

  return scriptLoadingPromise;
}

/**
 * Gets or initializes the singleton SelfieSegmentation instance
 */
async function getSelfieSegmentationInstance(): Promise<any> {
  if (selfieSegmentationInstance) return selfieSegmentationInstance;

  const SelfieSegmentationClass = await loadMediaPipeSelfieSegmentation();
  if (!SelfieSegmentationClass) {
    throw new Error("Không thể tải thư viện nhận diện tách nền.");
  }

  const instance = new SelfieSegmentationClass({
    locateFile: (file: string) => {
      return `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`;
    },
  });

  instance.setOptions({
    modelSelection: 1, // 1: Accurate landscape model (best for portrait 3x4)
    selfieMode: false,
  });

  await instance.initialize();
  selfieSegmentationInstance = instance;
  return selfieSegmentationInstance;
}

/**
 * Removes the background of an image and places the segmented portrait onto
 * a student ID blue background.
 *
 * NOTE: Preserves the student's face, hair, and clothing pixels 100% naturally.
 */
export async function replaceWithBlueBackground(
  imageSource: string | HTMLCanvasElement | HTMLImageElement,
  options: SegmentationOptions = {}
): Promise<{
  blueImageUrl: string;
  hasSegmentation: boolean;
}> {
  if (typeof window === "undefined") {
    return { blueImageUrl: typeof imageSource === "string" ? imageSource : "", hasSegmentation: false };
  }

  const {
    bgGradientTop = "#1a62ad",
    bgGradientBottom = "#277ac7",
    bgColor = "#1b75bc",
    bgType = "gradient",
  } = options;

  // 1. Prepare HTMLImageElement
  let imgElement: HTMLImageElement;
  if (typeof imageSource === "string") {
    imgElement = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = (e) => reject(e);
      img.src = imageSource;
    });
  } else if (imageSource instanceof HTMLCanvasElement) {
    imgElement = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = (e) => reject(e);
      img.src = imageSource.toDataURL("image/jpeg", 0.95);
    });
  } else {
    imgElement = imageSource;
  }

  const width = imgElement.naturalWidth || imgElement.width || 600;
  const height = imgElement.naturalHeight || imgElement.height || 800;

  try {
    const segmenter = await getSelfieSegmentationInstance();

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        console.warn("Segmentation timeout, returning original crop");
        resolve({
          blueImageUrl: typeof imageSource === "string" ? imageSource : imgElement.src,
          hasSegmentation: false,
        });
      }, 7000);

      segmenter.onResults((results: any) => {
        clearTimeout(timeout);
        try {
          const outCanvas = document.createElement("canvas");
          outCanvas.width = width;
          outCanvas.height = height;
          const outCtx = outCanvas.getContext("2d");
          if (!outCtx) {
            resolve({
              blueImageUrl: typeof imageSource === "string" ? imageSource : imgElement.src,
              hasSegmentation: false,
            });
            return;
          }

          // Step 1: Draw background (Student Card Blue)
          if (bgType === "gradient") {
            const grad = outCtx.createLinearGradient(0, 0, 0, height);
            grad.addColorStop(0, bgGradientTop);
            grad.addColorStop(1, bgGradientBottom);
            outCtx.fillStyle = grad;
            outCtx.fillRect(0, 0, width, height);
          } else if (bgType === "solid") {
            outCtx.fillStyle = bgColor;
            outCtx.fillRect(0, 0, width, height);
          }

          // Step 2: Create masked person canvas
          const personCanvas = document.createElement("canvas");
          personCanvas.width = width;
          personCanvas.height = height;
          const pCtx = personCanvas.getContext("2d");

          if (pCtx) {
            // Draw original student image
            pCtx.drawImage(results.image, 0, 0, width, height);

            // Keep only pixels where segmentation mask is person
            pCtx.globalCompositeOperation = "destination-in";
            pCtx.drawImage(results.segmentationMask, 0, 0, width, height);

            // Step 3: Draw original person pixels over blue card background
            outCtx.drawImage(personCanvas, 0, 0, width, height);
          }

          const resultDataUrl = outCanvas.toDataURL("image/jpeg", 0.95);
          resolve({
            blueImageUrl: resultDataUrl,
            hasSegmentation: true,
          });
        } catch (err) {
          console.error("Lỗi khi vẽ ảnh tách nền:", err);
          resolve({
            blueImageUrl: typeof imageSource === "string" ? imageSource : imgElement.src,
            hasSegmentation: false,
          });
        }
      });

      segmenter.send({ image: imgElement }).catch((err: any) => {
        clearTimeout(timeout);
        console.warn("Lỗi gửi ảnh cho SelfieSegmentation:", err);
        resolve({
          blueImageUrl: typeof imageSource === "string" ? imageSource : imgElement.src,
          hasSegmentation: false,
        });
      });
    });
  } catch (err) {
    console.warn("MediaPipe SelfieSegmentation không khả dụng, giữ nguyên ảnh gốc:", err);
    return {
      blueImageUrl: typeof imageSource === "string" ? imageSource : imgElement.src,
      hasSegmentation: false,
    };
  }
}

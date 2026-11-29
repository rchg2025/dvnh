"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  Camera,
  UploadCloud,
  CheckCircle2,
  RefreshCw,
  Search,
  User,
  GraduationCap,
  Sparkles,
  AlertCircle,
  Phone,
  Mail,
  Loader2,
  Download,
  FlipHorizontal,
  SwitchCamera,
  Check,
  ShieldCheck,
  Info,
  MapPin,
  AlertTriangle,
  Clock,
  Palette,
} from "lucide-react";
import {
  replaceWithBlueBackground,
  BLUE_PRESETS,
  loadMediaPipeSelfieSegmentation,
} from "@/lib/background-remover";

interface StudentInfo {
  id: string;
  studentCode: string;
  fullName: string;
  gender: string;
  dateOfBirth: string;
  phone?: string;
  email?: string;
  className?: string;
  facultyName?: string;
  campus?: string;
  class?: {
    id?: string;
    name?: string;
    code?: string;
    campus?: string;
    faculty?: {
      id?: string;
      name?: string;
      code?: string;
    };
  };
}

export default function StudentCardPhotoCapturePage() {
  // Step: 1 = Tra cứu SV, 2 = Chụp/Upload, 3 = Xem trước & Nộp, 4 = Thành công
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Tra cứu sinh viên
  const [searchCode, setSearchCode] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [student, setStudent] = useState<StudentInfo | null>(null);
  const [searchError, setSearchError] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");

  // Hồ sơ ảnh thẻ hiện tại của sinh viên (nếu đã nộp trước đó)
  const [existingCardPhoto, setExistingCardPhoto] = useState<{
    id: string;
    status: "SUBMITTED" | "PRINTED" | "REJECTED";
    adminNote?: string;
    printedAt?: string;
    createdAt: string;
    croppedUrl: string;
    originalUrl: string;
  } | null>(null);

  // Chế độ: 'camera' | 'upload'
  const [mode, setMode] = useState<"camera" | "upload">("camera");

  // Camera states
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<"user" | "environment">("user");
  const [cameraError, setCameraError] = useState("");
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isCameraLoading, setIsCameraLoading] = useState(false);

  // Tự động chụp (Auto-capture)
  const [autoCaptureEnabled, setAutoCaptureEnabled] = useState(true);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [qualityGood, setQualityGood] = useState(false);
  const [qualityText, setQualityText] = useState("Đang phân tích khung hình...");

  // Ảnh đã chụp/cắt
  const [fullImage, setFullImage] = useState<string>("");
  const [croppedImage, setCroppedImage] = useState<string>("");
  const [originalCroppedImage, setOriginalCroppedImage] = useState<string>("");
  const [selectedBgPreset, setSelectedBgPreset] = useState<string>("standard-blue");
  const [isProcessingBackground, setIsProcessingBackground] = useState<boolean>(false);

  // References for Face Detection & Posture stability
  const faceDetectorRef = useRef<any>(null);
  const lastFaceDataRef = useRef<number[] | null>(null);

  // Tải trước mô hình tách nền MediaPipe ngay khi người dùng vào trang
  useEffect(() => {
    loadMediaPipeSelfieSegmentation().catch(() => {});
  }, []);

  // Upload file state
  const [uploadPreview, setUploadPreview] = useState<string>("");

  // Nộp hồ sơ
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedData, setSubmittedData] = useState<any>(null);

  // 1. Tìm kiếm sinh viên
  const executeSearch = async (codeToSearch: string) => {
    if (!codeToSearch.trim()) {
      setSearchError("Vui lòng nhập Mã số sinh viên");
      return;
    }

    setIsSearching(true);
    setSearchError("");

    try {
      const res = await fetch(`/api/students/search?code=${encodeURIComponent(codeToSearch.trim())}`);
      const data = await res.json();

      if (data.success && data.student) {
        setStudent(data.student);
        setContactPhone(data.student.phone || "");
        setContactEmail(data.student.email || "");

        if (data.cardPhoto) {
          setExistingCardPhoto(data.cardPhoto);
          setStep(1); // Ở lại bước 1 để hiển thị trạng thái hồ sơ ảnh thẻ
        } else {
          setExistingCardPhoto(null);
          setStep(2); // Chưa nộp bao giờ -> chuyển ngay sang bước chụp ảnh
        }
      } else {
        setSearchError(data.error || "Không tìm thấy sinh viên có mã này trong hệ thống");
      }
    } catch {
      setSearchError("Lỗi kết nối khi tra cứu sinh viên. Vui lòng thử lại!");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchStudent = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    executeSearch(searchCode);
  };

  // Tự động kiểm tra tham số ?mssv=... trên URL khi sinh viên mở link từ Email thông báo
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const mssv = params.get("mssv");
      if (mssv) {
        const cleanCode = mssv.trim().toUpperCase();
        setSearchCode(cleanCode);
        executeSearch(cleanCode);
      }
    }
  }, []);

  // 2. Khởi tạo Camera
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
      streamRef.current = null;
    }
    setStream(null);
    setCameraActive(false);
    setIsVideoPlaying(false);
  }, []);

  const startCamera = useCallback(async (facing: "user" | "environment" = cameraFacing) => {
    setCameraError("");
    setIsCameraLoading(true);
    setIsVideoPlaying(false);

    // Dừng stream cũ an toàn
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
      streamRef.current = null;
    }

    if (typeof navigator === "undefined" || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        "Trình duyệt hoặc thiết bị của bạn không hỗ trợ mở camera trực tiếp. Vui lòng chuyển sang chế độ 'Tải ảnh có sẵn'."
      );
      setIsCameraLoading(false);
      setCameraActive(false);
      return;
    }

    try {
      let mediaStream: MediaStream;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: facing,
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch (errConstraint) {
        console.warn("Retrying with simple video constraint:", errConstraint);
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }

      streamRef.current = mediaStream;
      setStream(mediaStream);
      setCameraActive(true);
    } catch (err: any) {
      console.error("Camera error:", err);
      let errMsg = "Không thể mở máy ảnh. Vui lòng cấp quyền truy cập Camera trên trình duyệt.";
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        errMsg = "Quyền truy cập Camera bị từ chối. Vui lòng cấp quyền truy cập máy ảnh trong cài đặt trình duyệt để tiếp tục.";
      } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
        errMsg = "Không tìm thấy thiết bị máy ảnh nào kết nối với thiết bị.";
      }
      setCameraError(errMsg);
      setCameraActive(false);
    } finally {
      setIsCameraLoading(false);
    }
  }, [cameraFacing]);

  // Gắn stream vào video element an toàn mỗi khi stream sẵn sàng
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (stream) {
      video.srcObject = stream;
      video.muted = true;
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setIsVideoPlaying(true);
          })
          .catch((err) => {
            console.warn("Video play interrupted or auto-play prevented:", err);
          });
      }
    } else {
      video.srcObject = null;
      setIsVideoPlaying(false);
    }
  }, [stream, mode, step]);

  // Đổi camera trước/sau
  const handleSwitchCamera = () => {
    const nextFacing = cameraFacing === "user" ? "environment" : "user";
    setCameraFacing(nextFacing);
    startCamera(nextFacing);
  };

  // Mở camera khi chuyển sang Step 2 chế độ camera
  useEffect(() => {
    if (step === 2 && mode === "camera") {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [step, mode, startCamera, stopCamera]);

  // Phân tích chất lượng khung hình liên tục (kiểm tra khuôn mặt, độ sáng & ổn định để tự động chụp)
  useEffect(() => {
    if (!cameraActive || !autoCaptureEnabled || step !== 2 || countdown !== null || !isVideoPlaying) return;

    let intervalId: any = null;
    let stableFrames = 0;
    lastFaceDataRef.current = null;

    const checkFrameQuality = async () => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;

      const vW = video.videoWidth;
      const vH = video.videoHeight;

      // Chuẩn bị canvas phân tích nhỏ gọn (160x120) để đảm bảo mượt mà không nóng máy
      const canvas = document.createElement("canvas");
      canvas.width = 160;
      canvas.height = 120;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, 160, 120);
      const imgData = ctx.getImageData(0, 0, 160, 120);
      const data = imgData.data;

      let faceCenterX = 0.5;
      let faceCenterY = 0.42;
      let faceWidthRatio = 0.4;
      let faceHeightRatio = 0.45;
      let isFaceDetected = false;

      // 1. Nhận diện khuôn mặt bằng FaceDetector API nếu trình duyệt hỗ trợ
      if (typeof window !== "undefined" && (window as any).FaceDetector) {
        try {
          if (!faceDetectorRef.current) {
            faceDetectorRef.current = new (window as any).FaceDetector({
              fastMode: true,
              maxDetectedFaces: 2,
            });
          }
          const detectedFaces = await faceDetectorRef.current.detect(video);
          if (!detectedFaces || detectedFaces.length === 0) {
            setQualityGood(false);
            setQualityText("Chưa phát hiện khuôn mặt. Vui lòng nhìn thẳng vào camera");
            stableFrames = 0;
            lastFaceDataRef.current = null;
            return;
          }
          if (detectedFaces.length > 1) {
            setQualityGood(false);
            setQualityText("Phát hiện nhiều người. Vui lòng chỉ một người trong khung");
            stableFrames = 0;
            lastFaceDataRef.current = null;
            return;
          }

          const box = detectedFaces[0].boundingBox;
          faceCenterX = (box.x + box.width / 2) / vW;
          faceCenterY = (box.y + box.height / 2) / vH;
          faceWidthRatio = box.width / vW;
          faceHeightRatio = box.height / vH;
          isFaceDetected = true;

          // Kiểm tra vị trí khuôn mặt so với khung oval trung tâm
          if (faceCenterX < 0.32 || faceCenterX > 0.68) {
            setQualityGood(false);
            setQualityText("Vui lòng căn chỉnh khuôn mặt vào giữa khung bầu dục");
            stableFrames = 0;
            return;
          }
          if (faceCenterY < 0.18 || faceCenterY > 0.62) {
            setQualityGood(false);
            setQualityText("Vui lòng nâng hoặc hạ tầm mắt thẳng về phía camera");
            stableFrames = 0;
            return;
          }
          if (faceHeightRatio < 0.22) {
            setQualityGood(false);
            setQualityText("Vui lòng lại gần camera hơn để chụp rõ chân dung");
            stableFrames = 0;
            return;
          }
          if (faceHeightRatio > 0.72) {
            setQualityGood(false);
            setQualityText("Vui lòng lùi ra xa camera một chút");
            stableFrames = 0;
            return;
          }
        } catch (e) {
          console.warn("FaceDetector call failed, falling back to pixel analysis:", e);
        }
      }

      // 2. Fallback phân tích Pixel màu da và độ tương phản nếu không có FaceDetector
      if (!isFaceDetected) {
        let skinPixels = 0;
        let totalOvalPixels = 0;
        let ovalLuminanceSum = 0;
        let ovalLuminanceSqSum = 0;

        // Vùng oval trung tâm trên canvas 160x120
        const minX = 48; // 30%
        const maxX = 112; // 70%
        const minY = 20; // 17%
        const maxY = 80; // 67%

        for (let y = minY; y < maxY; y++) {
          for (let x = minX; x < maxX; x++) {
            // Kiểm tra điểm có nằm trong hình elip không
            const normX = (x - 80) / 32;
            const normY = (y - 50) / 30;
            if (normX * normX + normY * normY <= 1) {
              totalOvalPixels++;
              const idx = (y * 160 + x) * 4;
              const r = data[idx];
              const g = data[idx + 1];
              const b = data[idx + 2];
              const lum = 0.299 * r + 0.587 * g + 0.114 * b;
              ovalLuminanceSum += lum;
              ovalLuminanceSqSum += lum * lum;

              // Bộ lọc màu da chân dung chuẩn (Skin tone rule)
              if (
                r > 75 &&
                g > 35 &&
                b > 20 &&
                r > g &&
                r > b &&
                Math.max(r, g, b) - Math.min(r, g, b) > 15 &&
                Math.abs(r - g) > 10
              ) {
                skinPixels++;
              }
            }
          }
        }

        const skinRatio = totalOvalPixels > 0 ? skinPixels / totalOvalPixels : 0;
        const meanLum = totalOvalPixels > 0 ? ovalLuminanceSum / totalOvalPixels : 0;
        const variance =
          totalOvalPixels > 0
            ? ovalLuminanceSqSum / totalOvalPixels - meanLum * meanLum
            : 0;
        const stdDev = Math.sqrt(Math.max(0, variance));

        // Phải có khuôn mặt trong khung oval (độ phủ da > 14% và có chi tiết mắt/mũi/miệng stddev > 15)
        if (skinRatio < 0.14 || stdDev < 15) {
          setQualityGood(false);
          setQualityText("Vui lòng căn chỉnh khuôn mặt vào giữa khung bầu dục");
          stableFrames = 0;
          lastFaceDataRef.current = null;
          return;
        }
      }

      // 3. Đo độ sáng vùng khuôn mặt (Face Luminance)
      const faceXStart = Math.max(0, Math.floor((faceCenterX - faceWidthRatio / 2) * 160));
      const faceXEnd = Math.min(160, Math.ceil((faceCenterX + faceWidthRatio / 2) * 160));
      const faceYStart = Math.max(0, Math.floor((faceCenterY - faceHeightRatio / 2) * 120));
      const faceYEnd = Math.min(120, Math.ceil((faceCenterY + faceHeightRatio / 2) * 120));

      let faceLumSum = 0;
      let facePixelCount = 0;
      const currentFaceSample: number[] = [];

      for (let y = faceYStart; y < faceYEnd; y += 2) {
        for (let x = faceXStart; x < faceXEnd; x += 2) {
          const idx = (y * 160 + x) * 4;
          const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          faceLumSum += lum;
          facePixelCount++;
          currentFaceSample.push(lum);
        }
      }

      const avgFaceLum = facePixelCount > 0 ? faceLumSum / facePixelCount : 120;

      // Kiểm tra độ sáng thiếu/quá tối
      if (avgFaceLum < 75) {
        setQualityGood(false);
        setQualityText("Ánh sáng trên khuôn mặt quá tối, vui lòng bật thêm đèn");
        stableFrames = 0;
        lastFaceDataRef.current = null;
        return;
      }

      // Kiểm tra chói lóa
      if (avgFaceLum > 218) {
        setQualityGood(false);
        setQualityText("Ánh sáng bị chói hoặc lóa, vui lòng tránh chiếu đèn trực diện");
        stableFrames = 0;
        lastFaceDataRef.current = null;
        return;
      }

      // 4. Kiểm tra ngược sáng (Backlight / Silhouette):
      // Đo độ sáng 2 góc trên hậu cảnh
      let cornerLumSum = 0;
      let cornerPixelCount = 0;
      for (let y = 0; y < 25; y += 2) {
        for (let x = 0; x < 25; x += 2) {
          const idx = (y * 160 + x) * 4;
          cornerLumSum += 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          cornerPixelCount++;
        }
        for (let x = 135; x < 160; x += 2) {
          const idx = (y * 160 + x) * 4;
          cornerLumSum += 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          cornerPixelCount++;
        }
      }
      const avgCornerLum = cornerPixelCount > 0 ? cornerLumSum / cornerPixelCount : avgFaceLum;

      if (avgCornerLum - avgFaceLum > 68) {
        setQualityGood(false);
        setQualityText("Bị ngược sáng do hậu cảnh quá sáng, vui lòng đổi hướng đứng");
        stableFrames = 0;
        lastFaceDataRef.current = null;
        return;
      }

      // 5. Kiểm tra ổn định tư thế (Posture Stability Check)
      if (lastFaceDataRef.current && lastFaceDataRef.current.length === currentFaceSample.length) {
        let diffSum = 0;
        for (let i = 0; i < currentFaceSample.length; i++) {
          diffSum += Math.abs(currentFaceSample[i] - lastFaceDataRef.current[i]);
        }
        const avgDiff = diffSum / currentFaceSample.length;

        if (avgDiff > 14) {
          // Người chụp vẫn đang cử động hoặc đổi hướng
          stableFrames = 0;
          setQualityGood(false);
          setQualityText("Giữ yên tư thế và nhìn thẳng camera...");
        } else {
          // Tư thế đã giữ yên và ánh sáng đạt chuẩn
          stableFrames += 1;
          setQualityGood(true);
          setQualityText(`Khung hình chuẩn! Giữ yên để chụp (${stableFrames}/4)...`);

          if (stableFrames >= 4) {
            clearInterval(intervalId);
            startCountdown();
          }
        }
      } else {
        stableFrames = 1;
        setQualityGood(true);
        setQualityText("Khuôn mặt & ánh sáng tốt! Giữ yên để chụp...");
      }

      lastFaceDataRef.current = currentFaceSample;
    };

    intervalId = setInterval(checkFrameQuality, 500);

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [cameraActive, autoCaptureEnabled, step, countdown, isVideoPlaying]);

  // Bắt đầu đếm ngược 3..2..1 rồi chụp
  const startCountdown = () => {
    let count = 3;
    setCountdown(count);

    const timer = setInterval(() => {
      count -= 1;
      if (count > 0) {
        setCountdown(count);
      } else {
        clearInterval(timer);
        setCountdown(null);
        captureFromVideo();
      }
    }, 1000);
  };

  // Chụp ảnh từ Video Stream và cắt ảnh 3x4
  const captureFromVideo = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      alert("Chưa nhận được khung hình từ máy ảnh. Vui lòng thử lại!");
      return;
    }

    const fullCanvas = document.createElement("canvas");
    fullCanvas.width = video.videoWidth || 1280;
    fullCanvas.height = video.videoHeight || 720;
    const ctx = fullCanvas.getContext("2d");
    if (!ctx) return;

    // Lật ngang nếu là camera trước (selfie)
    if (cameraFacing === "user") {
      ctx.translate(fullCanvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, fullCanvas.width, fullCanvas.height);

    const fullBase64 = fullCanvas.toDataURL("image/jpeg", 0.95);
    setFullImage(fullBase64);

    // Cắt ảnh 3x4 theo đúng tâm khung hình
    const cropCanvas = document.createElement("canvas");
    cropCanvas.width = 600;
    cropCanvas.height = 800;
    const cropCtx = cropCanvas.getContext("2d");

    if (cropCtx) {
      // Vùng 3:4 ở trung tâm
      const targetRatio = 3 / 4;
      let sourceWidth = fullCanvas.height * targetRatio;
      let sourceHeight = fullCanvas.height;
      let sourceX = (fullCanvas.width - sourceWidth) / 2;
      let sourceY = 0;

      if (sourceWidth > fullCanvas.width) {
        sourceWidth = fullCanvas.width;
        sourceHeight = fullCanvas.width / targetRatio;
        sourceX = 0;
        sourceY = (fullCanvas.height - sourceHeight) / 2;
      }

      cropCtx.drawImage(
        fullCanvas,
        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,
        0,
        0,
        600,
        800
      );

      const croppedBase64 = cropCanvas.toDataURL("image/jpeg", 0.95);
      setOriginalCroppedImage(croppedBase64);
      setCroppedImage(croppedBase64);
      setSelectedBgPreset("standard-blue");

      stopCamera();
      setStep(3);

      // Tự động tách phông nền và thay bằng nền xanh chuẩn thẻ sinh viên
      applyBackgroundPreset(croppedBase64, "standard-blue");
    } else {
      stopCamera();
      setStep(3);
    }
  };

  // Áp dụng bộ lọc phông nền xanh thẻ sinh viên cho ảnh 3x4
  const applyBackgroundPreset = async (
    sourceImage: string,
    presetId: string = "standard-blue"
  ) => {
    if (!sourceImage) return;
    setSelectedBgPreset(presetId);

    if (presetId === "original") {
      setCroppedImage(originalCroppedImage || sourceImage);
      return;
    }

    const preset = BLUE_PRESETS.find((p) => p.id === presetId) || BLUE_PRESETS[0];
    setIsProcessingBackground(true);

    try {
      const res = await replaceWithBlueBackground(originalCroppedImage || sourceImage, {
        bgGradientTop: preset.top,
        bgGradientBottom: preset.bottom,
        bgColor: preset.color,
        bgType: preset.type,
      });

      if (res.hasSegmentation && res.blueImageUrl) {
        setCroppedImage(res.blueImageUrl);
      } else {
        setCroppedImage(originalCroppedImage || sourceImage);
      }
    } catch (err) {
      console.warn("Lỗi tách nền xanh:", err);
      setCroppedImage(originalCroppedImage || sourceImage);
    } finally {
      setIsProcessingBackground(false);
    }
  };

  // Xử lý upload ảnh từ file và tự động cắt khổ 3x4
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Ảnh gốc
        const fullCanvas = document.createElement("canvas");
        fullCanvas.width = img.width;
        fullCanvas.height = img.height;
        const ctx = fullCanvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const fullBase64 = fullCanvas.toDataURL("image/jpeg", 0.95);
        setFullImage(fullBase64);

        // Cắt ảnh 3x4 trung tâm
        const cropCanvas = document.createElement("canvas");
        cropCanvas.width = 600;
        cropCanvas.height = 800;
        const cropCtx = cropCanvas.getContext("2d");
        if (cropCtx) {
          const targetRatio = 3 / 4;
          let sourceWidth = img.height * targetRatio;
          let sourceHeight = img.height;
          let sourceX = (img.width - sourceWidth) / 2;
          let sourceY = 0;

          if (sourceWidth > img.width) {
            sourceWidth = img.width;
            sourceHeight = img.width / targetRatio;
            sourceX = 0;
            sourceY = (img.height - sourceHeight) / 2;
          }

          cropCtx.drawImage(
            img,
            sourceX,
            sourceY,
            sourceWidth,
            sourceHeight,
            0,
            0,
            600,
            800
          );
          const croppedBase64 = cropCanvas.toDataURL("image/jpeg", 0.95);
          setOriginalCroppedImage(croppedBase64);
          setCroppedImage(croppedBase64);
          setSelectedBgPreset("standard-blue");

          setStep(3);

          // Tự động tách phông nền và thay bằng nền xanh chuẩn thẻ sinh viên
          applyBackgroundPreset(croppedBase64, "standard-blue");
        } else {
          setStep(3);
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Nộp hồ sơ ảnh thẻ lên máy chủ
  const handleSubmitPhoto = async () => {
    if (!student || !fullImage || !croppedImage) return;

    setIsSubmitting(true);
    setSubmitError("");

    try {
      const res = await fetch("/api/student-cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentCode: student.studentCode,
          studentName: student.fullName,
          className: student.className || student.class?.name || "",
          facultyName: student.facultyName || student.class?.faculty?.name || "",
          campusName: student.campus || student.class?.campus || "",
          phone: contactPhone,
          email: contactEmail,
          originalImage: fullImage,
          croppedImage: croppedImage,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSubmittedData(data.data);
        setStep(4);
      } else {
        setSubmitError(data.error || "Gửi ảnh thẻ thất bại. Vui lòng thử lại!");
      }
    } catch {
      setSubmitError("Lỗi kết nối khi gửi ảnh thẻ tới máy chủ");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 py-8 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-[1600px] mx-auto w-full">
        {/* Title & Description */}
        <div className="mb-6 sm:mb-8 text-center sm:text-left">
          <span className="text-xs font-bold text-blue-700 uppercase tracking-wider block mb-1">
            Dịch Vụ Trực Tuyến Dành Cho Sinh Viên
          </span>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Chụp Ảnh & Làm Thẻ Sinh Viên Trực Tuyến
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-3xl">
            Tự chụp ảnh thẻ 3x4 bằng camera điện thoại hoặc tải ảnh có sẵn. Hệ thống tự động căn chỉnh khung người và cắt chuẩn tỷ lệ 3x4 để in thẻ.
          </p>
        </div>

        {/* Stepper Progress */}
        <div className="mb-8 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="grid grid-cols-3 gap-2 text-center text-xs sm:text-sm font-semibold">
            <div
              className={`py-2 px-1 rounded-xl transition-all ${
                step === 1
                  ? "bg-blue-600 text-white shadow-xs"
                  : step > 1
                  ? "text-emerald-700 bg-emerald-50"
                  : "text-slate-400"
              }`}
            >
              1. Tra cứu MSSV
            </div>

            <div
              className={`py-2 px-1 rounded-xl transition-all ${
                step === 2
                  ? "bg-blue-600 text-white shadow-xs"
                  : step > 2
                  ? "text-emerald-700 bg-emerald-50"
                  : "text-slate-400"
              }`}
            >
              2. Chụp / Tải ảnh 3x4
            </div>

            <div
              className={`py-2 px-1 rounded-xl transition-all ${
                step >= 3
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-400"
              }`}
            >
              3. Xác nhận & Hoàn tất
            </div>
          </div>
        </div>

        {/* ================= STEP 1: TRA CỨU MSSV HOẶC HIỂN THỊ TRẠNG THÁI HỒ SƠ ================= */}
        {step === 1 && (
          <div className="max-w-2xl mx-auto space-y-6">
            {/* TH1: Chưa tra cứu hoặc Sinh viên chưa từng nộp ảnh thẻ */}
            {(!student || !existingCardPhoto) && (
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
                <div className="text-center space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                    <Search className="w-6 h-6" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">Nhập Mã Số Sinh Viên</h2>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Nhập mã HSSV (ví dụ: <code className="text-blue-700 font-mono font-bold bg-slate-100 px-1.5 py-0.5 rounded">202500004</code>) để hệ thống tự động xác nhận danh tính làm thẻ.
                  </p>
                </div>

                <form onSubmit={handleSearchStudent} className="space-y-4">
                  <div className="relative">
                    <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
                    <input
                      type="text"
                      value={searchCode}
                      onChange={(e) => setSearchCode(e.target.value.toUpperCase())}
                      placeholder="Nhập Mã số sinh viên (VD: 202500004)"
                      className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-300 text-sm font-semibold tracking-wider uppercase focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                    />
                  </div>

                  {searchError && (
                    <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl flex items-center gap-2 border border-rose-200">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{searchError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSearching}
                    className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSearching ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Search className="w-4 h-4" />
                    )}
                    Tra cứu & Tiếp tục chụp ảnh
                  </button>
                </form>
              </div>
            )}

            {/* TH2: Sinh viên đã có ảnh thẻ trong hệ thống -> Hiển thị theo trạng thái */}
            {student && existingCardPhoto && (
              <div className="space-y-6">
                {/* 1. TRẠNG THÁI: ĐÃ IN THẺ (PRINTED) -> Khóa chụp lại, hướng dẫn nhận thẻ */}
                {existingCardPhoto.status === "PRINTED" && (
                  <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-emerald-500 shadow-md space-y-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-7 h-7" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                          Thẻ sinh viên đã được in hoàn tất
                        </span>
                        <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                          Đã In Thẻ Sinh Viên
                        </h2>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-center bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200">
                      <div className="text-center">
                        <div className="mx-auto w-32 aspect-3/4 rounded-xl overflow-hidden shadow-md border-2 border-white bg-slate-200">
                          <img
                            src={existingCardPhoto.croppedUrl}
                            alt="Ảnh thẻ 3x4"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <span className="text-[11px] font-semibold text-slate-500 mt-2 block">
                          Ảnh thẻ đã in
                        </span>
                      </div>

                      <div className="sm:col-span-2 space-y-2 text-xs">
                        <div className="text-sm font-bold text-slate-900">
                          {student.fullName}
                        </div>
                        <div>
                          Mã số sinh viên: <strong className="text-blue-700 font-mono text-sm">{student.studentCode}</strong>
                        </div>
                        <div>
                          Lớp: <strong className="text-slate-800">{student.className || student.class?.name || "—"}</strong>
                        </div>
                        <div>
                          Khoa: <strong className="text-slate-800">{student.facultyName || student.class?.faculty?.name || "—"}</strong>
                        </div>
                        {existingCardPhoto.printedAt && (
                          <div className="text-slate-500">
                            Ngày in: {new Date(existingCardPhoto.printedAt).toLocaleDateString("vi-VN")}
                          </div>
                        )}
                        <div className="pt-2">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold">
                            <ShieldCheck className="w-4 h-4" /> Đã sẵn sàng phát thẻ
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Cảnh báo không cho chụp lại */}
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3 text-amber-900 text-xs">
                      <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <div className="font-bold">Hệ thống đã khóa tính năng chụp lại ảnh:</div>
                        <p className="text-amber-800 leading-relaxed">
                          Thẻ sinh viên của bạn đã hoàn thành công đoạn in ấn. Nếu bạn cần đổi thông tin hoặc cấp lại thẻ mới do thất lạc/hỏng, vui lòng liên hệ trực tiếp <strong>Văn phòng Đào tạo & Quản lý Người học</strong> tại các cơ sở đào tạo của nhà trường.
                        </p>
                      </div>
                    </div>

                    {existingCardPhoto.adminNote && (
                      <div className="p-3 bg-slate-100 rounded-xl text-xs text-slate-700">
                        <strong>Ghi chú từ quản trị viên:</strong> {existingCardPhoto.adminNote}
                      </div>
                    )}

                    <div className="pt-2 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setStudent(null);
                          setExistingCardPhoto(null);
                          setSearchCode("");
                        }}
                        className="px-6 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-all"
                      >
                        Tra cứu sinh viên khác
                      </button>
                    </div>
                  </div>
                )}

                {/* 2. TRẠNG THÁI: CHỜ IN THẺ (SUBMITTED) -> Cho phép chụp lại ảnh mới */}
                {existingCardPhoto.status === "SUBMITTED" && (
                  <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-amber-400 shadow-md space-y-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                        <Clock className="w-7 h-7" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                          Hồ sơ đang chờ in thẻ
                        </span>
                        <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                          Đã Tiếp Nhận Ảnh Thẻ
                        </h2>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-center bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200">
                      <div className="text-center">
                        <div className="mx-auto w-32 aspect-3/4 rounded-xl overflow-hidden shadow-md border-2 border-white bg-slate-200">
                          <img
                            src={existingCardPhoto.croppedUrl}
                            alt="Ảnh thẻ hiện tại"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <span className="text-[11px] font-semibold text-slate-500 mt-2 block">
                          Ảnh đang chờ duyệt in
                        </span>
                      </div>

                      <div className="sm:col-span-2 space-y-2 text-xs">
                        <div className="text-sm font-bold text-slate-900">
                          {student.fullName}
                        </div>
                        <div>
                          Mã số sinh viên: <strong className="text-blue-700 font-mono text-sm">{student.studentCode}</strong>
                        </div>
                        <div>
                          Lớp: <strong className="text-slate-800">{student.className || student.class?.name || "—"}</strong>
                        </div>
                        <div>
                          Khoa: <strong className="text-slate-800">{student.facultyName || student.class?.faculty?.name || "—"}</strong>
                        </div>
                        <div className="text-slate-500">
                          Thời gian nộp: {new Date(existingCardPhoto.createdAt).toLocaleString("vi-VN")}
                        </div>
                        <div className="pt-2">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-white text-xs font-bold">
                            <Clock className="w-4 h-4" /> Đang trong hàng đợi in thẻ
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Hướng dẫn chụp lại nếu muốn thay đổi */}
                    <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl flex items-start gap-3 text-blue-900 text-xs">
                      <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <div className="font-bold">Bạn muốn đổi hoặc chụp lại ảnh đẹp hơn?</div>
                        <p className="text-blue-800 leading-relaxed">
                          Hồ sơ hiện vẫn đang ở trạng thái Chờ in. Bạn có thể chụp lại ảnh mới hoặc tải ảnh khác để thay thế ảnh hiện tại trước khi xưởng in thực hiện in thẻ.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 justify-between items-center pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setStudent(null);
                          setExistingCardPhoto(null);
                          setSearchCode("");
                        }}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-all text-center"
                      >
                        Tra cứu sinh viên khác
                      </button>

                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2"
                      >
                        <RefreshCw className="w-4 h-4" />
                        Chụp lại ảnh mới / Tải ảnh khác
                      </button>
                    </div>
                  </div>
                )}

                {/* 3. TRẠNG THÁI: YÊU CẦU CHỤP LẠI (REJECTED) -> Nổi bật lý do và CTA chụp lại ngay */}
                {existingCardPhoto.status === "REJECTED" && (
                  <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-rose-500 shadow-lg space-y-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-7 h-7" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-rose-800 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                          Hồ sơ ảnh thẻ chưa đạt chuẩn
                        </span>
                        <h2 className="text-xl sm:text-2xl font-black text-rose-700 mt-1">
                          Yêu Cầu Chụp Lại Ảnh Thẻ
                        </h2>
                      </div>
                    </div>

                    {/* Hộp lý do yêu cầu chụp lại từ Quản trị viên */}
                    <div className="p-4 bg-rose-50/80 border-2 border-rose-300 rounded-2xl text-xs space-y-1.5">
                      <div className="flex items-center gap-2 text-rose-900 font-bold text-sm">
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        Lý do yêu cầu chụp lại từ Cán bộ quản lý:
                      </div>
                      <div className="text-rose-800 text-sm font-semibold pl-6 leading-relaxed">
                        &quot;{existingCardPhoto.adminNote || "Ảnh chụp không đạt tiêu chuẩn (mờ, tối, sai góc chụp hoặc sai tỷ lệ). Vui lòng chụp lại ảnh rõ nét, chính diện."}&quot;
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-center bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200">
                      <div className="text-center">
                        <div className="relative mx-auto w-32 aspect-3/4 rounded-xl overflow-hidden shadow-md border-2 border-rose-400 bg-slate-200">
                          <img
                            src={existingCardPhoto.croppedUrl}
                            alt="Ảnh thẻ bị từ chối"
                            className="w-full h-full object-cover filter contrast-90"
                          />
                          <div className="absolute inset-x-0 bottom-0 py-1 bg-rose-600/90 text-white text-[10px] font-bold">
                            Ảnh chưa đạt
                          </div>
                        </div>
                      </div>

                      <div className="sm:col-span-2 space-y-2 text-xs">
                        <div className="text-sm font-bold text-slate-900">
                          {student.fullName}
                        </div>
                        <div>
                          Mã số sinh viên: <strong className="text-blue-700 font-mono text-sm">{student.studentCode}</strong>
                        </div>
                        <div>
                          Lớp: <strong className="text-slate-800">{student.className || student.class?.name || "—"}</strong>
                        </div>
                        <div>
                          Khoa: <strong className="text-slate-800">{student.facultyName || student.class?.faculty?.name || "—"}</strong>
                        </div>
                        <div className="text-slate-500">
                          Thời gian kiểm duyệt: {new Date(existingCardPhoto.createdAt).toLocaleString("vi-VN")}
                        </div>
                      </div>
                    </div>

                    {/* Hướng dẫn tiêu chuẩn */}
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs space-y-2 text-slate-700">
                      <div className="font-bold text-slate-900">Lưu ý khi chụp lại ảnh:</div>
                      <ul className="list-disc list-inside space-y-1 text-slate-600">
                        <li>Đứng nơi có đủ ánh sáng, tránh đứng ngược sáng hoặc bóng đổ trên mặt.</li>
                        <li>Căn chỉnh khuôn mặt vào đúng vòng tròn hình oval hướng dẫn trên màn hình.</li>
                        <li>Tư thế ngay ngắn, nhìn thẳng vào camera, trang phục gọn gàng lịch sự.</li>
                      </ul>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 justify-between items-center pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setStudent(null);
                          setExistingCardPhoto(null);
                          setSearchCode("");
                        }}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-all text-center"
                      >
                        Tra cứu sinh viên khác
                      </button>

                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2"
                      >
                        <Camera className="w-5 h-5" />
                        Tiến Hành Chụp Lại Ảnh Mới Ngay
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ================= STEP 2: CHỤP ẢNH / TẢI ẢNH ================= */}
        {step === 2 && student && (
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Banner nếu sinh viên đang chụp lại ảnh */}
            {existingCardPhoto?.status === "REJECTED" && (
              <div className="p-4 bg-rose-50 border-2 border-rose-300 rounded-2xl flex items-start gap-3 text-rose-900 text-xs">
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-sm text-rose-900">Bạn đang chụp lại ảnh thẻ theo yêu cầu</div>
                  <p className="text-rose-800 leading-relaxed">
                    Lý do yêu cầu chụp lại: <strong>{existingCardPhoto.adminNote || "Ảnh cũ chưa đạt chuẩn"}</strong>. Hãy chú ý ánh sáng và căn chỉnh khuôn mặt vào giữa khung oval.
                  </p>
                </div>
              </div>
            )}

            {existingCardPhoto?.status === "SUBMITTED" && (
              <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl flex items-start gap-3 text-amber-900 text-xs">
                <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-sm text-amber-900">Chụp lại ảnh thay thế hồ sơ đang chờ in</div>
                  <p className="text-amber-800 leading-relaxed">
                    Ảnh mới sau khi chụp/tải lên sẽ tự động ghi đè và thay thế ảnh trước đó trong hàng đợi in thẻ.
                  </p>
                </div>
              </div>
            )}
            {/* Student Info Bar */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 font-bold flex items-center justify-center">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">{student.fullName}</div>
                  <div className="text-xs text-slate-500">
                    MSSV: <strong className="text-blue-700 font-mono">{student.studentCode}</strong> • Lớp: {student.className || student.class?.name || "—"} • Khoa: {student.facultyName || student.class?.faculty?.name || "—"}
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  stopCamera();
                  setStep(1);
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 underline"
              >
                Đổi sinh viên khác
              </button>
            </div>

            {/* Mode Tabs */}
            <div className="flex rounded-2xl bg-slate-200 p-1 max-w-sm mx-auto">
              <button
                type="button"
                onClick={() => setMode("camera")}
                className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                  mode === "camera"
                    ? "bg-white text-blue-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Camera className="w-4 h-4" />
                Tự chụp bằng Camera
              </button>

              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setMode("upload");
                }}
                className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                  mode === "upload"
                    ? "bg-white text-blue-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <UploadCloud className="w-4 h-4" />
                Tải ảnh có sẵn
              </button>
            </div>

            {/* Mode CAMERA */}
            {mode === "camera" && (
              <div className="bg-slate-900 rounded-3xl p-4 sm:p-6 text-white space-y-4 shadow-xl">
                {cameraError ? (
                  <div className="py-12 text-center space-y-4">
                    <AlertCircle className="w-12 h-12 text-rose-400 mx-auto" />
                    <p className="text-sm text-slate-300 max-w-md mx-auto leading-relaxed">{cameraError}</p>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                      <button
                        onClick={() => startCamera()}
                        className="px-4 py-2.5 rounded-xl bg-blue-600 text-xs font-bold text-white hover:bg-blue-700 transition-all flex items-center gap-1.5 shadow-md"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Thử lại mở máy ảnh
                      </button>
                      <button
                        onClick={() => setMode("upload")}
                        className="px-4 py-2.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-200 hover:bg-slate-700 transition-all"
                      >
                        Chuyển sang Tải ảnh có sẵn
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Viewfinder 3:4 Box */}
                    <div className="relative mx-auto w-full max-w-md aspect-3/4 bg-black rounded-2xl overflow-hidden border-2 border-slate-700 shadow-inner">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        onLoadedMetadata={() => {
                          if (videoRef.current) {
                            videoRef.current.play().then(() => setIsVideoPlaying(true)).catch(() => {});
                          }
                        }}
                        onPlay={() => setIsVideoPlaying(true)}
                        className={`absolute inset-0 w-full h-full object-cover ${
                          cameraFacing === "user" ? "scale-x-[-1]" : ""
                        }`}
                      />

                      {/* Loading / Ready indicator when video is not actively streaming */}
                      {(!isVideoPlaying || isCameraLoading) && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/85 z-10 p-4 text-center">
                          <Loader2 className="w-8 h-8 text-blue-400 animate-spin mb-3" />
                          <p className="text-xs text-slate-200 font-medium">Đang kết nối camera...</p>
                          <p className="text-[11px] text-slate-400 mt-1 max-w-xs">
                            Nếu trình duyệt yêu cầu cấp quyền máy ảnh, vui lòng chọn &quot;Cho phép&quot;
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              if (videoRef.current && stream) {
                                videoRef.current.play().then(() => setIsVideoPlaying(true)).catch(() => startCamera());
                              } else {
                                startCamera();
                              }
                            }}
                            className="mt-3 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs"
                          >
                            Bấm để kích hoạt hiển thị
                          </button>
                        </div>
                      )}

                      {/* Silhouette Portrait Guide Overlay (3x4) */}
                      <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                        <svg
                          viewBox="0 0 300 400"
                          className={`w-full h-full transition-colors duration-300 ${
                            qualityGood ? "stroke-emerald-400" : "stroke-white/80"
                          }`}
                          fill="none"
                          strokeWidth="2.5"
                          strokeDasharray="6 6"
                        >
                          {/* Khung viền ngoài */}
                          <rect
                            x="15"
                            y="15"
                            width="270"
                            height="370"
                            rx="16"
                            className={qualityGood ? "stroke-emerald-400" : "stroke-white/40"}
                            strokeWidth="2"
                            strokeDasharray="none"
                          />

                          {/* Oval Khuôn mặt */}
                          <ellipse
                            cx="150"
                            cy="150"
                            rx="55"
                            ry="75"
                            className={qualityGood ? "stroke-emerald-400" : "stroke-amber-300"}
                          />

                          {/* Đường vai người */}
                          <path
                            d="M 60 360 C 80 270, 110 240, 150 240 C 190 240, 220 270, 240 360"
                            className={qualityGood ? "stroke-emerald-400" : "stroke-white/80"}
                          />

                          {/* Trục căn giữa mắt & mũi */}
                          <line x1="150" y1="110" x2="150" y2="190" strokeWidth="1" stroke="rgba(255,255,255,0.4)" />
                          <line x1="120" y1="140" x2="180" y2="140" strokeWidth="1" stroke="rgba(255,255,255,0.4)" />
                        </svg>

                        {/* Countdown Overlay */}
                        {countdown !== null && (
                          <div className="absolute inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center">
                            <div className="w-24 h-24 rounded-full bg-blue-600/90 text-white flex items-center justify-center text-5xl font-black animate-ping">
                              {countdown}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Camera Flip Button */}
                      <button
                        type="button"
                        onClick={handleSwitchCamera}
                        className="absolute top-3 right-3 p-2.5 rounded-full bg-slate-900/70 hover:bg-slate-900 text-white backdrop-blur-md transition-all shadow-md"
                        title="Đổi camera trước/sau"
                      >
                        <SwitchCamera className="w-5 h-5" />
                      </button>

                      {/* Quality Status Pill */}
                      <div className="absolute bottom-3 inset-x-3 text-center pointer-events-none">
                        <span
                          className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold backdrop-blur-md shadow-lg ${
                            qualityGood
                              ? "bg-emerald-600/90 text-white border border-emerald-400/50"
                              : "bg-amber-500/90 text-slate-950 border border-amber-300/50"
                          }`}
                        >
                          {qualityGood ? (
                            <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-slate-950 shrink-0" />
                          )}
                          <span>{qualityText}</span>
                        </span>
                      </div>
                    </div>

                    {/* Controls */}
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
                      <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={autoCaptureEnabled}
                          onChange={(e) => setAutoCaptureEnabled(e.target.checked)}
                          className="w-4 h-4 rounded text-blue-600 focus:ring-0"
                        />
                        <span>Bật chế độ tự động chụp khi khớp khung</span>
                      </label>

                      {/* Big Capture Button */}
                      <button
                        type="button"
                        onClick={captureFromVideo}
                        className="w-16 h-16 rounded-full bg-white hover:bg-slate-100 text-slate-900 flex items-center justify-center shadow-lg border-4 border-blue-500 hover:scale-105 active:scale-95 transition-all"
                        title="Bấm để chụp ảnh ngay"
                      >
                        <Camera className="w-7 h-7 text-blue-600" />
                      </button>

                      <div className="text-xs text-slate-400 text-right hidden sm:block">
                        Khổ ảnh tự động cắt: <strong>3x4 (600x800)</strong>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Mode UPLOAD */}
            {mode === "upload" && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 text-center space-y-4 shadow-sm">
                <div className="w-16 h-16 rounded-3xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                  <UploadCloud className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Tải ảnh chân dung từ thiết bị</h3>
                <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                  Chọn ảnh chân dung chụp chính diện, phông nền sáng, nhìn thẳng. Hệ thống sẽ tự động cắt chuẩn tỷ lệ 3x4.
                </p>

                <div className="pt-2">
                  <label className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md cursor-pointer transition-all">
                    <UploadCloud className="w-5 h-5" />
                    <span>Chọn tập tin ảnh (JPG, PNG)</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= STEP 3: XEM TRƯỚC 2 ẢNH & XÁC NHẬN ================= */}
        {step === 3 && student && (
          <div className="max-w-4xl mx-auto bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-8">
            <div>
              <span className="text-xs font-bold text-blue-700 uppercase tracking-wider block">
                Kiểm Tra Chất Lượng
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                Xem Trước Ảnh Thẻ Sinh Viên
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Hệ thống đã tự động tạo <strong>Ảnh 3x4 chuẩn in</strong> và lưu trữ <strong>Ảnh gốc chụp đầy đủ</strong>.
              </p>
            </div>

            {/* 2 Photos Side-by-Side */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              {/* Ảnh 3x4 chuẩn in */}
              <div className="bg-slate-50 p-5 rounded-2xl border border-blue-200 text-center space-y-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-bold">
                    <Check className="w-3.5 h-3.5 text-blue-600" />
                    Ảnh 3x4 Chuẩn In Thẻ
                  </span>
                  <a
                    href={croppedImage}
                    download={`${student.studentCode}_3x4.jpg`}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:text-blue-900 hover:underline"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Tải về máy
                  </a>
                </div>

                <div className="relative mx-auto w-48 aspect-3/4 rounded-xl overflow-hidden shadow-md border-2 border-white bg-slate-200">
                  <img
                    src={croppedImage}
                    alt="Ảnh 3x4 chuẩn in"
                    className="w-full h-full object-cover"
                  />

                  {/* Overlay khi đang xử lý tách nền */}
                  {isProcessingBackground && (
                    <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-xs flex flex-col items-center justify-center p-3 text-center text-white">
                      <Loader2 className="w-7 h-7 text-blue-400 animate-spin mb-2" />
                      <span className="text-xs font-bold">Đang tách nền xanh...</span>
                      <span className="text-[10px] text-slate-300 mt-0.5">Giữ nguyên chi tiết chân dung</span>
                    </div>
                  )}
                </div>

                {/* Bộ chọn màu phông nền thẻ */}
                <div className="pt-2 border-t border-slate-200/80 space-y-2">
                  <span className="text-[11px] font-bold text-slate-700 flex items-center justify-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-blue-600" />
                    Tùy chọn phông nền thẻ 3x4:
                  </span>

                  <div className="grid grid-cols-2 gap-1.5 max-w-xs mx-auto">
                    {BLUE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={isProcessingBackground}
                        onClick={() => applyBackgroundPreset(originalCroppedImage || croppedImage, preset.id)}
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 border transition-all ${
                          selectedBgPreset === preset.id
                            ? "bg-blue-600 text-white border-blue-600 shadow-2xs"
                            : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                        } disabled:opacity-50`}
                      >
                        {preset.color ? (
                          <span
                            className="w-3 h-3 rounded-full shrink-0 border border-white/50"
                            style={{ backgroundColor: preset.color }}
                          />
                        ) : (
                          <Camera className="w-3 h-3 text-slate-500 shrink-0" />
                        )}
                        <span className="truncate">{preset.name}</span>
                      </button>
                    ))}
                  </div>

                  <p className="text-[10px] text-slate-500 italic leading-tight pt-1">
                    ✓ Hệ thống tự động thay phông xanh chuẩn thẻ sinh viên, giữ nguyên 100% người chụp (mặt, tóc, trang phục).
                  </p>
                </div>
              </div>

              {/* Ảnh gốc đầy đủ */}
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 text-center space-y-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-200 text-slate-700 text-xs font-bold">
                    Ảnh Chụp Gốc Đầy Đủ
                  </span>
                  <a
                    href={fullImage}
                    download={`${student.studentCode}_goc.jpg`}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 hover:text-slate-900 hover:underline"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Tải về máy
                  </a>
                </div>

                <div className="mx-auto w-full max-w-xs aspect-4/3 rounded-xl overflow-hidden shadow-sm border border-slate-300 bg-slate-200">
                  <img
                    src={fullImage}
                    alt="Ảnh gốc"
                    className="w-full h-full object-contain bg-slate-900"
                  />
                </div>

                <div className="pt-2 border-t border-slate-200/80 text-[11px] text-slate-500">
                  Ảnh độ phân giải cao được lưu trữ an toàn trong hồ sơ phục vụ đối chiếu khi cần thiết.
                </div>
              </div>
            </div>

            {/* Confirm Student Info & Contact Phone/Email */}
            <div className="p-4 bg-blue-50/70 rounded-2xl border border-blue-200 space-y-3">
              <span className="text-xs font-bold text-blue-900 block">
                Thông tin xác nhận in lên thẻ sinh viên:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500">Họ và tên:</span>{" "}
                  <strong className="text-slate-900">{student.fullName}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Mã số sinh viên:</span>{" "}
                  <strong className="text-blue-700 font-mono">{student.studentCode}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Lớp:</span>{" "}
                  <strong className="text-slate-900">{student.className || student.class?.name || "—"}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Khoa:</span>{" "}
                  <strong className="text-slate-900">{student.facultyName || student.class?.faculty?.name || "—"}</strong>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-blue-200/60">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Số điện thoại liên hệ:
                  </label>
                  <input
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="VD: 0909123456"
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Email nhận thông báo nhận thẻ:
                  </label>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="VD: sinhvien@gmail.com"
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs"
                  />
                </div>
              </div>
            </div>

            {submitError && (
              <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl flex items-center gap-2 border border-rose-200">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setStep(2);
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                Chụp / Tải ảnh khác
              </button>

              <button
                type="button"
                onClick={handleSubmitPhoto}
                disabled={isSubmitting}
                className="w-full sm:w-auto px-8 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-5 h-5" />
                )}
                Xác Nhận & Nộp Ảnh Làm Thẻ
              </button>
            </div>
          </div>
        )}

        {/* ================= STEP 4: HOÀN TẤT THÀNH CÔNG ================= */}
        {step === 4 && (
          <div className="max-w-2xl mx-auto bg-white rounded-3xl p-8 sm:p-10 border border-slate-200 shadow-sm text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">
                Gửi Hồ Sơ Thành Công
              </span>
              <h2 className="text-2xl font-black text-slate-900">
                Đã Tiếp Nhận Ảnh Làm Thẻ Sinh Viên
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                Nhà trường đã nhận được ảnh thẻ 3x4 và ảnh gốc của bạn. Bộ phận Đào tạo sẽ kiểm duyệt và chuyển sang bộ phận in thẻ theo quy định.
              </p>
            </div>

            {/* Preview Card */}
            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 flex items-center gap-4 text-left max-w-md mx-auto">
              <div className="w-20 aspect-3/4 rounded-lg overflow-hidden border border-slate-300 shadow-xs shrink-0">
                <img
                  src={croppedImage}
                  alt="Ảnh 3x4"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-1 text-xs">
                <div className="font-bold text-slate-900 text-sm">{student?.fullName}</div>
                <div>MSSV: <strong className="text-blue-700 font-mono">{student?.studentCode}</strong></div>
                <div className="text-slate-600">Lớp: {student?.className || student?.class?.name || "—"}</div>
                <div className="text-emerald-700 font-semibold pt-1">Trạng thái: Chờ in thẻ</div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center items-center pt-2">
              <a
                href={croppedImage}
                download={`${student?.studentCode}_3x4.jpg`}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-2 transition-colors border border-slate-200"
              >
                <Download className="w-4 h-4" />
                Tải ảnh 3x4 về máy
              </a>

              <button
                onClick={() => {
                  setStudent(null);
                  setSearchCode("");
                  setFullImage("");
                  setCroppedImage("");
                  setStep(1);
                }}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs"
              >
                Chụp cho sinh viên khác
              </button>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

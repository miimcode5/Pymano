import React, { useState, useRef, useEffect } from 'react';
import { Camera, Video, Square, Play, RotateCcw, AlertCircle, ShieldAlert, CheckCircle2, Clock } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { toPersianDigits } from '@/utils/formatters';

interface VideoVerificationProps {
  challengePhrase: string;
  securityCode: string;
  onVideoRecorded: (videoBlob: Blob | null, dataUrl: string | null) => void;
  recordedVideoUrl: string | null;
}

export const VideoVerification: React.FC<VideoVerificationProps> = ({
  challengePhrase,
  securityCode,
  onVideoRecorded,
  recordedVideoUrl,
}) => {
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const videoPreviewRef = useRef<HTMLVideoElement>(null);
  const playbackRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  // Request Camera Stream
  const startCamera = async () => {
    setErrorMessage(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: true,
      });
      mediaStreamRef.current = stream;
      if (videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream;
      }
      setHasCameraPermission(true);
    } catch (err: any) {
      console.warn('Camera access error', err);
      setHasCameraPermission(false);
      setErrorMessage(
        'دسترسی به دوربین یا میکروفون در این مرورگر فعال نیست. در صورت عدم وجود دوربین فیزیکی، می‌توانید از ضبط شبیه‌سازی‌شده تستی استفاده فرمایید.'
      );
    }
  };

  useEffect(() => {
    if (!recordedVideoUrl) {
      startCamera();
    }
    return () => {
      // Clean up stream
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [recordedVideoUrl]);

  // Start Recording
  const handleStartRecording = () => {
    setErrorMessage(null);
    chunksRef.current = [];

    if (mediaStreamRef.current) {
      try {
        const recorder = new MediaRecorder(mediaStreamRef.current);
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunksRef.current.push(e.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: 'video/webm' });
          const url = URL.createObjectURL(blob);
          onVideoRecorded(blob, url);
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
        setIsRecording(true);
        setCountdown(6); // 6 seconds recording

        timerRef.current = window.setInterval(() => {
          setCountdown((prev) => {
            if (prev <= 1) {
              handleStopRecording();
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      } catch (e) {
        handleSimulatedRecording();
      }
    } else {
      handleSimulatedRecording();
    }
  };

  const handleStopRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  // Simulated recording fallback for environments without hardware camera
  const handleSimulatedRecording = () => {
    setIsRecording(true);
    setCountdown(4);
    timerRef.current = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setIsRecording(false);
          // Create dummy webm blob
          const blob = new Blob(['simulated-peymano-video-data'], { type: 'video/webm' });
          onVideoRecorded(blob, 'simulated-video');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleRetake = () => {
    onVideoRecorded(null, null);
    startCamera();
  };

  return (
    <div className="space-y-6 text-right">
      <div className="bg-[#171513] border border-white/10 rounded-2xl p-5 space-y-2">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-[#FF784D]/10 text-[#FF784D]">
            <Camera className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-heading font-bold text-base text-[#F7F4F1]">
              مرحله دوم: ضبط ویدیوی سلفی با عبارت امنیتی اختصاصی
            </h3>
            <p className="text-xs text-[#AAA19A]">
              جهت جلوگیری از جعل هویت، رو به دوربین نگاه کرده و عبارت امنیتی زیر را شمرده قرائت نمایید.
            </p>
          </div>
        </div>
      </div>

      {/* Security Phrase Challenge Box */}
      <div className="bg-[#201C19] border-2 border-[#FF784D]/40 rounded-2xl p-5 text-center space-y-2 relative shadow-glow">
        <span className="text-[11px] font-bold text-[#FF784D] uppercase tracking-wider block">
          عبارت امنیتی که باید در ویدیو با صدای واضح قرائت شود:
        </span>
        <blockquote className="text-sm sm:text-base font-heading font-bold text-[#F7F4F1] leading-relaxed px-4 py-2 bg-[#100F0E]/80 rounded-xl border border-white/10">
          «{challengePhrase}»
        </blockquote>
        <div className="flex items-center justify-center gap-2 text-xs text-[#AAA19A] pt-1">
          <Clock className="w-3.5 h-3.5 text-[#F2B84B]" />
          <span>کد احراز یکتای شما: <strong className="font-mono text-[#F7F4F1]">{toPersianDigits(securityCode)}</strong></span>
        </div>
      </div>

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-[#F2B84B]/10 border border-[#F2B84B]/25 text-[#F2B84B] text-xs flex items-center gap-2 leading-relaxed">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Video Recorder / Preview Box */}
      <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#100F0E] aspect-[4/3] sm:aspect-[16/10] max-w-lg mx-auto flex items-center justify-center">
        {recordedVideoUrl ? (
          // Replay view
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#201C19]">
            <div className="w-16 h-16 rounded-full bg-[#35B982]/15 text-[#35B982] flex items-center justify-center mb-3">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="font-heading font-bold text-sm text-[#F7F4F1]">
              ویدیوی سلفی با موفقیت ضبط شد
            </h4>
            <p className="text-xs text-[#AAA19A] mt-1 mb-4">
              ویدیوی شما آماده بررسی توسط کارشناسان پیمانو می‌باشد.
            </p>
            <Button
              size="sm"
              variant="secondary"
              onClick={handleRetake}
              icon={<RotateCcw className="w-3.5 h-3.5" />}
            >
              ضبط مجدد ویدیو
            </Button>
          </div>
        ) : (
          // Live Camera Stream or Fallback
          <>
            <video
              ref={videoPreviewRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover transform -scale-x-100"
            />

            {/* Recording Overlay */}
            {isRecording && (
              <div className="absolute inset-0 bg-black/30 flex flex-col items-center justify-between p-4 pointer-events-none">
                <div className="px-3 py-1 rounded-full bg-[#E45E58] text-white text-xs font-bold flex items-center gap-2 animate-pulse shadow-lg">
                  <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping" />
                  درحال ضبط ویدیوی سلفی... ({toPersianDigits(countdown)} ثانیه)
                </div>

                <div className="p-2 px-4 rounded-xl bg-black/70 text-white text-xs text-center max-w-xs backdrop-blur-md">
                  لطفاً عبارت امنیتی را شمرده بخوانید
                </div>
              </div>
            )}

            {!isRecording && (
              <div className="absolute bottom-4 inset-x-0 flex justify-center">
                <Button
                  size="md"
                  variant="primary"
                  onClick={handleStartRecording}
                  icon={<Video className="w-4 h-4" />}
                  className="shadow-glowLg"
                >
                  شروع ضبط ویدیو (۶ ثانیه)
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Human Review Disclaimer */}
      <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 text-xs text-[#AAA19A] leading-relaxed flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-[#F2B84B] shrink-0 mt-0.5" />
        <div>
          <strong className="text-[#F7F4F1] block mb-0.5">بررسی انسانی و تصمیم‌گیری کارشناسان:</strong>
          پیمانو فرآیند احراز هویت را توسط کارشناسان رسمی انجام می‌دهد و بر خلاف روش‌های غیرمطمئن بیومتریک ماشینی، حریم خصوصی و امنیت اشخاص با دقت کامل بررسی می‌گردد.
        </div>
      </div>
    </div>
  );
};

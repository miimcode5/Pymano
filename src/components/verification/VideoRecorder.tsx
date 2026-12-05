import { AlertTriangle, Circle, RefreshCw, Square, Upload, Video } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/primitives';
import { Callout } from '@/components/ui/feedback';
import { faNum } from '@/lib/utils';

export interface RecordedVideo {
  blob: Blob;
  url: string;
  duration: number;
  mime: string;
}

export function VideoRecorder({
  phrase,
  onRecorded,
  value,
  onClear,
  maxSeconds = 45,
  disabled,
}: {
  phrase: string | null;
  onRecorded: (video: RecordedVideo) => void;
  value: RecordedVideo | null;
  onClear: () => void;
  maxSeconds?: number;
  disabled?: boolean;
}) {
  const liveRef = useRef<HTMLVideoElement>(null);
  const previewRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAt = useRef(0);

  const [cameraReady, setCameraReady] = useState(false);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [requesting, setRequesting] = useState(false);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraReady(false);
  }, []);

  useEffect(() => stopStream, [stopStream]);

  const requestCamera = async () => {
    setError(null);
    setRequesting(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('مرورگر شما از دسترسی به دوربین پشتیبانی نمی‌کند.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: true,
      });
      streamRef.current = stream;
      if (liveRef.current) {
        liveRef.current.srcObject = stream;
        await liveRef.current.play().catch(() => {});
      }
      setCameraReady(true);
    } catch (err) {
      const name = (err as DOMException)?.name;
      setError(
        name === 'NotAllowedError'
          ? 'دسترسی به دوربین و میکروفن رد شد. از تنظیمات مرورگر اجازه دهید و دوباره تلاش کنید.'
          : name === 'NotFoundError'
            ? 'دوربینی پیدا نشد. اتصال دوربین را بررسی کنید.'
            : err instanceof Error
              ? err.message
              : 'دسترسی به دوربین ممکن نشد.',
      );
    } finally {
      setRequesting(false);
    }
  };

  const start = () => {
    if (!streamRef.current) return;
    chunksRef.current = [];
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : MediaRecorder.isTypeSupported('video/webm')
        ? 'video/webm'
        : 'video/mp4';
    const recorder = new MediaRecorder(streamRef.current, { mimeType: mime, videoBitsPerSecond: 900_000 });
    recorder.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: mime });
      const duration = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
      onRecorded({ blob, url: URL.createObjectURL(blob), duration, mime });
      setRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    };
    recorder.start(1000);
    recorderRef.current = recorder;
    startedAt.current = Date.now();
    setSeconds(0);
    setRecording(true);
    timerRef.current = setInterval(() => {
      setSeconds((s) => {
        if (s + 1 >= maxSeconds) {
          recorder.stop();
          return s;
        }
        return s + 1;
      });
    }, 1000);
  };

  const stop = () => recorderRef.current?.stop();

  const reset = () => {
    onClear();
    setSeconds(0);
  };

  if (value) {
    return (
      <div className="space-y-3">
        <video ref={previewRef} src={value.url} controls className="aspect-video w-full rounded-2xl border border-white/10 bg-black object-cover" />
        <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2">
          <span className="text-2xs text-ink-secondary">ضبط شد — {faNum(value.duration)} ثانیه</span>
          <Button size="sm" variant="ghost" leftIcon={<RefreshCw className="size-3.5" />} onClick={reset}>
            ضبط مجدد
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className={`relative overflow-hidden rounded-2xl border ${recording ? 'border-danger/50' : 'border-white/10'} bg-black`}>
        <video ref={liveRef} muted playsInline className="aspect-video w-full object-cover" />
        {!cameraReady && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-b from-[#1a1714] to-black px-6 text-center">
            <Video className="size-7 text-ink-muted" />
            <p className="text-[12px] text-ink-secondary">برای ضبط ویدیوی احراز هویت، دوربین را فعال کنید.</p>
            <Button size="sm" onClick={requestCamera} loading={requesting}>
              فعال‌سازی دوربین
            </Button>
          </div>
        )}
        {recording && (
          <div className="absolute right-3 top-3 flex items-center gap-2 rounded-full bg-black/60 px-2.5 py-1 backdrop-blur">
            <Circle className="size-2.5 animate-pulse-ring rounded-full fill-danger text-danger" />
            <span className="text-[10px] text-white num">{faNum(String(Math.floor(seconds / 60)).padStart(2, '0'))}:{faNum(String(seconds % 60).padStart(2, '0'))}</span>
          </div>
        )}
      </div>

      {phrase && cameraReady && (
        <div className="rounded-2xl border border-accent/25 bg-accent/[0.06] p-3.5">
          <p className="mb-1 text-[10px] text-accent-soft">این عبارت را کامل و واضح بخوانید:</p>
          <p className="font-display text-base font-bold leading-relaxed text-ink">{phrase}</p>
          <p className="mt-1.5 text-[10px] leading-5 text-ink-muted">
            عبارت یک‌بارمصرف است و پس از ارسال منقضی می‌شود. این فرآیند جایگزین تشخیص بیومتریک خودکار نیست؛
            تأیید نهایی توسط کارشناس انجام می‌شود.
          </p>
        </div>
      )}

      {error && (
        <Callout tone="danger" icon={<AlertTriangle className="size-4" />}>
          {error}
        </Callout>
      )}

      <div className="flex items-center gap-2">
        {cameraReady && !recording && (
          <Button onClick={start} leftIcon={<Circle className="size-3.5 fill-current" />} disabled={disabled || !phrase}>
            شروع ضبط
          </Button>
        )}
        {recording && (
          <Button variant="destructive" onClick={stop} leftIcon={<Square className="size-3.5 fill-current" />}>
            پایان ضبط
          </Button>
        )}
        {!cameraReady && !error && <span className="text-2xs text-ink-muted">دوربین غیرفعال است.</span>}
        <span className="mr-auto inline-flex items-center gap-1 text-[10px] text-ink-muted">
          <Upload className="size-3" /> حداکثر {faNum(maxSeconds)} ثانیه
        </span>
      </div>
    </div>
  );
}

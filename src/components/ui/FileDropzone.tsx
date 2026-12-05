import { FileImage, Loader2, RefreshCw, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { cn, formatBytes } from '@/lib/utils';

export interface PickedFile {
  file: File;
  preview?: string;
}

export function FileDropzone({
  label,
  hint,
  accept = 'image/jpeg,image/png,image/webp',
  maxBytes = 8 * 1024 * 1024,
  value,
  onChange,
  disabled,
  required,
}: {
  label: string;
  hint?: string;
  accept?: string;
  maxBytes?: number;
  value: PickedFile | null;
  onChange: (file: PickedFile | null) => void;
  disabled?: boolean;
  required?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setError(null);
    if (!accept.split(',').some((t) => file.type === t.trim())) {
      setError('فرمت فایل پشتیبانی نمی‌شود. JPG، PNG یا WEBP انتخاب کنید.');
      return;
    }
    if (file.size > maxBytes) {
      setError(`حجم فایل باید کمتر از ${formatBytes(maxBytes)} باشد.`);
      return;
    }
    setLoading(true);
    const preview = file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined;
    onChange({ file, preview });
    setLoading(false);
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-[13px] font-medium text-ink-secondary">
          {label} {required && <span className="text-accent">*</span>}
        </p>
        {value && !disabled && (
          <button onClick={() => onChange(null)} className="inline-flex items-center gap-1 text-2xs text-ink-muted transition hover:text-danger">
            <X className="size-3" /> حذف
          </button>
        )}
      </div>

      {value ? (
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black/30">
          {value.preview ? (
            <img src={value.preview} alt={label} className="max-h-56 w-full object-contain" />
          ) : (
            <div className="flex h-32 items-center justify-center text-ink-muted">
              <FileImage className="size-8" />
            </div>
          )}
          <div className="flex items-center justify-between gap-2 border-t border-white/[0.07] bg-black/40 px-3 py-2">
            <p className="truncate text-2xs text-ink-secondary" dir="ltr">
              {value.file.name}
            </p>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-ink-muted num">{formatBytes(value.file.size)}</span>
              {!disabled && (
                <button
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-[10px] text-ink-secondary transition hover:text-ink"
                >
                  <RefreshCw className="size-3" /> تعویض
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={cn(
            'flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-4 py-8 text-center transition',
            dragging ? 'border-accent/60 bg-accent/[0.07]' : 'border-white/12 bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.04]',
            disabled && 'pointer-events-none opacity-60',
          )}
        >
          {loading ? <Loader2 className="size-5 animate-spin text-accent" /> : <FileImage className="size-5 text-ink-muted" />}
          <span className="text-[12px] text-ink-secondary">انتخاب یا کشیدن تصویر مدرک</span>
          {hint && <span className="text-[10px] text-ink-muted">{hint}</span>}
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      {error && <p className="mt-1.5 text-2xs text-danger">{error}</p>}
    </div>
  );
}

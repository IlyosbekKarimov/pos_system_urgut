'use client';

import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { menuApi } from '@/lib/api/endpoints';
import { imageSrc } from '@/lib/image';
import { toast } from '@/store/toast.store';

/**
 * Dual-mode dish image input: upload a file to the backend, or paste a URL.
 * Emits the stored value (a `/uploads/...` path or an external URL).
 */
export function ImagePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (url: string) => void;
}) {
  const [mode, setMode] = useState<'upload' | 'url'>('upload');
  const fileRef = useRef<HTMLInputElement>(null);

  const upload = useMutation({
    mutationFn: (file: File) => menuApi.upload(file),
    onSuccess: (res) => {
      onChange(res.url);
      toast.success('Rasm yuklandi');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div>
      <div className="mb-2 flex gap-2">
        {(['upload', 'url'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-lg px-3 py-1 text-xs font-medium ${
              mode === m ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {m === 'upload' ? '📁 Fayl yuklash' : '🔗 URL'}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-slate-100 text-slate-300">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageSrc(value)} alt="" className="h-full w-full object-cover" />
          ) : (
            '🍽️'
          )}
        </div>

        <div className="flex-1">
          {mode === 'upload' ? (
            <>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) upload.mutate(f);
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={upload.isPending}
                className="btn-ghost w-full"
              >
                {upload.isPending ? 'Yuklanmoqda…' : 'Rasm tanlash (jpg/png/webp)'}
              </button>
            </>
          ) : (
            <input
              className="input"
              placeholder="https://…"
              value={value.startsWith('/uploads') ? '' : value}
              onChange={(e) => onChange(e.target.value)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";

import { L } from "../../lib/driver-labels";

/** Opens the back camera on phones (file picker on computers) and previews the photo. */
export function PhotoPicker({
  photo,
  onChange,
  label = L.takePhoto,
  alt = "Odometer photo",
}: {
  photo: File | null;
  onChange: (f: File | null) => void;
  label?: string;
  alt?: string;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!photo) return setPreview(null);
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  return (
    <div className="space-y-2">
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
      />
      {preview && (
        <img
          src={preview}
          alt={alt}
          className="max-h-64 w-full rounded-lg bg-muted object-contain"
        />
      )}
      <button
        type="button"
        onClick={() => fileInput.current?.click()}
        className="inline-flex h-12 w-full items-center justify-center rounded-lg border border-input bg-background px-4 text-base font-medium text-foreground"
      >
        📷 {photo ? L.retakePhoto : label}
      </button>
    </div>
  );
}

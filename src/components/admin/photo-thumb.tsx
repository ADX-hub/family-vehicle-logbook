import { useState } from "react";

import { photoUrl } from "../../lib/photo";

/** Private photo: loads a short-lived link only when tapped. */
export function PhotoThumb({ path, label }: { path: string | null; label: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  if (!path) return null;
  if (url) {
    return (
      <a href={url} target="_blank" rel="noreferrer" className="block">
        <img src={url} alt={label} className="h-28 w-full rounded-lg bg-muted object-cover" />
        <span className="text-xs text-muted-foreground">{label}</span>
      </a>
    );
  }
  return (
    <button
      type="button"
      onClick={async () => {
        setState("loading");
        const signed = await photoUrl(path);
        if (signed) setUrl(signed);
        else setState("error");
      }}
      className="flex h-28 w-full flex-col items-center justify-center rounded-lg border border-dashed border-input text-xs text-muted-foreground"
    >
      📷 {state === "loading" ? "Loading…" : state === "error" ? "Could not load" : `Show ${label}`}
    </button>
  );
}

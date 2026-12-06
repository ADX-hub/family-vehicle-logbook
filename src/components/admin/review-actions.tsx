import { useState } from "react";

import { useReview } from "./use-admin-data";

type Props = { table: "daily_logs" | "fuel_records"; id: string; canReview: boolean };

export function ReviewActions({ table, id, canReview }: Props) {
  const review = useReview();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");

  if (!canReview) return null;

  if (asking) {
    return (
      <div className="space-y-2">
        <textarea
          rows={2}
          maxLength={300}
          placeholder="What is wrong? The driver will see this."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
        />
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setAsking(false)}
            className="h-11 rounded-lg border border-input text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={reason.trim().length < 3 || review.isPending}
            onClick={() =>
              review.mutate({ table, id, status: "needs_correction", reason: reason.trim() })
            }
            className="h-11 rounded-lg bg-destructive text-sm font-semibold text-white disabled:opacity-50"
          >
            Send back
          </button>
        </div>
        {review.error && <p className="text-sm text-destructive">{review.error.message}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setAsking(true)}
          disabled={review.isPending}
          className="h-11 rounded-lg border border-input text-sm font-medium"
        >
          Needs correction
        </button>
        <button
          type="button"
          onClick={() => review.mutate({ table, id, status: "verified" })}
          disabled={review.isPending}
          className="h-11 rounded-lg bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-50"
        >
          {review.isPending ? "…" : "✓ Verify"}
        </button>
      </div>
      {review.error && <p className="text-sm text-destructive">{review.error.message}</p>}
    </div>
  );
}

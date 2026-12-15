"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { useToast } from "./providers";

export function CopyButton({ value, label = "Copy", compact = false }: { value: string; label?: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast("Copy failed. Select the text and copy it manually.", "error");
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={compact ? "btn btn-ghost btn-sm" : "btn btn-secondary btn-sm"}
      aria-label={copied ? "Copied" : label}
    >
      {copied ? <Check className="size-3.5 text-success" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
      {!compact && <span>{copied ? "Copied" : label}</span>}
    </button>
  );
}

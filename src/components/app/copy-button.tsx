"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

/** Copies text. If the browser blocks copying, it shows the text ready to copy by hand. */
export function CopyButton({ text, label, onCopied, variant = "default", className }: { text: string; label: string; onCopied?: () => void; variant?: "default" | "outline"; className?: string }) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <>
      <Button
        size="lg"
        variant={variant}
        className={className}
        onClick={async () => {
          onCopied?.();
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setCopied(false), 2500);
          } catch {
            setManual(true);
          }
        }}
      >
        {copied ? "Copied" : label}
      </Button>
      <span role="status" className="sr-only">
        {copied ? "Copied to the clipboard" : ""}
      </span>
      <Dialog open={manual} onOpenChange={setManual}>
        <DialogContent className="sm:max-w-xl">
          <DialogTitle>Copy this text</DialogTitle>
          <DialogDescription>Your browser blocked automatic copying. Select the text below and copy it.</DialogDescription>
          <Textarea readOnly value={text} aria-label="Text to copy" className="max-h-[50vh] min-h-56" onFocus={(e) => e.currentTarget.select()} />
        </DialogContent>
      </Dialog>
    </>
  );
}

"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto grid max-w-xl gap-4 px-5 py-20">
      <h1 className="font-heading text-5xl font-extrabold">Something broke on this page</h1>
      <p>Your draft is still saved in this browser. Try again first. If that does not help, clear the draft and start fresh.</p>
      <div className="flex flex-wrap gap-3">
        <Button size="lg" onClick={() => retry()}>Try again</Button>
        <Button
          size="lg"
          variant="outline"
          onClick={() => {
            try {
              localStorage.removeItem("briefready.draft.v1");
            } catch {}
            location.reload();
          }}
        >
          Clear draft and start fresh
        </Button>
      </div>
    </main>
  );
}

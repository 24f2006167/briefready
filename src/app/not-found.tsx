import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto grid max-w-xl gap-4 px-5 py-20">
      <h1 className="font-heading text-5xl font-extrabold">This page does not exist</h1>
      <p>
        BriefReady has one page. <Link className="font-semibold text-primary underline" href="/">Go to it</Link>.
      </p>
    </main>
  );
}

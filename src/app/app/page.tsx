import type { Metadata } from "next";
import { App } from "@/components/app/app";

export const metadata: Metadata = { title: "Check a message" };

export default function AppPage() {
  return <App />;
}

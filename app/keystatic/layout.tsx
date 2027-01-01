import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KEYSTATIC_ENABLED } from "@/lib/keystatic";
import KeystaticApp from "./keystatic";

export const metadata: Metadata = {
  title: "Keystatic",
  robots: { index: false, follow: false },
};

export default function KeystaticLayout() {
  if (!KEYSTATIC_ENABLED) notFound();
  // .cms hides the site header and footer (globals.css).
  return (
    <div className="cms">
      <KeystaticApp />
    </div>
  );
}

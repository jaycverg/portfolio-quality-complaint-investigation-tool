import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "QualityWatch — Complaint Investigation & CAPA",
  description:
    "A CAPA-style quality tool that takes a customer complaint from intake through triage, root-cause investigation, corrective & preventive actions, customer response, and closure — with SLA timers and a full audit trail.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}

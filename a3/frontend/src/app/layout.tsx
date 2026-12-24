import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "../components/layout/Toast";

export const metadata: Metadata = {
  title: "A3 — Advanced Analytics & Intelligence Platform",
  description:
    "Modular Enterprise Data Analytics, Forecasting, Anomaly Detection & AI Copilot Suite",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}


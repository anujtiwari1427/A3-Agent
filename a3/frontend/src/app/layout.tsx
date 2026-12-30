import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "../components/layout/Toast";

export const metadata: Metadata = {
  title: "A3 Agent — Spreadsheet analysis and reports",
  description:
    "Explore CSV and JSON data, check quality, compare trends and create reports in your browser.",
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


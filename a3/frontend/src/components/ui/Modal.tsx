"use client";

import React, { useEffect } from "react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl";
}

export function Modal({
  isOpen,
  onClose,
  title,
  children,
  maxWidth = "lg",
}: ModalProps) {
  const dialog = React.useRef<HTMLDialogElement>(null);
  const label = React.useId();
  useEffect(() => {
    const element = dialog.current;
    if (!isOpen || !element) return;
    element.showModal();
    return () => element.close();
  }, [isOpen]);

  if (!isOpen) return null;

  let widthClass = "max-w-lg";
  if (maxWidth === "sm") widthClass = "max-w-sm";
  else if (maxWidth === "md") widthClass = "max-w-md";
  else if (maxWidth === "xl") widthClass = "max-w-xl";
  else if (maxWidth === "2xl") widthClass = "max-w-3xl";

  return (
    <dialog ref={dialog} aria-labelledby={label}
      onCancel={e => {e.preventDefault(); onClose()}}
      onClick={e => {if(e.currentTarget === e.target) onClose()}}
      className={`m-auto w-[calc(100%-2rem)] ${widthClass} rounded-2xl bg-transparent text-white`}>
      {/* Modal Dialog */}
      <div
        className={`relative z-10 w-full ${widthClass} rounded-2xl glass-card bg-[rgba(12,16,28,0.95)] border border-white/10 p-6 shadow-2xl animate-fade-in-up`}
      >
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/10">
          <h3 id={label} className="text-base font-semibold text-white tracking-wide">{title}</h3>
          <button
            aria-label="Close" onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-white/5 cursor-pointer"
          >
            ✕
          </button>
        </div>
        <div>{children}</div>
      </div>
    </dialog>
  );
}


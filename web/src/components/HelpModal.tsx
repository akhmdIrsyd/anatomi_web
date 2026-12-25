import React from 'react';
import { Keyboard, MousePointerClick, Rotate3D, X } from 'lucide-react';

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-botanical-950/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-ivory-300 bg-ivory-50 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-600">
              PANDUAN NAVIGASI
            </p>
            <h2 className="font-serif text-2xl font-semibold text-botanical-900">
              Cara Menggunakan Anatomica 3D
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-ivory-200 hover:text-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 text-sm text-slate-700">
          <div className="flex gap-3 rounded-xl border border-ivory-300 bg-white p-3.5">
            <Rotate3D className="mt-0.5 h-5 w-5 shrink-0 text-botanical-700" />
            <div>
              <p className="font-semibold text-slate-900">Kontrol 3D (Desktop & Mobile)</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                Seret dengan 1 jari / klik-kiri untuk memutar model 360°. Cubit (pinch) atau gulir mouse untuk zoom. Klik kanan atau seret 2 jari untuk menggeser posisi kamera.
              </p>
            </div>
          </div>

          <div className="flex gap-3 rounded-xl border border-ivory-300 bg-white p-3.5">
            <MousePointerClick className="mt-0.5 h-5 w-5 shrink-0 text-botanical-700" />
            <div>
              <p className="font-semibold text-slate-900">Klik Tulang atau Regio</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                Ketuk langsung tulang pada kerangka 3D untuk mengenal fungsinya, cara kerjanya, bagian pentingnya, serta tips kesehatan sehari-hari.
              </p>
            </div>
          </div>

          <div className="flex gap-3 rounded-xl border border-ivory-300 bg-white p-3.5">
            <Keyboard className="mt-0.5 h-5 w-5 shrink-0 text-botanical-700" />
            <div className="w-full">
              <p className="font-semibold text-slate-900">Pintasan Keyboard</p>
              <div className="mt-2 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Fokus pencarian struktur</span>
                  <kbd className="rounded border border-ivory-300 bg-ivory-100 px-2 py-0.5 font-mono text-[11px]">/</kbd>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Putar / henti rotasi 360°</span>
                  <kbd className="rounded border border-ivory-300 bg-ivory-100 px-2 py-0.5 font-mono text-[11px]">Space</kbd>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Kembali / tutup detail</span>
                  <kbd className="rounded border border-ivory-300 bg-ivory-100 px-2 py-0.5 font-mono text-[11px]">Esc</kbd>
                </div>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-botanical-900 py-2.5 text-sm font-medium text-white transition hover:bg-botanical-800"
        >
          Mengerti
        </button>
      </div>
    </div>
  );
};

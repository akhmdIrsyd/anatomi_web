import React, { useEffect, useState } from 'react';
import { Award, Bookmark, BookOpen, CheckCircle2, ChevronRight, FileText } from 'lucide-react';
import { apiRequest } from '../lib/api';

interface ProgressSummaryResponse {
  overview: {
    totalStructures: number;
    viewedStructures: number;
    masteredStructures: number;
    masteryPercent: number;
    completedQuizzes: number;
    averageQuizScore: number;
    bookmarkCount: number;
  };
  regionBreakdown: {
    id: string;
    slug: string;
    nameId: string;
    nameLatin: string;
    totalStructures: number;
    viewedCount: number;
    masteredCount: number;
    masteryPercent: number;
  }[];
  bookmarks: {
    id: string;
    structure: {
      id: string;
      slug: string;
      nameId: string;
      nameLatin: string;
      region: { nameId: string };
    };
  }[];
  notes: {
    id: string;
    personalNotes: string;
    updatedAt: string;
    structure: {
      id: string;
      slug: string;
      nameId: string;
      nameLatin: string;
    };
  }[];
  recentAttempts: {
    id: string;
    score: number;
    totalQuestions: number;
    percentage: number;
    completedAt: string;
    quiz: {
      id: string;
      title: string;
      region: { nameId: string } | null;
    };
  }[];
}

interface ProgressViewProps {
  onOpenStructureInAtlas: (slug: string) => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({ onOpenStructureInAtlas }) => {
  const [data, setData] = useState<ProgressSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<ProgressSummaryResponse>('/progress/summary')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="mx-auto w-full max-w-5xl flex-1 px-5 py-8 sm:px-8">
        <div className="grid gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-ivory-300 bg-white" />
          ))}
        </div>
      </div>
    );
  }

  const { overview, regionBreakdown, bookmarks, notes, recentAttempts } = data;

  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-5 py-7 pb-24 sm:px-8">
      <div className="mb-1.5 flex items-center gap-2">
        <span className="h-[1.5px] w-5 bg-gold-500" />
        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-600">
          RINGKASAN BELAJAR ANDA
        </span>
      </div>
      <h1 className="font-serif text-3xl font-semibold text-botanical-900 sm:text-4xl">
        Progres Belajar
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Lihat berapa banyak bagian tubuh yang sudah Anda pelajari, skor kuis 3D, tanda simpan, dan catatan pribadi Anda.
      </p>

      {/* Top KPI Cards */}
      <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <div className="rounded-2xl border border-ivory-300 bg-white p-4">
          <div className="flex items-center justify-between text-botanical-700">
            <span className="text-xs font-medium text-slate-500">Penguasaan</span>
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-botanical-900">
            {overview.masteryPercent}%
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {overview.masteredStructures} / {overview.totalStructures} struktur
          </p>
        </div>

        <div className="rounded-2xl border border-ivory-300 bg-white p-4">
          <div className="flex items-center justify-between text-botanical-700">
            <span className="text-xs font-medium text-slate-500">Rata-rata Kuis</span>
            <Award className="h-4 w-4" />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-botanical-900">
            {overview.averageQuizScore}%
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {overview.completedQuizzes} kali percobaan
          </p>
        </div>

        <div className="rounded-2xl border border-ivory-300 bg-white p-4">
          <div className="flex items-center justify-between text-botanical-700">
            <span className="text-xs font-medium text-slate-500">Sudah Dipelajari</span>
            <BookOpen className="h-4 w-4" />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-botanical-900">
            {overview.viewedStructures}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Struktur dibuka</p>
        </div>

        <div className="rounded-2xl border border-ivory-300 bg-white p-4">
          <div className="flex items-center justify-between text-gold-600">
            <span className="text-xs font-medium text-slate-500">Bookmark</span>
            <Bookmark className="h-4 w-4" />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums text-botanical-900">
            {overview.bookmarkCount}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Struktur ditandai</p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="mt-7 grid gap-6 lg:grid-cols-12">
        {/* Region Mastery Breakdown */}
        <div className="rounded-2xl border border-ivory-300 bg-white p-5 lg:col-span-7">
          <h2 className="font-serif text-xl font-semibold text-botanical-900">
            Kemajuan per Bagian Tubuh
          </h2>
          <div className="mt-4 space-y-4">
            {regionBreakdown.map((r) => (
              <div key={r.id}>
                <div className="flex items-baseline justify-between text-sm">
                  <div>
                    <span className="font-semibold text-botanical-900">{r.nameId}</span>{' '}
                    <span className="text-xs italic text-slate-400">{r.nameLatin}</span>
                  </div>
                  <span className="text-xs font-semibold tabular-nums text-botanical-800">
                    {r.masteredCount}/{r.totalStructures} ({r.masteryPercent}%)
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-ivory-200">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-botanical-800 to-cyanGlow-500 transition-all"
                    style={{ width: `${r.masteryPercent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bookmarks */}
        <div className="rounded-2xl border border-ivory-300 bg-white p-5 lg:col-span-5">
          <h2 className="font-serif text-xl font-semibold text-botanical-900">
            Struktur Tersimpan (Bookmark)
          </h2>
          {bookmarks.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              Belum ada struktur yang di-bookmark. Tandai tulang penting di Atlas 3D untuk review cepat.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-ivory-200">
              {bookmarks.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onOpenStructureInAtlas(b.structure.slug)}
                  className="flex w-full items-center justify-between py-3 text-left transition hover:text-botanical-700"
                >
                  <div>
                    <p className="text-sm font-semibold text-botanical-900">
                      {b.structure.nameId}
                    </p>
                    <p className="text-xs italic text-slate-500">
                      {b.structure.nameLatin} · {b.structure.region.nameId}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Grid: Quiz History & Personal Notes */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-ivory-300 bg-white p-5 lg:col-span-7">
          <h2 className="font-serif text-xl font-semibold text-botanical-900">
            Riwayat Kuis 3D
          </h2>
          {recentAttempts.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              Belum ada riwayat praktikum. Mulai kerjakan praktikum untuk melihat evaluasi nilai.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-ivory-200">
              {recentAttempts.map((a) => (
                <div key={a.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-semibold text-botanical-900">{a.quiz.title}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(a.completedAt).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}{' '}
                      · {a.score}/{a.totalQuestions} benar
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold tabular-nums ${
                      a.percentage >= 75
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {a.percentage}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-ivory-300 bg-white p-5 lg:col-span-5">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-botanical-700" />
            <h2 className="font-serif text-xl font-semibold text-botanical-900">Catatan Studio</h2>
          </div>
          {notes.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              Belum ada catatan pribadi. Tulis catatan anatomi Anda di tab Studio 3D.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {notes.map((n) => (
                <div key={n.id} className="rounded-xl border border-ivory-200 bg-ivory-50 p-3">
                  <button
                    type="button"
                    onClick={() => onOpenStructureInAtlas(n.structure.slug)}
                    className="text-xs font-semibold text-botanical-800 hover:underline"
                  >
                    {n.structure.nameId} ({n.structure.nameLatin})
                  </button>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">{n.personalNotes}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

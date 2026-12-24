import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  FolderOpen,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { DashboardSummary, StudentProfile } from '../types/classwork';
import emptyArchiveBooks from '../assets/images/empty_archive_books_1796037651926.jpg';
import userSchoolHero from '../assets/images/user_school_hero.png';
import userDashboardUpload from '../assets/images/user_dashboard_upload.webp';
import { api, resolveApiUrl } from '../services/api';
import { formatAcademicDate, formatIstTimestamp } from '../utils/academicDate';
import { formatBytes } from '../utils/notebookRules';
import { DateNavigator, EmptyState } from './ui/CommonUI';
import { SchoolEmblem } from './ui/SchoolEmblem';

function readCachedDashboard(date: string): DashboardSummary | null {
  try {
    const raw = localStorage.getItem(`sangrah_dash_v2_${date}`);
    return raw ? (JSON.parse(raw) as DashboardSummary) : null;
  } catch {
    return null;
  }
}

export function DashboardView({
  user,
  selectedDate,
  onChangeDate,
  onNavigate,
  onOpenSubjectDaily,
  onOpenSubjectNotebook,
  onOpenTaskInNotebook,
}: {
  user: StudentProfile;
  selectedDate: string;
  onChangeDate: (date: string) => void;
  onNavigate: (tab: 'daily' | 'upload' | 'notebook' | 'submissions' | 'admin') => void;
  onOpenSubjectDaily: (subjectId: string) => void;
  onOpenSubjectNotebook: (subjectId: string) => void;
  onOpenTaskInNotebook: (taskId: string) => void;
}) {
  const [summary, setSummary] = useState<DashboardSummary | null>(() => readCachedDashboard(selectedDate));
  const [loading, setLoading] = useState(() => !readCachedDashboard(selectedDate));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const cached = readCachedDashboard(selectedDate);
    if (cached) {
      setSummary(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError(null);

    api
      .getDashboard(selectedDate)
      .then((data) => {
        if (!active) return;
        setSummary(data);
        try {
          localStorage.setItem(`sangrah_dash_v2_${selectedDate}`, JSON.stringify(data));
        } catch {
          // ignore storage quota
        }
      })
      .catch((err) => {
        if (!active) return;
        if (!cached) {
          setError(err instanceof Error ? err.message : 'Unable to refresh dashboard right now.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedDate]);

  const firstName = (user.display_name || 'Student').trim().split(/\s+/)[0];

  return (
    <div className="space-y-4">
      {/* Compact Native App Hero Card — Deep Maroon KVS Identity */}
      <section className="relative rounded-2xl overflow-hidden bg-[#603132] text-white shadow-sm border border-[#4C2526]">
        <img
          src={userSchoolHero}
          alt="Kendriya Vidyalaya New Cantt Prayagraj school entrance facade"
          className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-luminosity pointer-events-none"
        />
        <div className="relative p-4 sm:p-5 space-y-3">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <SchoolEmblem size="sm" />
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D7B56D]">
                  Class 5E · KV New Cantt
                </p>
                <h1 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                  Namaste, {firstName}
                </h1>
                <p className="font-devanagari text-[11px] text-[#F5EAE6]/85">
                  क्लास का काम, संग्रह के नाम!
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-white/12 border border-[#D7B56D]/40 px-2.5 py-0.5 text-[10px] font-semibold text-[#D7B56D]">
              {user.role === 'owner' ? 'Owner' : `Roll ${user.roll_number}`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="bg-white/95 text-[#2A1718] rounded-xl p-0.5 shadow-xs">
              <DateNavigator date={selectedDate} onChange={onChangeDate} label="Dashboard academic date" />
            </div>
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#D7B56D] px-3.5 py-1.5 text-xs font-bold text-[#3D1C1D] shadow-xs active:scale-95"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload</span>
            </button>
          </div>
        </div>
      </section>

      {error ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      ) : null}

      {/* Compact 2x2 / 4-col Native App Stat Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {loading || !summary ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-[#E8E0D5] bg-white p-3.5 animate-pulse">
              <div className="h-3 w-16 bg-[#EFE8DD] rounded" />
              <div className="mt-2.5 h-5 w-8 bg-[#EFE8DD] rounded" />
            </div>
          ))
        ) : (
          <>
            <button
              type="button"
              onClick={() => onNavigate('daily')}
              className="text-left rounded-2xl border border-[#E8E0D5] bg-white p-3.5 active:scale-[0.98] transition-transform"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold text-[#6B5E58] truncate">Today&apos;s Lessons</span>
                <span className="w-6 h-6 rounded-lg bg-[#FBF6EA] text-[#603132] inline-flex items-center justify-center shrink-0">
                  <CalendarDays className="w-3.5 h-3.5" />
                </span>
              </div>
              <p className="mt-1.5 font-display text-xl font-bold text-[#603132] tabular-nums">
                {summary.todayTaskCount}
              </p>
              <p className="mt-0.5 text-[10px] text-[#6B5E58] truncate">{formatAcademicDate(selectedDate)}</p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('notebook')}
              className="text-left rounded-2xl border border-[#E8E0D5] bg-white p-3.5 active:scale-[0.98] transition-transform"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold text-[#6B5E58] truncate">Waiting Check</span>
                <span className="w-6 h-6 rounded-lg bg-amber-50 text-amber-700 inline-flex items-center justify-center shrink-0">
                  <Clock className="w-3.5 h-3.5" />
                </span>
              </div>
              <p className="mt-1.5 font-display text-xl font-bold text-[#603132] tabular-nums">
                {summary.pendingReviewCount}
              </p>
              <p className="mt-0.5 text-[10px] text-[#6B5E58]">Being reviewed</p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('notebook')}
              className="text-left rounded-2xl border border-[#E8E0D5] bg-white p-3.5 active:scale-[0.98] transition-transform"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold text-[#6B5E58] truncate">Pages Needed</span>
                <span className="w-6 h-6 rounded-lg bg-orange-50 text-orange-700 inline-flex items-center justify-center shrink-0">
                  <Sparkles className="w-3.5 h-3.5" />
                </span>
              </div>
              <p className="mt-1.5 font-display text-xl font-bold text-[#603132] tabular-nums">
                {summary.missingNotebookPagesCount}
              </p>
              <p className="mt-0.5 text-[10px] text-[#6B5E58]">Not uploaded yet</p>
            </button>

            <button
              type="button"
              onClick={() =>
                user.role === 'owner' && (summary.pendingStudentsCount > 0 || summary.openReportsCount > 0)
                  ? onNavigate('admin')
                  : onNavigate('notebook')
              }
              className="text-left rounded-2xl border border-[#E8E0D5] bg-white p-3.5 active:scale-[0.98] transition-transform"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold text-[#6B5E58] truncate">
                  {user.role === 'owner' ? 'Pending Requests' : 'Ready PDFs'}
                </span>
                <span className="w-6 h-6 rounded-lg bg-emerald-50 text-[#128807] inline-flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </span>
              </div>
              <p className="mt-1.5 font-display text-xl font-bold text-[#128807] tabular-nums">
                {user.role === 'owner'
                  ? summary.pendingStudentsCount + summary.openReportsCount
                  : summary.recentPdfs.length}
              </p>
              <p className="mt-0.5 text-[10px] text-[#6B5E58] truncate">
                {user.role === 'owner'
                  ? `${summary.pendingStudentsCount} join · ${summary.openReportsCount} reports`
                  : 'Download & revise'}
              </p>
            </button>
          </>
        )}
      </div>

      {/* Horizontal Subject Carousel on Mobile / Grid on Desktop */}
      <section aria-labelledby="subjects-heading" className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <div>
            <h2 id="subjects-heading" className="text-base font-bold text-[#603132]">
              Class 5E Notebooks
            </h2>
            <p className="text-[11px] text-[#6B5E58]">Tap a subject to open its Digital Notebook</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('notebook')}
            className="text-xs font-semibold text-[#603132] inline-flex items-center gap-1"
          >
            <span>Open All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex lg:grid lg:grid-cols-3 gap-2.5 overflow-x-auto lg:overflow-visible snap-x snap-mandatory no-scrollbar pb-1 -mx-3 px-3 lg:mx-0 lg:px-0">
          {(summary?.subjects ?? []).map((subj) => (
            <div
              key={subj.id}
              className="snap-start shrink-0 w-[205px] lg:w-auto rounded-2xl border border-[#E8E0D5] bg-white p-3.5 flex flex-col justify-between gap-2.5 shadow-2xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-[#FBF6EA] border border-[#D7B56D]/50 font-mono text-[10px] font-bold text-[#603132]">
                    {subj.code}
                  </span>
                  <span className="text-[11px] text-[#6B5E58] tabular-nums">
                    {subj.totalTaskCount} {subj.totalTaskCount === 1 ? 'lesson' : 'lessons'}
                  </span>
                </div>
                <h3 className="mt-2.5 text-sm font-bold text-[#2C1B1B] leading-snug truncate">
                  {subj.name}
                </h3>
                <p className="mt-1 text-[11px] text-[#6B5E58] tabular-nums">
                  <span className="text-[#128807] font-semibold">{subj.finalisedTaskCount} ready</span>
                  {subj.missingPagesCount > 0 ? (
                    <span className="text-[#C2410C] font-semibold"> · {subj.missingPagesCount} missing</span>
                  ) : null}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-[#F2ECE3]">
                <button
                  type="button"
                  onClick={() => onOpenSubjectDaily(subj.id)}
                  className="flex-1 min-h-[36px] px-2.5 py-1.5 text-[11px] font-semibold text-[#4A3E3A] bg-[#FAF8F5] border border-[#E8E0D5] rounded-xl active:scale-95"
                >
                  Daily
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSubjectNotebook(subj.id)}
                  className="flex-1 min-h-[36px] inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-bold text-white bg-[#603132] rounded-xl active:scale-95"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Notebook</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Compact Campus Upload Card */}
      <section className="rounded-3xl border border-[#E8E0D5] bg-white overflow-hidden flex flex-col sm:flex-row items-stretch">
        <div className="sm:w-44 h-28 sm:h-auto shrink-0 relative bg-[#FAF8F5]">
          <img
            src={userDashboardUpload}
            alt="Kendriya Vidyalaya New Cantt campus grounds and assembly stage"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#B45309]">
              Help Absent Classmates
            </p>
            <h2 className="mt-0.5 text-base font-bold text-[#603132]">
              Snap &amp; Share Today&apos;s Notebook Pages
            </h2>
            <p className="mt-1 text-xs text-[#6B5E58] leading-relaxed">
              Multi-page camera &amp; gallery upload with automatic page numbering.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#128807] rounded-xl shadow-xs active:scale-95"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Notebook Pages</span>
            </button>
          </div>
        </div>
      </section>

      {/* Feed: Latest Submissions & Published PDFs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section aria-labelledby="latest-submissions-heading" className="lg:col-span-7 space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h2 id="latest-submissions-heading" className="text-base font-bold text-[#603132]">
              Recently Shared
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('submissions')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#603132]"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {!loading && summary && summary.latestSubmissions.length === 0 ? (
            <EmptyState
              icon={<Upload className="w-5 h-5" />}
              illustrationSrc={emptyArchiveBooks}
              illustrationAlt="Six neat Class 5E subject notebooks ready for daily pages"
              title="No notebook submissions yet"
              description="Once Class 5E classmates photograph and upload daily schoolwork, recent submissions will appear here."
              action={
                <button
                  type="button"
                  onClick={() => onNavigate('upload')}
                  className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#603132] rounded-xl"
                >
                  Upload First Work
                </button>
              }
            />
          ) : (
            <div className="rounded-2xl border border-[#E8E0D5] bg-white divide-y divide-[#F2ECE3] overflow-hidden">
              {(summary?.latestSubmissions ?? []).map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onOpenTaskInNotebook(sub.task_id)}
                  className="w-full p-3.5 flex items-center justify-between gap-3 text-left active:bg-[#FAF8F5] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {sub.pages[0]?.signed_url ? (
                      <img
                        src={resolveApiUrl(sub.pages[0].signed_url)}
                        alt={`${sub.task_title ?? 'Notebook'} page 1`}
                        referrerPolicy="no-referrer"
                        className="h-12 w-10 rounded-xl object-cover border border-[#E8E0D5] shrink-0 bg-[#FAF8F5]"
                      />
                    ) : (
                      <div className="h-12 w-10 rounded-xl border border-[#E8E0D5] bg-[#FAF8F5] flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4 text-[#8C7B73]" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#2C1B1B] truncate">
                        {sub.task_title || 'Untitled task'}
                      </p>
                      <p className="mt-0.5 text-xs text-[#6B5E58] truncate">
                        <span className="font-semibold text-[#603132]">{sub.subject_short_name}</span>
                        {' · '}
                        {sub.contributor_name} · {sub.pages.length}p
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#8C7B73] tabular-nums">
                        {formatAcademicDate(sub.academic_date)} · {formatIstTimestamp(sub.submitted_at)}
                      </p>
                    </div>
                  </div>
                  <FolderOpen className="w-4 h-4 text-[#603132] shrink-0" />
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="lg:col-span-5 space-y-5">
          <section aria-labelledby="recent-pdfs-heading" className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <h2 id="recent-pdfs-heading" className="text-base font-bold text-[#603132]">
                Ready Notebook PDFs
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('notebook')}
                className="text-xs font-semibold text-[#603132]"
              >
                All PDFs
              </button>
            </div>

            {!loading && summary && summary.recentPdfs.length === 0 ? (
              <div className="rounded-2xl border border-[#E8E0D5] bg-white p-4 text-xs text-[#6B5E58]">
                No compiled PDFs published yet. Open Digital Notebook to generate or download A4 study PDFs.
              </div>
            ) : (
              <div className="rounded-2xl border border-[#E8E0D5] bg-white divide-y divide-[#F2ECE3] overflow-hidden">
                {(summary?.recentPdfs ?? []).map((pdf) => {
                  const pdfHref = pdf.signed_url ? resolveApiUrl(pdf.signed_url) : '';
                  return (
                    <div key={pdf.id} className="p-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#2C1B1B] truncate">{pdf.title}</p>
                        <p className="mt-0.5 text-[11px] text-[#6B5E58] tabular-nums">
                          v{pdf.version_number} · {pdf.page_count} pages · {formatBytes(pdf.file_size_bytes)}
                        </p>
                      </div>
                      {pdfHref ? (
                        <a
                          href={`${pdfHref}${pdfHref.includes('?') ? '&' : '?'}download=1`}
                          download
                          className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#128807] bg-[#F0FDF4] border border-[#128807]/25 rounded-xl shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </a>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section aria-labelledby="previous-dates-heading" className="space-y-2.5">
            <h2 id="previous-dates-heading" className="text-base font-bold text-[#603132] px-0.5">
              Past School Days
            </h2>
            {!loading && summary && summary.recentDates.length === 0 ? (
              <div className="rounded-2xl border border-[#E8E0D5] bg-white p-4 text-xs text-[#6B5E58]">
                Dates with recorded Class 5E work will appear here.
              </div>
            ) : (
              <div className="rounded-2xl border border-[#E8E0D5] bg-white divide-y divide-[#F2ECE3] overflow-hidden">
                {(summary?.recentDates ?? []).map((d) => (
                  <button
                    key={d.academic_date}
                    type="button"
                    onClick={() => {
                      onChangeDate(d.academic_date);
                      onNavigate('daily');
                    }}
                    className="w-full px-4 py-3 flex items-center justify-between text-left active:bg-[#FAF8F5]"
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#2C1B1B]">
                      <CalendarDays className="w-4 h-4 text-[#B45309]" />
                      <span>{formatAcademicDate(d.academic_date, { includeWeekday: true })}</span>
                    </span>
                    <span className="text-[11px] text-[#6B5E58] tabular-nums">
                      {d.task_count} {d.task_count === 1 ? 'lesson' : 'lessons'} · {d.submission_count} {d.submission_count === 1 ? 'upload' : 'uploads'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

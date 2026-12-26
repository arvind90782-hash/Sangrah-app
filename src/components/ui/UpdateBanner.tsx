import React, { useEffect, useState } from 'react';
import { Bell, Download, ExternalLink, RefreshCw, ShieldAlert, Sparkles, X } from 'lucide-react';
import { resolveApiUrl } from '../../services/api';
import { isNewerSemver, type LiveAppConfig, type NoticeBanner } from '../../utils/appConfig';
import { SchoolEmblem } from './SchoolEmblem';

export const APP_CURRENT_VERSION = '1.0.25';

const DISMISSED_NOTICES_KEY = 'sangrah_dismissed_notices_v1';
const GITHUB_LATEST_API = 'https://api.github.com/repos/arvind90782-hash/Sangrah-app/releases/latest';
const GITHUB_LATEST_PAGE = 'https://github.com/arvind90782-hash/Sangrah-app/releases/latest';

interface AvailableUpdate {
  version: string;
  apkUrl: string;
  notes: string;
  buttonLabel: string;
}

type UpdateStage = 'idle' | 'resolving' | 'downloading' | 'installing' | 'permission_required' | 'error';

declare global {
  interface Window {
    SangrahNative?: {
      capturePhoto?: () => void;
      savePdfBase64?: (filename: string, base64Data: string) => boolean;
      downloadAndInstallApk?: (apkUrl: string, version: string) => void;
      canRequestInstalls?: () => boolean;
      openInstallPermissionSettings?: () => void;
    };
    __sangrahUpdateProgress?: (percent: number, status: string, error: string | null) => void;
  }
}

function readDismissedNotices(): string[] {
  try {
    const raw = localStorage.getItem(DISMISSED_NOTICES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function getNoticeToneClasses(tone: NoticeBanner['tone']) {
  switch (tone) {
    case 'maroon':
      return 'bg-[#F8ECEE] text-[#3B1018] border-[#6B1D2A]';
    case 'success':
      return 'bg-[#ECF7EC] text-[#12451F] border-[#1B7A34]';
    case 'warning':
      return 'bg-[#FFF3DC] text-[#5C3A05] border-[#B4690E]';
    case 'dark':
      return 'bg-[#1E1919] text-white border-[#1E1919]';
    case 'info':
    default:
      return 'bg-[#EDF4FF] text-[#123978] border-[#1A5DC9]';
  }
}

async function resolveDirectApkUrl(candidateUrl: string): Promise<string> {
  if (/\.apk(\?.*)?$/i.test(candidateUrl)) return candidateUrl;
  try {
    const res = await fetch(GITHUB_LATEST_API, { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as {
        assets?: Array<{ name?: string; browser_download_url?: string }>;
      };
      const apkAsset = (data.assets || []).find((a) =>
        (a.name || '').toLowerCase().endsWith('.apk')
      );
      if (apkAsset?.browser_download_url) return apkAsset.browser_download_url;
    }
  } catch {
    // fallback below
  }
  return candidateUrl || GITHUB_LATEST_PAGE;
}

export function UpdateBanner({
  config,
  isNativeApp,
}: {
  config: LiveAppConfig;
  isNativeApp: boolean;
}) {
  const [update, setUpdate] = useState<AvailableUpdate | null>(null);
  const [dismissedNotices, setDismissedNotices] = useState<string[]>(() => readDismissedNotices());
  const [stage, setStage] = useState<UpdateStage>('idle');
  const [progress, setProgress] = useState<number>(0);
  const [updateError, setUpdateError] = useState<string | null>(null);

  // Register global native APK download progress listener
  useEffect(() => {
    window.__sangrahUpdateProgress = (pct, status, error) => {
      setProgress(Math.max(0, Math.min(100, Number(pct) || 0)));
      if (status === 'downloading') {
        setStage('downloading');
        setUpdateError(null);
      } else if (status === 'ready' || status === 'installing') {
        setStage('installing');
        setUpdateError(null);
      } else if (status === 'permission_required') {
        setStage('permission_required');
        setUpdateError(error || "Allow 'Install unknown apps' once, then tap Update Now again.");
      } else if (status === 'error') {
        setStage('error');
        setUpdateError(error || 'Update download failed. Please check internet and retry.');
      }
    };
    return () => {
      delete window.__sangrahUpdateProgress;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function checkForUpdate() {
      if (!isNativeApp) {
        if (active) setUpdate(null);
        return;
      }

      const rel = config.app_release;
      const cfgVer = (rel?.latest_version || '').trim().replace(/^v/i, '');
      const buttonLabel = (rel?.button_label || '').trim() || 'Update Now';

      // Always fetch latest GitHub Release to get direct .apk download URL
      let ghVer = '';
      let ghApkUrl = '';
      let ghNotes = '';
      try {
        const res = await fetch(GITHUB_LATEST_API, { cache: 'no-store' });
        if (res.ok) {
          const data = (await res.json()) as {
            tag_name?: string;
            html_url?: string;
            body?: string;
            assets?: Array<{ name?: string; browser_download_url?: string }>;
          };
          ghVer = (data.tag_name || '').trim().replace(/^v/i, '');
          const apkAsset = (data.assets || []).find((a) =>
            (a.name || '').toLowerCase().endsWith('.apk')
          );
          ghApkUrl = apkAsset?.browser_download_url || '';
          ghNotes = (data.body || '').slice(0, 220);
        }
      } catch {
        // Offline or rate-limited — still check Live Control config below
      }

      const cfgNewer = Boolean(cfgVer && isNewerSemver(cfgVer, APP_CURRENT_VERSION));
      const ghNewer = Boolean(ghVer && isNewerSemver(ghVer, APP_CURRENT_VERSION));

      if (!active) return;

      // Compulsory update whenever ANY newer version exists (whether from Live Control OR GitHub Release)
      if (cfgNewer || ghNewer) {
        const bestVersion =
          cfgNewer && ghNewer
            ? isNewerSemver(ghVer, cfgVer)
              ? ghVer
              : cfgVer
            : ghNewer
              ? ghVer
              : cfgVer;

        const bestApkUrl =
          ghApkUrl ||
          (/\.apk(\?.*)?$/i.test(rel?.apk_url || '') ? rel!.apk_url : '') ||
          rel?.apk_url ||
          GITHUB_LATEST_PAGE;

        const bestNotes =
          (rel?.release_notes || '').trim() ||
          ghNotes ||
          'Important fixes, speed upgrades, and latest subject covers.';

        setUpdate({
          version: bestVersion,
          apkUrl: bestApkUrl,
          notes: bestNotes,
          buttonLabel,
        });
      } else {
        setUpdate(null);
      }
    }

    void checkForUpdate();
    return () => {
      active = false;
    };
  }, [
    config.app_release?.latest_version,
    config.app_release?.apk_url,
    config.app_release?.release_notes,
    config.app_release?.button_label,
    isNativeApp,
  ]);

  const handleOneClickUpdate = async () => {
    if (!update) return;
    setUpdateError(null);
    setStage('resolving');
    setProgress(0);
    const directUrl = await resolveDirectApkUrl(update.apkUrl);
    if (window.SangrahNative?.downloadAndInstallApk) {
      setStage('downloading');
      window.SangrahNative.downloadAndInstallApk(directUrl, update.version);
    } else {
      setStage('idle');
      window.open(directUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleDismissNotice = (id: string) => {
    setDismissedNotices((prev) => {
      const next = Array.from(new Set([...prev, id]));
      try {
        localStorage.setItem(DISMISSED_NOTICES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const activeNotices = (config.notice_banners || []).filter(
    (b) => b && b.enabled && (b.title?.trim() || b.message?.trim()) && (!b.dismissible || !dismissedNotices.includes(b.id))
  );

  // Full-screen COMPULSORY blocking update modal (no close / skip / later button!)
  if (update && isNativeApp) {
    const isBusy = stage === 'resolving' || stage === 'downloading';
    return (
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="force-update-title"
        className="fixed inset-0 z-[9999] bg-[#1E1414]/90 backdrop-blur-sm flex items-center justify-center p-5"
      >
        <div className="w-full max-w-sm rounded-[26px] bg-[#FFFDF9] border-[2px] border-[#1E1414] shadow-[5px_5px_0px_#1E1414] p-6 space-y-5 text-center">
          <div className="flex flex-col items-center gap-3">
            <div className="relative">
              <SchoolEmblem size="lg" />
              <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#FF9939] border-[1.5px] border-[#1E1414] flex items-center justify-center text-[#1E1414]">
                <Sparkles className="w-3.5 h-3.5" />
              </span>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE6C9] border-[1.5px] border-[#1E1414] px-3 py-0.5 text-[11px] font-extrabold text-[#1E1414]">
              <ShieldAlert className="w-3.5 h-3.5 text-[#9A3412]" />
              <span>Compulsory Update Required</span>
            </div>

            <h2 id="force-update-title" className="font-display text-xl font-extrabold text-[#1E1414]">
              Update to v{update.version}
            </h2>
            <p className="text-xs font-medium text-[#6B5E58]">
              Installed: <span className="font-mono font-bold text-[#1E1414]">v{APP_CURRENT_VERSION}</span>
              {' → '}
              Latest: <span className="font-mono font-bold text-[#128807]">v{update.version}</span>
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF8F5] border-[1.5px] border-[#E8E0D5] px-3.5 py-2.5 text-left">
            <p className="text-[11px] font-semibold text-[#4A3634] leading-relaxed line-clamp-4 whitespace-pre-line">
              {update.notes}
            </p>
          </div>

          {stage === 'downloading' || stage === 'resolving' || stage === 'installing' ? (
            <div className="space-y-2">
              <div className="h-3.5 w-full rounded-full bg-[#EFE9DF] border-[1.5px] border-[#1E1414] overflow-hidden">
                <div
                  className="h-full bg-[#128807] transition-all duration-200"
                  style={{ width: `${stage === 'resolving' ? 5 : Math.max(8, progress)}%` }}
                />
              </div>
              <p className="text-xs font-bold text-[#1E1414] tabular-nums">
                {stage === 'resolving'
                  ? 'Preparing latest APK…'
                  : stage === 'installing'
                    ? 'Opening installer — tap Install to finish!'
                    : `Downloading update… ${progress}%`}
              </p>
            </div>
          ) : null}

          {updateError ? (
            <div className="rounded-xl bg-red-50 border-[1.5px] border-red-300 px-3 py-2 text-[11px] font-semibold text-red-800">
              {updateError}
            </div>
          ) : null}

          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleOneClickUpdate()}
            className="bento-btn w-full min-h-[48px] inline-flex items-center justify-center gap-2 bg-[#128807] text-white text-sm font-extrabold disabled:opacity-65"
          >
            {isBusy ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>{stage === 'resolving' ? 'Preparing…' : `Downloading ${progress}%`}</span>
              </>
            ) : stage === 'installing' ? (
              <>
                <Download className="w-4 h-4" />
                <span>Open Installer Again</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>{updateError ? 'Retry One-Click Update' : update.buttonLabel}</span>
              </>
            )}
          </button>

          <p className="text-[10px] font-medium text-[#8C7B73]">
            One-click in-app update · No website visit needed. Please finish updating to continue using Sangrah.
          </p>
        </div>
      </div>
    );
  }

  if (activeNotices.length === 0) return null;

  return (
    <div className="mx-3 mt-3 sm:mx-6 lg:mx-8 space-y-2.5">
      {activeNotices.map((banner) => {
        const toneCls = getNoticeToneClasses(banner.tone);
        const isDark = banner.tone === 'dark';
        return (
          <div
            key={banner.id}
            role="status"
            className={`bento-card-soft px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-[1.5px] ${toneCls}`}
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              {banner.image_url ? (
                <img
                  src={resolveApiUrl(banner.image_url)}
                  alt={banner.title || 'Notice'}
                  className="w-12 h-12 rounded-xl object-cover border border-black/15 shrink-0 bg-white"
                />
              ) : (
                <span className="w-9 h-9 rounded-xl bg-white/80 text-[#1E1414] border border-black/15 flex items-center justify-center shrink-0">
                  <Bell className="w-4 h-4" />
                </span>
              )}
              <div className="min-w-0">
                {banner.title ? (
                  <p className="text-xs font-extrabold leading-tight">{banner.title}</p>
                ) : null}
                {banner.message ? (
                  <p className={`text-[11px] font-medium mt-0.5 line-clamp-2 ${isDark ? 'text-white/80' : 'opacity-90'}`}>
                    {banner.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {banner.link_url ? (
                <a
                  href={banner.link_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`bento-pill min-h-[34px] inline-flex items-center gap-1.5 text-[11px] font-bold ${
                    isDark ? 'bg-white text-[#1E1919]' : 'bg-white text-[#1E1414]'
                  }`}
                >
                  <span>{banner.link_label?.trim() || 'Open'}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : null}
              {banner.dismissible ? (
                <button
                  type="button"
                  onClick={() => handleDismissNotice(banner.id)}
                  aria-label="Dismiss notice"
                  className="w-7 h-7 rounded-full border border-black/20 bg-white/90 inline-flex items-center justify-center text-[#1E1414]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

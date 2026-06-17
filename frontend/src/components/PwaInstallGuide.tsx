import { useEffect, useState } from 'react';
import {
  Share, PlusSquare, MoreVertical, Download, CheckCircle2, Smartphone,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import { trackPwaEvent } from '@/lib/pwaAnalytics';

// ── Platform detection (module-level so it runs once) ─────────────────────────
const ua = navigator.userAgent;
const isIOS        = /iPad|iPhone|iPod/.test(ua) && !(window as unknown as Record<string,unknown>).MSStream;
const isAndroid    = /Android/.test(ua);
const isChrome     = /Chrome/.test(ua) && !/Edg|OPR/.test(ua);
const isEdge       = /Edg\//.test(ua);
const isSamsung    = /SamsungBrowser/.test(ua);
const isFirefox    = /Firefox/.test(ua);
const isSupportedBrowser = isChrome || isEdge || isSamsung || isAndroid;

function platformLabel(): string {
  if (isIOS)     return 'iPhone / iPad';
  if (isAndroid) return 'Android';
  if (isEdge)    return 'Edge';
  if (isChrome)  return 'Chrome';
  if (isFirefox) return 'Firefox';
  return 'your browser';
}

/**
 * Unified PWA install modal — handles every platform:
 *  1. Already installed           → success confirmation
 *  2. Chrome / Edge / Samsung     → native beforeinstallprompt flow
 *  3. iOS Safari                  → Share → Add to Home Screen guide
 *  4. Unsupported (Firefox etc.)  → "Open in Chrome" tip
 *  5. Supported but prompt gone   → manual address-bar install tip
 */
export function PwaInstallGuide({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
  /** @deprecated detected internally — kept for API compatibility */
  isIOS?: boolean;
}) {
  const { installed, canInstall, requestInstall } = usePwaInstall();
  const [installing, setInstalling] = useState(false);
  const [done, setDone] = useState(false);

  // Track when the modal becomes visible.
  useEffect(() => {
    if (!open) return;
    if (installed || done) {
      trackPwaEvent('already_installed');
    } else if (isIOS) {
      trackPwaEvent('ios_guide_shown');
    } else if (!isSupportedBrowser) {
      trackPwaEvent('unsupported_browser_shown');
    } else {
      trackPwaEvent('prompt_shown');
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleInstall() {
    setInstalling(true);
    const outcome = await requestInstall();
    setInstalling(false);
    if (outcome === 'accepted') {
      setDone(true);
      setTimeout(onClose, 1800);
    }
  }

  // ── 1. Already installed ────────────────────────────────────────────────────
  if (installed || done) {
    return (
      <Modal open={open} onClose={onClose} title="App Installed">
        <div className="flex flex-col items-center gap-4 py-2 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-soft">
            <CheckCircle2 className="h-8 w-8 text-emerald" />
          </span>
          <div>
            <p className="font-semibold text-ink">Smart Exchange is installed!</p>
            <p className="mt-1 text-sm text-muted">
              Find the app icon on your home screen or app drawer and open it for the best experience.
            </p>
          </div>
          <Button fullWidth onClick={onClose}>Got it</Button>
        </div>
      </Modal>
    );
  }

  // ── 2. Native install prompt available (Chrome / Edge / Samsung / Android) ──
  if (canInstall) {
    return (
      <Modal open={open} onClose={onClose} title="Install App">
        <div className="flex flex-col items-center gap-4 text-center">
          {/* App preview card */}
          <div className="w-full overflow-hidden rounded-2xl border border-line bg-bg">
            <img
              src="/logo.png"
              alt="Smart Exchange"
              className="block w-full object-contain"
              style={{ maxHeight: '140px' }}
              draggable={false}
            />
          </div>

          <div>
            <p className="font-semibold text-ink">Smart Exchange</p>
            <p className="mt-1 text-sm text-muted">
              Install for a faster, full-screen experience — works offline and adds an icon to your home screen.
            </p>
          </div>

          {/* Platform hint */}
          <div className="flex w-full items-center gap-2 rounded-xl border border-line bg-bg px-3 py-2.5 text-left">
            <Smartphone className="h-4 w-4 shrink-0 text-muted" />
            <span className="text-xs text-muted">
              Installing on <span className="font-semibold text-ink">{platformLabel()}</span>
            </span>
          </div>

          <div className="w-full space-y-2">
            <Button
              fullWidth
              size="lg"
              loading={installing}
              onClick={() => void handleInstall()}
            >
              <Download className="h-4 w-4" /> Install Now
            </Button>
            <button
              onClick={onClose}
              className="w-full py-2 text-sm text-muted transition-colors hover:text-ink"
            >
              Maybe later
            </button>
          </div>
        </div>
      </Modal>
    );
  }

  // ── 3. iOS Safari ───────────────────────────────────────────────────────────
  if (isIOS) {
    return (
      <Modal open={open} onClose={onClose} title="Install on iPhone / iPad">
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-primary/20 bg-primary-soft px-3 py-2.5">
          <Smartphone className="h-4 w-4 shrink-0 text-primary" />
          <p className="text-xs text-primary">
            Safari doesn't show an install button — follow these quick steps:
          </p>
        </div>
        <ol className="space-y-3">
          {[
            { icon: Share,        text: 'Tap the Share button at the bottom of Safari (box with an arrow pointing up)' },
            { icon: PlusSquare,   text: 'Scroll down and tap "Add to Home Screen"' },
            { icon: CheckCircle2, text: 'Tap "Add" in the top-right corner — done!' },
          ].map(({ icon: Icon, text }, i) => (
            <li key={i} className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-sm text-ink">
                <b className="text-primary">{i + 1}.</b> {text}
              </span>
            </li>
          ))}
        </ol>
        <Button fullWidth className="mt-5" onClick={onClose}>Got it</Button>
      </Modal>
    );
  }

  // ── 4. Unsupported browser (Firefox, Opera, etc.) ──────────────────────────
  if (!isSupportedBrowser) {
    return (
      <Modal open={open} onClose={onClose} title="Install Smart Exchange">
        <div className="flex flex-col items-center gap-4 py-2 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-soft">
            <Smartphone className="h-7 w-7 text-primary" />
          </span>
          <div>
            <p className="font-semibold text-ink">Open in Chrome for best experience</p>
            <p className="mt-1 text-sm text-muted">
              For one-tap install, open this page in{' '}
              <b>Google Chrome</b> or <b>Microsoft Edge</b> — then tap the install icon
              in the address bar.
            </p>
          </div>
          <div className="w-full space-y-2 rounded-2xl border border-line bg-bg p-4 text-left">
            {[
              'Copy this page URL',
              'Open Google Chrome or Edge',
              'Paste URL and navigate to the page',
              'Tap the install icon (⊕) in the address bar',
            ].map((step, i) => (
              <div key={i} className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[10px] font-bold text-primary">
                  {i + 1}
                </span>
                <span className="text-xs text-ink">{step}</span>
              </div>
            ))}
          </div>
          <Button fullWidth onClick={onClose}>Got it</Button>
        </div>
      </Modal>
    );
  }

  // ── 5. Supported browser but prompt unavailable (dismissed / already used) ──
  return (
    <Modal open={open} onClose={onClose} title="Install Smart Exchange">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="w-full overflow-hidden rounded-2xl border border-line bg-bg">
          <img
            src="/logo.png"
            alt="Smart Exchange"
            className="block w-full object-contain"
            style={{ maxHeight: '120px' }}
            draggable={false}
          />
        </div>

        <div>
          <p className="font-semibold text-ink">Install via your browser</p>
          <p className="mt-1 text-sm text-muted">
            Look for the install icon in your browser's address bar, or use the browser menu:
          </p>
        </div>

        <div className="w-full space-y-2">
          {[
            { icon: MoreVertical, text: 'Open browser menu (⋮ or ···)' },
            { icon: Download,     text: 'Tap "Install app" or "Add to Home Screen"' },
            { icon: CheckCircle2, text: 'Confirm — the icon will appear on your home screen!' },
          ].map(({ icon: Icon, text }, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-xl border border-line bg-bg px-3 py-2.5 text-left"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft">
                <Icon className="h-4 w-4 text-primary" />
              </span>
              <span className="text-sm text-ink">
                <b className="text-primary">{i + 1}.</b> {text}
              </span>
            </div>
          ))}
        </div>

        <Button fullWidth onClick={onClose}>Got it</Button>
      </div>
    </Modal>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { trackPwaEvent } from '@/lib/pwaAnalytics';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type Win = Record<string, unknown>;

function getEarlyPrompt(): BeforeInstallPromptEvent | null {
  return ((window as unknown as Win).__pwaPrompt as BeforeInstallPromptEvent) ?? null;
}

function detectStandalone(): boolean {
  const iosStandalone = (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  return window.matchMedia('(display-mode: standalone)').matches || iosStandalone;
}

export function usePwaInstall() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(getEarlyPrompt);
  const [installed, setInstalled] = useState(detectStandalone);

  useEffect(() => {
    // If already running as installed PWA, track it once.
    if (detectStandalone()) {
      trackPwaEvent('already_installed');
    }

    const early = getEarlyPrompt();
    if (early && !deferred) setDeferred(early);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      const evt = e as BeforeInstallPromptEvent;
      (window as unknown as Win).__pwaPrompt = evt;
      setDeferred(evt);
    };

    const onInstalled = () => {
      trackPwaEvent('install_accepted');
      setInstalled(true);
      setDeferred(null);
      (window as unknown as Win).__pwaPrompt = null;
    };

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const requestInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const prompt = deferred ?? getEarlyPrompt();
    if (!prompt) return 'unavailable';

    trackPwaEvent('install_clicked');

    await prompt.prompt();
    const { outcome } = await prompt.userChoice;

    if (outcome === 'accepted') {
      trackPwaEvent('install_accepted');
    } else {
      trackPwaEvent('install_dismissed');
    }

    setDeferred(null);
    (window as unknown as Win).__pwaPrompt = null;
    return outcome;
  }, [deferred]);

  const canInstall = !installed && !!(deferred ?? getEarlyPrompt());

  return { installed, canInstall, requestInstall };
}

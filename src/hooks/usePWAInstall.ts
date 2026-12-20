import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __rgfDeferredPwaPrompt?: BeforeInstallPromptEvent | null;
  }
}

let swRegistered = false;

export function ensurePwaServiceWorker() {
  if (swRegistered || typeof window === 'undefined') return;
  swRegistered = true;
  try {
    registerSW({ immediate: true });
  } catch {
    // ignore if SW registration is blocked in restricted preview frame
  }
}

export type DevicePlatform = 'android' | 'ios' | 'desktop';

function detectPlatform(): {
  platform: DevicePlatform;
  isIOS: boolean;
  isAndroid: boolean;
  isInAppBrowser: boolean;
} {
  if (typeof window === 'undefined') {
    return { platform: 'desktop', isIOS: false, isAndroid: false, isInAppBrowser: false };
  }
  const ua = (window.navigator.userAgent || '').toLowerCase();
  const isIPadOS =
    window.navigator.platform === 'MacIntel' && (window.navigator.maxTouchPoints || 0) > 1;
  const isIOS = /iphone|ipad|ipod/.test(ua) || isIPadOS;
  const isAndroid = !isIOS && /android/.test(ua);
  const isInAppBrowser =
    /fbav|fban|instagram|line\/|micromessenger|tiktok|bytedance|snapchat|twitter|linkedinapp|; wv\)/.test(
      ua
    );
  const platform: DevicePlatform = isIOS ? 'ios' : isAndroid ? 'android' : 'desktop';
  return { platform, isIOS, isAndroid, isInAppBrowser };
}

function checkIsInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() =>
    typeof window !== 'undefined' ? window.__rgfDeferredPwaPrompt || null : null
  );
  const [isInstalled, setIsInstalled] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState(() => detectPlatform());
  const [isInIframe, setIsInIframe] = useState(() => checkIsInIframe());
  const [isCheckingPrompt, setIsCheckingPrompt] = useState(false);

  useEffect(() => {
    ensurePwaServiceWorker();

    const checkStandalone = () => {
      try {
        return (
          window.matchMedia('(display-mode: standalone)').matches ||
          window.matchMedia('(display-mode: minimal-ui)').matches ||
          (window.navigator as unknown as { standalone?: boolean }).standalone === true
        );
      } catch {
        return false;
      }
    };

    const standaloneNow = checkStandalone();
    const iframeNow = checkIsInIframe();
    const infoNow = detectPlatform();
    setIsInstalled(standaloneNow);
    setIsInIframe(iframeNow);
    setDeviceInfo(infoNow);

    if (window.__rgfDeferredPwaPrompt) {
      setDeferredPrompt(window.__rgfDeferredPwaPrompt);
    }

    let checkTimer: ReturnType<typeof setTimeout> | null = null;
    if (!standaloneNow && !iframeNow && !infoNow.isIOS && !window.__rgfDeferredPwaPrompt) {
      setIsCheckingPrompt(true);
      checkTimer = setTimeout(() => {
        setIsCheckingPrompt(false);
      }, 2200);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const evt = e as BeforeInstallPromptEvent;
      window.__rgfDeferredPwaPrompt = evt;
      setDeferredPrompt(evt);
      setIsCheckingPrompt(false);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setIsCheckingPrompt(false);
      window.__rgfDeferredPwaPrompt = null;
    };

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const handleDisplayChange = () => {
      setIsInstalled(checkStandalone());
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    mediaQuery.addEventListener?.('change', handleDisplayChange);

    return () => {
      if (checkTimer) clearTimeout(checkTimer);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      mediaQuery.removeEventListener?.('change', handleDisplayChange);
    };
  }, []);

  const install = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const activePrompt =
      deferredPrompt || (typeof window !== 'undefined' ? window.__rgfDeferredPwaPrompt : null);
    if (!activePrompt) return 'unavailable';
    try {
      await activePrompt.prompt();
      const { outcome } = await activePrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
        window.__rgfDeferredPwaPrompt = null;
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      return 'unavailable';
    }
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isCheckingPrompt,
    isIOS: deviceInfo.isIOS,
    isAndroid: deviceInfo.isAndroid,
    isInAppBrowser: deviceInfo.isInAppBrowser,
    platform: deviceInfo.platform,
    isInIframe,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

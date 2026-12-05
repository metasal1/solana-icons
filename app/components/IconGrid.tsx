'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import type { Icon } from '../lib/icon-type';
import { categoryLabel } from '../lib/category-label';

import { svgToPngBlob, downloadAsImage, downloadSvgFile, fetchSvg } from '../lib/svg-utils';
import { iconHref } from '../lib/icon-slug';

function LazyIcon({ icon, onClick }: { icon: Icon; onClick: () => void }) {
  const [isVisible, setIsVisible] = useState(false);
  const [svgContent, setSvgContent] = useState<string>('');
  const [busy, setBusy] = useState<'svg' | 'png' | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '100px' }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (isVisible && !svgContent && icon.path) {
      fetchSvg(icon.path)
        .then(setSvgContent)
        .catch(() => setSvgContent('<svg></svg>'));
    }
  }, [isVisible, svgContent, icon.path]);

  const onSvg = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!svgContent) return;
    setBusy('svg');
    try {
      downloadSvgFile(svgContent, icon.name);
    } finally {
      setBusy(null);
    }
  };

  const onPng = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!svgContent) return;
    setBusy('png');
    try {
      const blob = await svgToPngBlob(svgContent, 256, 'transparent');
      if (blob) await downloadAsImage(blob, `${icon.name}-256.png`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div ref={ref} className="relative group flex flex-col">
      <div
        onClick={onClick}
        className="aspect-square bg-gray-100 dark:bg-gray-900/30 border border-gray-200 dark:border-gray-800/50 rounded-lg transition-all duration-200 cursor-pointer relative group-hover:scale-105 group-hover:border-purple-400 dark:group-hover:border-purple-600 group-hover:shadow-lg"
      >
        <div className="absolute inset-0 flex items-center justify-center p-2">
          {svgContent ? (
            <div
              className="w-full h-full max-w-[32px] max-h-[32px] [&>svg]:w-full [&>svg]:h-full [&>svg]:object-contain"
              dangerouslySetInnerHTML={{ __html: svgContent }}
            />
          ) : (
            <div className="w-8 h-8 bg-gray-200 dark:bg-gray-800 rounded animate-pulse" />
          )}
        </div>
        <div className="absolute inset-x-0 bottom-0 p-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={onSvg}
            disabled={!svgContent || busy !== null}
            className="flex-1 text-[9px] font-bold tracking-wide py-0.5 rounded bg-white/95 dark:bg-gray-800/95 text-gray-800 dark:text-white border border-gray-200 dark:border-gray-700 hover:bg-purple-600 hover:text-white hover:border-purple-500"
          >
            {busy === 'svg' ? '…' : 'SVG'}
          </button>
          <button
            type="button"
            onClick={onPng}
            disabled={!svgContent || busy !== null}
            className="flex-1 text-[9px] font-bold tracking-wide py-0.5 rounded bg-white/95 dark:bg-gray-800/95 text-gray-800 dark:text-white border border-gray-200 dark:border-gray-700 hover:bg-emerald-600 hover:text-white hover:border-emerald-500"
          >
            {busy === 'png' ? '…' : 'PNG'}
          </button>
        </div>
      </div>
      <div className="mt-1.5 px-0.5">
        <a
          href={iconHref(icon)}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
            e.preventDefault();
            onClick();
          }}
          className="text-[10px] text-gray-600 dark:text-gray-400 truncate block hover:text-purple-500"
        >
          {icon.name}
        </a>
      </div>
    </div>
  );
}

export function IconGrid({ icons }: { icons: Icon[] }) {
  const [copied, setCopied] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [selectedSvg, setSelectedSvg] = useState<string>('');
  const [pngSize, setPngSize] = useState<128 | 256 | 512>(512);
  const [pngBg, setPngBg] = useState<'transparent' | 'white' | 'dark'>('transparent');
  const [downloading, setDownloading] = useState<'svg' | 'png' | null>(null);

  const [linkCopied, setLinkCopied] = useState(false);
  // True when the current modal owns a history entry we pushed (so Close can go back).
  const pushedRef = useRef(false);

  const selectedIcon = selectedIndex !== null ? icons[selectedIndex] : null;

  const openModal = useCallback(
    async (icon: Icon) => {
      const idx = icons.findIndex((i) => i.path === icon.path);
      setSelectedIndex(idx >= 0 ? idx : 0);
      setSelectedSvg('');
      setLinkCopied(false);
      if (!pushedRef.current) {
        window.history.pushState(null, '', iconHref(icon));
        pushedRef.current = true;
      } else {
        window.history.replaceState(null, '', iconHref(icon));
      }
      if (icon.path) {
        try {
          setSelectedSvg(await fetchSvg(icon.path));
        } catch {
          setSelectedSvg('');
        }
      }
    },
    [icons]
  );

  const loadAtIndex = useCallback(
    async (idx: number, updateUrl = true) => {
      if (idx < 0 || idx >= icons.length) return;
      setSelectedIndex(idx);
      setSelectedSvg('');
      setCopied(false);
      setLinkCopied(false);
      const icon = icons[idx];
      if (icon && updateUrl) window.history.replaceState(null, '', iconHref(icon));
      if (icon?.path) {
        try {
          setSelectedSvg(await fetchSvg(icon.path));
        } catch {
          setSelectedSvg('');
        }
      }
    },
    [icons]
  );

  const goPrev = useCallback(() => {
    if (selectedIndex === null || icons.length === 0) return;
    void loadAtIndex((selectedIndex - 1 + icons.length) % icons.length);
  }, [selectedIndex, icons.length, loadAtIndex]);

  const goNext = useCallback(() => {
    if (selectedIndex === null || icons.length === 0) return;
    void loadAtIndex((selectedIndex + 1) % icons.length);
  }, [selectedIndex, icons.length, loadAtIndex]);

  const resetModal = useCallback(() => {
    setSelectedIndex(null);
    setSelectedSvg('');
    setCopied(false);
    setLinkCopied(false);
  }, []);

  const closeModal = useCallback(() => {
    if (pushedRef.current) {
      // Pop the deep-link history entry; the popstate handler below resets the modal.
      pushedRef.current = false;
      window.history.back();
    }
    resetModal();
  }, [resetModal]);

  // Browser back/forward: keep the modal in sync with the URL.
  useEffect(() => {
    const onPop = () => {
      const m = window.location.pathname.match(/^\/icon\/([^/]+)\/([^/]+)\/?$/);
      if (!m) {
        pushedRef.current = false;
        resetModal();
        return;
      }
      const category = decodeURIComponent(m[1]);
      const name = decodeURIComponent(m[2]);
      const idx = icons.findIndex((i) => i.category === category && i.name === name);
      if (idx >= 0) {
        pushedRef.current = true;
        void loadAtIndex(idx, false);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [icons, resetModal, loadAtIndex]);

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedIndex, closeModal, goPrev, goNext]);

  const copyToClipboard = async (svg: string) => {
    await navigator.clipboard.writeText(svg);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const copyLink = async () => {
    if (!selectedIcon) return;
    await navigator.clipboard.writeText(`${window.location.origin}${iconHref(selectedIcon)}`);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const onDownloadSvg = () => {
    if (!selectedSvg || !selectedIcon) return;
    setDownloading('svg');
    try {
      downloadSvgFile(selectedSvg, selectedIcon.name);
    } finally {
      setDownloading(null);
    }
  };

  const onDownloadPng = async () => {
    if (!selectedSvg || !selectedIcon) return;
    setDownloading('png');
    try {
      const blob = await svgToPngBlob(selectedSvg, pngSize, pngBg);
      if (blob) {
        const suffix = pngBg === 'transparent' ? '' : `-${pngBg}`;
        await downloadAsImage(blob, `${selectedIcon.name}-${pngSize}${suffix}.png`);
      }
    } finally {
      setDownloading(null);
    }
  };

  const positionLabel = useMemo(() => {
    if (selectedIndex === null) return '';
    return `${selectedIndex + 1} / ${icons.length}`;
  }, [selectedIndex, icons.length]);

  return (
    <>
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-3">
        {icons.map((icon) => (
          <LazyIcon key={icon.path} icon={icon} onClick={() => openModal(icon)} />
        ))}
      </div>

      {selectedIcon && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={closeModal}
        >
          <button
            type="button"
            aria-label="Previous icon"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-10 p-3 rounded-full bg-white/90 dark:bg-gray-800/90 border border-gray-200 dark:border-gray-700 shadow-lg hover:bg-purple-600 hover:text-white hover:border-purple-500 transition text-gray-700 dark:text-gray-200"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            type="button"
            aria-label="Next icon"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-10 p-3 rounded-full bg-white/90 dark:bg-gray-800/90 border border-gray-200 dark:border-gray-700 shadow-lg hover:bg-purple-600 hover:text-white hover:border-purple-500 transition text-gray-700 dark:text-gray-200"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>

          <div
            className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-md w-full p-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeModal}
              className="absolute top-4 right-4 p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition"
              aria-label="Close"
            >
              <svg className="w-5 h-5 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <div className="flex flex-col items-center mb-6">
              <div className="w-32 h-32 bg-gray-100 dark:bg-gray-800 rounded-2xl flex items-center justify-center mb-4">
                {selectedSvg ? (
                  <div
                    className="w-24 h-24 [&>svg]:w-full [&>svg]:h-full [&>svg]:object-contain"
                    dangerouslySetInnerHTML={{ __html: selectedSvg }}
                  />
                ) : (
                  <div className="w-24 h-24 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                )}
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{selectedIcon.name}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">{categoryLabel(selectedIcon.category)}</p>
              {(selectedIcon.url || selectedIcon.brandKit) && (
                <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
                  {selectedIcon.url && (
                    <a
                      href={selectedIcon.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-purple-600 dark:text-purple-400 hover:underline"
                    >
                      Official site ↗
                    </a>
                  )}
                  {selectedIcon.brandKit && (
                    <a
                      href={selectedIcon.brandKit}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-purple-600 dark:text-purple-400 hover:underline"
                    >
                      Brand kit ↗
                    </a>
                  )}
                </div>
              )}
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 tabular-nums">{positionLabel} · ← →</p>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-3">
              <button
                type="button"
                onClick={onDownloadSvg}
                disabled={!selectedSvg || downloading !== null}
                className="px-4 py-3.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition flex items-center justify-center gap-2 font-semibold disabled:opacity-50"
              >
                SVG
              </button>
              <button
                type="button"
                onClick={onDownloadPng}
                disabled={!selectedSvg || downloading !== null}
                className="px-4 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition flex items-center justify-center gap-2 font-semibold disabled:opacity-50"
              >
                {downloading === 'png' ? '…' : 'PNG'}
              </button>
            </div>

            <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-3 space-y-2 mb-2">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">PNG options</p>
              <div className="flex flex-wrap gap-1.5">
                {([128, 256, 512] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setPngSize(s)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                      pngSize === s
                        ? 'bg-emerald-600 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {s}px
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['transparent', 'Clear'],
                    ['white', 'White'],
                    ['dark', 'Dark'],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setPngBg(value)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                      pngBg === value
                        ? 'bg-emerald-600 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => copyToClipboard(selectedSvg)}
              disabled={!selectedSvg}
              className="w-full px-4 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-800 dark:text-white rounded-lg text-sm font-medium disabled:opacity-50"
            >
              {copied ? 'Copied SVG' : 'Copy SVG'}
            </button>

            <div className="grid grid-cols-2 gap-2 mt-2">
              <button
                type="button"
                onClick={copyLink}
                className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-800 dark:text-white rounded-lg text-sm font-medium"
              >
                {linkCopied ? 'Copied link' : 'Copy link'}
              </button>
              <a
                href={iconHref(selectedIcon)}
                className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-800 dark:text-white rounded-lg text-sm font-medium text-center"
              >
                Open page ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

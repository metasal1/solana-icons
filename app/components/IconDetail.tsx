'use client';

import { useEffect, useState } from 'react';
import type { Icon } from '../lib/icon-type';
import { svgToPngBlob, downloadAsImage, downloadSvgFile, fetchSvg } from '../lib/svg-utils';
import { iconAbsoluteUrl } from '../lib/icon-slug';

export function IconDetailActions({ icon }: { icon: Icon }) {
  const [svg, setSvg] = useState('');
  const [copied, setCopied] = useState<'svg' | 'link' | null>(null);
  const [pngSize, setPngSize] = useState<128 | 256 | 512>(512);
  const [pngBg, setPngBg] = useState<'transparent' | 'white' | 'dark'>('transparent');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    fetchSvg(icon.path)
      .then((t) => live && setSvg(t))
      .catch(() => live && setSvg(''));
    return () => {
      live = false;
    };
  }, [icon.path]);

  const flash = (what: 'svg' | 'link') => {
    setCopied(what);
    setTimeout(() => setCopied(null), 2000);
  };

  const onPng = async () => {
    if (!svg) return;
    setBusy(true);
    try {
      const blob = await svgToPngBlob(svg, pngSize, pngBg);
      if (blob) {
        const suffix = pngBg === 'transparent' ? '' : `-${pngBg}`;
        await downloadAsImage(blob, `${icon.name}-${pngSize}${suffix}.png`);
      }
    } finally {
      setBusy(false);
    }
  };

  const pill = (active: boolean) =>
    `px-2.5 py-1 rounded-md text-xs font-medium transition ${
      active ? 'bg-emerald-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
    }`;

  return (
    <div className="w-full">
      <div className="grid grid-cols-2 gap-2 mb-3">
        <button
          type="button"
          onClick={() => svg && downloadSvgFile(svg, icon.name)}
          disabled={!svg}
          className="px-4 py-3.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition font-semibold disabled:opacity-50"
        >
          Download SVG
        </button>
        <button
          type="button"
          onClick={onPng}
          disabled={!svg || busy}
          className="px-4 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition font-semibold disabled:opacity-50"
        >
          {busy ? '…' : 'Download PNG'}
        </button>
      </div>

      <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-3 space-y-2 mb-3">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">PNG options</p>
        <div className="flex flex-wrap gap-1.5">
          {([128, 256, 512] as const).map((s) => (
            <button key={s} type="button" onClick={() => setPngSize(s)} className={pill(pngSize === s)}>
              {s}px
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {([['transparent', 'Clear'], ['white', 'White'], ['dark', 'Dark']] as const).map(([v, label]) => (
            <button key={v} type="button" onClick={() => setPngBg(v)} className={pill(pngBg === v)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={!svg}
          onClick={async () => {
            await navigator.clipboard.writeText(svg);
            flash('svg');
          }}
          className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-800 dark:text-white rounded-lg text-sm font-medium disabled:opacity-50"
        >
          {copied === 'svg' ? 'Copied SVG' : 'Copy SVG'}
        </button>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(iconAbsoluteUrl(icon));
            flash('link');
          }}
          className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-800 dark:text-white rounded-lg text-sm font-medium"
        >
          {copied === 'link' ? 'Copied link' : 'Copy link'}
        </button>
      </div>
    </div>
  );
}

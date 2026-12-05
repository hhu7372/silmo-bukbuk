import { useEffect, useRef } from 'react';
import { ADS } from '../config/site';
import { cx } from './ui';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * 광고 스크립트는 실제 광고 단위가 화면에 나올 때만 불러옴.
 * (타이머·설정·채점 같은 도구 화면에는 광고 코드 자체가 없도록 — 애드센스 '행동 목적 화면' 정책)
 */
function loadAdScript() {
  if (!ADS.client || document.querySelector('script[data-adsbygoogle]')) return;
  const s = document.createElement('script');
  s.async = true;
  s.crossOrigin = 'anonymous';
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADS.client}`;
  s.dataset.adsbygoogle = '1';
  document.head.appendChild(s);
}

/** AdSense 광고 단위. 게시자 ID와 슬롯 ID가 설정되지 않았으면 자리표시자를 보여줌 */
export function AdSlot({ label, slot, className, size }: { label: string; slot: string; className?: string; size?: [number, number] }) {
  const pushed = useRef(false);
  const live = Boolean(ADS.client && slot);
  useEffect(() => {
    if (!live || pushed.current) return;
    pushed.current = true;
    loadAdScript();
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      /* 광고 차단기 등 */
    }
  }, [live]);

  if (live) {
    return (
      <div className={cx('overflow-hidden', className)}>
        {size ? (
          <ins className="adsbygoogle mx-auto" style={{ display: 'block', width: size[0], height: size[1] }} data-ad-client={ADS.client} data-ad-slot={slot} />
        ) : (
          <ins
            className="adsbygoogle"
            style={{ display: 'block', width: '100%', height: '100%' }}
            data-ad-client={ADS.client}
            data-ad-slot={slot}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        )}
      </div>
    );
  }
  return (
    <div
      className={cx('flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-center text-slate-400', className)}
      data-ad-slot={label}
    >
      <span className="text-[10px] font-bold uppercase tracking-widest">Advertisement</span>
      <span className="mt-1 text-xs font-semibold">{label}</span>
    </div>
  );
}

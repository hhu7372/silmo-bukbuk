import { ArrowLeft, BarChart3, Moon, Sun, Timer, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import { SITE } from '../config/site';
import { useApp } from '../context/AppContext';
import { cx } from './ui';

export type NavTab = 'home' | 'history' | 'account';

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  short: string;
  icon: ReactNode;
}> = [
  { id: 'home', label: '타이머 홈', short: '홈', icon: <Timer size={20} /> },
  {
    id: 'history',
    label: '누적 기록 및 오답 통계',
    short: '누적 기록',
    icon: <BarChart3 size={20} />,
  },
  {
    id: 'account',
    label: '내 계정 · 설정',
    short: '내 계정',
    icon: <UserRound size={20} />,
  },
];

function Header({ onBack, onAccount, tab, onTab, showNav }: { onBack?: () => void; onAccount?: () => void; tab: NavTab; onTab: (t: NavTab) => void; showNav: boolean }) {
  const { isPro, user, isDark, setTheme, authEnabled, openLogin } = useApp();
  return (
    <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 items-center gap-2">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="-ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100"
              aria-label="뒤로가기"
              title="뒤로가기"
            >
              <ArrowLeft size={22} />
            </button>
          )}
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-8 w-8 shrink-0" width={32} height={32} />
          <div className="min-w-0 leading-tight">
            <div className="truncate text-base font-black tracking-tight text-slate-900">실모벅벅</div>
            <div className="truncate text-[11px] text-slate-500">모의고사 타이머{user ? ` · ${user.name}님` : ''}</div>
          </div>
        </div>
        {showNav && (
          <nav className="hidden items-center gap-1 lg:flex" aria-label="주요 메뉴">
            {NAV_ITEMS.map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => onTab(it.id)}
                aria-current={tab === it.id ? 'page' : undefined}
                className={cx(
                  'rounded-full px-4 py-2 text-sm font-bold transition',
                  tab === it.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                )}
              >
                {it.label}
              </button>
            ))}
          </nav>
        )}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
            aria-label={isDark ? '라이트 모드로' : '다크 모드로'}
            title={isDark ? '라이트 모드로' : '다크 모드로'}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {SITE.betaFree ? (
            <span
              className="hidden shrink-0 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 sm:inline"
              title="베타 기간에는 모든 기능을 무료로 쓸 수 있습니다"
            >
              BETA · 전 기능 무료
            </span>
          ) : isPro ? (
            <span className="shrink-0 rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-black text-amber-700">PRO</span>
          ) : null}
          {authEnabled &&
            (user ? (
              <button
                type="button"
                onClick={onAccount}
                className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-900 text-sm font-black text-white"
                aria-label="내 계정"
                title={user.name}
              >
                {user.avatarUrl ? <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" /> : user.name.slice(0, 1)}
              </button>
            ) : (
              <button type="button" onClick={openLogin} className="shrink-0 rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white">
                로그인
              </button>
            ))}
        </div>
      </div>
    </header>
  );
}

function BottomNav({ tab, onTab }: { tab: NavTab; onTab: (t: NavTab) => void }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="mx-auto grid h-16 max-w-3xl grid-cols-3">
        {NAV_ITEMS.map((it) => (
          <button
            key={it.id}
            type="button"
            onClick={() => onTab(it.id)}
            className={cx(
              'flex flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold sm:text-xs',
              tab === it.id ? 'text-blue-700' : 'text-slate-500 hover:text-slate-800',
            )}
          >
            {it.icon}
            <span className="truncate">{it.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}

export function Layout({
  children,
  tab,
  onTab,
  onBack,
  onFeedback,
  wide,
  showNav,
  immersive,
}: {
  children: ReactNode;
  tab: NavTab;
  onTab: (t: NavTab) => void;
  onBack?: () => void;
  onFeedback?: (kind: 'feedback' | 'inquiry') => void;
  /** 홈처럼 2단 배치가 필요한 화면: 넓게 */
  wide?: boolean;
  showNav: boolean;
  /** 시험 진행 화면 등 */
  immersive?: boolean;
}) {
  const { isPro } = useApp();
  // 앱 화면(타이머·시험·채점·기록·설정)에는 광고를 넣지 않음.
  // 광고는 글이 있는 가이드·소개 페이지(scripts/guides.ts)에서만 나옴 — 애드센스 '게시자 콘텐츠 없는 화면' 정책
  // 하단 여백: 네비(64px)
  const bottomPad = immersive ? 'pb-3' : showNav ? 'pb-20 lg:pb-8' : 'pb-6';

  return (
    <div className={cx('app-root min-h-screen', immersive && isPro ? 'bg-slate-950' : 'bg-slate-100')}>
      {/* 시험 화면은 시계와 풀이 버튼만 보이도록 상단 바를 숨김 */}
      {!immersive && <Header onBack={onBack} onAccount={() => onTab('account')} tab={tab} onTab={onTab} showNav={showNav} />}
      <div className="mx-auto flex w-full max-w-[1440px] justify-center gap-6 lg:px-4">
        <main
          className={cx(
            'mx-auto w-full min-w-0 px-4',
            immersive ? 'pt-3' : 'pt-4 sm:pt-6',
            immersive ? 'max-w-3xl lg:max-w-6xl' : wide ? 'max-w-3xl lg:max-w-5xl' : 'max-w-3xl',
            bottomPad,
          )}
        >
          {children}
          {showNav && (
            <footer className="mt-10 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
              <span>
                © {new Date().getFullYear()} {SITE.name}
              </span>
              {import.meta.env.VITE_HAS_GUIDES && (
                <a href="./guide/" className="underline-offset-2 hover:text-slate-600 hover:underline">
                  수능 가이드
                </a>
              )}
              {import.meta.env.VITE_HAS_ABOUT && (
                <a href="./about/" className="underline-offset-2 hover:text-slate-600 hover:underline">
                  소개
                </a>
              )}
              <a href="./privacy.html" className="underline-offset-2 hover:text-slate-600 hover:underline">
                개인정보 처리방침
              </a>
              <a href="./terms.html" className="underline-offset-2 hover:text-slate-600 hover:underline">
                이용약관
              </a>
              {onFeedback && (
                <>
                  <button type="button" onClick={() => onFeedback('feedback')} className="underline-offset-2 hover:text-slate-600 hover:underline">
                    의견 보내기
                  </button>
                  <button type="button" onClick={() => onFeedback('inquiry')} className="underline-offset-2 hover:text-slate-600 hover:underline">
                    문의하기
                  </button>
                </>
              )}
              {SITE.betaFree && <span>베타 서비스</span>}
            </footer>
          )}
        </main>
      </div>
      {showNav && <BottomNav tab={tab} onTab={onTab} />}
    </div>
  );
}

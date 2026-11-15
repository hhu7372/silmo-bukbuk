import { BarChart3, CheckCircle2, ChevronLeft, ChevronRight, ClipboardCheck, Clock, ListOrdered, Moon, PauseCircle, Sparkles, Timer, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useApp } from '../context/AppContext';
import { SITE } from '../config/site';
import { cx } from './ui';

interface Step {
  eyebrow: string;
  title: string;
  body: ReactNode;
  /** 일러스트 영역 배경 */
  tint: string;
  visual: ReactNode;
}

function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="inline-flex min-w-[1.75rem] items-center justify-center rounded-md border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-700 shadow-sm">{children}</kbd>;
}

/** 시험 화면의 문항 그리드 축소판 */
function MiniGrid() {
  const cls: Record<string, string> = { done: 'bg-emerald-500 text-white', now: 'bg-blue-600 text-white ring-2 ring-blue-300', hold: 'bg-orange-400 text-white', todo: 'bg-white text-slate-400' };
  const cells = ['done', 'done', 'hold', 'done', 'now', 'todo', 'todo', 'todo', 'todo', 'todo'];
  return (
    <div className="grid grid-cols-10 gap-1">
      {cells.map((c, i) => (
        <span key={i} className={cx('flex h-6 items-center justify-center rounded text-[10px] font-bold', cls[c])}>
          {i + 1}
        </span>
      ))}
    </div>
  );
}

function buildSteps(authEnabled: boolean): Step[] {
  return [
    {
      eyebrow: '환영해요',
      title: '실전처럼 풀고, 시간까지 남기는 모의고사 타이머',
      body: '실모벅벅은 실제 수능 시간표대로 흐르는 시계로 모의고사를 풀고, 문항마다 걸린 시간과 오답을 기록해 내 약점을 찾아주는 서비스예요. 회원가입 없이 바로 쓸 수 있어요.',
      tint: 'bg-slate-900',
      visual: (
        <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-bold text-white/90">
          {[
            [<Clock key="c" size={20} />, '실제 시각 시계'],
            [<Timer key="t" size={20} />, '문항별 시간'],
            [<ClipboardCheck key="g" size={20} />, '자동 채점'],
          ].map(([icon, label], i) => (
            <div key={i} className="flex flex-col items-center gap-1.5 rounded-xl bg-white/10 px-2 py-3">
              {icon}
              {label}
            </div>
          ))}
        </div>
      ),
    },
    {
      eyebrow: '1단계 · 응시',
      title: '과목을 누르면 바로 시작할 수 있어요',
      body: '홈에서 과목 카드를 누르고 "시험 시작"만 누르면 돼요. 시계는 수능 표준형·교실 벽걸이형 중 고를 수 있고, 준비령부터 시작하면 소리와 안내 방송까지 실전 그대로예요.',
      tint: 'bg-blue-600',
      visual: (
        <div className="space-y-2">
          <div className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
              <Clock size={18} />
            </span>
            <span className="min-w-0 flex-1 text-left">
              <span className="block text-sm font-black text-slate-900">
                국어 <span className="text-[11px] font-semibold text-slate-400">1교시</span>
              </span>
              <span className="block text-[11px] text-slate-500">08:40 ~ 10:00 · 80분 · 45문항</span>
            </span>
            <ChevronRight size={16} className="text-slate-300" />
          </div>
          <div className="flex h-9 items-center justify-center gap-1.5 rounded-xl bg-slate-900 text-xs font-black text-white">▶ 시험 시작</div>
        </div>
      ),
    },
    {
      eyebrow: '2단계 · Pro 모드',
      title: '한 문제 끝날 때마다 "풀이 완료"',
      body: (
        <>
          Pro 모드를 켜면 문항마다 걸린 시간이 쌓여요. 막히면 <b>보류</b>로 넘기고 나중에 돌아와도, 나눠 푼 시간까지 따로 기록돼요. 시계를 눌러도 풀이 완료가 되고, 화작·언매처럼 푸는 순서도 미리 정할 수 있어요.
          {SITE.betaFree ? ' 베타 기간에는 누구나 무료예요.' : ' 로그인하면 10회 무료, Pro 이용권은 무제한이에요.'}
        </>
      ),
      tint: 'bg-emerald-600',
      visual: (
        <div className="space-y-2">
          <MiniGrid />
          <div className="grid grid-cols-[3fr_4fr] gap-2">
            <div className="flex items-center justify-center gap-1 rounded-xl border-2 border-orange-300 bg-orange-50 py-2 text-xs font-bold text-orange-700">
              <PauseCircle size={14} /> 보류
            </div>
            <div className="flex items-center justify-center gap-1 rounded-xl bg-blue-600 py-2 text-xs font-black text-white">
              <CheckCircle2 size={14} /> 풀이 완료
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 [@media(hover:none)]:hidden">
            <span>
              <Kbd>Space</Kbd> 완료
            </span>
            <span>
              <Kbd>→</Kbd> 보류
            </span>
            <span>
              <Kbd>←</Kbd> 최근 보류
            </span>
          </div>
        </div>
      ),
    },
    {
      eyebrow: '3단계 · 채점과 분석',
      title: '정답과 내 답을 한 줄로 넣으면 끝',
      body: (
        <>
          시험이 끝나면 정답과 내 답을 "12345 51512"처럼 입력하세요. 자동으로 채점되고 틀린 문항만 모아서 보여줘요. 기록이 쌓이면 파트별 오답률과 시간을 가장 많이 쓴 문항, 회차별 추이를 볼 수 있어요.
          {authEnabled ? ' 로그인하면 휴대폰·태블릿·PC에서 같은 기록을 이어 봐요.' : ' 기록은 이 기기의 브라우저에 저장돼요.'}
        </>
      ),
      tint: 'bg-violet-600',
      visual: (
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 font-mono text-xs shadow-sm">
            <span className="w-8 font-sans text-[11px] font-semibold text-slate-500">정답</span>12345 51512 31312
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 font-mono text-xs shadow-sm">
            <span className="w-8 font-sans text-[11px] font-semibold text-slate-500">내 답</span>12345 5151<span className="rounded bg-red-100 px-0.5 font-bold text-red-600">3</span> 31312
          </div>
          <div className="flex items-center justify-between rounded-lg bg-slate-900 px-3 py-2 text-xs text-white">
            <span>
              <b className="text-sm">44/45</b> 정답 · <b className="text-sm">97</b>점
            </span>
            <span className="flex items-center gap-1 text-[11px] text-white/70">
              <BarChart3 size={13} /> 누적 통계에 쌓임
            </span>
          </div>
        </div>
      ),
    },
    {
      eyebrow: '준비 끝',
      title: '처음엔 예시 기록으로 둘러보세요',
      body: (
        <>
          [누적 기록] 탭의 <b>"예시 데이터 채우기"</b>를 누르면 8회분 샘플로 통계 화면을 미리 볼 수 있어요. 이 안내는 [내 계정 · 설정 → 사용법 다시 보기]에서 언제든 다시 열 수 있어요.
        </>
      ),
      tint: 'bg-amber-500',
      visual: (
        <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-700">
          <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 shadow-sm">
            <ListOrdered size={15} className="text-blue-600" /> 풀이 순서 지정
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 shadow-sm">
            <Sparkles size={15} className="text-amber-500" /> 결과 카드 공유
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 shadow-sm">
            <BarChart3 size={15} className="text-violet-600" /> 파트별 오답률
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 shadow-sm">
            <Moon size={15} className="text-slate-600" /> 다크 모드
          </div>
        </div>
      ),
    },
  ];
}

export function Tutorial() {
  const { tutorialOpen, closeTutorial, authEnabled } = useApp();
  const [i, setI] = useState(0);
  const steps = buildSteps(authEnabled);

  useEffect(() => {
    if (tutorialOpen) setI(0);
  }, [tutorialOpen]);

  useEffect(() => {
    if (!tutorialOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeTutorial();
      if (e.key === 'ArrowRight') setI((v) => Math.min(steps.length - 1, v + 1));
      if (e.key === 'ArrowLeft') setI((v) => Math.max(0, v - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tutorialOpen, closeTutorial, steps.length]);

  if (!tutorialOpen) return null;
  const step = steps[i];
  const last = i === steps.length - 1;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4">
      <div role="dialog" aria-modal aria-labelledby="tutorial-title" className="w-full max-w-md overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        {/* 일러스트 영역 */}
        <div className={cx('relative px-5 pb-5 pt-4 text-white transition-colors', step.tint)}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-wide text-white/70">{step.eyebrow}</span>
            <button type="button" onClick={closeTutorial} className="-mr-2 rounded-full p-1.5 text-white/70 hover:bg-white/15 hover:text-white" aria-label="안내 닫기">
              <X size={20} />
            </button>
          </div>
          <div className="mt-3 rounded-2xl bg-white/10 p-3 backdrop-blur-sm">
            <div className={cx(step.tint === 'bg-slate-900' ? '' : 'rounded-xl bg-slate-100 p-2.5 text-slate-800')}>{step.visual}</div>
          </div>
        </div>

        <div className="px-5 pb-3 pt-4">
          <h2 id="tutorial-title" className="text-lg font-black leading-snug text-slate-900">
            {step.title}
          </h2>
          <p className="mt-1.5 min-h-[88px] text-sm leading-relaxed text-slate-600">{step.body}</p>
        </div>

        {/* 진행 표시 */}
        <div className="flex items-center gap-1 px-5">
          {steps.map((_, k) => (
            <button key={k} type="button" onClick={() => setI(k)} aria-label={`${k + 1}단계로`} className="flex-1 py-2">
              <span className={cx('block h-1 rounded-full transition-colors', k <= i ? 'bg-slate-900' : 'bg-slate-200')} />
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-1">
          {i === 0 ? (
            <button type="button" onClick={closeTutorial} className="h-11 rounded-xl px-3 text-sm font-semibold text-slate-500 hover:bg-slate-100">
              건너뛰기
            </button>
          ) : (
            <button type="button" onClick={() => setI(i - 1)} className="flex h-11 items-center gap-1 rounded-xl px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100">
              <ChevronLeft size={16} /> 이전
            </button>
          )}
          <button
            type="button"
            autoFocus
            onClick={() => (last ? closeTutorial() : setI(i + 1))}
            className="ml-auto flex h-11 items-center gap-1 rounded-xl bg-slate-900 px-5 text-sm font-bold text-white"
          >
            {last ? '시작하기' : '다음'} {!last && <ChevronRight size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
}

import { AlarmClock, ArrowLeft, ArrowLeftRight, ChevronDown, Clock3, Crown, Gauge, Hourglass, ListOrdered, Lock, Play, SlidersHorizontal, Watch } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { canUseExp, getExpAccess } from '../lib/expQuota';
import { useMemo, useState } from 'react';
import { AnalogClock } from '../components/AnalogClock';
import { Card, ChoiceGroup, SectionTitle, Segmented, Toggle, cx } from '../components/ui';
import { getExamConfig, getSubject, subjectLabel } from '../data/examConfigData';
import { examAudio } from '../lib/audio';
import { minToHM } from '../lib/time';
import { clampWait, MAX_CUSTOM_WAIT_MIN, resolveTiming, WAIT_OPTION_LABELS, WAIT_OPTIONS, waitMinutes } from '../lib/timing';
import { loadPref, savePref } from '../repository/resultRepository';
import { ListeningSetup } from '../components/ListeningSetup';
import { QuestionOrderPicker } from '../components/QuestionOrderPicker';
import { completeOrder, isDefaultOrder, parseRanges, sectionsOrder, type OrderMode } from '../lib/questionOrder';
import { listeningPlayer, type StoredListening } from '../lib/listening';
import type { ClockModel, ClockType, ExamSettings, TimeMode, WaitOption } from '../types';

interface StoredPrefs {
  clockType: ClockType;
  timeMode: TimeMode;
  clockModel: ClockModel;
  waitOption: WaitOption;
  customWaitMin: number;
  clockSide: 'left' | 'right';
  /** 과목별 듣기 음원 사용 여부 */
  listeningOn: Record<string, boolean>;
  /** 과목별 풀이 순서 설정 */
  orders: Record<string, { mode: OrderMode; sectionIds: string[]; customText: string }>;
  visualAlert: boolean;
  soundAlert: boolean;
  expMode: boolean;
  electives: Record<string, string>;
  subModes: Record<string, string>;
  /** 과목별 사용자 지정 문항 수 (문항 수 조정 가능한 시험) */
  questionCounts: Record<string, number>;
}

const DEFAULT_PREFS: StoredPrefs = {
  clockType: 'analog',
  timeMode: 'real',
  clockModel: 'A',
  waitOption: 'prep',
  customWaitMin: 10,
  clockSide: 'left',
  listeningOn: {},
  orders: {},
  visualAlert: true,
  soundAlert: false,
  expMode: true,
  electives: {},
  subModes: {},
  questionCounts: {},
};

const MODEL_NAMES: Record<ClockModel, string> = {
  A: '수능 표준형',
  B: '교실 벽걸이형',
};

/** 이전 버전에 저장된 설정(다크 시계, 1/3분·입실 대기 등)을 현재 옵션으로 보정 */
function normalizePrefs(p: StoredPrefs): StoredPrefs {
  const clockModel: ClockModel = p.clockModel === 'B' ? 'B' : 'A';
  const waitOption: WaitOption = p.waitOption === 'none' || p.waitOption === 'prep' || p.waitOption === 'custom' ? p.waitOption : 'prep';
  return {
    ...p,
    clockModel,
    waitOption,
    customWaitMin: clampWait(p.customWaitMin ?? DEFAULT_PREFS.customWaitMin),
    questionCounts: p.questionCounts ?? {},
    clockSide: p.clockSide === 'right' ? 'right' : 'left',
    listeningOn: p.listeningOn ?? {},
    orders: p.orders ?? {},
  };
}

export function SetupScreen({
  examId,
  subjectId,
  onBack,
  onStart,
  onOpenAccount,
}: {
  examId: string;
  subjectId: string;
  onBack: () => void;
  onStart: (s: ExamSettings) => void;
  onOpenAccount: () => void;
}) {
  const config = getExamConfig(examId);
  const subject = getSubject(examId, subjectId);
  const [prefs, setPrefs] = useState<StoredPrefs>(() => normalizePrefs(loadPref('setup-prefs', DEFAULT_PREFS)));
  const [starting, setStarting] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [listeningTrack, setListeningTrack] = useState<StoredListening | null>(null);
  const { user, entitlement, openLogin, consumeExp } = useApp();
  const expAccess = getExpAccess(user, entitlement);
  const [expError, setExpError] = useState('');
  const expAllowed = canUseExp(expAccess);
  const expOn = prefs.expMode && expAllowed;

  const subModeId = subject?.sub_modes ? (prefs.subModes[subjectId] ?? subject.sub_modes[0].id) : undefined;
  const electiveId = subject?.electives ? (prefs.electives[subjectId] ?? subject.electives[0].id) : undefined;

  const timing = useMemo(() => (subject ? resolveTiming(subject, subModeId) : null), [subject, subModeId]);

  if (!subject || !timing) {
    return (
      <Card>
        <p className="text-sm">과목 정보를 찾을 수 없습니다.</p>
        <button type="button" onClick={onBack} className="mt-3 text-sm font-bold text-blue-600">
          홈으로
        </button>
      </Card>
    );
  }

  const update = <K extends keyof StoredPrefs>(key: K, value: StoredPrefs[K]) => setPrefs((p) => ({ ...p, [key]: value }));
  const wait = waitMinutes(prefs.waitOption, prefs.customWaitMin);
  const adjustable = !!config.adjustable_questions;
  const questionCount = adjustable ? Math.min(300, Math.max(1, Math.round(prefs.questionCounts[subject.id] ?? subject.total_questions))) : subject.total_questions;
  const label = subjectLabel(subject);

  const orderPref = prefs.orders[subject.id] ?? {
    mode: 'number' as OrderMode,
    sectionIds: [],
    customText: '',
  };
  const clippedSections = subject.sections.filter((s) => s.q_start <= questionCount);
  const questionOrder = (() => {
    if (orderPref.mode === 'sections') return sectionsOrder(clippedSections, orderPref.sectionIds, questionCount);
    if (orderPref.mode === 'custom') {
      const r = parseRanges(orderPref.customText, questionCount);
      return r.error || !r.list.length ? undefined : completeOrder(r.list, questionCount);
    }
    return undefined;
  })();
  const listeningEnabled = !!subject?.listening && !!listeningTrack && (prefs.listeningOn[subjectId] ?? true);

  const start = async () => {
    if (starting) return;
    // 듣기 음원: 버튼을 누른 이 순간(사용자 동작 안)에 재생 준비 → 본령 때 자동 재생 가능
    if (listeningEnabled && listeningTrack) listeningPlayer.prime(listeningTrack.blob, listeningTrack.startSec);
    else listeningPlayer.stop();
    if (prefs.soundAlert) examAudio.unlock(); // 사용자 제스처 안에서 오디오 잠금 해제 (서버 확인보다 먼저)
    setStarting(true);
    setExpError('');
    savePref('setup-prefs', prefs);
    // 회원 무료 횟수는 서버에서 차감 (Pro·베타는 차감 없음)
    if (expOn && expAccess.kind === 'member') {
      const ok = await consumeExp();
      if (!ok) {
        setStarting(false);
        setExpError('Pro 모드를 시작하지 못했어요. 무료 횟수를 모두 썼거나 인터넷 연결이 끊겼을 수 있어요. Pro 모드를 끄고 시작하거나 잠시 후 다시 시도해주세요.');
        return;
      }
    }
    if (prefs.soundAlert) await examAudio.prepareCustom(subject.id, subModeId); // 내장 음원 미리 디코딩
    onStart({
      examId: config.exam_id,
      subjectId: subject.id,
      subModeId,
      electiveId,
      clockType: prefs.clockType,
      timeMode: prefs.timeMode,
      clockModel: prefs.clockModel,
      waitOption: prefs.waitOption,
      customWaitMin: clampWait(prefs.customWaitMin),
      visualAlert: prefs.visualAlert,
      soundAlert: prefs.soundAlert,
      expMode: expOn,
      clockSide: prefs.clockSide,
      questionOrder: expOn && questionOrder && !isDefaultOrder(questionOrder) ? questionOrder : undefined,
      listening: listeningEnabled,
      questionCount: adjustable ? questionCount : undefined,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onBack} className="rounded-full bg-white p-2 text-slate-600 shadow-sm hover:bg-slate-50" aria-label="뒤로">
          <ArrowLeft size={20} />
        </button>
        <div>
          <div className="text-xs font-semibold text-slate-500">
            {config.exam_title} · {subject.period}
          </div>
          <h1 className="text-xl font-black text-slate-900">{label} 시험 환경 설정</h1>
        </div>
      </div>

      {subject.sub_modes && (
        <Card>
          <SectionTitle icon={<Clock3 size={18} />}>탐구 영역 세부 선택</SectionTitle>
          <ChoiceGroup
            value={subModeId ?? ''}
            onChange={(v) => update('subModes', { ...prefs.subModes, [subjectId]: v })}
            options={subject.sub_modes.map((m) => ({
              value: m.id,
              label: m.name,
              hint: `${m.duration_min}분`,
            }))}
          />
        </Card>
      )}

      {subject.electives && (
        <Card>
          <SectionTitle icon={<Watch size={18} />}>{subject.elective_label ?? '선택과목'}</SectionTitle>
          <ChoiceGroup
            value={electiveId ?? ''}
            onChange={(v) => update('electives', { ...prefs.electives, [subjectId]: v })}
            options={subject.electives.map((e) => ({
              value: e.id,
              label: e.name,
            }))}
            columns={subject.electives.length >= 3 ? 3 : 2}
          />
          <p className="mt-2 text-xs text-slate-500">오답 분석 리포트에 선택과목이 함께 기록됩니다.</p>
        </Card>
      )}

      {adjustable && (
        <Card>
          <SectionTitle icon={<ListOrdered size={18} />}>문항 수</SectionTitle>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="question-count"
              type="number"
              inputMode="numeric"
              min={1}
              max={300}
              value={prefs.questionCounts[subject.id] ?? subject.total_questions}
              onChange={(e) =>
                update('questionCounts', {
                  ...prefs.questionCounts,
                  [subject.id]: Number(e.target.value) || 1,
                })
              }
              className="h-10 w-24 rounded-lg border border-slate-300 px-2 text-center text-base font-bold tabular-nums outline-none focus:border-blue-500"
            />
            <span className="text-sm font-semibold text-slate-700">문항</span>
            <button
              type="button"
              onClick={() => {
                const next = { ...prefs.questionCounts };
                delete next[subject.id];
                update('questionCounts', next);
              }}
              className="rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              기본값 ({subject.total_questions})
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-500">회차마다 문항 수가 조금씩 다릅니다. 실제 시험지의 마지막 문항 번호에 맞춰주세요.</p>
        </Card>
      )}

      {subject.listening && (
        <ListeningSetup
          subjectId={subject.id}
          rangeLabel={`${subject.listening.q_start}~${subject.listening.q_end}번`}
          enabled={prefs.listeningOn[subject.id] ?? true}
          onEnabled={(v) => update('listeningOn', { ...prefs.listeningOn, [subject.id]: v })}
          onTrack={setListeningTrack}
        />
      )}

      <Card>
        <SectionTitle icon={<Hourglass size={18} />}>시험 시작 전 대기시간</SectionTitle>
        <ChoiceGroup
          value={prefs.waitOption}
          onChange={(v) => update('waitOption', v)}
          options={WAIT_OPTIONS.map((w) => ({
            value: w,
            label: WAIT_OPTION_LABELS[w],
            hint:
              w === 'none'
                ? `${minToHM(timing.startMin)} 즉시 시작`
                : w === 'prep'
                  ? `준비령 ${minToHM(timing.startMin - waitMinutes(w, prefs.customWaitMin))}부터 (시작 5분 전)`
                  : `${minToHM(timing.startMin - waitMinutes(w, prefs.customWaitMin))}:00부터 대기 (${waitMinutes(w, prefs.customWaitMin)}분)`,
          }))}
          columns={3}
        />
        {prefs.waitOption === 'custom' && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label htmlFor="custom-wait" className="text-sm font-semibold text-slate-700">
              시험 시작
            </label>
            <input
              id="custom-wait"
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_CUSTOM_WAIT_MIN}
              value={Number.isFinite(prefs.customWaitMin) ? prefs.customWaitMin : ''}
              onChange={(e) => update('customWaitMin', e.target.value === '' ? 0 : Number(e.target.value))}
              onBlur={() => update('customWaitMin', clampWait(prefs.customWaitMin))}
              className="h-10 w-20 rounded-lg border border-slate-300 px-2 text-center text-base font-bold tabular-nums outline-none focus:border-blue-500"
            />
            <span className="text-sm font-semibold text-slate-700">분 전부터 대기</span>
            <div className="flex gap-1">
              {[10, 15, 30].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => update('customWaitMin', m)}
                  className="rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  {m}분
                </button>
              ))}
              <button
                type="button"
                onClick={() => update('customWaitMin', Math.max(0, timing.startMin - timing.entryMin))}
                className="rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                입실 완료({subject.entry_deadline})부터
              </button>
            </div>
            <p className="w-full text-[11px] text-slate-500">0~{MAX_CUSTOM_WAIT_MIN}분. 15분 이상이면 예비령, 5분 전에는 준비령이 울립니다.</p>
          </div>
        )}
      </Card>

      <Card>
        <SectionTitle icon={<Gauge size={18} />}>Pro 모드 (문항별 소요 시간 측정)</SectionTitle>
        <Toggle
          checked={expOn}
          onChange={(v) => update('expMode', v)}
          disabled={!expAllowed}
          label={expOn ? 'ON' : 'OFF'}
          description="문항마다 '풀이 완료 / 보류' 버튼을 눌러 Lap을 기록합니다. 건너뛰었다 돌아오는 풀이까지 구간별로 정확히 저장됩니다."
        />
        {expOn && (
          <QuestionOrderPicker
            sections={clippedSections}
            total={questionCount}
            mode={orderPref.mode}
            sectionIds={orderPref.sectionIds}
            customText={orderPref.customText}
            onChange={(patch) =>
              update('orders', {
                ...prefs.orders,
                [subject.id]: { ...orderPref, ...patch },
              })
            }
          />
        )}
        {expOn && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <ArrowLeftRight size={14} /> 버튼 위치
            </span>
            <Segmented
              size="sm"
              value={prefs.clockSide}
              onChange={(v) => update('clockSide', v)}
              options={[
                { value: 'left', label: '오른쪽 (오른손)' },
                { value: 'right', label: '왼쪽 (왼손)' },
              ]}
            />
          </div>
        )}
        <div
          className={cx(
            'mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs',
            expAccess.kind === 'beta'
              ? 'bg-emerald-50 text-emerald-900'
              : expAccess.kind === 'pro'
                ? 'bg-amber-50 text-amber-900'
                : expAllowed
                  ? 'bg-blue-50 text-blue-900'
                  : 'bg-slate-100 text-slate-700',
          )}
        >
          {expAccess.kind === 'beta' && <span className="font-semibold">🎉 베타 기간 무료 · Pro 모드를 횟수 제한 없이 쓸 수 있습니다.</span>}
          {expAccess.kind === 'pro' && (
            <span className="flex items-center gap-1 font-semibold">
              <Crown size={14} className="fill-amber-400 text-amber-500" /> Pro 이용권 사용 중 · Pro 모드 무제한
            </span>
          )}
          {expAccess.kind === 'member' && (
            <>
              <span className="font-semibold">
                회원 무료 이용 · 남은 횟수 <b className="tabular-nums">{expAccess.remaining}</b>/{expAccess.limit}회
                {expOn && <span className="font-normal text-blue-700"> (시작하면 1회 차감)</span>}
              </span>
              <button type="button" onClick={onOpenAccount} className="font-bold text-amber-700 underline-offset-2 hover:underline">
                이용권은 무제한
              </button>
            </>
          )}
          {expAccess.kind === 'exhausted' && (
            <>
              <span className="flex items-center gap-1 font-semibold">
                <Lock size={13} /> 무료 {expAccess.limit}회를 모두 사용했습니다.
              </span>
              <button type="button" onClick={onOpenAccount} className="rounded-lg bg-amber-500 px-2.5 py-1 font-bold text-white">
                Pro 이용권 알아보기
              </button>
            </>
          )}
          {expAccess.kind === 'guest' && (
            <>
              <span className="flex items-center gap-1 font-semibold">
                <Lock size={13} /> 로그인하면 Pro 모드를 무료로 10회 쓸 수 있습니다.
              </span>
              <button type="button" onClick={openLogin} className="rounded-lg bg-slate-900 px-2.5 py-1 font-bold text-white">
                회원가입 / 로그인
              </button>
            </>
          )}
        </div>
      </Card>

      <Card className="!p-0">
        <button
          type="button"
          onClick={() => setAdvancedOpen((v) => !v)}
          aria-expanded={advancedOpen}
          className="flex w-full items-center justify-between gap-3 rounded-[20px] p-4 text-left sm:p-5"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <SlidersHorizontal size={18} /> 시계 · 알림 설정
            </div>
            <div className="mt-0.5 truncate text-xs text-slate-500">
              {prefs.clockType === 'analog' ? `아날로그 · ${MODEL_NAMES[prefs.clockModel]}` : '디지털'} · {prefs.timeMode === 'real' ? '실제 시각' : '카운트다운'} · 알림{' '}
              {prefs.visualAlert && prefs.soundAlert ? '화면+소리' : prefs.visualAlert ? '화면만' : prefs.soundAlert ? '소리만' : '없음'}
            </div>
          </div>
          <ChevronDown size={18} className={cx('shrink-0 text-slate-500 transition', advancedOpen && 'rotate-180')} />
        </button>
        {advancedOpen && (
          <div className="space-y-5 border-t border-slate-100 p-4 sm:p-5">
            <div>
              <div className="mb-1.5 text-xs font-bold text-slate-600">시계 모양</div>
              <ChoiceGroup
                value={prefs.clockType}
                onChange={(v) => update('clockType', v)}
                options={[
                  {
                    value: 'analog',
                    label: '아날로그 시계 (권장)',
                    hint: '실제 시험장과 같은 벽시계',
                  },
                  {
                    value: 'digital',
                    label: '디지털 시계',
                    hint: '숫자로 크게 표시',
                  },
                ]}
              />
            </div>
            <div>
              <div className="mb-1.5 text-xs font-bold text-slate-600">시간이 흐르는 방식</div>
              <ChoiceGroup
                value={prefs.timeMode}
                onChange={(v) => update('timeMode', v)}
                options={[
                  {
                    value: 'real',
                    label: '실제 수능 시각',
                    hint: `${minToHM(timing.startMin)}부터 ${minToHM(timing.endMin)}까지 시침·분침이 흐름`,
                  },
                  {
                    value: 'countdown',
                    label: '카운트다운',
                    hint: `${timing.durationMin}:00 → 00:00 감소`,
                  },
                ]}
              />
            </div>
            <div>
              <div className="mb-1.5 text-xs font-bold text-slate-600">{prefs.clockType === 'analog' ? '아날로그 시계 디자인' : '디지털 시계 테마'}</div>
              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                {(['A', 'B'] as ClockModel[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => update('clockModel', m)}
                    className={cx(
                      'flex items-center gap-3 rounded-2xl border-2 p-2 text-left transition sm:p-3',
                      prefs.clockModel === m ? 'border-blue-600 bg-blue-50' : 'border-slate-200 bg-white hover:border-slate-300',
                    )}
                  >
                    <div className="aspect-square w-16 shrink-0 rounded-full sm:w-20">
                      <AnalogClock displaySeconds={timing.startMin * 60 + 10 * 60 + 8} model={m} />
                    </div>
                    <span className="text-sm font-bold text-slate-800">{MODEL_NAMES[m]}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-1.5 text-xs font-bold text-slate-600">종료 {subject.warning_min}분 전 알림</div>
              <div className="space-y-3">
                <Toggle
                  checked={prefs.visualAlert}
                  onChange={(v) => update('visualAlert', v)}
                  label="시각 알림"
                  description="경고 시점에 화면 테두리가 약 3초간 붉게 점멸한 뒤 원래 화면으로 복귀"
                />
                <Toggle
                  checked={prefs.soundAlert}
                  onChange={(v) => update('soundAlert', v)}
                  label="소리 / 안내 음성"
                  description="예비령 · 준비령 · 본령 · 종료 전 · 종료령 타종 및 안내 음성"
                />
                {prefs.soundAlert && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void examAudio.preview('start', subject.id, subModeId, label, subject.warning_min)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      ▶ 본령 소리 미리듣기
                    </button>
                    {config.category === 'csat' && <span className="text-[11px] text-slate-500">수능 방송 음원으로 재생됩니다.</span>}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </Card>

      <div className="sticky bottom-16 z-20 -mx-4 bg-gradient-to-t from-slate-100 via-slate-100/95 to-transparent px-4 pb-3 pt-6 sm:static sm:mx-0 sm:bg-none sm:px-0 sm:pb-0 sm:pt-0">
        {expError && <p className="mb-2 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">{expError}</p>}
        <div className="overflow-hidden rounded-2xl bg-slate-900 shadow-lg">
          <div className="flex items-center gap-2 px-4 pt-3 text-xs text-slate-300">
            <AlarmClock size={14} className="shrink-0 text-blue-300" />
            <span className="truncate tabular-nums">
              <b className="text-white">
                {label}
                {timing.subModeName ? ` · ${timing.subModeName.split(' ')[0]}` : ''} · {timing.durationMin}분 · {questionCount}문항
              </b>
              {' · '}
              {wait > 0 ? `${minToHM(timing.startMin - wait)} 대기 → ` : ''}
              {minToHM(timing.startMin)}~{minToHM(timing.endMin)}
              {expOn ? ' · Pro 모드' : ''}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void start()}
            disabled={starting}
            className="flex h-14 w-full items-center justify-center gap-2 text-lg font-black text-white transition hover:bg-slate-800 active:scale-[0.99] disabled:opacity-70"
          >
            <Play size={20} className="fill-white" /> {starting ? '준비 중…' : '시험 시작'}
          </button>
        </div>
      </div>
    </div>
  );
}

import { BookOpenCheck, ChevronDown, ChevronRight, Newspaper } from 'lucide-react';
import { GUIDE_AUDIENCE, GUIDE_FAQS, GUIDE_FEATURES, GUIDE_INTRO, GUIDE_STEPS, GUIDE_TITLE } from '../content/siteGuide';
import { HomeHeading } from './ui';

/** 빌드 때 넣어 둔 공개 가이드 목록 */
function guideList(): Array<{ slug: string; title: string }> {
  try {
    const v = JSON.parse(import.meta.env.VITE_GUIDE_LIST || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/**
 * 홈 화면 맨 아래 소개·사용법·가이드·FAQ
 * <details> 를 써서 접혀 있어도 글이 문서에 그대로 있음 (검색엔진·애드센스 심사가 읽을 수 있음)
 */
export function SeoGuideSection() {
  const guides = guideList();
  return (
    <section aria-label="실모벅벅 사용 가이드 및 자주 묻는 질문" className="mt-16 border-t border-slate-200 pt-10">
      <h2 className="px-1 text-lg font-black tracking-tight text-slate-900">{GUIDE_TITLE}</h2>
      <p className="mt-2 max-w-3xl px-1 text-sm leading-relaxed text-slate-600">{GUIDE_INTRO}</p>

      <div className="mt-6 grid gap-3 md:grid-cols-2">
        <article className="rounded-[20px] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
          <h3 className="text-sm font-black text-slate-900">이런 분께 맞아요</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-600">
            {GUIDE_AUDIENCE.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </article>
        <article className="rounded-[20px] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
          <h3 className="text-sm font-black text-slate-900">타이머 쓰는 법</h3>
          <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600">
            {GUIDE_STEPS.map((f, i) => (
              <li key={f.title}>
                <b className="text-slate-800">
                  {i + 1}. {f.title}
                </b>{' '}
                {f.body}
              </li>
            ))}
          </ol>
        </article>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-3">
        {GUIDE_FEATURES.map((f, i) => (
          <article key={f.title} className="rounded-[20px] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
            <h3 className="text-sm font-black text-slate-900">
              {i + 1}. {f.title}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{f.body}</p>
          </article>
        ))}
      </div>

      {guides.length > 0 && (
        <div className="mt-4 rounded-[20px] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
          <a href="./guide/" className="flex items-center gap-3">
            <Newspaper size={22} className="shrink-0 text-blue-600" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-black text-slate-900">수능·모의고사 가이드</span>
              <span className="mt-0.5 block text-xs text-slate-500">시간표, 타종 순서, 과목별 시간 배분, 복습법을 정리한 글 {guides.length}편</span>
            </span>
            <ChevronRight size={18} className="shrink-0 text-slate-400" />
          </a>
          <ul className="mt-3 grid gap-x-4 gap-y-1.5 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2">
            {guides.map((g) => (
              <li key={g.slug}>
                <a href={`./guide/${g.slug}/`} className="text-slate-600 underline-offset-2 hover:text-blue-700 hover:underline">
                  {g.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-10">
        <HomeHeading icon={<BookOpenCheck size={20} className="text-blue-600" />}>자주 묻는 질문</HomeHeading>
        <div className="space-y-2">
          {GUIDE_FAQS.map((f) => (
            <details key={f.q} className="group rounded-2xl bg-white px-5 py-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold text-slate-800 [&::-webkit-details-marker]:hidden">
                <span>{f.q}</span>
                <ChevronDown size={16} className="shrink-0 text-slate-400 transition group-open:rotate-180" />
              </summary>
              <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-sm leading-relaxed text-slate-600">
                {f.a.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

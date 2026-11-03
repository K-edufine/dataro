"use client";

import { useEffect, useState } from "react";
import type { InfoCard } from "@/lib/info-cards";

const KIND = {
  consume: { icon: "🛍️", label: "소비 정보", box: "border-amber-500 bg-amber-50", sky: "from-amber-100 to-amber-50" },
  save: { icon: "🐷", label: "저축 정보", box: "border-sky-500 bg-sky-50", sky: "from-sky-100 to-sky-50" },
} as const;

/**
 * 작은 카드 타일 목록. 타일을 누르면 기사 창(AI 추천 뉴스)이 열린다.
 * opened 를 주면 읽은 카드에 ✅ 를 표시한다. receivedIds 는 "나도 받은 카드" 표시용.
 */
export function InfoCards({
  cards, opened, onOpen, receivedIds,
}: {
  cards: InfoCard[];
  opened?: ReadonlySet<string>;
  onOpen?: (id: string) => void;
  receivedIds?: ReadonlySet<string>;
}) {
  const [current, setCurrent] = useState<number | null>(null);

  const show = (i: number) => {
    setCurrent(i);
    onOpen?.(cards[i].id);
  };

  return (
    <>
      <ul className="grid grid-cols-2 gap-3">
        {cards.map((c, i) => {
          const k = KIND[c.kind];
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => show(i)}
                className={`flex min-h-40 w-full flex-col items-start gap-1 rounded-3xl border-4 p-3 text-left transition active:scale-[0.98] ${k.box}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c.image && <img src={c.image} alt="" className="aspect-[8/5] w-full rounded-2xl object-cover" />}
                <span className="text-base font-extrabold">{k.icon} {k.label} {opened?.has(c.id) ? "✅" : ""}</span>
                <span className="text-xl font-extrabold leading-snug">{c.title}</span>
                <span className="mt-auto text-base font-bold text-slate-600">
                  {opened?.has(c.id) ? "다시 읽기 👆" : "눌러서 읽어요 👆"}
                </span>
                {receivedIds?.has(c.id) && <span className="rounded-full bg-white px-2 py-0.5 text-sm font-bold">나도 받은 카드예요</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {current !== null && (
        <ArticleDialog
          cards={cards}
          index={current}
          received={receivedIds?.has(cards[current].id) ?? false}
          onMove={show}
          onClose={() => setCurrent(null)}
        />
      )}
    </>
  );
}

/** 기사 창: 위쪽 그림, 아래쪽 기사. 길면 창 안에서 스크롤된다. */
function ArticleDialog({
  cards, index, received, onMove, onClose,
}: { cards: InfoCard[]; index: number; received: boolean; onMove: (i: number) => void; onClose: () => void }) {
  const c = cards[index];
  const k = KIND[c.kind];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-3"
      role="dialog"
      aria-modal="true"
      aria-label={c.title}
      onClick={onClose}
    >
      <div
        className="flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-stone-50 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 border-b-2 border-slate-800 pb-2">
            <p className="text-base font-bold text-slate-800 sm:text-lg">데이터 시민 프로젝트 | AI 추천 뉴스</p>
            <span className="shrink-0 rounded-xl border-2 border-teal-600 px-3 py-1 text-base font-bold text-teal-700">추천 콘텐츠</span>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-[1fr_1.2fr]">
            <div className="space-y-4">
            {c.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={c.image} alt="" className="w-full rounded-2xl object-cover" />
            ) : (
              <div className={`grid min-h-40 place-items-center rounded-2xl bg-gradient-to-b text-7xl ${k.sky}`} aria-hidden>{k.icon}</div>
            )}
            {c.chart && <div className="hidden md:block"><SavingChart weekly={c.chart.weekly} weeks={c.chart.weeks} /></div>}
            </div>
            <article className="space-y-3">
              <p className="text-base font-extrabold">{k.icon} {k.label}{received && " · 나도 받은 카드예요"}</p>
              <h2 className="text-3xl font-extrabold leading-tight text-slate-900">{c.title}</h2>
              <p className="text-xl font-extrabold text-teal-700">{c.subtitle}</p>
              <div className="space-y-2 text-xl leading-relaxed">
                {c.body.map((p, i) => <p key={i}>{p}</p>)}
              </div>
              {c.chart && <div className="md:hidden"><SavingChart weekly={c.chart.weekly} weeks={c.chart.weeks} /></div>}
            </article>
          </div>

          <div className="mt-5 border-t-2 border-teal-600 pt-4">
            <p className="inline-block rounded-xl bg-teal-600 px-4 py-1 text-lg font-extrabold text-white">생각해 볼 질문</p>
            <p className="mt-2 text-xl">{c.question}</p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t-2 border-slate-200 bg-white p-3">
          <button
            type="button" disabled={index === 0} onClick={() => onMove(index - 1)}
            className="min-h-14 rounded-2xl border-2 border-slate-300 px-4 text-lg font-bold transition active:scale-95 disabled:opacity-40"
          >
            ← 이전
          </button>
          <span className="text-lg font-extrabold">{index + 1} / {cards.length}</span>
          <button
            type="button" disabled={index === cards.length - 1} onClick={() => onMove(index + 1)}
            className="min-h-14 rounded-2xl border-2 border-slate-300 px-4 text-lg font-bold transition active:scale-95 disabled:opacity-40"
          >
            다음 →
          </button>
          <button
            type="button" onClick={onClose} autoFocus
            className="min-h-14 rounded-2xl bg-sky-600 px-5 text-lg font-extrabold text-white transition active:scale-95"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}

/** 매주 일정 금액을 저축하면 쌓이는 금액 막대그래프. 값을 글자로도 적어 색에만 기대지 않는다. */
function SavingChart({ weekly, weeks }: { weekly: number; weeks: number }) {
  const max = weekly * weeks;
  return (
    <figure className="rounded-2xl bg-white p-3" aria-label={`매주 ${weekly.toLocaleString("ko-KR")}원씩 ${weeks}주 저축하면 ${max.toLocaleString("ko-KR")}원`}>
      <div className="flex h-40 gap-2">
        {Array.from({ length: weeks }, (_, i) => {
          const total = weekly * (i + 1);
          return (
            <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1">
              <span className="text-sm font-extrabold">{total.toLocaleString("ko-KR")}</span>
              <div className="w-full rounded-t-lg bg-sky-500" style={{ height: `${(total / max) * 100 - 14}%` }} />
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex gap-2 text-center text-base font-bold">
        {Array.from({ length: weeks }, (_, i) => <span key={i} className="flex-1">{i + 1}주</span>)}
      </div>
      <figcaption className="mt-1 text-center text-base text-slate-600">(단위: 원)</figcaption>
    </figure>
  );
}

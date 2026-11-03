"use client";

import type { InfoCard } from "@/lib/info-cards";

/** 눌러서 펼쳐 읽는 정보카드. 색과 함께 아이콘·글자로도 소비/저축을 구분한다. */
export function InfoCards({
  cards, opened, onOpen, receivedIds,
}: {
  cards: InfoCard[];
  /** 펼친 카드 id (없으면 모두 펼쳐 둔다) */
  opened?: ReadonlySet<string>;
  onOpen?: (id: string) => void;
  /** 내가 받은 카드 id: 같은 카드에 "나도 받았어요" 표시 */
  receivedIds?: ReadonlySet<string>;
}) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {cards.map((c) => {
        const open = !opened || opened.has(c.id);
        const consume = c.kind === "consume";
        return (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => onOpen?.(c.id)}
              aria-expanded={open}
              className={`flex min-h-32 w-full flex-col items-start gap-2 rounded-3xl border-4 p-4 text-left transition active:scale-[0.98] ${
                consume ? "border-amber-500 bg-amber-50" : "border-sky-500 bg-sky-50"
              } ${open ? "" : "border-dashed"}`}
            >
              <span className="text-lg font-extrabold">
                {consume ? "🛍️ 소비 정보" : "🐷 저축 정보"} {open && opened ? "✅" : ""}
              </span>
              {open ? (
                <>
                  <span className="text-xl font-extrabold">{c.title}</span>
                  <span className="text-lg leading-relaxed">{c.body}</span>
                  {receivedIds?.has(c.id) && <span className="rounded-full bg-white px-3 py-1 text-base font-bold">나도 받은 카드예요</span>}
                </>
              ) : (
                <span className="text-xl font-bold text-slate-600">눌러서 읽어요 👆</span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

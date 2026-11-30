"use client";

import { useMemo, useState } from "react";
import { BackLink } from "@/components/ui/BackLink";
import { LinkButton } from "@/components/ui/Button";
import { LessonGate } from "@/components/student/LessonGate";
import { ScatterChart, niceTicks, type ChartPoint } from "@/components/chart/ScatterChart";
import { clusterColor, clusterIcon } from "@/components/chart/cluster-style";
import type { StudentSession } from "@/lib/student-session";
import {
  CITY_NAMES, TRAFFIC_COUNT, TRAFFIC_KS, analyzeTraffic, cellState, emptyTrafficRows, filledCount,
  mismatches, toTrafficPoints, type TrafficInputRow,
} from "@/lib/traffic";

const draftKey = (studentId: string) => `dataro.trafficDraft.${studentId}`;

function readDraft(studentId: string): TrafficInputRow[] {
  try {
    const d = JSON.parse(localStorage.getItem(draftKey(studentId)) ?? "null");
    if (Array.isArray(d) && d.length === TRAFFIC_COUNT && d.every((r) => typeof r?.transit === "string" && typeof r?.seoul === "string")) {
      return d as TrafficInputRow[];
    }
  } catch {
    /* 저장소를 못 읽어도 빈 표로 시작한다 */
  }
  return emptyTrafficRows();
}

const f2 = (v: number) => v.toFixed(2);

/** 고학년 6차시: 경기도 12개 도시 값을 입력하고, K=2·3·4 군집 결과와 실루엣 계수를 비교한다. */
export function TrafficLab() {
  return <LessonGate lessons={[6]}>{(session) => (session.gradeBand === "high" ? <Lab session={session} /> : <NotHigh />)}</LessonGate>;
}

function NotHigh() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-6 p-6 text-center text-2xl font-bold">
      <p>이 화면은 고학년(5~6학년)용이에요.</p>
      <LinkButton href="/student">차시 선택으로</LinkButton>
    </main>
  );
}

function Lab({ session }: { session: StudentSession }) {
  const [rows, setRows] = useState<TrafficInputRow[]>(() => readDraft(session.studentId));
  const [k, setK] = useState<number | null>(null);
  const [viewed, setViewed] = useState<number[]>([]);
  const [guess, setGuess] = useState<number | null>(null);
  const [selected, setSelected] = useState<string[]>([]);

  const points = useMemo(() => toTrafficPoints(rows), [rows]);
  const results = useMemo(() => (points ? analyzeTraffic(points) : null), [points]);
  const diff = useMemo(() => mismatches(rows), [rows]);
  const diffCount = diff.reduce((n, m) => n + Number(m.transit) + Number(m.seoul), 0);
  const filled = filledCount(rows);
  const total = TRAFFIC_COUNT * 2;

  function update(i: number, field: keyof TrafficInputRow, value: string) {
    const next = rows.map((r, idx) => (idx === i ? { ...r, [field]: value } : r));
    setRows(next);
    setGuess(null);
    try {
      localStorage.setItem(draftKey(session.studentId), JSON.stringify(next));
    } catch {
      /* 저장하지 못해도 입력은 계속할 수 있다 */
    }
  }

  function pick(nextK: number) {
    setK(nextK);
    setSelected([]);
    setViewed((v) => (v.includes(nextK) ? v : [...v, nextK]));
  }

  const current = results?.find((r) => r.k === k) ?? null;
  const allViewed = !!results && TRAFFIC_KS.every((x) => viewed.includes(x));
  const best = results ? results.reduce((a, b) => (b.mean > a.mean ? b : a)) : null;
  const selectedIdx = selected.map((id) => Number(id.slice(1)));

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <header>
        <BackLink />
        <h1 className="text-3xl font-extrabold">경기도 12개 도시, 몇 개로 묶는 게 좋을까? ({session.anonCode})</h1>
      </header>

      <section className="rounded-3xl bg-amber-50 p-4 text-xl leading-relaxed" aria-label="실루엣 계수 설명">
        <p className="font-extrabold">실루엣 계수란?</p>
        <ul className="mt-1 list-disc space-y-1 pl-6">
          <li>같은 그룹 친구와 <b>가까울수록</b>, 다른 그룹과는 <b>멀수록</b> 좋은 그룹이에요.</li>
          <li>그 정도를 −1부터 1 사이 숫자 하나로 나타낸 것이 실루엣 계수예요.</li>
          <li><b>1에 가까울수록</b> 잘 묶인 거예요.</li>
        </ul>
      </section>

      {/* ① 입력 */}
      <section className="space-y-3" aria-label="데이터 입력">
        <h2 className="text-2xl font-extrabold">① 표를 보고 숫자를 입력해요</h2>
        <p className="text-lg text-slate-600" aria-live="polite">
          {filled}/{total}칸 입력했어요. 소수점은 한 자리까지 써요. (예: 33.2)
        </p>
        <div className="overflow-x-auto rounded-3xl border-2 border-slate-200 bg-white">
          <table className="w-full text-left text-lg">
            <thead className="bg-slate-50 text-base text-slate-600">
              <tr>
                <th className="p-3">도시</th>
                <th className="p-3">대중교통사용비율(%)</th>
                <th className="p-3">서울통행비율(%)</th>
              </tr>
            </thead>
            <tbody>
              {CITY_NAMES.map((name, i) => (
                <tr key={name} className="border-t border-slate-100">
                  <th scope="row" className="whitespace-nowrap p-3 font-extrabold">{name}</th>
                  {(["transit", "seoul"] as const).map((f) => {
                    const state = cellState(rows[i][f]);
                    const off = diff[i][f];
                    return (
                      <td key={f} className="p-2">
                        <input
                          value={rows[i][f]}
                          onChange={(e) => update(i, f, e.target.value)}
                          inputMode="decimal"
                          autoComplete="off"
                          aria-label={`${name} ${f === "transit" ? "대중교통사용비율" : "서울통행비율"}`}
                          aria-invalid={state === "invalid" || off}
                          className={`min-h-12 w-full min-w-24 rounded-xl border-2 px-3 text-lg font-bold focus:outline-none ${
                            state === "invalid"
                              ? "border-rose-500 bg-rose-50"
                              : off
                                ? "border-amber-500 bg-amber-50"
                                : "border-slate-300 focus:border-sky-600"
                          }`}
                        />
                        {state === "invalid" && <span className="block text-sm font-bold text-rose-600">0~100 숫자만 써요</span>}
                        {state === "ok" && off && <span className="block text-sm font-bold text-amber-700">⚠ 다시 확인해요</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {points && diffCount > 0 && (
          <p className="rounded-2xl bg-amber-50 p-3 text-lg font-bold text-amber-800" role="status">
            선생님 표와 다른 칸이 {diffCount}개 있어요. 노란 칸을 다시 확인해 봐요. 그대로 살펴봐도 괜찮아요.
          </p>
        )}
      </section>

      {/* ② K 고르기 */}
      <section className="space-y-3" aria-label="K 고르기">
        <h2 className="text-2xl font-extrabold">② K를 바꿔 가며 살펴봐요</h2>
        {!results ? (
          <p className="rounded-2xl bg-slate-50 p-4 text-lg font-bold text-slate-600">
            숫자 {total}칸을 모두 입력하면 열려요. (지금 {filled}칸)
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3" role="group" aria-label="그룹 개수 K 고르기">
              <span className="text-xl font-bold">그룹 개수(K)</span>
              {TRAFFIC_KS.map((n) => (
                <button
                  key={n}
                  onClick={() => pick(n)}
                  aria-pressed={k === n}
                  className={`min-h-14 min-w-20 rounded-2xl border-2 text-xl font-extrabold transition active:scale-95 ${
                    k === n ? "border-sky-600 bg-sky-600 text-white" : "border-slate-300 bg-white hover:bg-slate-100"
                  }`}
                >
                  K = {n} {viewed.includes(n) && "✅"}
                </button>
              ))}
            </div>

            {current ? (
              <div className="space-y-3 rounded-3xl border-2 border-slate-200 bg-white p-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-2xl font-extrabold">K = {current.k}</h3>
                  <p className="text-2xl font-extrabold">실루엣 계수 <span className="text-4xl text-sky-700">{f2(current.mean)}</span></p>
                </div>
                <ScatterChart
                  points={CITY_NAMES.map<ChartPoint>((name, i) => ({
                    id: `t${i}`,
                    label: `${name} (대중교통 ${rows[i].transit}%, 서울 ${rows[i].seoul}%)`,
                    x: points![i].x,
                    y: points![i].y,
                    cluster: current.assignments[i],
                    shortLabel: name,
                  }))}
                  xDomain={[0, 60]}
                  yDomain={[0, 40]}
                  xTicks={niceTicks(0, 60, 10)}
                  yTicks={niceTicks(0, 40, 10)}
                  xLabel="대중교통사용비율(%)"
                  yLabel="서울통행비율(%)"
                  onSelect={setSelected}
                  selectedIds={selected}
                  showLabels
                />
                <p className="text-base text-slate-600">점을 누르면 그 도시의 실루엣 값을 볼 수 있어요.</p>
                {selectedIdx.length > 0 && (
                  <ul className="space-y-1 text-lg">
                    {selectedIdx.map((i) => (
                      <li key={i} className="rounded-xl bg-slate-50 px-3 py-2">
                        <span style={{ color: clusterColor(current.assignments[i]) }} aria-hidden>{clusterIcon(current.assignments[i])}</span>{" "}
                        <b>{CITY_NAMES[i]}</b>의 실루엣 값 <b>{f2(current.perPoint[i])}</b>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <p className="rounded-2xl bg-slate-50 p-4 text-lg font-bold text-slate-600">K를 눌러서 군집 결과를 살펴봐요.</p>
            )}

            <div className="rounded-3xl bg-slate-50 p-3">
              <p className="mb-1 text-lg font-extrabold">내가 본 결과</p>
              <ul className="flex flex-wrap gap-3 text-lg font-bold">
                {results.map((r) => (
                  <li key={r.k} className="rounded-xl bg-white px-3 py-2">
                    K = {r.k}: {viewed.includes(r.k) ? f2(r.mean) : "?"}
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </section>

      {/* ③ 비교와 결론 */}
      {results && best && allViewed && (
        <section className="space-y-4 rounded-3xl border-2 border-slate-200 bg-white p-4" aria-label="비교와 결론" aria-live="polite">
          <h2 className="text-2xl font-extrabold">③ 실루엣 계수를 비교해 봐요</h2>
          <ul className="space-y-2">
            {results.map((r) => (
              <li key={r.k} className="flex items-center gap-3 text-lg font-bold">
                <span className="w-16 shrink-0">K = {r.k}</span>
                <div className="h-8 flex-1 rounded-full bg-slate-100">
                  <div
                    className={`h-8 rounded-full ${guess !== null && r.k === best.k ? "bg-emerald-600" : "bg-slate-400"}`}
                    style={{ width: `${Math.max(0, r.mean) * 100}%` }}
                  />
                </div>
                <span className="w-14 shrink-0 text-right">{f2(r.mean)}</span>
              </li>
            ))}
          </ul>
          <p className="text-xl font-bold">어떤 K가 가장 잘 묶였다고 생각해요?</p>
          <div className="flex flex-wrap gap-3" role="group" aria-label="가장 알맞은 K 고르기">
            {TRAFFIC_KS.map((n) => (
              <button
                key={n}
                onClick={() => setGuess(n)}
                aria-pressed={guess === n}
                className={`min-h-14 min-w-24 rounded-2xl border-2 text-xl font-extrabold transition active:scale-95 ${
                  guess === n ? "border-sky-600 bg-sky-600 text-white" : "border-slate-300 bg-white hover:bg-slate-100"
                }`}
              >
                K = {n}
              </button>
            ))}
          </div>
          {guess !== null && (
            <p className="rounded-2xl bg-emerald-50 p-4 text-xl font-bold leading-relaxed">
              {guess === best.k ? "맞아요! " : `내 생각은 K = ${guess}였어요. `}
              실루엣 계수가 가장 높은 것은 <b>K = {best.k}</b>({f2(best.mean)})이에요. 그래서 경기도 12개 도시는 {best.k}개 그룹으로 묶는 것이 가장 알맞아요.
            </p>
          )}
        </section>
      )}
      {results && !allViewed && viewed.length > 0 && (
        <p className="text-lg font-bold text-slate-600">K=2, 3, 4를 모두 살펴보면 비교할 수 있어요.</p>
      )}
    </main>
  );
}

import data from "@/data/gyeonggi-traffic.json";
import { runBest, silhouette, type Point } from "@/lib/kmeans";

// TODO: 연구회 표준 표(src/data/gyeonggi-traffic.json)가 확정되면 값만 고친다.
export const TRAFFIC_KS = [2, 3, 4];
export const CITY_NAMES: string[] = data.cities.map((c) => c.name);
export const TRAFFIC_COUNT = CITY_NAMES.length;

/** 학생이 입력하는 한 행 (도시 이름은 고정, 값만 글자로 받는다) */
export interface TrafficInputRow {
  transit: string;
  seoul: string;
}

export const emptyTrafficRows = (): TrafficInputRow[] => CITY_NAMES.map(() => ({ transit: "", seoul: "" }));

/** 0~100(%), 소수 한 자리까지. 올바르지 않으면 null */
export function parseRatio(text: string): number | null {
  const t = text.trim().replace(",", ".");
  if (!/^\d{1,3}(\.\d)?$/.test(t)) return null;
  const v = Number(t);
  return v >= 0 && v <= 100 ? v : null;
}

/** 칸마다 입력 상태: empty 비어 있음 / invalid 올바르지 않은 값 / ok */
export type CellState = "empty" | "invalid" | "ok";
export function cellState(text: string): CellState {
  if (!text.trim()) return "empty";
  return parseRatio(text) === null ? "invalid" : "ok";
}

export function filledCount(rows: readonly TrafficInputRow[]): number {
  return rows.reduce((n, r) => n + Number(cellState(r.transit) === "ok") + Number(cellState(r.seoul) === "ok"), 0);
}

export const isTrafficComplete = (rows: readonly TrafficInputRow[]): boolean => filledCount(rows) === TRAFFIC_COUNT * 2;

/** 선생님 표와 다른 칸 (올바른 값이 들어 있는데 표와 다른 경우만) */
export function mismatches(rows: readonly TrafficInputRow[]): { transit: boolean; seoul: boolean }[] {
  return rows.map((r, i) => {
    const t = parseRatio(r.transit);
    const s = parseRatio(r.seoul);
    return {
      transit: t !== null && Math.abs(t - data.cities[i].transit) > 1e-9,
      seoul: s !== null && Math.abs(s - data.cities[i].seoul) > 1e-9,
    };
  });
}

/** 입력이 모두 올바르면 점들(x=대중교통사용비율, y=서울통행비율), 아니면 null */
export function toTrafficPoints(rows: readonly TrafficInputRow[]): Point[] | null {
  if (!isTrafficComplete(rows)) return null;
  return rows.map((r, i) => ({ id: `t${i}`, x: parseRatio(r.transit)!, y: parseRatio(r.seoul)! }));
}

export interface TrafficResult {
  k: number;
  assignments: readonly number[];
  perPoint: number[];
  mean: number;
}

/** K=2·3·4 로 묶고 실루엣 계수를 계산한다. 같은 입력이면 언제나 같은 결과다. */
export function analyzeTraffic(points: readonly Point[]): TrafficResult[] {
  return TRAFFIC_KS.map((k) => {
    const end = runBest(points, k);
    const s = silhouette(points, end.assignments);
    return { k, assignments: end.assignments, perPoint: s.perPoint, mean: s.mean };
  });
}

/** 표준 표를 입력 행으로 바꾼 것 (시험·미리보기용) */
export const standardRows = (): TrafficInputRow[] => data.cities.map((c) => ({ transit: String(c.transit), seoul: String(c.seoul) }));

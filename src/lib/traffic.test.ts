import { describe, expect, it } from "vitest";
import {
  TRAFFIC_COUNT, analyzeTraffic, cellState, emptyTrafficRows, filledCount, isTrafficComplete, mismatches,
  parseRatio, standardRows, toTrafficPoints,
} from "./traffic";

describe("traffic 입력", () => {
  it("0~100, 소수 한 자리까지 받는다", () => {
    expect(parseRatio("46")).toBe(46);
    expect(parseRatio(" 33.2 ")).toBe(33.2);
    expect(parseRatio("33,2")).toBe(33.2);
    expect(parseRatio("100")).toBe(100);
    expect(parseRatio("100.5")).toBeNull();
    expect(parseRatio("33.25")).toBeNull();
    expect(parseRatio("-3")).toBeNull();
    expect(parseRatio("abc")).toBeNull();
    expect(parseRatio("")).toBeNull();
  });
  it("칸 상태", () => {
    expect([cellState(""), cellState("x"), cellState("3.5")]).toEqual(["empty", "invalid", "ok"]);
  });
  it("빈 표는 미완성, 표준 표는 완성이고 다른 칸이 없다", () => {
    expect(isTrafficComplete(emptyTrafficRows())).toBe(false);
    expect(toTrafficPoints(emptyTrafficRows())).toBeNull();
    const rows = standardRows();
    expect(filledCount(rows)).toBe(TRAFFIC_COUNT * 2);
    expect(isTrafficComplete(rows)).toBe(true);
    expect(mismatches(rows).some((m) => m.transit || m.seoul)).toBe(false);
  });
  it("표와 다른 칸만 표시한다", () => {
    const rows = standardRows();
    rows[2] = { ...rows[2], seoul: "30" };
    const m = mismatches(rows);
    expect(m[2]).toEqual({ transit: false, seoul: true });
    expect(m.filter((x) => x.transit || x.seoul)).toHaveLength(1);
  });
});

describe("traffic 분석", () => {
  it("표준 표: 실루엣 K=2 0.61, K=3 0.65, K=4 0.56", () => {
    const r = analyzeTraffic(toTrafficPoints(standardRows())!);
    expect(r.map((x) => x.mean.toFixed(2))).toEqual(["0.61", "0.65", "0.56"]);
  });
});

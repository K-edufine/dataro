import { describe, expect, it } from "vitest";
import { cardsForType, groupDataSentence } from "./info-cards";
import { CLUSTER_TYPE_IDS } from "./cluster-types";

describe("info-cards", () => {
  it("모든 유형이 카드 4장을 받는다", () => {
    for (const t of CLUSTER_TYPE_IDS) expect(cardsForType(t)).toHaveLength(4);
  });
  it("소비↑저축↓은 소비 카드만, 소비↓저축↑은 저축 카드만, 나머지는 반반", () => {
    const kinds = (t: Parameters<typeof cardsForType>[0]) => cardsForType(t).map((c) => c.kind);
    expect(kinds("high-low").every((k) => k === "consume")).toBe(true);
    expect(kinds("low-high").every((k) => k === "save")).toBe(true);
    expect(kinds("high-high").filter((k) => k === "consume")).toHaveLength(2);
    expect(kinds("low-low").filter((k) => k === "save")).toHaveLength(2);
  });
  it("그룹 안내 문장", () => {
    expect(groupDataSentence(10, 25, [22.4, 10.6])).toBe(
      "내 그룹에는 우리 반 친구 10명(40%)이 있어요. 이 그룹의 평균은 소비 점수 22점, 저축 점수 11점이에요.",
    );
  });
});

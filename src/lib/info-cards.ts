import data from "@/data/info-cards.json";
import type { ClusterType } from "@/lib/cluster-types";

export interface InfoCard {
  id: string;
  kind: "consume" | "save";
  /** 기사 제목 */
  title: string;
  subtitle: string;
  /** 본문 (문단 배열) */
  body: string[];
  /** 기사 아래 "생각해 볼 질문" */
  question: string;
  /** 기사 위 그림 경로 (없으면 기본 그림) */
  image: string | null;
  /** 매주 일정 금액을 저축할 때 쌓이는 금액 막대그래프 (있을 때만) */
  chart?: { weekly: number; weeks: number };
}

const CARDS = data.cards as InfoCard[];
const BY_TYPE = data.byType as Record<ClusterType, string[]>;

/** 그룹 유형이 받는 정보카드 (정해진 순서) */
export function cardsForType(type: ClusterType): InfoCard[] {
  return BY_TYPE[type].map((id) => CARDS.find((c) => c.id === id)).filter((c): c is InfoCard => !!c);
}

/** 학급 데이터로 만드는 "내 그룹" 안내 문장 */
export function groupDataSentence(size: number, total: number, centroid: readonly [number, number] | undefined): string {
  const percent = total > 0 ? Math.round((size / total) * 100) : 0;
  const base = `내 그룹에는 우리 반 친구 ${size}명(${percent}%)이 있어요.`;
  if (!centroid) return base;
  return `${base} 이 그룹의 평균은 소비 점수 ${Math.round(centroid[0])}점, 저축 점수 ${Math.round(centroid[1])}점이에요.`;
}

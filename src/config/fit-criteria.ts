import type { CompanyType } from "@/config/options";

/**
 * 적합도 기준은 이 파일만 고치면 됩니다.
 * 점수는 저장하지 않고, 화면을 열 때마다 여기서 다시 계산합니다.
 *
 * - salary.targetManYen: 연봉 상한이 이 값(万円) 이상이면 충족
 * - salary.nearMissManYen: 목표에는 못 미쳐도 이 값 이상이면 부분 점수
 * - remote.minDays/maxDays: 이 구간의 주간 원격 일수만 충족. 그보다 많으면 부분 점수
 * - companyType.preferred: 선호 유형 (기본 自社開発). avoided는 미충족 (기본 SES)
 * - housing / location: 해당되면 가산. location.tokens에 근무지 문자열이 포함되면 도쿄로 봅니다.
 */
export type FitCriteria = {
  salary: {
    targetManYen: number;
    nearMissManYen: number;
    matchPoints: number;
    partialPoints: number;
  };
  remote: {
    minDays: number;
    maxDays: number;
    matchPoints: number;
    aboveRangePoints: number;
  };
  companyType: {
    preferred: CompanyType;
    preferredPoints: number;
    neutralPoints: number;
    avoided: CompanyType;
    avoidedPoints: number;
  };
  housing: {
    matchPoints: number;
  };
  location: {
    matchPoints: number;
    tokens: readonly string[];
  };
};

export const fitCriteria: FitCriteria = {
  salary: {
    targetManYen: 500,
    nearMissManYen: 450,
    matchPoints: 30,
    partialPoints: 15,
  },
  remote: {
    minDays: 3,
    maxDays: 4,
    matchPoints: 25,
    aboveRangePoints: 12,
  },
  companyType: {
    preferred: "IN_HOUSE",
    preferredPoints: 25,
    neutralPoints: 10,
    avoided: "SES",
    avoidedPoints: 0,
  },
  housing: {
    matchPoints: 10,
  },
  location: {
    matchPoints: 10,
    tokens: ["tokyo", "도쿄", "東京"],
  },
};

/**
 * 적합도 기준. 점수를 바꿀 때는 이 파일만 수정하면 됩니다.
 * 각 항목의 match 점수를 합치면 100이 되도록 맞춰 두었습니다.
 */
export const FIT_CRITERIA = {
  salary: {
    id: "salary",
    label: "연봉",
    description: "500만엔 이상",
    targetManYen: 500,
    /** 상한이 이 값 이상이고 목표에는 못 미치면 '근접'. */
    nearMissFloorManYen: 450,
    /** 하한만 있고 상한이 없을 때, 이 값 이상이면 부분 점수. */
    openUpperPartialFloorManYen: 400,
    matchPoints: 30,
    straddlePoints: 15,
    nearPoints: 10,
    openUpperPoints: 14,
    maxOnlyPoints: 15,
  },
  remote: {
    id: "remote",
    label: "리모트",
    description: "주 3–4일",
    preferredDays: [3, 4],
    partialDays: [2, 5],
    matchPoints: 25,
    partialPoints: 12,
  },
  companyType: {
    id: "companyType",
    label: "회사 유형",
    description: "自社開発 우대",
    points: {
      INHOUSE: 20,
      CONTRACT: 11,
      OTHER: 7,
      SES: 0,
    },
    labels: {
      INHOUSE: "自社開発",
      SES: "SES",
      CONTRACT: "受託",
      OTHER: "기타",
    },
  },
  housing: {
    id: "housing",
    label: "주택수당",
    description: "있으면 가산",
    yesPoints: 10,
  },
  location: {
    id: "location",
    label: "근무지",
    description: "도쿄",
    matchPoints: 15,
    remoteOnlyPoints: 6,
    /**
     * 이 문자열이 근무지에 있으면 도쿄로 봅니다.
     * 비교 전에 공백을 없애고 소문자로 바꿉니다.
     */
    tokyoHints: [
      "tokyo",
      "東京",
      "도쿄",
      "토쿄",
      "shibuya",
      "shinjuku",
      "meguro",
      "shinagawa",
      "roppongi",
      "ebisu",
      "gotanda",
      "渋谷",
      "新宿",
      "目黒",
      "品川",
      "港区",
      "千代田",
      "丸の内",
      "六本木",
      "恵比寿",
      "五反田",
      "虎ノ門",
    ],
    /**
     * 도쿄가 아니고, 아래 도시가 적혀 있으면 풀리모트여도 불일치.
     * 요코하마·사이타마를 수도권으로 인정하려면 해당 항목을 지우면 됩니다.
     */
    outsideTokyoHints: [
      "osaka",
      "大阪",
      "오사카",
      "kyoto",
      "京都",
      "교토",
      "fukuoka",
      "福岡",
      "후쿠오카",
      "nagoya",
      "名古屋",
      "나고야",
      "sapporo",
      "札幌",
      "yokohama",
      "横浜",
      "요코하마",
      "kawasaki",
      "川崎",
      "chiba",
      "千葉",
      "saitama",
      "埼玉",
      "kobe",
      "神戸",
    ],
    /** 도쿄/지방이 없을 때만 부분 점수. "full remote"는 공백을 지운 뒤 비교합니다. */
    remoteHints: ["フルリモート", "fullremote", "풀리모트", "완전원격", "원격만", "remote"],
  },
} as const;

type Widen<T> = T extends number
  ? number
  : T extends string
    ? string
    : T extends readonly (infer U)[]
      ? readonly Widen<U>[]
      : T extends object
        ? { [K in keyof T]: Widen<T[K]> }
        : T;

/** 숫자 리터럴에 묶이지 않아서, 테스트나 호출부에서 임계값만 바꿔 넘길 수 있습니다. */
export type FitCriteria = Widen<typeof FIT_CRITERIA>;

export function maxFitScore(criteria: FitCriteria = FIT_CRITERIA): number {
  const companyMax = Math.max(...Object.values(criteria.companyType.points));
  return (
    criteria.salary.matchPoints +
    criteria.remote.matchPoints +
    companyMax +
    criteria.housing.yesPoints +
    criteria.location.matchPoints
  );
}

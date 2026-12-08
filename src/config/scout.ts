/** 받은 뒤 이 일수보다 오래 답장이 없으면 스카우트 목록에서 강조합니다. */
export type ScoutRules = {
  staleAfterDays: number;
};

export const scoutRules: ScoutRules = {
  staleAfterDays: 3,
};

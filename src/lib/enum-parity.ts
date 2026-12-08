import type {
  ApplicationStage as PrismaApplicationStage,
  CompanyType as PrismaCompanyType,
  HousingAllowance as PrismaHousingAllowance,
  SenderKind as PrismaSenderKind,
  SourceSite as PrismaSourceSite,
} from "@prisma/client";
import type {
  ApplicationStage,
  CompanyType,
  HousingAllowance,
  SenderKind,
  SourceSite,
} from "@/config/options";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type Expect<T extends true> = T;

/** Keeps the UI unions aligned with the Prisma enums. Checked by `tsc`. */
export type EnumParity = [
  Expect<Equal<ApplicationStage, PrismaApplicationStage>>,
  Expect<Equal<CompanyType, PrismaCompanyType>>,
  Expect<Equal<HousingAllowance, PrismaHousingAllowance>>,
  Expect<Equal<SenderKind, PrismaSenderKind>>,
  Expect<Equal<SourceSite, PrismaSourceSite>>,
];

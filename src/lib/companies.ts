import type { Prisma } from "@prisma/client";
import { isCompanyType, isHousing } from "@/lib/constants";
import { prisma } from "@/lib/prisma-client";

export function companyKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

export function positionKey(position: string): string {
  return position.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}

type Db = Prisma.TransactionClient | typeof prisma;

export async function upsertImportedCompany(
  input: { companyName: string; companyType: string; location: string; housingAllowance: string },
  db: Db = prisma,
) {
  const name = input.companyName.trim().replace(/\s+/g, " ").slice(0, 80);
  const nameKey = companyKey(name);
  const companyType = isCompanyType(input.companyType) ? input.companyType : "OTHER";
  const housingAllowance = isHousing(input.housingAllowance) ? input.housingAllowance : "UNKNOWN";
  const location = input.location.trim().slice(0, 120);
  const existing = await db.company.findUnique({ where: { nameKey } });
  if (!existing) {
    return db.company.create({
      data: { name, nameKey, companyType, location, housingAllowance },
    });
  }

  const data: Prisma.CompanyUpdateInput = {};
  if (!existing.location && location) data.location = location;
  if (existing.housingAllowance === "UNKNOWN" && housingAllowance !== "UNKNOWN") data.housingAllowance = housingAllowance;
  if (existing.companyType === "OTHER" && companyType !== "OTHER") data.companyType = companyType;
  if (Object.keys(data).length === 0) return existing;
  return db.company.update({ where: { id: existing.id }, data });
}

import { unstable_rethrow } from "next/navigation";
import type { ReactNode } from "react";
import { DatabaseSetup } from "@/components/database-setup";
import { isDatabaseUnavailable } from "@/lib/prisma";

export async function WithDatabase({ run }: { run: () => Promise<ReactNode> }) {
  try {
    return await run();
  } catch (error) {
    unstable_rethrow(error);
    if (isDatabaseUnavailable(error)) return <DatabaseSetup />;
    throw error;
  }
}

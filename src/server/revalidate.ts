import "server-only";
import { revalidatePath } from "next/cache";

export function revalidateJobPaths(postingId?: string) {
  revalidatePath("/");
  revalidatePath("/board");
  revalidatePath("/postings");
  revalidatePath("/scouts");
  if (postingId) revalidatePath(`/postings/${postingId}`);
}

export function revalidateScoutPaths(scoutId?: string) {
  revalidatePath("/");
  revalidatePath("/scouts");
  if (scoutId) revalidatePath(`/scouts/${scoutId}`);
}

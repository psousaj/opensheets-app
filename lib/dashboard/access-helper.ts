import { lancamentos } from "@/db/schema";
import { eq, or, inArray, type SQL } from "drizzle-orm";

/**
 * Retorna a condição SQL para filtrar lançamentos que o usuário tem acesso:
 * 1. Lançamentos criados pelo próprio usuário.
 * 2. Lançamentos pertencentes a grupos onde o usuário é membro.
 */
export function getDashboardAccessCondition(userId: string, userGroupIds?: string[]): SQL {
  const isCreator = eq(lancamentos.userId, userId);

  if (userGroupIds && userGroupIds.length > 0) {
    return or(isCreator, inArray(lancamentos.grupoId, userGroupIds))!;
  }

  return isCreator;
}

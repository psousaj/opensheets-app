import { db } from "@/lib/db";
import { grupos, grupoMembros } from "@/db/schema";
import { eq, and } from "drizzle-orm";

type UserRole = "leader" | "member" | null;

/**
 * Retorna o role do usuário em um grupo específico
 */
export async function getUserGroupRole(
  userId: string,
  grupoId: string
): Promise<UserRole> {
  const membro = await db.query.grupoMembros.findFirst({
    where: and(
      eq(grupoMembros.grupoId, grupoId),
      eq(grupoMembros.userId, userId),
      eq(grupoMembros.status, "active")
    ),
  });

  if (!membro) {
    return null;
  }

  return (membro.role as UserRole) ?? null;
}

/**
 * Verifica se usuário pode editar uma transação de um grupo
 * 
 * Regras:
 * - Líder: pode editar TODAS as transações do grupo
 * - Membro: pode editar apenas transações onde ele é o pagador
 * - Não-membro: não pode editar nada
 */
export async function userCanEditTransaction(
  userId: string,
  grupoId: string,
  pagadorId: string | null
): Promise<boolean> {
  const role = await getUserGroupRole(userId, grupoId);

  if (!role) {
    return false; // Não é membro do grupo
  }

  if (role === "leader") {
    return true; // Líder pode editar tudo
  }

  // Membro comum: só pode editar se for o pagador
  // Nota: pagadorId poderia ser o userId OU um pagador legado
  // Por enquanto vamos verificar se o userId bate com o pagadorId
  return pagadorId === userId;
}

/**
 * Busca todos os grupos que o usuário participa (como líder ou membro)
 */
export async function fetchUserGrupos(userId: string) {
  const memberships = await db.query.grupoMembros.findMany({
    where: and(
      eq(grupoMembros.userId, userId),
      eq(grupoMembros.status, "active")
    ),
    with: {
      grupo: {
        with: {
          createdByUser: {
            columns: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return memberships.map((m: any) => ({
    ...m.grupo,
    userRole: m.role as "leader" | "member",
    joinedAt: m.joinedAt,
  }));
}

/**
 * Busca membros de um grupo específico
 */
export async function fetchGrupoMembros(grupoId: string, userId: string) {
  // Verifica se usuário tem acesso ao grupo
  const userRole = await getUserGroupRole(userId, grupoId);
  if (!userRole) {
    throw new Error("Acesso negado ao grupo");
  }

  const membros = await db.query.grupoMembros.findMany({
    where: eq(grupoMembros.grupoId, grupoId),
    with: {
      user: {
        columns: {
          id: true,
          name: true,
          email: true,
          image: true,
        },
      },
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    orderBy: (grupoMembros: any, { desc }: any) => [desc(grupoMembros.createdAt)],
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return membros.map((m: any) => ({
    id: m.id,
    grupoId: m.grupoId,
    userId: m.userId,
    email: m.email,
    user: m.user,
    role: m.role as "leader" | "member",
    status: m.status as "active" | "pending" | "declined",
    joinedAt: m.joinedAt,
    createdAt: m.createdAt,
  }));
}

/**
 * Verifica se o usuário é líder de um grupo
 */
export async function isGrupoLeader(
  userId: string,
  grupoId: string
): Promise<boolean> {
  const role = await getUserGroupRole(userId, grupoId);
  return role === "leader";
}

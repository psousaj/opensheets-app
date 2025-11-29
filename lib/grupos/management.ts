import { db } from "@/lib/db";
import { grupos, grupoMembros } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { isGrupoLeader } from "./access";

export type CreateGrupoInput = {
  name: string;
  description?: string;
  avatarUrl?: string;
  userId: string;
};

export type InviteMemberInput = {
  grupoId: string;
  email: string;
  requestingUserId: string;
};

export type AcceptInviteInput = {
  inviteId: string;
  userId: string;
};

/**
 * Cria um novo grupo com o usuário como líder
 */
export async function createGrupo(input: CreateGrupoInput) {
  const [grupo] = await db
    .insert(grupos)
    .values({
      name: input.name,
      description: input.description,
      avatarUrl: input.avatarUrl,
      createdByUserId: input.userId,
    })
    .returning();

  if (!grupo) {
    throw new Error("Falha ao criar grupo");
  }

  // Adiciona o criador como líder
  await db.insert(grupoMembros).values({
    grupoId: grupo.id,
    userId: input.userId,
    role: "leader",
    status: "active",
    joinedAt: new Date(),
  });

  return grupo;
}

/**
 * Convida um membro para o grupo (via email)
 * Requer que o usuário seja líder
 */
export async function inviteMember(input: InviteMemberInput) {
  const isLeader = await isGrupoLeader(input.requestingUserId, input.grupoId);
  
  if (!isLeader) {
    throw new Error("Apenas líderes podem convidar membros");
  }

  // Verifica se já existe convite pendente ou membro ativo
  const existing = await db.query.grupoMembros.findFirst({
    where: and(
      eq(grupoMembros.grupoId, input.grupoId),
      eq(grupoMembros.email, input.email)
    ),
  });

  if (existing) {
    throw new Error("Este email já foi convidado ou já é membro");
  }

  const [invite] = await db
    .insert(grupoMembros)
    .values({
      grupoId: input.grupoId,
      email: input.email,
      role: "member",
      status: "pending",
    })
    .returning();

  return invite;
}

/**
 * Aceita um convite de grupo
 * Quando usuário com esse email logar, ele pode aceitar
 */
export async function acceptInvite(input: AcceptInviteInput) {
  const invite = await db.query.grupoMembros.findFirst({
    where: eq(grupoMembros.id, input.inviteId),
    with: {
      user: true,
    },
  });

  if (!invite) {
    throw new Error("Convite não encontrado");
  }

  if (invite.status !== "pending") {
    throw new Error("Este convite já foi processado");
  }

  // Atualiza o convite associando ao userId e marcando como ativo
  const [updated] = await db
    .update(grupoMembros)
    .set({
      userId: input.userId,
      status: "active",
      joinedAt: new Date(),
    })
    .where(eq(grupoMembros.id, input.inviteId))
    .returning();

  return updated;
}

/**
 * Remove um membro do grupo
 * Apenas líderes podem remover membros (exceto outros líderes)
 */
export async function removeFromGrupo(
  grupoId: string,
  membroId: string,
  requestingUserId: string
) {
  const isLeader = await isGrupoLeader(requestingUserId, grupoId);

  if (!isLeader) {
    throw new Error("Apenas líderes podem remover membros");
  }

  const membro = await db.query.grupoMembros.findFirst({
    where: eq(grupoMembros.id, membroId),
  });

  if (!membro) {
    throw new Error("Membro não encontrado");
  }

  if (membro.role === "leader") {
    throw new Error("Não é possível remover um líder");
  }

  await db.delete(grupoMembros).where(eq(grupoMembros.id, membroId));

  return { success: true };
}

/**
 * Atualiza informações do grupo
 * Apenas líderes podem atualizar
 */
export async function updateGrupo(
  grupoId: string,
  userId: string,
  data: Partial<Pick<typeof grupos.$inferInsert, "name" | "description" | "avatarUrl">>
) {
  const isLeader = await isGrupoLeader(userId, grupoId);

  if (!isLeader) {
    throw new Error("Apenas líderes podem atualizar o grupo");
  }

  const [updated] = await db
    .update(grupos)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(grupos.id, grupoId))
    .returning();

  return updated;
}

/**
 * Reenvia um convite para um membro
 * Apenas líderes podem reenviar
 */
export async function resendInvite(
  grupoId: string,
  email: string,
  requestingUserId: string
) {
  const isLeader = await isGrupoLeader(requestingUserId, grupoId);

  if (!isLeader) {
    throw new Error("Apenas líderes podem reenviar convites");
  }

  const invite = await db.query.grupoMembros.findFirst({
    where: and(
      eq(grupoMembros.grupoId, grupoId),
      eq(grupoMembros.email, email),
      eq(grupoMembros.status, "pending")
    ),
  });

  if (!invite) {
    throw new Error("Convite não encontrado ou já aceito");
  }

  return invite;
}

/**
 * Deleta um grupo
 * Apenas líderes podem deletar o grupo
 */
export async function deleteGrupo(grupoId: string, userId: string) {
  const isLeader = await isGrupoLeader(userId, grupoId);

  if (!isLeader) {
    throw new Error("Apenas líderes podem deletar o grupo");
  }

  await db.delete(grupos).where(eq(grupos.id, grupoId));

  return { success: true };
}

/**
 * Busca convites pendentes para um email específico
 */
export async function fetchPendingInvitesForEmail(email: string) {
  const invites = await db.query.grupoMembros.findMany({
    where: and(
      eq(grupoMembros.email, email),
      eq(grupoMembros.status, "pending")
    ),
    with: {
      grupo: {
        with: {
          createdByUser: {
            columns: {
              name: true,
              email: true,
            },
          },
        },
      },
    },
  });

  return invites;
}

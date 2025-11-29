"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getUser } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { grupos } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  createGrupo,
  inviteMember,
  removeFromGrupo,
  resendInvite,
  deleteGrupo,
} from "@/lib/grupos/management";
import { fetchGrupoMembros } from "@/lib/grupos/access";
import { sendGroupInviteEmail } from "@/lib/grupos/notifications";

const createGrupoSchema = z.object({
  name: z.string().min(3, "Nome deve ter pelo menos 3 caracteres"),
  description: z.string().optional(),
});

const inviteMemberSchema = z.object({
  email: z.string().email("Email inválido"),
  grupoId: z.string().uuid(),
});

export async function createGrupoAction(formData: FormData) {
  const user = await getUser();

  const rawData = {
    name: formData.get("name"),
    description: formData.get("description"),
  };

  const validated = createGrupoSchema.safeParse(rawData);

  if (!validated.success) {
    return { error: validated.error.flatten().fieldErrors };
  }

  try {
    await createGrupo({
      name: validated.data.name,
      description: validated.data.description,
      userId: user.id,
    });

    revalidatePath("/grupos");
    return { success: true };
  } catch {
    return { error: "Erro ao criar grupo" };
  }
}

export async function inviteMemberAction(formData: FormData) {
  const user = await getUser();

  const rawData = {
    email: formData.get("email"),
    grupoId: formData.get("grupoId"),
  };

  const validated = inviteMemberSchema.safeParse(rawData);

  if (!validated.success) {
    return { error: validated.error.flatten().fieldErrors };
  }

  try {
    await inviteMember({
      email: validated.data.email,
      grupoId: validated.data.grupoId,
      requestingUserId: user.id,
    });

    // Enviar email de convite
    const grupo = await db.query.grupos.findFirst({
      where: eq(grupos.id, validated.data.grupoId),
      columns: { name: true },
    });

    if (grupo) {
      await sendGroupInviteEmail({
        to: validated.data.email,
        grupoName: grupo.name,
        inviterName: user.name || "Um usuário do Opensheets",
      });
    }

    revalidatePath(`/grupos/${validated.data.grupoId}`);
    return { success: true };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Erro ao convidar membro" };
  }
}

export async function resendInviteAction(grupoId: string, email: string) {
  const user = await getUser();

  try {
    await resendInvite(grupoId, email, user.id);

    // Enviar email de convite
    const grupo = await db.query.grupos.findFirst({
      where: eq(grupos.id, grupoId),
      columns: { name: true },
    });

    if (grupo) {
      await sendGroupInviteEmail({
        to: email,
        grupoName: grupo.name,
        inviterName: user.name || "Um usuário do Opensheets",
      });
    }

    return { success: true };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Erro ao reenviar convite",
    };
  }
}

export async function revokeInviteAction(grupoId: string, email: string) {
  const user = await getUser();

  try {
    // Buscar o ID do membro pelo email e grupo
    const member = await db.query.grupoMembros.findFirst({
      where: (membros, { and, eq }) =>
        and(eq(membros.grupoId, grupoId), eq(membros.email, email)),
    });

    if (!member) {
      throw new Error("Convite não encontrado");
    }

    await removeFromGrupo(grupoId, member.id, user.id);
    revalidatePath("/grupos");
    return { success: true };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Erro ao revogar convite",
    };
  }
}

export async function getGroupMembersAction(grupoId: string) {
  const user = await getUser();
  try {
    const members = await fetchGrupoMembros(grupoId, user.id);
    return { success: true, data: members };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Erro ao buscar membros",
    };
  }
}

export async function deleteGrupoAction(grupoId: string) {
  const user = await getUser();

  try {
    await deleteGrupo(grupoId, user.id);
    revalidatePath("/grupos");
    return { success: true };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Erro ao deletar grupo",
    };
  }
}

export async function removeMemberAction(grupoId: string, memberId: string) {
  const user = await getUser();

  try {
    await removeFromGrupo(grupoId, memberId, user.id);
    revalidatePath(`/grupos/${grupoId}`);
    return { success: true };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Erro ao remover membro" };
  }
}

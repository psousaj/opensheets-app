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
} from "@/lib/grupos/management";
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

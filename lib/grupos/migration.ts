import { db } from "@/lib/db";
import { user, pagadores, grupos, grupoMembros, lancamentos } from "@/db/schema";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { eq, isNull, and } from "drizzle-orm";

/**
 * Migra todos os pagadores existentes para o modelo de grupos
 * 
 * Para cada usuário:
 * 1. Cria um grupo "Pessoal" (se não existir)
 * 2. Adiciona o usuário como líder do grupo
 * 3. Associa todas as suas transações ao grupo
 * 
 * IMPORTANTE: Esta função é idempotente - pode ser executada múltiplas vezes
 */
export async function migratePagadoresToGrupos() {
  console.log("🔄 Iniciando migração de pagadores para grupos...");

  // Busca todos os usuários
  const users = await db.query.user.findMany();

  console.log(`📊 Encontrados ${users.length} usuários para migrar`);

  for (const currentUser of users) {
    console.log(`\n👤 Processando usuário: ${currentUser.name} (${currentUser.id})`);

    await db.transaction(async (tx) => {
      // Verifica se já existe grupo "Pessoal" para este usuário
      let grupoPessoal = await tx.query.grupos.findFirst({
        where: (grupos, { and, eq }) =>
          and(
            eq(grupos.createdByUserId, currentUser.id),
            eq(grupos.name, "Pessoal")
          ),
      });

      if (!grupoPessoal) {
        // Cria grupo "Pessoal"
        const [novoGrupo] = await tx
          .insert(grupos)
          .values({
            name: "Pessoal",
            description: "Minhas transações pessoais",
            createdByUserId: currentUser.id,
          })
          .returning();

        grupoPessoal = novoGrupo;
        console.log(`  ✅ Grupo "Pessoal" criado: ${grupoPessoal?.id}`);

        // Adiciona o usuário como líder do grupo
        await tx.insert(grupoMembros).values({
          grupoId: grupoPessoal!.id,
          userId: currentUser.id,
          role: "leader",
          status: "active",
          joinedAt: new Date(),
        });
        console.log(`  ✅ Usuário adicionado como líder do grupo`);
      } else {
        console.log(`  ℹ️  Grupo "Pessoal" já existe: ${grupoPessoal.id}`);
      }

      // Associa todas as transações sem grupo a este grupo
      const { rowCount } = await tx
        .update(lancamentos)
        .set({
          grupoId: grupoPessoal!.id,
        })
        .where(
          and(
            eq(lancamentos.userId, currentUser.id),
            isNull(lancamentos.grupoId)
          )
        );

      console.log(`  ✅ ${rowCount ?? 0} transações associadas ao grupo "Pessoal"`);
    });
  }

  console.log("\n🎉 Migração concluída com sucesso!");
}

/**
 * Verifica quantas transações ainda precisam ser migradas
 */
export async function checkMigrationStatus() {
  const rows = await db
    .select()
    .from(lancamentos)
    .where(isNull(lancamentos.grupoId));

  return {
    pendingMigrations: rows.length,
  };
}

/**
 * Desfaz a migração (apenas para desenvolvimento/teste)
 * CUIDADO: Esta função remove todos os grupos "Pessoal"
 */
export async function rollbackMigration() {
  console.log("⚠️  Desfazendo migração...");

  await db.transaction(async (tx) => {
    // Remove associação de transações com grupos
    await tx
      .update(lancamentos)
      .set({ grupoId: null })
      .where(isNull(lancamentos.grupoId));

    // Remove todos os grupos "Pessoal"
    const gruposPessoais = await tx.query.grupos.findMany({
      where: eq(grupos.name, "Pessoal"),
    });

    for (const grupo of gruposPessoais) {
      await tx.delete(grupos).where(eq(grupos.id, grupo.id));
    }

    console.log(`✅ ${gruposPessoais.length} grupos "Pessoal" removidos`);
  });

  console.log("✅ Rollback concluído");
}

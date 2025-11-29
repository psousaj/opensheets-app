#!/usr/bin/env tsx
/**
 * Script para executar a migração de pagadores para grupos
 *
 * NOTA: Execute com o comando `npm run migrate:grupos` que já configura o ambiente
 */

import { migratePagadoresToGrupos, checkMigrationStatus } from "@/lib/grupos/migration";

async function main() {
  console.log("================================");
  console.log("  MIGRAÇÃO: Pagadores → Grupos  ");
  console.log("================================\n");

  try {
    // Verifica status antes da migração
    console.log("📋 Verificando status atual...\n");
    const statusBefore = await checkMigrationStatus();
    console.log(`   Transações pendentes: ${statusBefore.pendingMigrations}\n`);

    // Executa a migração
    await migratePagadoresToGrupos();

    // Verifica status depois da migração
    console.log("\n📋 Verificando status pós-migração...\n");
    const statusAfter = await checkMigrationStatus();
    console.log(`   Transações pendentes: ${statusAfter.pendingMigrations}\n`);

    console.log("================================");
    console.log("  ✅ MIGRAÇÃO CONCLUÍDA!");
    console.log("================================");
  } catch (error) {
    console.error("\n❌ Erro durante a migração:", error);
    process.exit(1);
  }
}

main();

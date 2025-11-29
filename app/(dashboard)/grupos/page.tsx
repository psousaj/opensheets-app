import { CreateGrupoDialog } from "@/components/grupos/create-grupo-dialog";
import { GrupoCard } from "@/components/grupos/grupo-card";
import { getUserSession } from "@/lib/auth/server";
import { fetchUserGrupos } from "@/lib/grupos/access";

export default async function GruposPage() {
  const session = await getUserSession();
  const grupos = await fetchUserGrupos(session.user.id);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Grupos</h1>
          <p className="text-muted-foreground">
            Gerencie seus grupos e membros da família
          </p>
        </div>
        <CreateGrupoDialog />
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {grupos.map((grupo) => (
          <GrupoCard
            key={grupo.id}
            grupo={grupo}
          />
        ))}
      </div>
    </div>
  );
}

import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { fetchUserGrupos } from "@/lib/grupos/access";
import { Plus } from "lucide-react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { CreateGrupoDialog } from "@/components/grupos/create-grupo-dialog";
import { GrupoCard } from "@/components/grupos/grupo-card";

export default async function GruposPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/auth/login");
  }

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
          <GrupoCard key={grupo.id} grupo={grupo} currentUserId={session.user!.id} />
        ))}
      </div>
    </div>
  );
}

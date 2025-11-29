"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Grupo } from "@/db/schema";
import { MoreVertical, Users, UserPlus, Clock, Trash2 } from "lucide-react";
import { InviteMemberDialog } from "./invite-member-dialog";
import { PendingInvitesDialog } from "./pending-invites-dialog";
import { useState } from "react";
import { deleteGrupoAction } from "@/app/(dashboard)/grupos/actions";
import { toast } from "sonner";

interface GrupoCardProps {
  grupo: Grupo & { userRole: "leader" | "member" };
}

export function GrupoCard({ grupo }: GrupoCardProps) {
  const [inviteOpen, setInviteOpen] = useState(false);
  const [pendingOpen, setPendingOpen] = useState(false);
  const isLeader = grupo.userRole === "leader";

  const handleDelete = async () => {
    if (
      !confirm(
        `Tem certeza que deseja excluir o grupo "${grupo.name}"? Essa ação não pode ser desfeita.`
      )
    )
      return;

    const result = await deleteGrupoAction(grupo.id);
    if (result.success) {
      toast.success("Grupo excluído com sucesso");
    } else {
      toast.error(result.error as string);
    }
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
          <div className="space-y-1">
            <CardTitle className="text-xl">{grupo.name}</CardTitle>
            <CardDescription>{grupo.description || "Sem descrição"}</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={isLeader ? "default" : "secondary"}>
              {isLeader ? "Líder" : "Membro"}
            </Badge>
            {isLeader && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setInviteOpen(true)}>
                    <UserPlus className="mr-2 h-4 w-4" />
                    Convidar Membro
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setPendingOpen(true)}>
                    <Clock className="mr-2 h-4 w-4" />
                    Convites Pendentes
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleDelete}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Excluir Grupo
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 pt-4">
            <div className="flex -space-x-2">
              {/* Placeholder para avatares dos membros - precisaria buscar membros */}
              <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-background bg-muted">
                <Users className="h-4 w-4 text-muted-foreground" />
              </div>
            </div>
            <div className="text-sm text-muted-foreground">
               Ver membros
            </div>
          </div>
        </CardContent>
      </Card>

      <InviteMemberDialog 
        open={inviteOpen} 
        onOpenChange={setInviteOpen} 
        grupoId={grupo.id} 
        grupoName={grupo.name}
      />

      <PendingInvitesDialog
        open={pendingOpen}
        onOpenChange={setPendingOpen}
        grupoId={grupo.id}
        grupoName={grupo.name}
      />
    </>
  );
}

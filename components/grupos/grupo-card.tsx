"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Grupo } from "@/db/schema";
import { MoreVertical, Users, UserPlus } from "lucide-react";
import { InviteMemberDialog } from "./invite-member-dialog";
import { useState } from "react";

interface GrupoCardProps {
  grupo: Grupo & { userRole: "leader" | "member" };
  currentUserId: string;
}

export function GrupoCard({ grupo, currentUserId }: GrupoCardProps) {
  const [inviteOpen, setInviteOpen] = useState(false);
  const isLeader = grupo.userRole === "leader";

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
                  {/* Adicionar opção de editar/excluir futuramente */}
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
    </>
  );
}

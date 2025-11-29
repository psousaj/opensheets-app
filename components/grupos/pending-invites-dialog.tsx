"use client";

import {
  getGroupMembersAction,
  resendInviteAction,
  revokeInviteAction,
} from "@/app/(dashboard)/grupos/actions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Mail, Trash2, User } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

interface PendingInvitesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  grupoId: string;
  grupoName: string;
}

type Member = {
  id: string;
  email: string | null;
  status: "active" | "pending" | "declined";
  role: "leader" | "member";
  user: {
    name: string | null;
    image: string | null;
  } | null;
};

export function PendingInvitesDialog({
  open,
  onOpenChange,
  grupoId,
  grupoName,
}: PendingInvitesDialogProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    const result = await getGroupMembersAction(grupoId);
    if (result.success && result.data) {
      setMembers(result.data as Member[]);
    } else {
      toast.error("Erro ao carregar membros.");
    }
    setLoading(false);
  }, [grupoId]);

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => {
        fetchMembers();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [open, fetchMembers]);

  const handleResend = async (email: string) => {
    if (!email) return;
    setActionLoading(email);
    const result = await resendInviteAction(grupoId, email);
    if (result.success) {
      toast.success(`Convite reenviado para ${email}`);
    } else {
      toast.error(result.error as string);
    }
    setActionLoading(null);
  };

  const handleRevoke = async (email: string) => {
    if (!email) return;
    if (!confirm(`Tem certeza que deseja cancelar o convite para ${email}?`))
      return;

    setActionLoading(email);
    const result = await revokeInviteAction(grupoId, email);
    if (result.success) {
      toast.success("Convite cancelado com sucesso");
      fetchMembers(); // Refresh list
    } else {
      toast.error(result.error as string);
    }
    setActionLoading(null);
  };

  const pendingMembers = members.filter((m) => m.status === "pending");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Convites Pendentes</DialogTitle>
          <DialogDescription>
            Gerencie os convites enviados para o grupo <strong>{grupoName}</strong>.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[300px] mt-4">
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : pendingMembers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              Nenhum convite pendente.
            </div>
          ) : (
            <div className="space-y-4">
              {pendingMembers.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between p-2 rounded-lg border bg-card"
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={member.user?.image || undefined} />
                      <AvatarFallback>
                        <User className="h-4 w-4" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-medium truncate">
                        {member.email}
                      </span>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-[10px] px-1.5 h-5">
                          Pendente
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                      onClick={() => handleResend(member.email!)}
                      disabled={actionLoading === member.email}
                      title="Reenviar convite"
                    >
                      {actionLoading === member.email ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Mail className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => handleRevoke(member.email!)}
                      disabled={actionLoading === member.email}
                      title="Cancelar convite"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

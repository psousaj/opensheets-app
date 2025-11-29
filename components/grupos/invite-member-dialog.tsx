"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { toast } from "sonner";
import { inviteMemberAction } from "@/app/(dashboard)/grupos/actions";

interface InviteMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  grupoId: string;
  grupoName: string;
}

export function InviteMemberDialog({
  open,
  onOpenChange,
  grupoId,
  grupoName,
}: InviteMemberDialogProps) {
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    try {
      formData.append("grupoId", grupoId);
      const result = await inviteMemberAction(formData);
      
      if (result.error) {
         if (typeof result.error === "string") {
            toast.error(result.error);
        } else {
            toast.error("Erro ao convidar membro. Verifique o email.");
        }
      } else {
        toast.success("Convite enviado com sucesso!");
        onOpenChange(false);
      }
    } catch (error) {
      toast.error("Ocorreu um erro inesperado.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Convidar Membro</DialogTitle>
          <DialogDescription>
            Convide alguém para participar do grupo <strong>{grupoName}</strong>.
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email do Usuário</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="usuario@exemplo.com"
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Enviando..." : "Enviar Convite"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

import { Resend } from "resend";

export async function sendGroupInviteEmail({
  to,
  grupoName,
  inviterName,
}: {
  to: string;
  grupoName: string;
  inviterName: string;
}) {
  const resendApiKey = process.env.RESEND_API_KEY;
  const resendFrom =
    process.env.RESEND_FROM_EMAIL ?? "Opensheets <onboarding@resend.dev>";

  if (!resendApiKey) {
    console.warn(
      "RESEND_API_KEY não configurada. Email de convite não enviado."
    );
    return;
  }

  const resend = new Resend(resendApiKey);

  await resend.emails.send({
    from: resendFrom,
    to,
    subject: `Convite para participar do grupo ${grupoName}`,
    html: `
      <div style="font-family: sans-serif; color: #333;">
        <h1>Você foi convidado!</h1>
        <p><strong>${inviterName}</strong> convidou você para participar do grupo <strong>${grupoName}</strong> no Opensheets.</p>
        <p>Acesse a plataforma e faça login para aceitar o convite.</p>
        <br />
        <a href="${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}" style="background-color: #000; color: #fff; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Acessar Opensheets</a>
      </div>
    `,
  });
}

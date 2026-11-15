import nodemailer from "nodemailer";
import { ambiente } from "../configuracao/ambiente";

export async function enviarEmail(para: string, assunto: string, texto: string) {
  // Sem SMTP configurado (modo de teste), o e-mail aparece no terminal do servidor.
  // Atenção: em produção, configure o SMTP no .env para o e-mail ser enviado de verdade.
  if (!ambiente.smtp.host) {
    console.log(`\n[e-mail simulado] Para: ${para}\nAssunto: ${assunto}\n\n${texto}\n`);
    return;
  }

  const transporte = nodemailer.createTransport({
    host: ambiente.smtp.host,
    port: ambiente.smtp.porta,
    secure: ambiente.smtp.porta === 465,
    auth: ambiente.smtp.usuario ? { user: ambiente.smtp.usuario, pass: ambiente.smtp.senha } : undefined,
  });

  await transporte.sendMail({ from: ambiente.smtp.remetente, to: para, subject: assunto, text: texto });
}

import "dotenv/config";

function obrigatoria(nome: string): string {
  const valor = process.env[nome];
  if (!valor) {
    throw new Error(`Falta a variável ${nome} no arquivo .env`);
  }
  return valor;
}

export const ambiente = {
  porta: Number(process.env.PORTA ?? 3001),
  urlFront: process.env.URL_FRONT ?? "http://localhost:5173",
  jwtSegredo: obrigatoria("JWT_SEGREDO"),
  chaveApiChatbot: process.env.CHAVE_API_CHATBOT ?? "",
  fusoHorario: process.env.FUSO_HORARIO ?? "America/Campo_Grande",
  smtp: {
    host: process.env.SMTP_HOST ?? "",
    porta: Number(process.env.SMTP_PORTA ?? 587),
    usuario: process.env.SMTP_USUARIO ?? "",
    senha: process.env.SMTP_SENHA ?? "",
    remetente: process.env.SMTP_REMETENTE ?? "Agendamento HU <nao-responder@hu.local>",
  },
  banco: {
    host: process.env.DB_HOST ?? "localhost",
    porta: Number(process.env.DB_PORT ?? 3306),
    usuario: process.env.DB_USER ?? "root",
    senha: process.env.DB_PASSWORD ?? "",
    nome: process.env.DB_NAME ?? "HU",
  },
};

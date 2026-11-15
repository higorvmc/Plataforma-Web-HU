import { Router } from "express";
import {
  listarNotificacoesPendentes,
  registrarAtendimentoDoChatbot,
  registrarInteracaoDoChatbot,
  registrarPedidoDoChatbot,
  registrarResultadoDaNotificacao,
} from "../controladores/bot-controlador";

// A chave do chatbot é exigida em rotas/index.ts
export const botRotas = Router();

botRotas.post("/pedidos", registrarPedidoDoChatbot);
botRotas.post("/atendimentos", registrarAtendimentoDoChatbot); // RF18
botRotas.post("/interacoes", registrarInteracaoDoChatbot); // RF19
botRotas.get("/notificacoes", listarNotificacoesPendentes); // RF14
botRotas.patch("/notificacoes/:id", registrarResultadoDaNotificacao); // RF14

import { Router } from "express";
import { atendimentosRotas } from "./atendimentos-rotas";
import { autenticacaoRotas } from "./autenticacao-rotas";
import { botRotas } from "./bot-rotas";
import { catalogoRotas } from "./catalogo-rotas";
import { consultasRotas } from "./consultas-rotas";
import { interacoesRotas } from "./interacoes-rotas";
import { pacientesRotas } from "./pacientes-rotas";
import { pedidosRotas } from "./pedidos-rotas";
import { relatoriosRotas } from "./relatorios-rotas";
import { usuariosRotas } from "./usuarios-rotas";
import { exigirAutenticacao } from "../middlewares/autenticacao";
import { exigirPerfil } from "../middlewares/exigir-perfil";
import { exigirChaveDoChatbot } from "../middlewares/chave-api-chatbot";
import { Perfil } from "../entidades";

export const rotas = Router();

// ---- Rotas públicas ----
rotas.get("/saude", (_req, res) => {
  res.json({ status: "ok", data: new Date().toISOString() });
});
rotas.use("/autenticacao", autenticacaoRotas);

// ---- Rotas do chatbot: não usam login de pessoa, usam a chave do chatbot ----
rotas.use("/bot", exigirChaveDoChatbot, botRotas);

// ---- Daqui para baixo, tudo exige login (RN01) ----
rotas.use(exigirAutenticacao);

rotas.use("/pacientes", pacientesRotas);
rotas.use("/pedidos", pedidosRotas);
rotas.use("/consultas", consultasRotas);
rotas.use("/catalogo", catalogoRotas);
rotas.use("/atendimentos", atendimentosRotas);

// ---- Só o chefe (RF01, RF05, RF06, RF13, RF19 e relatórios) ----
rotas.use("/usuarios", exigirPerfil(Perfil.CHEFE), usuariosRotas);
rotas.use("/interacoes", exigirPerfil(Perfil.CHEFE), interacoesRotas);
rotas.use("/relatorios", exigirPerfil(Perfil.CHEFE), relatoriosRotas);

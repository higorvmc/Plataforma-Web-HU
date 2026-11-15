import "reflect-metadata";
import { DataSource } from "typeorm";
import { ambiente } from "./ambiente";
import {
  Usuario,
  Paciente,
  Especialidade,
  Medico,
  Pedido,
  Consulta,
  Historico,
  Atendimento,
  LogDeAcesso,
  InteracaoDoChatbot,
  RedefinicaoDeSenha,
  Notificacao,
} from "../entidades";

export const FonteDeDados = new DataSource({
  type: "mysql",
  host: ambiente.banco.host,
  port: ambiente.banco.porta,
  username: ambiente.banco.usuario,
  password: ambiente.banco.senha,
  database: ambiente.banco.nome,
  // Cria e atualiza as tabelas sozinho a partir das entidades.
  // Ótimo para desenvolver rápido; em produção seria desligado.
  synchronize: true,
  entities: [
    Usuario,
    Paciente,
    Especialidade,
    Medico,
    Pedido,
    Consulta,
    Historico,
    Atendimento,
    LogDeAcesso,
    InteracaoDoChatbot,
    RedefinicaoDeSenha,
    Notificacao,
  ],
});

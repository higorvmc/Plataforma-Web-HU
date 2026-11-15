import { EntityManager } from "typeorm";
import { Atendimento, Consulta, Historico, Origem, Pedido, Usuario } from "../entidades";

interface DadosHistorico {
  acao: string;
  detalhes?: string | null;
  consulta?: Consulta | null;
  pedido?: Pedido | null;
  atendimento?: Atendimento | null;
  usuarioId?: number | null;
  origem?: Origem;
}

// RF11 e RN05: grava uma linha no histórico.
// Recebe o "manager" para participar da mesma transação da operação principal.
export async function registrarHistorico(manager: EntityManager, dados: DadosHistorico) {
  await manager.getRepository(Historico).save({
    acao: dados.acao,
    detalhes: dados.detalhes ?? null,
    consulta: dados.consulta ?? null,
    pedido: dados.pedido ?? null,
    atendimento: dados.atendimento ?? null,
    usuario: dados.usuarioId ? ({ id: dados.usuarioId } as Usuario) : null,
    origem: dados.origem ?? Origem.PLATAFORMA,
  });
}

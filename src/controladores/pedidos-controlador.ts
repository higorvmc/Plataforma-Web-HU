import { Request, Response } from "express";
import { FindOptionsWhere, In } from "typeorm";
import { FonteDeDados } from "../configuracao/fonte-de-dados";
import { Origem, Paciente, Pedido, StatusPedido, TipoPedido } from "../entidades";
import { registrarHistorico } from "../servicos/historico-servico";
import { somenteDigitos } from "../utilitarios/cpf";
import { ErroDeNegocio } from "../utilitarios/erro-de-negocio";
import { mesmoTelefone } from "../utilitarios/telefone";
import { idDaRota, texto } from "../utilitarios/validacao";

const repositorio = () => FonteDeDados.getRepository(Pedido);

// O chatbot guarda o CPF como o paciente digitou, e o paciente pode ter sido
// cadastrado depois do pedido. Por isso, quando o pedido não está ligado a um
// paciente, procuramos pelo CPF informado.
async function ligarPacientes(pedidos: Pedido[]): Promise<Pedido[]> {
  const cpfs = [
    ...new Set(
      pedidos
        .filter((p) => !p.paciente)
        .map((p) => somenteDigitos(p.cpfInformado))
        .filter((cpf) => cpf.length === 11),
    ),
  ];
  if (cpfs.length === 0) return pedidos;

  const encontrados = await FonteDeDados.getRepository(Paciente).findBy({ cpf: In(cpfs) });
  const porCpf = new Map(encontrados.map((p) => [p.cpf, p]));

  for (const pedido of pedidos) {
    if (!pedido.paciente) pedido.paciente = porCpf.get(somenteDigitos(pedido.cpfInformado)) ?? null;
  }
  return pedidos;
}

// RN09: avisa quando o telefone do WhatsApp não é o cadastrado para o paciente
function comAvisoDeTelefone(pedidos: Pedido[]) {
  return pedidos.map((p) => ({
    ...p,
    telefoneDivergente: !!p.paciente && !mesmoTelefone(p.paciente.telefone, p.telefone),
  }));
}

// GET /api/pedidos?status=PENDENTE&tipo=REMARCACAO
export async function listarPedidos(req: Request, res: Response) {
  const where: FindOptionsWhere<Pedido> = {};

  const status = texto(req.query.status).toUpperCase();
  if (status) {
    if (!Object.values(StatusPedido).includes(status as StatusPedido)) {
      throw new ErroDeNegocio(400, "Status inválido.");
    }
    where.status = status as StatusPedido;
  }

  const tipo = texto(req.query.tipo).toUpperCase();
  if (tipo) {
    if (!Object.values(TipoPedido).includes(tipo as TipoPedido)) {
      throw new ErroDeNegocio(400, "Tipo inválido.");
    }
    where.tipo = tipo as TipoPedido;
  }

  const pedidos = await repositorio().find({
    where,
    relations: { paciente: true, atendidoPor: true },
    order: { criadoEm: "DESC" },
    take: 200,
  });

  res.json(comAvisoDeTelefone(await ligarPacientes(pedidos)));
}

// GET /api/pedidos/:id
export async function obterPedido(req: Request, res: Response) {
  const pedido = await repositorio().findOne({
    where: { id: idDaRota(req) },
    relations: { paciente: true, atendidoPor: true },
  });
  if (!pedido) throw new ErroDeNegocio(404, "Pedido não encontrado.");
  res.json(comAvisoDeTelefone(await ligarPacientes([pedido]))[0]);
}

// PATCH /api/pedidos/:id/status   { status: "ATENDIDO" | "REJEITADO", detalhe? }
// Serve para pedidos que não viram consulta (cancelamento, listagem, recusa).
// Pedido de remarcação atendido com uma consulta é fechado sozinho em POST /api/consultas.
export async function atualizarStatusPedido(req: Request, res: Response) {
  const id = idDaRota(req);
  const novoStatus = texto(req.body?.status).toUpperCase();

  if (novoStatus !== StatusPedido.ATENDIDO && novoStatus !== StatusPedido.REJEITADO) {
    throw new ErroDeNegocio(400, "O status deve ser ATENDIDO ou REJEITADO.");
  }

  const pedido = await repositorio().findOneBy({ id });
  if (!pedido) throw new ErroDeNegocio(404, "Pedido não encontrado.");
  if (pedido.status !== StatusPedido.PENDENTE) {
    throw new ErroDeNegocio(409, "Este pedido já foi tratado.");
  }

  const detalhe = texto(req.body?.detalhe) || null;

  await FonteDeDados.transaction(async (m) => {
    await m.update(Pedido, id, {
      status: novoStatus as StatusPedido,
      atendidoPor: { id: req.usuario!.id },
    });
    await registrarHistorico(m, {
      acao: novoStatus === StatusPedido.ATENDIDO ? "PEDIDO_ATENDIDO" : "PEDIDO_REJEITADO",
      detalhes: detalhe,
      pedido,
      usuarioId: req.usuario!.id,
      origem: Origem.PLATAFORMA,
    });
  });

  res.json(await repositorio().findOneBy({ id }));
}

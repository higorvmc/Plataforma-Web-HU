import { Request, Response } from "express";
import { In, Not } from "typeorm";
import { FonteDeDados } from "../configuracao/fonte-de-dados";
import {
  Consulta,
  Historico,
  Medico,
  Notificacao,
  Origem,
  Paciente,
  Pedido,
  StatusConsulta,
  StatusNotificacao,
  StatusPedido,
  TipoNotificacao,
} from "../entidades";
import { registrarHistorico } from "../servicos/historico-servico";
import { enfileirarNotificacao } from "../servicos/notificacao-servico";
import { somenteDigitos } from "../utilitarios/cpf";
import { ErroDeNegocio } from "../utilitarios/erro-de-negocio";
import { idDaRota, inteiroPositivo, texto } from "../utilitarios/validacao";

const repositorio = () => FonteDeDados.getRepository(Consulta);

function lerData(valor: unknown, campo: string): Date {
  const data = new Date(String(valor));
  if (Number.isNaN(data.getTime())) throw new ErroDeNegocio(400, `Data inválida em "${campo}".`);
  return data;
}

// GET /api/consultas?status=AGENDADA&pacienteCpf=...&de=2026-11-01&ate=2026-11-30   (RF07)
export async function listarConsultas(req: Request, res: Response) {
  const consulta = repositorio()
    .createQueryBuilder("c")
    .leftJoinAndSelect("c.paciente", "p")
    .leftJoinAndSelect("c.medico", "m")
    .leftJoinAndSelect("m.especialidade", "e")
    .orderBy("c.dataHora", "ASC")
    .take(500);

  const status = texto(req.query.status).toUpperCase();
  if (status) {
    if (!Object.values(StatusConsulta).includes(status as StatusConsulta)) {
      throw new ErroDeNegocio(400, "Status inválido.");
    }
    consulta.andWhere("c.status = :status", { status });
  }

  // Se o filtro de paciente for enviado, tem que ser um CPF válido
  // (senão o filtro seria ignorado e listaria consultas de todos)
  if (req.query.pacienteCpf !== undefined) {
    const cpf = somenteDigitos(req.query.pacienteCpf);
    if (cpf.length !== 11) throw new ErroDeNegocio(400, "CPF inválido.");
    consulta.andWhere("p.cpf = :cpf", { cpf });
  }

  if (req.query.de) consulta.andWhere("c.dataHora >= :de", { de: lerData(req.query.de, "de") });
  if (req.query.ate) consulta.andWhere("c.dataHora <= :ate", { ate: lerData(req.query.ate, "ate") });

  const lista = await consulta.getMany();

  // Estado do último aviso enviado ao paciente (para a tela mostrar se ele foi avisado)
  const ultimoAviso = new Map<number, StatusNotificacao>();
  if (lista.length > 0) {
    const avisos = await FonteDeDados.getRepository(Notificacao).find({
      where: { consulta: { id: In(lista.map((c) => c.id)) } },
      relations: { consulta: true },
      order: { criadaEm: "ASC" },
    });
    for (const aviso of avisos) ultimoAviso.set(aviso.consulta!.id, aviso.status);
  }

  res.json(lista.map((c) => ({ ...c, notificacao: ultimoAviso.get(c.id) ?? null })));
}

// POST /api/consultas   { pacienteCpf, medicoId, dataHora, pedidoId? }   (RF08)
export async function criarConsulta(req: Request, res: Response) {
  const pacienteCpf = somenteDigitos(req.body?.pacienteCpf);
  const medicoId = inteiroPositivo(req.body?.medicoId);
  const pedidoId = req.body?.pedidoId != null ? inteiroPositivo(req.body.pedidoId) : null;

  if (pacienteCpf.length !== 11) throw new ErroDeNegocio(400, "Informe o CPF do paciente.");
  if (!medicoId) throw new ErroDeNegocio(400, "Informe o médico.");
  if (req.body?.pedidoId != null && !pedidoId) throw new ErroDeNegocio(400, "Pedido inválido.");

  const dataHora = lerData(req.body?.dataHora, "dataHora");
  if (dataHora.getTime() <= Date.now()) {
    throw new ErroDeNegocio(400, "A data e o horário precisam estar no futuro.");
  }

  const criada = await FonteDeDados.transaction(async (m) => {
    const paciente = await m.findOneBy(Paciente, { cpf: pacienteCpf });
    if (!paciente) throw new ErroDeNegocio(404, "Paciente não encontrado. Cadastre-o primeiro.");

    const medico = await m.findOne(Medico, { where: { id: medicoId }, relations: { especialidade: true } });
    if (!medico) throw new ErroDeNegocio(404, "Médico não encontrado.");

    // Mesmo médico, mesmo horário: não pode
    const conflitos = await m.count(Consulta, {
      where: {
        medico: { id: medicoId },
        dataHora,
        status: Not(StatusConsulta.CANCELADA),
      },
    });
    if (conflitos > 0) {
      throw new ErroDeNegocio(409, "Este médico já tem uma consulta neste horário.");
    }

    let pedido: Pedido | null = null;
    if (pedidoId) {
      pedido = await m.findOneBy(Pedido, { id: pedidoId });
      if (!pedido) throw new ErroDeNegocio(404, "Pedido não encontrado.");
      if (pedido.status !== StatusPedido.PENDENTE) {
        throw new ErroDeNegocio(409, "Este pedido já foi tratado.");
      }
    }

    const nova = await m.save(Consulta, {
      paciente,
      medico,
      dataHora,
      pedido,
      origem: pedido ? Origem.CHATBOT : Origem.PLATAFORMA,
    });

    if (pedido) {
      await m.update(Pedido, pedido.id, {
        status: StatusPedido.ATENDIDO,
        atendidoPor: { id: req.usuario!.id },
      });
    }

    await registrarHistorico(m, {
      acao: "CONSULTA_AGENDADA",
      detalhes: `Agendada para ${dataHora.toISOString()}`,
      consulta: nova,
      pedido,
      usuarioId: req.usuario!.id,
    });

    await enfileirarNotificacao(m, TipoNotificacao.CONSULTA_AGENDADA, nova);

    return nova;
  });

  res.status(201).json(criada);
}

// PATCH /api/consultas/:id/confirmar
// Para quando o paciente confirma por outro meio (ex.: telefone). Pelo chatbot virá depois.
export async function confirmarConsulta(req: Request, res: Response) {
  const id = idDaRota(req);

  await FonteDeDados.transaction(async (m) => {
    const consulta = await m.findOneBy(Consulta, { id });
    if (!consulta) throw new ErroDeNegocio(404, "Consulta não encontrada.");
    if (consulta.status !== StatusConsulta.AGENDADA) {
      throw new ErroDeNegocio(409, "Só é possível confirmar uma consulta agendada.");
    }

    await m.update(Consulta, id, { status: StatusConsulta.CONFIRMADA });
    await registrarHistorico(m, {
      acao: "CONSULTA_CONFIRMADA",
      consulta,
      usuarioId: req.usuario!.id,
    });
  });

  res.json(await repositorio().findOne({ where: { id }, relations: { paciente: true, medico: true } }));
}

// PATCH /api/consultas/:id/cancelar   { motivo?, pedidoId? }   (RF09, RN05)
// pedidoId: pedido de cancelamento do chatbot que está sendo atendido, se houver.
export async function cancelarConsulta(req: Request, res: Response) {
  const id = idDaRota(req);
  const motivo = texto(req.body?.motivo) || null;
  const pedidoId = req.body?.pedidoId != null ? inteiroPositivo(req.body.pedidoId) : null;
  if (req.body?.pedidoId != null && !pedidoId) throw new ErroDeNegocio(400, "Pedido inválido.");

  await FonteDeDados.transaction(async (m) => {
    const consulta = await m.findOne(Consulta, {
      where: { id },
      relations: { paciente: true, medico: { especialidade: true } },
    });
    if (!consulta) throw new ErroDeNegocio(404, "Consulta não encontrada.");
    if (consulta.status === StatusConsulta.CANCELADA) {
      throw new ErroDeNegocio(409, "Esta consulta já está cancelada.");
    }

    let pedido: Pedido | null = null;
    if (pedidoId) {
      pedido = await m.findOneBy(Pedido, { id: pedidoId });
      if (!pedido) throw new ErroDeNegocio(404, "Pedido não encontrado.");
      if (pedido.status !== StatusPedido.PENDENTE) {
        throw new ErroDeNegocio(409, "Este pedido já foi tratado.");
      }
      await m.update(Pedido, pedidoId, {
        status: StatusPedido.ATENDIDO,
        atendidoPor: { id: req.usuario!.id },
      });
    }

    await m.update(Consulta, id, { status: StatusConsulta.CANCELADA });

    // RN05: o cancelamento fica registrado no histórico
    await registrarHistorico(m, {
      acao: "CONSULTA_CANCELADA",
      detalhes: motivo,
      consulta,
      pedido,
      usuarioId: req.usuario!.id,
    });

    await enfileirarNotificacao(m, TipoNotificacao.CONSULTA_CANCELADA, consulta);
  });

  res.json(await repositorio().findOne({ where: { id }, relations: { paciente: true, medico: true } }));
}

// GET /api/consultas/:id/historico   (RF11)
export async function historicoDaConsulta(req: Request, res: Response) {
  const id = idDaRota(req);

  const consulta = await repositorio().findOneBy({ id });
  if (!consulta) throw new ErroDeNegocio(404, "Consulta não encontrada.");

  const linhas = await FonteDeDados.getRepository(Historico).find({
    where: { consulta: { id } },
    relations: { usuario: true },
    order: { criadoEm: "ASC" },
  });

  // Devolve só o necessário do usuário (sem e-mail nem CPF)
  res.json(
    linhas.map((h) => ({
      id: h.id,
      acao: h.acao,
      detalhes: h.detalhes,
      origem: h.origem,
      criadoEm: h.criadoEm,
      usuario: h.usuario ? { id: h.usuario.id, nome: h.usuario.nome } : null,
    })),
  );
}

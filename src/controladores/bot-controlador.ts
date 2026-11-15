import { Request, Response } from "express";
import { In } from "typeorm";
import { FonteDeDados } from "../configuracao/fonte-de-dados";
import {
  Atendimento,
  InteracaoDoChatbot,
  Notificacao,
  Origem,
  Paciente,
  Pedido,
  StatusAtendimento,
  StatusNotificacao,
  TipoPedido,
} from "../entidades";
import { registrarHistorico } from "../servicos/historico-servico";
import { somenteDigitos } from "../utilitarios/cpf";
import { ErroDeNegocio } from "../utilitarios/erro-de-negocio";
import { idDaRota, texto } from "../utilitarios/validacao";

// POST /api/bot/pedidos
// { tipo, telefone, cpf, especialidade?, medico?, dataPreferencia?, detalhe? }
// O chatbot chama esta rota quando o paciente termina um pedido.
// Só grava e devolve o número do pedido: nenhum dado de paciente sai daqui.
export async function registrarPedidoDoChatbot(req: Request, res: Response) {
  const tipo = texto(req.body?.tipo).toUpperCase();
  if (!Object.values(TipoPedido).includes(tipo as TipoPedido)) {
    throw new ErroDeNegocio(400, "Tipo de pedido inválido.");
  }

  const telefone = somenteDigitos(req.body?.telefone);
  if (telefone.length < 10 || telefone.length > 15) {
    throw new ErroDeNegocio(400, "Telefone inválido.");
  }

  // O paciente digita o CPF como quiser; guardamos o texto original
  const cpfInformado = texto(req.body?.cpf).slice(0, 30);
  const cpfLimpo = somenteDigitos(cpfInformado);

  const paciente = cpfLimpo.length === 11 ? await FonteDeDados.getRepository(Paciente).findOneBy({ cpf: cpfLimpo }) : null;

  const pedido = await FonteDeDados.transaction(async (m) => {
    const novo = await m.save(Pedido, {
      tipo: tipo as TipoPedido,
      origem: Origem.CHATBOT,
      telefone,
      cpfInformado,
      paciente,
      especialidadeInformada: texto(req.body?.especialidade).slice(0, 100) || null,
      medicoInformado: texto(req.body?.medico).slice(0, 100) || null,
      dataPreferencia: texto(req.body?.dataPreferencia).slice(0, 100) || null,
      detalhe: texto(req.body?.detalhe) || null,
    });

    await registrarHistorico(m, {
      acao: "PEDIDO_RECEBIDO",
      detalhes: tipo,
      pedido: novo,
      origem: Origem.CHATBOT,
    });

    return novo;
  });

  res.status(201).json({ id: pedido.id });
}

// ---------------------------------------------------------------------------
// RF14 — fila de notificações (o chatbot busca e envia pelo WhatsApp)
// ---------------------------------------------------------------------------

const MAXIMO_DE_TENTATIVAS = 5;

// GET /api/bot/notificacoes?limite=20
// Devolve só o que é preciso para enviar: número e texto da mensagem.
export async function listarNotificacoesPendentes(req: Request, res: Response) {
  const limite = Math.min(Number(req.query.limite) || 20, 50);

  const pendentes = await FonteDeDados.getRepository(Notificacao).find({
    where: { status: StatusNotificacao.PENDENTE },
    order: { criadaEm: "ASC" },
    take: limite,
  });

  res.json(pendentes.map((n) => ({ id: n.id, telefone: n.telefone, mensagem: n.mensagem })));
}

// PATCH /api/bot/notificacoes/:id   { enviada: true | false, erro? }
export async function registrarResultadoDaNotificacao(req: Request, res: Response) {
  const id = idDaRota(req);
  const repositorio = FonteDeDados.getRepository(Notificacao);

  const notificacao = await repositorio.findOneBy({ id });
  if (!notificacao) throw new ErroDeNegocio(404, "Notificação não encontrada.");
  if (notificacao.status !== StatusNotificacao.PENDENTE) {
    throw new ErroDeNegocio(409, "Esta notificação já foi finalizada.");
  }

  if (req.body?.enviada === true) {
    await repositorio.update(id, { status: StatusNotificacao.ENVIADA, enviadaEm: new Date(), erro: null });
  } else {
    // Falhou: tenta de novo na próxima busca, até o limite de tentativas
    const tentativas = notificacao.tentativas + 1;
    await repositorio.update(id, {
      tentativas,
      erro: texto(req.body?.erro).slice(0, 500) || null,
      status: tentativas >= MAXIMO_DE_TENTATIVAS ? StatusNotificacao.FALHOU : StatusNotificacao.PENDENTE,
    });
  }

  res.status(204).send();
}

// ---------------------------------------------------------------------------
// RF18 — encaminhar atendimento para um funcionário
// ---------------------------------------------------------------------------

function lerTelefone(valor: unknown): string {
  const telefone = somenteDigitos(valor);
  if (telefone.length < 10 || telefone.length > 15) throw new ErroDeNegocio(400, "Telefone inválido.");
  return telefone;
}

// POST /api/bot/atendimentos   { telefone, cpf?, motivo? }
// O chatbot chama quando o paciente pede para falar com um atendente.
export async function registrarAtendimentoDoChatbot(req: Request, res: Response) {
  const telefone = lerTelefone(req.body?.telefone);
  const motivo = (texto(req.body?.motivo) || "Paciente pediu para falar com um atendente.").slice(0, 1000);

  const repositorio = FonteDeDados.getRepository(Atendimento);

  // Se este telefone já tem um atendimento em aberto, não cria outro (evita repetição)
  const existente = await repositorio.findOne({
    where: { telefone, status: In([StatusAtendimento.ABERTO, StatusAtendimento.EM_ANDAMENTO]) },
  });
  if (existente) {
    res.status(200).json({ id: existente.id, jaExistia: true });
    return;
  }

  const cpf = somenteDigitos(req.body?.cpf);
  const paciente = cpf.length === 11 ? await FonteDeDados.getRepository(Paciente).findOneBy({ cpf }) : null;

  const novo = await FonteDeDados.transaction(async (m) => {
    const atendimento = await m.save(Atendimento, { paciente, telefone, motivo });

    await registrarHistorico(m, {
      acao: "ATENDIMENTO_ABERTO",
      detalhes: motivo,
      atendimento,
      origem: Origem.CHATBOT,
    });

    return atendimento;
  });

  res.status(201).json({ id: novo.id });
}

// ---------------------------------------------------------------------------
// RF19 — registrar as interações do chatbot
// ---------------------------------------------------------------------------

// POST /api/bot/interacoes   { telefone, cpf?, mensagem, resposta? }
export async function registrarInteracaoDoChatbot(req: Request, res: Response) {
  const telefone = lerTelefone(req.body?.telefone);
  const mensagem = texto(req.body?.mensagem);
  if (!mensagem) throw new ErroDeNegocio(400, "Informe a mensagem.");

  const cpf = somenteDigitos(req.body?.cpf);
  const paciente = cpf.length === 11 ? await FonteDeDados.getRepository(Paciente).findOneBy({ cpf }) : null;

  await FonteDeDados.getRepository(InteracaoDoChatbot).save({
    telefone,
    paciente,
    mensagem: mensagem.slice(0, 2000),
    resposta: texto(req.body?.resposta).slice(0, 2000) || null,
  });

  res.status(201).send();
}

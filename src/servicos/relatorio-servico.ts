import { Between } from "typeorm";
import { ambiente } from "../configuracao/ambiente";
import { FonteDeDados } from "../configuracao/fonte-de-dados";
import {
  Atendimento,
  Consulta,
  Historico,
  Notificacao,
  Pedido,
  StatusAtendimento,
  StatusConsulta,
  StatusNotificacao,
  StatusPedido,
  TipoPedido,
} from "../entidades";
import { ErroDeNegocio } from "../utilitarios/erro-de-negocio";
import { texto } from "../utilitarios/validacao";

// ---------------------------------------------------------------------------
// Período do relatório
// ---------------------------------------------------------------------------

export interface Periodo {
  de: Date;
  ate: Date;
  deTexto: string; // AAAA-MM-DD
  ateTexto: string;
}

const MS_POR_DIA = 86_400_000;
const MS_POR_HORA = 3_600_000;

const doisDigitos = (n: number) => String(n).padStart(2, "0");
const dataLocalTexto = (d: Date) => `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`;

// Lê ?de=AAAA-MM-DD&ate=AAAA-MM-DD. Sem datas, usa os últimos 30 dias.
export function lerPeriodo(consulta: { de?: unknown; ate?: unknown }): Periodo {
  const hoje = new Date();
  const ateTexto = texto(consulta.ate) || dataLocalTexto(hoje);
  const deTexto =
    texto(consulta.de) || dataLocalTexto(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 29));

  const formato = /^\d{4}-\d{2}-\d{2}$/;
  if (!formato.test(deTexto) || !formato.test(ateTexto)) {
    throw new ErroDeNegocio(400, "Use datas no formato AAAA-MM-DD.");
  }

  const de = new Date(`${deTexto}T00:00:00`);
  const ate = new Date(`${ateTexto}T23:59:59.999`); // o último dia entra inteiro

  if (Number.isNaN(de.getTime()) || Number.isNaN(ate.getTime())) throw new ErroDeNegocio(400, "Data inválida.");
  if (de > ate) throw new ErroDeNegocio(400, "A data inicial não pode ser depois da final.");
  if (ate.getTime() - de.getTime() > 366 * MS_POR_DIA) throw new ErroDeNegocio(400, "O período máximo é de 1 ano.");

  return { de, ate, deTexto, ateTexto };
}

// ---------------------------------------------------------------------------
// Resumo de desempenho
// ---------------------------------------------------------------------------

export interface Resumo {
  periodo: { de: string; ate: string };
  consultas: {
    total: number;
    agendadas: number;
    confirmadas: number;
    canceladas: number;
    percentualConfirmadas: number | null;
    percentualCanceladas: number | null;
  };
  porMedico: { medico: string; especialidade: string; total: number; confirmadas: number; canceladas: number }[];
  porEspecialidade: { especialidade: string; total: number; confirmadas: number; canceladas: number }[];
  pedidos: {
    total: number;
    pendentes: number;
    atendidos: number;
    rejeitados: number;
    remarcacao: number;
    cancelamento: number;
    listagem: number;
    tempoMedioRespostaHoras: number | null;
  };
  atendimentos: {
    total: number;
    abertos: number;
    emAndamento: number;
    encerrados: number;
    tempoMedioEncerramentoHoras: number | null;
  };
  notificacoes: { enviadas: number; pendentes: number; falharam: number };
  atendentes: { nome: string; consultasAgendadas: number; pedidosTratados: number; atendimentosEncerrados: number }[];
}

const percentual = (parte: number, total: number) => (total === 0 ? null : Math.round((parte / total) * 1000) / 10);

const mediaEmHoras = (duracoesMs: number[]) =>
  duracoesMs.length === 0
    ? null
    : Math.round((duracoesMs.reduce((a, b) => a + b, 0) / duracoesMs.length / MS_POR_HORA) * 10) / 10;

export async function montarResumo(periodo: Periodo): Promise<Resumo> {
  const intervalo = Between(periodo.de, periodo.ate);
  const contarAvisos = (status: StatusNotificacao) =>
    FonteDeDados.getRepository(Notificacao).count({ where: { criadaEm: intervalo, status } });

  const [consultas, pedidos, atendimentos, agendamentos, avisosEnviados, avisosPendentes, avisosFalharam] =
    await Promise.all([
      // Consultas cuja DATA cai no período
      FonteDeDados.getRepository(Consulta).find({
        where: { dataHora: intervalo },
        relations: { medico: { especialidade: true } },
      }),
      // Pedidos RECEBIDOS no período
      FonteDeDados.getRepository(Pedido).find({ where: { criadoEm: intervalo }, relations: { atendidoPor: true } }),
      FonteDeDados.getRepository(Atendimento).find({ where: { criadoEm: intervalo }, relations: { atendente: true } }),
      FonteDeDados.getRepository(Historico).find({
        where: { acao: "CONSULTA_AGENDADA", criadoEm: intervalo },
        relations: { usuario: true },
      }),
      contarAvisos(StatusNotificacao.ENVIADA),
      contarAvisos(StatusNotificacao.PENDENTE),
      contarAvisos(StatusNotificacao.FALHOU),
    ]);

  // ---- Consultas ----
  const confirmadas = consultas.filter((c) => c.status === StatusConsulta.CONFIRMADA).length;
  const canceladas = consultas.filter((c) => c.status === StatusConsulta.CANCELADA).length;

  const medicos = new Map<number, Resumo["porMedico"][number]>();
  for (const c of consultas) {
    const linha = medicos.get(c.medico.id) ?? {
      medico: c.medico.nome,
      especialidade: c.medico.especialidade.nome,
      total: 0,
      confirmadas: 0,
      canceladas: 0,
    };
    linha.total++;
    if (c.status === StatusConsulta.CONFIRMADA) linha.confirmadas++;
    if (c.status === StatusConsulta.CANCELADA) linha.canceladas++;
    medicos.set(c.medico.id, linha);
  }
  const porMedico = [...medicos.values()].sort((a, b) => b.total - a.total);

  const especialidades = new Map<string, Resumo["porEspecialidade"][number]>();
  for (const m of porMedico) {
    const linha = especialidades.get(m.especialidade) ?? {
      especialidade: m.especialidade,
      total: 0,
      confirmadas: 0,
      canceladas: 0,
    };
    linha.total += m.total;
    linha.confirmadas += m.confirmadas;
    linha.canceladas += m.canceladas;
    especialidades.set(m.especialidade, linha);
  }
  const porEspecialidade = [...especialidades.values()].sort((a, b) => b.total - a.total);

  // ---- Pedidos ----
  const tratados = pedidos.filter((p) => p.status !== StatusPedido.PENDENTE);

  // ---- Atendimentos ----
  const encerrados = atendimentos.filter((a) => a.status === StatusAtendimento.ENCERRADO);

  // ---- Desempenho por atendente ----
  const atendentes = new Map<number, Resumo["atendentes"][number]>();
  const linhaDoAtendente = (u: { id: number; nome: string }) => {
    let linha = atendentes.get(u.id);
    if (!linha) {
      linha = { nome: u.nome, consultasAgendadas: 0, pedidosTratados: 0, atendimentosEncerrados: 0 };
      atendentes.set(u.id, linha);
    }
    return linha;
  };
  for (const h of agendamentos) if (h.usuario) linhaDoAtendente(h.usuario).consultasAgendadas++;
  for (const p of tratados) if (p.atendidoPor) linhaDoAtendente(p.atendidoPor).pedidosTratados++;
  for (const a of encerrados) if (a.atendente) linhaDoAtendente(a.atendente).atendimentosEncerrados++;

  return {
    periodo: { de: periodo.deTexto, ate: periodo.ateTexto },
    consultas: {
      total: consultas.length,
      agendadas: consultas.filter((c) => c.status === StatusConsulta.AGENDADA).length,
      confirmadas,
      canceladas,
      percentualConfirmadas: percentual(confirmadas, consultas.length),
      percentualCanceladas: percentual(canceladas, consultas.length),
    },
    porMedico,
    porEspecialidade,
    pedidos: {
      total: pedidos.length,
      pendentes: pedidos.length - tratados.length,
      atendidos: pedidos.filter((p) => p.status === StatusPedido.ATENDIDO).length,
      rejeitados: pedidos.filter((p) => p.status === StatusPedido.REJEITADO).length,
      remarcacao: pedidos.filter((p) => p.tipo === TipoPedido.REMARCACAO).length,
      cancelamento: pedidos.filter((p) => p.tipo === TipoPedido.CANCELAMENTO).length,
      listagem: pedidos.filter((p) => p.tipo === TipoPedido.LISTAGEM).length,
      // atualizadoEm só muda quando o pedido é tratado, então serve como "hora da resposta"
      tempoMedioRespostaHoras: mediaEmHoras(tratados.map((p) => p.atualizadoEm.getTime() - p.criadoEm.getTime())),
    },
    atendimentos: {
      total: atendimentos.length,
      abertos: atendimentos.filter((a) => a.status === StatusAtendimento.ABERTO).length,
      emAndamento: atendimentos.filter((a) => a.status === StatusAtendimento.EM_ANDAMENTO).length,
      encerrados: encerrados.length,
      tempoMedioEncerramentoHoras: mediaEmHoras(
        encerrados.filter((a) => a.encerradoEm).map((a) => a.encerradoEm!.getTime() - a.criadoEm.getTime()),
      ),
    },
    notificacoes: { enviadas: avisosEnviados, pendentes: avisosPendentes, falharam: avisosFalharam },
    atendentes: [...atendentes.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
  };
}

// ---------------------------------------------------------------------------
// Linhas para os arquivos CSV
// ---------------------------------------------------------------------------

type Linha = (string | number | null)[];

// Resumo em formato de planilha simples: Seção; Indicador; Valor
export function resumoParaLinhas(r: Resumo): Linha[] {
  const linhas: Linha[] = [
    ["Seção", "Indicador", "Valor"],
    ["Período", "De", r.periodo.de],
    ["Período", "Até", r.periodo.ate],
    ["Consultas (pela data da consulta)", "Total", r.consultas.total],
    ["Consultas (pela data da consulta)", "Agendadas", r.consultas.agendadas],
    ["Consultas (pela data da consulta)", "Confirmadas", r.consultas.confirmadas],
    ["Consultas (pela data da consulta)", "Canceladas", r.consultas.canceladas],
    ["Consultas (pela data da consulta)", "% confirmadas", r.consultas.percentualConfirmadas],
    ["Consultas (pela data da consulta)", "% canceladas", r.consultas.percentualCanceladas],
  ];

  for (const m of r.porMedico) {
    linhas.push(["Por médico", `${m.medico} (${m.especialidade}) - total`, m.total]);
    linhas.push(["Por médico", `${m.medico} (${m.especialidade}) - confirmadas`, m.confirmadas]);
    linhas.push(["Por médico", `${m.medico} (${m.especialidade}) - canceladas`, m.canceladas]);
  }
  for (const e of r.porEspecialidade) {
    linhas.push(["Por especialidade", `${e.especialidade} - total`, e.total]);
    linhas.push(["Por especialidade", `${e.especialidade} - confirmadas`, e.confirmadas]);
    linhas.push(["Por especialidade", `${e.especialidade} - canceladas`, e.canceladas]);
  }

  linhas.push(
    ["Pedidos do chatbot (recebidos no período)", "Total", r.pedidos.total],
    ["Pedidos do chatbot (recebidos no período)", "Marcar/remarcar", r.pedidos.remarcacao],
    ["Pedidos do chatbot (recebidos no período)", "Cancelar consulta", r.pedidos.cancelamento],
    ["Pedidos do chatbot (recebidos no período)", "Ver consultas", r.pedidos.listagem],
    ["Pedidos do chatbot (recebidos no período)", "Pendentes", r.pedidos.pendentes],
    ["Pedidos do chatbot (recebidos no período)", "Atendidos", r.pedidos.atendidos],
    ["Pedidos do chatbot (recebidos no período)", "Rejeitados", r.pedidos.rejeitados],
    ["Pedidos do chatbot (recebidos no período)", "Tempo médio de resposta (horas)", r.pedidos.tempoMedioRespostaHoras],
    ["Atendimentos (recebidos no período)", "Total", r.atendimentos.total],
    ["Atendimentos (recebidos no período)", "Abertos", r.atendimentos.abertos],
    ["Atendimentos (recebidos no período)", "Em andamento", r.atendimentos.emAndamento],
    ["Atendimentos (recebidos no período)", "Encerrados", r.atendimentos.encerrados],
    ["Atendimentos (recebidos no período)", "Tempo médio até encerrar (horas)", r.atendimentos.tempoMedioEncerramentoHoras],
    ["Avisos aos pacientes", "Enviados", r.notificacoes.enviadas],
    ["Avisos aos pacientes", "Na fila", r.notificacoes.pendentes],
    ["Avisos aos pacientes", "Não enviados", r.notificacoes.falharam],
  );

  for (const a of r.atendentes) {
    linhas.push(["Desempenho por atendente", `${a.nome} - consultas agendadas`, a.consultasAgendadas]);
    linhas.push(["Desempenho por atendente", `${a.nome} - pedidos tratados`, a.pedidosTratados]);
    linhas.push(["Desempenho por atendente", `${a.nome} - atendimentos encerrados`, a.atendimentosEncerrados]);
  }

  return linhas;
}

// Lista detalhada das consultas do período. Sem CPF nem telefone: só o necessário.
export async function consultasParaLinhas(periodo: Periodo): Promise<Linha[]> {
  const consultas = await FonteDeDados.getRepository(Consulta).find({
    where: { dataHora: Between(periodo.de, periodo.ate) },
    relations: { paciente: true, medico: { especialidade: true } },
    order: { dataHora: "ASC" },
    take: 20000,
  });

  const opcoes = { timeZone: ambiente.fusoHorario };

  return [
    ["Código", "Data", "Hora", "Paciente", "Médico", "Especialidade", "Situação", "Origem"],
    ...consultas.map((c): Linha => [
      c.id,
      c.dataHora.toLocaleDateString("pt-BR", opcoes),
      c.dataHora.toLocaleTimeString("pt-BR", { ...opcoes, hour: "2-digit", minute: "2-digit" }),
      c.paciente.nome,
      c.medico.nome,
      c.medico.especialidade.nome,
      c.status,
      c.origem,
    ]),
  ];
}

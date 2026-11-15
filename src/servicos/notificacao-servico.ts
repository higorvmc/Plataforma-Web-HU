import { EntityManager } from "typeorm";
import { ambiente } from "../configuracao/ambiente";
import { Consulta, Notificacao, TipoNotificacao } from "../entidades";
import { telefoneParaWhatsapp } from "../utilitarios/telefone";

function dataEHora(data: Date) {
  const opcoes = { timeZone: ambiente.fusoHorario };
  return {
    dia: data.toLocaleDateString("pt-BR", opcoes),
    hora: data.toLocaleTimeString("pt-BR", { ...opcoes, hour: "2-digit", minute: "2-digit" }),
  };
}

// Coloca um aviso na fila. Recebe o "manager" para entrar na mesma transação da consulta:
// se a consulta der erro, o aviso também não é gravado.
// A consulta precisa vir com paciente e médico (com especialidade) carregados.
export async function enfileirarNotificacao(
  manager: EntityManager,
  tipo: TipoNotificacao,
  consulta: Consulta,
) {
  const { dia, hora } = dataEHora(consulta.dataHora);
  const primeiroNome = consulta.paciente.nome.split(" ")[0];
  const medico = `${consulta.medico.nome} (${consulta.medico.especialidade.nome})`;

  const mensagem =
    tipo === TipoNotificacao.CONSULTA_AGENDADA
      ? `Olá, ${primeiroNome}! Seu retorno no ambulatório do HU foi agendado para ${dia} às ${hora}, com ${medico}. Em caso de imprevisto, entre em contato com o ambulatório para cancelar ou remarcar.`
      : `Olá, ${primeiroNome}. Sua consulta de retorno de ${dia} às ${hora}, com ${medico}, foi cancelada. Para remarcar, fale com o atendimento do ambulatório.`;

  await manager.save(Notificacao, {
    tipo,
    telefone: telefoneParaWhatsapp(consulta.paciente.telefone),
    mensagem,
    consulta,
  });
}

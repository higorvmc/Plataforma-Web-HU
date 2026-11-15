export enum Perfil {
  ATENDENTE = "ATENDENTE",
  CHEFE = "CHEFE",
}

export enum TipoPedido {
  REMARCACAO = "REMARCACAO", // paciente quer marcar ou remarcar um retorno
  CANCELAMENTO = "CANCELAMENTO", // paciente quer cancelar uma consulta
  LISTAGEM = "LISTAGEM", // paciente pediu para ver as consultas dele
}

export enum StatusPedido {
  PENDENTE = "PENDENTE",
  ATENDIDO = "ATENDIDO",
  REJEITADO = "REJEITADO",
}

export enum StatusConsulta {
  AGENDADA = "AGENDADA", // atendente definiu data e horário
  CONFIRMADA = "CONFIRMADA", // paciente confirmou
  CANCELADA = "CANCELADA",
}

export enum Origem {
  CHATBOT = "CHATBOT",
  PLATAFORMA = "PLATAFORMA",
}

export enum StatusAtendimento {
  ABERTO = "ABERTO",
  EM_ANDAMENTO = "EM_ANDAMENTO",
  ENCERRADO = "ENCERRADO",
}

export enum TipoNotificacao {
  CONSULTA_AGENDADA = "CONSULTA_AGENDADA",
  CONSULTA_CANCELADA = "CONSULTA_CANCELADA",
}

export enum StatusNotificacao {
  PENDENTE = "PENDENTE", // na fila, esperando o chatbot enviar
  ENVIADA = "ENVIADA",
  FALHOU = "FALHOU", // o chatbot tentou várias vezes e não conseguiu
}

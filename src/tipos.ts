export type Perfil = "ATENDENTE" | "CHEFE";

export interface Paciente {
  cpf: string;
  nome: string;
  telefone: string;
}

export interface Especialidade {
  id: number;
  nome: string;
}

export interface Medico {
  id: number;
  nome: string;
  especialidade: Especialidade;
}

export interface Pedido {
  id: number;
  tipo: "REMARCACAO" | "CANCELAMENTO" | "LISTAGEM";
  status: "PENDENTE" | "ATENDIDO" | "REJEITADO";
  telefone: string;
  cpfInformado: string;
  paciente: Paciente | null;
  especialidadeInformada: string | null;
  medicoInformado: string | null;
  dataPreferencia: string | null;
  detalhe: string | null;
  criadoEm: string;
  telefoneDivergente?: boolean; // RN09: o telefone do WhatsApp não é o cadastrado
}

export interface Consulta {
  id: number;
  paciente: Paciente;
  medico: Medico;
  dataHora: string;
  status: "AGENDADA" | "CONFIRMADA" | "CANCELADA";
  origem: "CHATBOT" | "PLATAFORMA";
  notificacao?: "PENDENTE" | "ENVIADA" | "FALHOU" | null; // estado do último aviso ao paciente
}

export interface LinhaHistorico {
  id: number;
  acao: string;
  detalhes: string | null;
  origem: string;
  criadoEm: string;
  usuario: { id: number; nome: string } | null;
}

export interface Atendimento {
  id: number;
  telefone: string;
  motivo: string;
  status: "ABERTO" | "EM_ANDAMENTO" | "ENCERRADO";
  paciente: Paciente | null;
  atendente: { id: number; nome: string } | null;
  criadoEm: string;
  encerradoEm: string | null;
}

export interface Interacao {
  id: number;
  telefone: string;
  mensagem: string;
  resposta: string | null;
  paciente: Paciente | null;
  criadoEm: string;
}

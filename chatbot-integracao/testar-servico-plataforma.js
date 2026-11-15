// Teste rápido do servico-plataforma.js, SEM WhatsApp e SEM banco de dados.
// Simula o chatbot chegando às páginas finais e registrando uma interação.
//
// Antes: deixe a plataforma rodando (npm run dev na pasta back-end).
// Uso, no PowerShell, dentro desta pasta:
//   $env:PLATAFORMA_CHAVE_API = "a-mesma-chave-do-CHAVE_API_CHATBOT"
//   node testar-servico-plataforma.js
//
// Esperado: 4 linhas "[plataforma] ... enviado." (e nenhuma para "Menu Principal").
// Depois confira, na plataforma: tela Pedidos (3 pedidos), tela Atendimentos (1 atendimento)
// e, entrando como chefe, tela Interações (1 interação).

import { servicoPlataforma } from './servico-plataforma.js';

// Mesmos nomes de chave que o conversationEngine grava em session.data
const dados = {
  'Solicitar CPF': '22222222222', // use o CPF de um paciente já cadastrado
  'Selecionar Especialidade Remarcar': 'Cardiologia',
  'Selecionar Medico Remarcar': 'Dr. Exemplo Cardio',
  'Informar Data Remarcacao': 'semana que vem',
  'Informar Consulta Cancelar': 'consulta de segunda com o Dr. Exemplo',
};

const telefone = '5567999990000';

await servicoPlataforma.registrarSeFinal(telefone, 'Menu Principal', dados); // não é página final: não envia nada
await servicoPlataforma.registrarSeFinal(telefone, 'Sucesso Remarcacao', dados);
await servicoPlataforma.registrarSeFinal(telefone, 'Sucesso Cancelamento', dados);
await servicoPlataforma.registrarSeFinal(telefone, 'Exibir Consultas', dados);
await servicoPlataforma.registrarSeFinal(telefone, 'Encaminhar Atendente', dados);

// Uma interação: o paciente escolheu "Remarcar" e o chatbot perguntou a especialidade
await servicoPlataforma.registrarInteracao(
  telefone,
  'Menu Principal',
  'menu_remarcar',
  { type: 'text', text: { body: 'Qual a especialidade?' } },
  dados,
);

console.log('Teste terminado.');

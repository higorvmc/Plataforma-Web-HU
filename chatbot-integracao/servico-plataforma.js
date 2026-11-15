// Envia para a plataforma web do HU o que acontece no chatbot:
//   - pedidos dos pacientes (remarcar, cancelar, ver consultas)
//   - pedidos para falar com um atendente
//   - o registro das interações (o que o paciente enviou e o que o chatbot respondeu)
// Copiar este arquivo para src/services/ do chatbot.

const URL_PLATAFORMA = process.env.PLATAFORMA_URL || 'http://localhost:3001/api';
const CHAVE_API = process.env.PLATAFORMA_CHAVE_API;
const TEMPO_LIMITE_MS = 5000; // se a plataforma não responder em 5 s, desiste (a conversa não trava)

// Página final de cada pedido do fluxo (nomes iguais aos do flow.json)
const PAGINAS_FINAIS = {
  'Sucesso Remarcacao': 'REMARCACAO',
  'Sucesso Cancelamento': 'CANCELAMENTO',
  'Exibir Consultas': 'LISTAGEM',
  'Encaminhar Atendente': 'ATENDIMENTO',
};

// Para o histórico ficar legível, em vez do código da opção (ex.: "menu_remarcar")
const ROTULOS_DE_OPCAO = {
  termos_sim: 'Aceitou os termos',
  termos_nao: 'Recusou os termos',
  menu_remarcar: 'Remarcar',
  menu_cancelar: 'Cancelar',
  menu_consultas: 'Ver Consultas',
  menu_atendente: 'Falar com atendente',
};

// Envia para a plataforma. Nunca lança erro: devolve true (deu certo) ou false.
async function enviar(rota, corpo) {
  if (!CHAVE_API) {
    console.error('[plataforma] PLATAFORMA_CHAVE_API não configurada; nada foi enviado.');
    return false;
  }

  try {
    const resposta = await fetch(`${URL_PLATAFORMA}${rota}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-chave-api': CHAVE_API },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    });

    if (!resposta.ok) {
      console.error(`[plataforma] ${rota} recusado:`, resposta.status, await resposta.text());
      return false;
    }
    return true;
  } catch (erro) {
    console.error(`[plataforma] Falha em ${rota}:`, erro.message);
    return false;
  }
}

function montarPedido(tipo, telefone, dados) {
  const pedido = { tipo, telefone, cpf: dados['Solicitar CPF'] ?? '' };

  if (tipo === 'REMARCACAO') {
    pedido.especialidade = dados['Selecionar Especialidade Remarcar'];
    pedido.medico = dados['Selecionar Medico Remarcar'];
    pedido.dataPreferencia = dados['Informar Data Remarcacao'];
  }
  if (tipo === 'CANCELAMENTO') {
    pedido.detalhe = dados['Informar Consulta Cancelar'];
  }
  return pedido;
}

// O texto que o chatbot mandou ao paciente (mensagem de texto ou lista/botões)
function textoDaResposta(payload) {
  return payload?.text?.body ?? payload?.interactive?.body?.text ?? '';
}

export const servicoPlataforma = {
  // Chamar quando a conversa chegar numa página nova. Só faz algo nas páginas finais.
  async registrarSeFinal(telefone, paginaDestino, dados) {
    const tipo = PAGINAS_FINAIS[paginaDestino];
    if (!tipo) return;

    const ok =
      tipo === 'ATENDIMENTO'
        ? await enviar('/bot/atendimentos', {
            telefone,
            cpf: dados['Solicitar CPF'] ?? '',
            motivo: 'Paciente pediu para falar com um atendente pelo menu do chatbot.',
          })
        : await enviar('/bot/pedidos', montarPedido(tipo, telefone, dados));

    if (ok) console.log(`[plataforma] ${tipo} enviado.`);
  },

  // Chamar a cada passo da conversa, SEM await (não atrasa a resposta ao paciente).
  // O CPF digitado não é guardado no registro: aparece só como "[CPF informado]".
  async registrarInteracao(telefone, paginaOrigem, mensagem, payloadDaResposta, dados) {
    try {
      const texto = paginaOrigem === 'Solicitar CPF' ? '[CPF informado]' : ROTULOS_DE_OPCAO[mensagem] ?? mensagem;
      if (!texto) return;

      await enviar('/bot/interacoes', {
        telefone,
        cpf: dados?.['Solicitar CPF'] ?? '',
        mensagem: texto,
        resposta: textoDaResposta(payloadDaResposta),
      });
    } catch (erro) {
      console.error('[plataforma] Falha ao registrar interação:', erro.message);
    }
  },
};

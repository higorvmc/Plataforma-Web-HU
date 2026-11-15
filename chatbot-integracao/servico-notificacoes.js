// Busca na plataforma os avisos pendentes (consulta agendada ou cancelada)
// e envia pelo WhatsApp. Copiar este arquivo para src/services/ do chatbot.

import { whatsappService } from './whatsappService.js';

const URL_PLATAFORMA = process.env.PLATAFORMA_URL || 'http://localhost:3001/api';
const CHAVE_API = process.env.PLATAFORMA_CHAVE_API;
const INTERVALO_MS = Number(process.env.PLATAFORMA_INTERVALO_MS || 30000); // a cada 30 segundos

const cabecalhos = { 'Content-Type': 'application/json', 'x-chave-api': CHAVE_API };

async function enviarPendentes() {
  const resposta = await fetch(`${URL_PLATAFORMA}/bot/notificacoes?limite=20`, { headers: cabecalhos });
  if (!resposta.ok) {
    console.error('[notificacoes] Não foi possível buscar a fila:', resposta.status);
    return;
  }

  const pendentes = await resposta.json();

  for (const notificacao of pendentes) {
    let enviada = false;
    let erro;

    try {
      // sendText devolve true/false (ver a alteração em whatsappService.js)
      enviada = (await whatsappService.sendText(notificacao.telefone, notificacao.mensagem)) === true;
      if (!enviada) erro = 'A Meta recusou o envio (veja o log do chatbot).';
    } catch (e) {
      erro = e.message;
    }

    // Conta o resultado na plataforma (se falhar, ela tenta de novo mais tarde)
    await fetch(`${URL_PLATAFORMA}/bot/notificacoes/${notificacao.id}`, {
      method: 'PATCH',
      headers: cabecalhos,
      body: JSON.stringify({ enviada, erro }),
    });
  }
}

export function iniciarEnvioDeNotificacoes() {
  if (!CHAVE_API) {
    console.error('[notificacoes] PLATAFORMA_CHAVE_API não configurada; envio de avisos desligado.');
    return;
  }

  let ocupado = false; // evita duas buscas ao mesmo tempo

  setInterval(async () => {
    if (ocupado) return;
    ocupado = true;
    try {
      await enviarPendentes();
    } catch (erro) {
      console.error('[notificacoes] Falha:', erro.message);
    } finally {
      ocupado = false;
    }
  }, INTERVALO_MS);

  console.log(`[notificacoes] Envio de avisos ligado (a cada ${INTERVALO_MS / 1000}s).`);
}

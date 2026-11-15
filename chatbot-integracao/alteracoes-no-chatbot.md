# Alterações no chatbot para enviar os pedidos à plataforma web

São 3 passos pequenos. O fluxo de conversa (`flow.json`) **não muda**.

## 1. Copiar o arquivo novo

Copiar `servico-plataforma.js` para a pasta `src/services/` do chatbot.

## 2. Configurar o `.env` do chatbot

Acrescentar duas linhas:

```
PLATAFORMA_URL=http://localhost:3001/api
PLATAFORMA_CHAVE_API=<mesma chave que está em CHAVE_API_CHATBOT no .env da plataforma>
```

Se o chatbot rodar em outro computador, trocar `localhost` pelo endereço de quem roda a plataforma.

## 3. Editar `src/services/conversationEngine.js`

São três acréscimos, marcados com `// NOVO`.

**a) No topo do arquivo, junto dos outros `import`:**

```js
import { servicoPlataforma } from './servico-plataforma.js'; // NOVO
```

**b) No trecho `if (currentPage.inputType === 'text')`, dentro de `if (pageWithCondition)`:**

```js
const nextPage = flow.pages.find(p => p.displayName === session.currentStep);
if (nextPage) {
  await servicoPlataforma.registrarSeFinal(phoneNumber, nextPage.displayName, session.data); // NOVO
  const payload = getMessageFromPage(nextPage);
  return whatsappService.sendMessage(phoneNumber, payload);
}
```

**c) No trecho `else if (currentPage.inputType === 'id')`, dentro de `if (nextPageName)`:**

```js
const nextPage = flow.pages.find(p => p.displayName === nextPageName);
if (nextPage) {
  await servicoPlataforma.registrarSeFinal(phoneNumber, nextPage.displayName, session.data); // NOVO
  const payload = getMessageFromPage(nextPage);
  if (payload) return whatsappService.sendMessage(phoneNumber, payload);
  return whatsappService.sendText(phoneNumber, 'Obrigado! Atendimento finalizado.');
}
```

## Como funciona

Quando o paciente chega a uma das páginas finais (`Sucesso Remarcacao`, `Sucesso Cancelamento` ou `Exibir Consultas`), o chatbot envia o pedido para a plataforma, junto com o telefone do WhatsApp e o CPF que o paciente digitou. Em qualquer outra página, nada acontece.

Se a plataforma estiver fora do ar, o erro só aparece no terminal do chatbot e a conversa segue normal (o paciente recebe a mensagem de "pedido registrado", mas o pedido não chega à plataforma).

Requer Node.js 18 ou mais novo (usa o `fetch` que já vem nele). Não precisa instalar nada.

---

# Parte 2 — Enviar os avisos de agendamento e cancelamento (RF14)

Quando um atendente agenda ou cancela uma consulta, a plataforma coloca um aviso numa fila.
O chatbot, que tem acesso ao WhatsApp, busca a fila a cada 30 segundos e envia as mensagens.
São 3 passos pequenos. **Os dois itens da Parte 1 (`.env` e `servico-plataforma.js`) continuam valendo.**

## 1. Copiar o arquivo novo

Copiar `servico-notificacoes.js` para a pasta `src/services/` do chatbot.

## 2. Editar `src/services/whatsappService.js`

Hoje o `sendMessage` não informa se o envio deu certo. Acrescentar **uma linha** no final dele,
para devolver `true` ou `false` (quem já usa o `sendMessage` não é afetado):

```js
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Erro ao enviar mensagem:', response.status, errorText);
    }
    return response.ok; // NOVO
  },
```

## 3. Editar `src/server.js`

```js
import dotenv from 'dotenv';
dotenv.config();

import app from './app.js';
import { iniciarEnvioDeNotificacoes } from './services/servico-notificacoes.js'; // NOVO

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
  iniciarEnvioDeNotificacoes(); // NOVO
});
```

## Como funciona e limites

- Se o envio falhar, a plataforma tenta de novo na busca seguinte, até **5 tentativas**. Depois disso, o aviso
  fica marcado como "não enviado" e a tela de Consultas mostra isso ao atendente, para ele avisar por telefone.
- A mensagem é **texto simples**. Pela regra do WhatsApp Business, texto simples só chega se o paciente
  tiver falado com o número do hospital nas **últimas 24 horas**. Fora dessa janela, a Meta recusa, e para
  isso é preciso criar e aprovar uma **mensagem-modelo (template)** no painel da Meta. Se isso for
  necessário, o envio no `servico-notificacoes.js` deve trocar `sendText` por uma mensagem do tipo `template`.

---

# Parte 3 — Falar com um atendente (RF18)

O paciente escolhe "Falar com atendente" no menu e o pedido aparece na tela **Atendimentos** da plataforma.
Se esse telefone já tem um atendimento aberto, a plataforma não cria outro.

## 1. Atualizar o `servico-plataforma.js`

Substituir o arquivo que já está em `src/services/` pela **versão nova** desta pasta. Ela trata a página
"Encaminhar Atendente" e, se a plataforma demorar mais de 5 segundos, desiste para não travar a conversa.

## 2. Editar `src/data/conversations/flow.json` (3 mudanças)

**a) Em "Menu Principal", acrescentar uma linha na lista `rows`:**

```json
{ "id": "menu_atendente", "title": "Falar com atendente" }
```

**b) Ainda em "Menu Principal", acrescentar uma rota em `transitionRoutes`:**

```json
{ "intent": "menu_atendente", "targetPage": "Encaminhar Atendente" }
```

**c) No fim da lista `pages`, acrescentar uma página nova** (igual às páginas "Sucesso ..."):

```json
{
  "displayName": "Encaminhar Atendente",
  "inputType": "text",
  "entryFulfillment": {
    "messages": [
      {
        "text": {
          "text": ["Certo! Um atendente do ambulatório vai entrar em contato com você em breve."]
        }
      }
    ]
  },
  "transitionRoutes": [{ "condition": "true", "targetPage": "Encerramento" }]
}
```

O código do `conversationEngine.js` **não muda** para isto: o `registrarSeFinal` da Parte 1 já é chamado
na troca de página e o novo `servico-plataforma.js` reconhece "Encaminhar Atendente".

---

# Parte 4 — Registrar as interações (RF19)

A cada passo da conversa, o chatbot manda para a plataforma o que o paciente enviou e o que ele respondeu.
O chefe vê isso na tela **Interações**. O CPF digitado **não** é guardado: aparece só como "[CPF informado]".

## Editar `src/services/conversationEngine.js` (2 linhas)

Acrescentar, **logo abaixo da linha do `registrarSeFinal`** que já existe nos dois lugares
(a linha NÃO leva `await`, de propósito, para não atrasar a resposta ao paciente):

**No trecho do `inputType === 'text'`:**

```js
if (nextPage) {
  await servicoPlataforma.registrarSeFinal(phoneNumber, nextPage.displayName, session.data);
  servicoPlataforma.registrarInteracao(phoneNumber, currentPage.displayName, userReply, getMessageFromPage(nextPage), session.data); // NOVO
  const payload = getMessageFromPage(nextPage);
  return whatsappService.sendMessage(phoneNumber, payload);
}
```

**No trecho do `inputType === 'id'`:**

```js
if (nextPage) {
  await servicoPlataforma.registrarSeFinal(phoneNumber, nextPage.displayName, session.data);
  servicoPlataforma.registrarInteracao(phoneNumber, currentPage.displayName, userReply, getMessageFromPage(nextPage), session.data); // NOVO
  const payload = getMessageFromPage(nextPage);
  ...
```

## Limites

- A mensagem de boas-vindas inicial (a primeira da conversa) e as respostas de "opção inválida" não são registradas;
  só os passos em que a conversa avança.
- Como a plataforma pode receber muitas mensagens, vale combinar com o professor por quanto tempo esses registros
  ficam guardados (é um dado pessoal, e a LGPD pede que não se guarde mais do que o necessário).
- O atendente responde ao paciente fora do chatbot: o botão **WhatsApp** da tela Atendimentos abre uma conversa
  com o número do paciente a partir do WhatsApp do próprio atendente. O número do chatbot, na API da Meta,
  não permite responder por um aplicativo comum.

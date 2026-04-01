// Importo o fetch para fazer chamadas HTTP para a API do Evolution
import fetch from "node-fetch";

// Importo a lista de instâncias (nome da instância + API key)
import { instances } from "./instancias/instances.js";

// URL base do Evolution API
const BASE_URL = "https://evo.grupovab.com.br";

// Meu número pessoal: todas as instâncias enviam mensagem para esse número
// Uso isso como teste diário para saber se a Meta está bloqueando algum número
const MY_PERSONAL_NUMBER = "5511914527655";

// Delay entre mensagens para evitar comportamento de spam
// Assim as instâncias não disparam tudo ao mesmo tempo
const DELAY_BETWEEN_MESSAGES = 100; // 30 segundos

// Função auxiliar para "pausar" o código por alguns milissegundos
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Função principal que executa o envio diário
async function sendMetaPing() {

  // Log só para acompanhamento no terminal
  console.log("🚀 Iniciando meta ping diário...\n");

  // Percorro todas as instâncias cadastradas
  for (let i = 0; i < instances.length; i++) {
    const instance = instances[i];

    try {
      // Pego a data e hora atuais
      const now = new Date();

      // Formato a data no padrão brasileiro
      const date = now.toLocaleDateString("pt-BR");

      // Formato a hora no padrão HH:mm
      const time = now.toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit"
      });

      // Mensagem que será enviada no WhatsApp
      // Incluo nome da instância, data e hora para fácil identificação
      const message =
        `📡 Meta Ping\n` +
        `🏷️ ${instance.name}\n` +
        `📅 ${date}\n` +
        `⏰ ${time}`;

      // Chamada para a API do Evolution
      // Cada instância usa a SUA PRÓPRIA API key
      const response = await fetch(
        `${BASE_URL}/message/sendText/${instance.name}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": instance.apiKey
          },
          body: JSON.stringify({
            // Todas as instâncias mandam mensagem para o meu número
            number: MY_PERSONAL_NUMBER,
            text: message
          })
        }
      );

      // Se a API responder com erro, registro no log
      if (!response.ok) {
        const errorText = await response.text();
        console.error(
          `❌ Falha: ${instance.name} | ${response.status} | ${errorText}`
        );
      } else {
        // Caso dê certo, registro sucesso no terminal
        console.log(
          `✅ Enviado (${i + 1}/${instances.length}): ${instance.name}`
        );
      }

    } catch (error) {
      // Captura qualquer erro inesperado (rede, timeout, etc.)
      console.error(`🔥 Erro: ${instance.name}`, error);
    }

    // Aguarda o tempo definido antes de ir para a próxima instância
    await sleep(DELAY_BETWEEN_MESSAGES);
  }

  // Indica que todas as instâncias já foram processadas
  console.log("\n🏁 Meta ping finalizado.");
}

// Executa a função
sendMetaPing();

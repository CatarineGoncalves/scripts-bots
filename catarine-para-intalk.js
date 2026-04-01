import fetch from "node-fetch";
import { instances } from "./instancias/instances.js";

const BASE_URL = "https://evo.grupovab.com.br";

const CATARINE_BOT = {
  name: "catarine_bot",
  apiKey: "6BD7BFB021FB-4E69-8A3A-F8563B231E6E"
};

const DELAY_BETWEEN_MESSAGES = 10000; // 30s

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function sendFromCatarine() {
  console.log("🚀 Enviando mensagens a partir do catarine_bot...\n");

  for (let i = 0; i < instances.length; i++) {
    const instance = instances[i];

    try {
      const now = new Date();
      const date = now.toLocaleDateString("pt-BR");
      const time = now.toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit"
      });

      const message = `👋 Resposta automatica para a instancia ${instance.name}\n📅 dia ${date}\n⏰ as ${time}`;

      const response = await fetch(
        `${BASE_URL}/message/sendText/${CATARINE_BOT.name}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": CATARINE_BOT.apiKey
          },
          body: JSON.stringify({
            number: instance.number,
            text: message
          })
        }
      );

      const result = await response.text();

      if (!response.ok) {
        console.error(
          `❌ Falha ao enviar para ${instance.name} (${instance.number})`,
          result
        );
      } else {
        console.log(
          `✅ Enviado (${i + 1}/${instances.length}): ${instance.name}`
        );
      }

    } catch (error) {
      console.error(`🔥 Erro com ${instance.name}`, error);
    }

    // espera antes da próxima mensagem
    await sleep(DELAY_BETWEEN_MESSAGES);
  }

  console.log("\n🏁 Envio finalizado.");
}

sendFromCatarine();

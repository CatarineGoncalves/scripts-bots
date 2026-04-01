import pkg from 'whatsapp-web.js'
import qrcode from 'qrcode-terminal'
import fs from 'fs'

const { Client, LocalAuth } = pkg

const INSTANCE_NAME = 'TI-SERVER-01'

const client = new Client({
  authStrategy: new LocalAuth({
    clientId: INSTANCE_NAME
  }),
  puppeteer: {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  },
  webVersionCache: {
    type: 'none'
  }
})

client.on('qr', (qr) => {
  console.log('Escaneie o QR Code abaixo:')
  qrcode.generate(qr, { small: true })
})

client.on('authenticated', () => {
  console.log(`[${INSTANCE_NAME}] Autenticado ✅`)
})

client.on('auth_failure', (msg) => {
  console.log(`[${INSTANCE_NAME}] Falha na autenticação ❌`, msg)
})

client.on('loading_screen', (percent, message) => {
  console.log(`[${INSTANCE_NAME}] Carregando... ${percent}% - ${message}`)
})

client.on('ready', async () => {
  console.log(`Conectado na instância: ${INSTANCE_NAME} ✅`)

  try {
    const lines = fs
      .readFileSync('numeros.txt', 'utf8')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)

    for (const line of lines) {
      const [rawNumber, nome = 'Sem nome'] = line.split('|')

      if (!rawNumber) continue

      const number = rawNumber.replace(/\D/g, '')

      if (number.length < 10 || number.length > 11) {
        console.log(
          `[${INSTANCE_NAME}] ${rawNumber} - ${nome} - NÚMERO INVÁLIDO ❌`
        )
        continue
      }

      const chatId = `55${number}@c.us`

      try {
        const result = await client.getNumberId(chatId)
        const exists = result !== null

        console.log(
          `[${INSTANCE_NAME}] ${number} - ${nome} - ${
            exists ? 'TEM WhatsApp ✅' : 'NÃO TEM WhatsApp ❌'
          }`
        )
      } catch (error) {
        console.log(
          `[${INSTANCE_NAME}] ${number} - ${nome} - ERRO ❌ ${error.message}`
        )
      }

      await delay(3000)
    }

    console.log('Finalizado 🎉')
    process.exit(0)
  } catch (error) {
    console.log(`Erro ao ler o arquivo numeros.txt ❌ ${error.message}`)
    process.exit(1)
  }
})

client.on('disconnected', (reason) => {
  console.log(`[${INSTANCE_NAME}] Cliente desconectado ❌`, reason)
})

client.initialize()

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
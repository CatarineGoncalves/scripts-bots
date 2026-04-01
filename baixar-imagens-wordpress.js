import fs from 'fs'
import path from 'path'
import axios from 'axios'
import xml2js from 'xml2js'
import archiver from 'archiver'

const XML_PATH = './xml/todas-imgs.xml'
const BASE_DIR = './downloads'
const ERROR_LOG = './erros.txt'
const MAX_RETRY = 3

if (!fs.existsSync(BASE_DIR)) {
  fs.mkdirSync(BASE_DIR)
}

/* UTIL */
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

/* DOWNLOAD */
const download = async (url, attempt = 1) => {
  try {
    const cleanUrl = decodeURIComponent(url)
    const parts = cleanUrl.split('/')
    const year = parts[parts.indexOf('uploads') + 1] || 'outros'
    const month = parts[parts.indexOf('uploads') + 2] || 'geral'

    const folder = path.join(BASE_DIR, year, month)
    if (!fs.existsSync(folder)) fs.mkdirSync(folder, { recursive: true })

    const name = parts.pop()
    const filePath = path.join(folder, name)

    // evita duplicada
    if (fs.existsSync(filePath)) {
      return 'duplicado'
    }

    const res = await axios({
      url,
      method: 'GET',
      responseType: 'stream',
      timeout: 10000
    })

    if (!res.headers['content-type']?.includes('image')) {
      throw new Error('Não é imagem')
    }

    res.data.pipe(fs.createWriteStream(filePath))
    return 'ok'

  } catch (err) {
    if (attempt < MAX_RETRY) {
      await sleep(1000)
      return download(url, attempt + 1)
    }

    fs.appendFileSync(ERROR_LOG, url + '\n')
    return 'erro'
  }
}

/* ZIP */
const zipAll = () => {
  return new Promise((resolve) => {
    const output = fs.createWriteStream('downloads.zip')
    const archive = archiver('zip')

    archive.pipe(output)
    archive.directory(BASE_DIR, false)
    archive.finalize()

    output.on('close', resolve)
  })
}

/* MAIN */
const xml = fs.readFileSync(XML_PATH, 'utf8')

xml2js.parseString(xml, async (err, result) => {
  if (err) return console.log('Erro XML:', err)

  const items = result.rss.channel[0].item

  const images = items
    .filter(i => i['wp:post_type']?.[0] === 'attachment')
    .map(i => i['wp:attachment_url']?.[0])
    .filter(Boolean)

  console.log(`📸 ${images.length} imagens encontradas\n`)

  let ok = 0
  let erro = 0
  let dup = 0

  for (let i = 0; i < images.length; i++) {
    const res = await download(images[i])

    if (res === 'ok') ok++
    if (res === 'erro') erro++
    if (res === 'duplicado') dup++

    // barra progresso
    const percent = (((i + 1) / images.length) * 100).toFixed(1)
    process.stdout.write(
      `\r⏳ ${i + 1}/${images.length} (${percent}%)`
    )
  }

  console.log('\n\n📊 RESUMO')
  console.log('✔ Baixadas:', ok)
  console.log('⚠ Erros:', erro)
  console.log('♻ Duplicadas:', dup)

  console.log('\n📦 Gerando ZIP...')
  await zipAll()

  console.log('✅ downloads.zip criado!')
  console.log('📝 erros em erros.txt')
})

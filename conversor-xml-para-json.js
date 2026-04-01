import fs from 'fs'
import xml2js from 'xml2js'
import fetch from 'node-fetch'

const SITE = 'https://vabimob.com.br'
const XML_PATH = './xml/propriedades.xml'
const OUTPUT = './imoveis.json'

// cache pra não repetir fetch
const mediaCache = new Map()

function normalizeUrl(url) {
  return url.replace(
    'https://vabimob.com.br/wp-content/uploads/',
    'src/assets/downloads/'
  )
}

async function getMediaById(id) {
  if (!id) return null

  if (mediaCache.has(id)) {
    return mediaCache.get(id)
  }

  const url = `${SITE}/wp-json/wp/v2/media/${id}`
  const res = await fetch(url)

  if (!res.ok) return null

  const data = await res.json()
  const img = data?.source_url || null

  mediaCache.set(id, img)

  return img
}

async function run() {
  const xml = fs.readFileSync(XML_PATH, 'utf8')
  const parser = new xml2js.Parser()

  parser.parseString(xml, async (err, result) => {
    if (err) return console.log(err)

    const items = result.rss.channel[0].item

    const imoveis = []

    for (const p of items) {
      if (
        p['wp:post_type']?.[0] !== 'property' ||
        p['wp:status']?.[0] !== 'publish'
      )
        continue

      const metas = {}

      p['wp:postmeta']?.forEach(m => {
        metas[m['wp:meta_key'][0]] =
          m['wp:meta_value']?.[0] || ''
      })

      // ---------- THUMB ----------
      let thumb = null

      if (metas._thumbnail_id) {
        const img = await getMediaById(
          metas._thumbnail_id
        )
        if (img) thumb = normalizeUrl(img)
      }

      // ---------- GALERIA ----------
      const gallery = []

      const ids =
        metas.REAL_HOMES_property_images?.split(
          ','
        ) || []

      for (const id of ids) {
        const img = await getMediaById(id.trim())
        if (img)
          gallery.push(normalizeUrl(img))
      }

      imoveis.push({
        id: p['wp:post_id'][0],
        title: p.title?.[0] || '',
        slug: p['wp:post_name']?.[0] || '',
        link: p.link?.[0] || '',
        date: p['wp:post_date']?.[0] || '',
        author: p['dc:creator']?.[0] || '',
        excerpt: p['excerpt:encoded']?.[0] || '',
        content: p['content:encoded']?.[0] || '',
        tipo: 'aluguel',
        thumb,
        gallery,
        metas
      })
    }

    fs.writeFileSync(
      OUTPUT,
      JSON.stringify(imoveis, null, 2),
      'utf8'
    )

    console.log(
      `\n✅ imoveis.json gerado (${imoveis.length} imóveis)`
    )
  })
}

run()

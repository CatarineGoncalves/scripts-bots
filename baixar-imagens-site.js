import fs from 'fs';
import path from 'path';
import axios from 'axios';
import * as cheerio from 'cheerio';
import archiver from 'archiver';


const URL = 'https://vabimob.com.br/imovel-estado/aluguel/';
const OUTPUT_DIR = './imagens';
const ZIP_NAME = 'imagens.zip';

async function run() {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR);
  }

  const { data: html } = await axios.get(URL);
  const $ = cheerio.load(html);

  const images = new Set();

  $('img').each((_, el) => {
    let src = $(el).attr('src');
    if (!src) return;

    if (src.startsWith('/')) {
      src = 'https://vabimob.com.br/' + src;
    }

    images.add(src);
  });

  let count = 1;

  for (const imgUrl of images) {
    try {
      const ext = path.extname(imgUrl).split('?')[0] || '.jpg';
      const filePath = `${OUTPUT_DIR}/img-${count}-imoveis-alugueis${ext}`;

      const res = await axios.get(imgUrl, { responseType: 'stream' });
      await new Promise((resolve, reject) => {
        const stream = res.data.pipe(fs.createWriteStream(filePath));
        stream.on('finish', resolve);
        stream.on('error', reject);
      });

      console.log(`✔ Baixada: ${imgUrl}`);
      count++;
    } catch (err) {
      console.log(`✖ Erro ao baixar: ${imgUrl}`);
    }
  }

  // criar zip
  const output = fs.createWriteStream(ZIP_NAME);
  const archive = archiver('zip', { zlib: { level: 9 } });

  archive.pipe(output);
  archive.directory(OUTPUT_DIR, false);
  await archive.finalize();

  console.log(`\n🎉 ZIP criado: ${ZIP_NAME}`);
}

run();

// Chuyen logo SVG (simple-icons) sang PNG co mau thuong hieu
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const dir = __dirname + '/poster_logos';

const colors = {
  react: '#61DAFB', vite: '#646CFF', springboot: '#6DB33F', openjdk: '#437291',
  mysql: '#4479A1', tailwindcss: '#06B6D4', expo: '#1B1F23', docker: '#2496ED',
  googlegemini: '#8E75B2', jsonwebtokens: '#B300D9', javascript: '#D6B800',
  typescript: '#3178C6', html5: '#E34F26', nodedotjs: '#5FA04E', git: '#F05032',
  github: '#181717', cloudinary: '#3448C5', swagger: '#7BB32E', hibernate: '#59666C',
  apachemaven: '#C71A36', android: '#3DDC84', apple: '#111111', googlemaps: '#4285F4',
  postgresql: '#4169E1', flyway: '#CC0200', json: '#666666', apachetomcat: '#D9A400',
  nginx: '#009639', letsencrypt: '#003A70'
};

const files = fs.readdirSync(dir).filter(f => f.endsWith('.svg'));
let done = 0;

(async () => {
  for (const f of files) {
    const key = path.basename(f, '.svg');
    const color = colors[key] || '#123A63';
    let svg = fs.readFileSync(path.join(dir, f), 'utf8');
    // simple-icons: path khong co fill -> chen fill vao the svg
    svg = svg.replace('<svg ', `<svg fill="${color}" `);
    const out = path.join(dir, key + '.png');
    await sharp(Buffer.from(svg), { density: 600 })
      .resize(400, 400, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
      .png()
      .toFile(out);
    done++;
  }
  console.log('Da chuyen: ' + done + ' logo');
})();

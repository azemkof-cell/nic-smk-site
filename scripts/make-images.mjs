// Генерирует favicon.ico/png, apple-touch-icon и og.jpg (1200×630) из исходников. Запуск: node scripts/make-images.mjs
import sharp from 'sharp';
import fs from 'node:fs';
const svg = fs.readFileSync('public/favicon.svg');
await sharp(svg).resize(180, 180).flatten({ background: '#14171A' }).png().toFile('public/apple-touch-icon.png');
await sharp(svg).resize(32, 32).png().toFile('public/favicon-32.png');
// ICO с одним PNG 32×32 внутри
const png = fs.readFileSync('public/favicon-32.png');
const head = Buffer.alloc(22);
head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4);
head.writeUInt8(32, 6); head.writeUInt8(32, 7); head.writeUInt8(0, 8); head.writeUInt8(0, 9);
head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18);
fs.writeFileSync('public/favicon.ico', Buffer.concat([head, png]));
fs.unlinkSync('public/favicon-32.png');
const overlay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
<rect width="1200" height="630" fill="#14171A" opacity="0.72"/>
<g transform="translate(64.0 66.6) scale(0.3672)"><path d="M0.0 118.0h29L78.5 -18.0h-29z" fill="#FFD24A"/><path d="M46.0 118.0h29L124.5 -18.0h-29z" fill="#F2B300"/><path d="M92.0 118.0h29L170.5 -18.0h-29z" fill="#D99400"/><path transform="translate(199.5 0)" d="M0 100V0H31.7V36H61.1V0H92.9V100H61.1V61.9H31.7V100ZM110.3 100V0H142V51.4L174 0H203.1V100H171.4V48.6L139.6 100ZM294.1 118.6V100H220.6V0H252.3V74.3H278.9V0H310.6V74.3H321.3V118.6ZM409 102Q395 102 384 96.9Q373 91.9 366.8 80.6Q360.6 69.3 360.6 50.6V47.9Q360.6 34.6 364.3 25.1Q368 15.7 374.6 9.7Q381.3 3.7 390.1 0.9Q399 -2 409 -2Q418.1 -2 426.2 0.1Q434.3 2.3 440.5 6.9Q446.7 11.6 450.5 19Q454.3 26.4 454.9 37.1H422.9Q421.9 29.7 417.9 26.9Q414 24 409 24Q404.6 24 400.9 26.3Q397.3 28.6 395.1 33.8Q393 39 393 47.9V50.7Q393 57.7 394.3 62.5Q395.6 67.3 397.7 70.3Q399.9 73.3 402.8 74.6Q405.7 76 409 76Q414.6 76 418.3 73.1Q422 70.1 422.9 62.9H454.9Q454.3 73.7 450.6 81.2Q447 88.7 440.9 93.3Q434.7 97.9 426.6 99.9Q418.4 102 409 102ZM468 100V0H500.1L524.9 46.4L549.6 0H580.9V100H549.1V51.3L533 81.4H515.9L499.7 51.3V100ZM598.3 100V0H630V38.1H635.7L660.7 0H694.7L661.4 46.6L696.1 100H660L635.7 59.7H630V100Z" fill="#fff"/></g>
<text x="64" y="330" font-family="Arial, sans-serif" font-size="64" font-weight="700" fill="#fff">Строительный контроль</text>
<text x="64" y="410" font-family="Arial, sans-serif" font-size="64" font-weight="700" fill="#F5C02B">и испытания полного цикла</text>
<text x="64" y="530" font-family="Arial, sans-serif" font-size="30" fill="#D6D9DD">Аккредитованная лаборатория · Москва · КП онлайн за минуту</text>
</svg>`);
await sharp('src/assets/img/lab-964eb733.jpg').resize(1200, 630, { fit: 'cover' }).composite([{ input: overlay }]).jpeg({ quality: 82 }).toFile('public/og.jpg');
console.log('ok');

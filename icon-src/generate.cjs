const sharp = require('sharp');
const path = require('path');

const res = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res');

const densities = {
  mdpi: { legacy: 48, fg: 108 },
  hdpi: { legacy: 72, fg: 162 },
  xhdpi: { legacy: 96, fg: 216 },
  xxhdpi: { legacy: 144, fg: 324 },
  xxxhdpi: { legacy: 192, fg: 432 },
};

async function run() {
  for (const [density, sizes] of Object.entries(densities)) {
    const dir = path.join(res, `mipmap-${density}`);
    await sharp(path.join(__dirname, 'foreground.svg')).resize(sizes.fg, sizes.fg).png().toFile(path.join(dir, 'ic_launcher_foreground.png'));
    await sharp(path.join(__dirname, 'preview.svg')).resize(sizes.legacy, sizes.legacy).png().toFile(path.join(dir, 'ic_launcher.png'));
    await sharp(path.join(__dirname, 'round.svg')).resize(sizes.legacy, sizes.legacy).png().toFile(path.join(dir, 'ic_launcher_round.png'));
    console.log('done', density);
  }
}
run().catch((e) => { console.error(e); process.exit(1); });

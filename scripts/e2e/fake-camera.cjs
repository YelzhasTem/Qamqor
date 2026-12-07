// Writes a Y4M video for Chromium's fake camera (--use-file-for-fake-video-capture)
// that shows a check-in QR code drawn from the same matrix the app renders:
// qrcode-generator, type 0, error correction M, byte mode (src/lib/qr.ts).
const fs = require('fs');
const path = require('path');
const qrcode = require(path.resolve(__dirname, '../../node_modules/qrcode-generator'));

function writeQrVideo(text, file, { width = 640, height = 480, frames = 10, quiet = 4 } = {}) {
  const code = qrcode(0, 'M');
  code.addData(text, 'Byte');
  code.make();
  const count = code.getModuleCount();
  const modules = count + quiet * 2;
  const scale = Math.floor((Math.min(width, height) * 0.8) / modules);
  const size = modules * scale;
  const left = Math.floor((width - size) / 2);
  const top = Math.floor((height - size) / 2);
  const y = Buffer.alloc(width * height, 235);
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (!code.isDark(row, col)) continue;
      for (let dy = 0; dy < scale; dy += 1) {
        const offset = (top + (row + quiet) * scale + dy) * width + left + (col + quiet) * scale;
        y.fill(16, offset, offset + scale);
      }
    }
  }
  const chroma = Buffer.alloc((width / 2) * (height / 2), 128);
  const parts = [Buffer.from(`YUV4MPEG2 W${width} H${height} F10:1 Ip A1:1 C420jpeg\n`)];
  for (let index = 0; index < frames; index += 1) parts.push(Buffer.from('FRAME\n'), y, chroma, chroma);
  fs.writeFileSync(file, Buffer.concat(parts));
  return file;
}

/** A plain grey picture: a camera that sees no code. */
function writeBlankVideo(file, { width = 640, height = 480, frames = 5 } = {}) {
  const y = Buffer.alloc(width * height, 128);
  const chroma = Buffer.alloc((width / 2) * (height / 2), 128);
  const parts = [Buffer.from(`YUV4MPEG2 W${width} H${height} F10:1 Ip A1:1 C420jpeg\n`)];
  for (let index = 0; index < frames; index += 1) parts.push(Buffer.from('FRAME\n'), y, chroma, chroma);
  fs.writeFileSync(file, Buffer.concat(parts));
  return file;
}

module.exports = { writeQrVideo, writeBlankVideo };

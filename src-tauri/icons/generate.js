const fs = require('fs');
const path = require('path');
const PNG = require('pngjs').PNG;

function createIcon(size, output) {
  const png = new PNG({ width: size, height: size, filterType: 2 });

  // Draw a simple gradient circle with chat bubble style
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const cx = size / 2;
      const cy = size / 2;
      const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
      const radius = size / 2 - 2;

      if (dist <= radius) {
        // Gradient fill
        const t = dist / radius;
        const r = Math.floor(59 + (138 - 59) * (1 - t));
        const g = Math.floor(119 + (200 - 119) * (1 - t));
        const b = Math.floor(254 - 254 * t);

        const index = (png.width * y + x) << 2;
        png.data[index] = r;
        png.data[index + 1] = g;
        png.data[index + 2] = b;
        png.data[index + 3] = 255;
      }
    }
  }

  fs.writeFileSync(output, PNG.sync.write(png));
}

// Generate PNG icons
createIcon(32, path.join(__dirname, '32x32.png'));
createIcon(128, path.join(__dirname, '128x128.png'));
createIcon(256, path.join(__dirname, '128x128@2x.png'));

// Create valid ICO file
function createValidIco() {
  const png32 = fs.readFileSync(path.join(__dirname, '32x32.png'));

  // ICO header
  const icoHeader = Buffer.alloc(6);
  icoHeader.writeUInt16LE(0, 0);  // Reserved
  icoHeader.writeUInt16LE(1, 2);  // Icon type
  icoHeader.writeUInt16LE(1, 4);  // Number of images

  // Icon directory entry
  const dirEntry = Buffer.alloc(16);
  dirEntry.writeUInt8(32, 0);      // Width
  dirEntry.writeUInt8(32, 1);      // Height
  dirEntry.writeUInt8(0, 2);       // Colors (0 = 256+ colors)
  dirEntry.writeUInt8(0, 3);       // Reserved
  dirEntry.writeUInt16LE(1, 4);    // Color planes
  dirEntry.writeUInt32LE(32, 6);   // Bits per pixel
  dirEntry.writeUInt32LE(png32.length, 8);  // Image size
  dirEntry.writeUInt32LE(22, 12);  // Offset to image data

  // Combine: header + directory + PNG data
  const icoData = Buffer.concat([icoHeader, dirEntry, png32]);
  fs.writeFileSync(path.join(__dirname, 'icon.ico'), icoData);
}

createValidIco();
console.log('Icons generated successfully!');

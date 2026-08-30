const { createCanvas, loadImage } = require('canvas');
const fs = require('fs');
const path = require('path');

const images = ['aarav.png', 'meera.png', 'isha.png', 'diya.png', 'kabir.png', 'rohan.png'];
const publicDir = path.join(__dirname, 'public');

async function processImages() {
  for (const imgName of images) {
    const imgPath = path.join(publicDir, imgName);
    const img = await loadImage(imgPath);
    const canvas = createCanvas(img.width, img.height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    let maxY = 0;

    // Scan from bottom to top to find the first row with a non-transparent pixel (alpha > 10)
    outer: for (let y = canvas.height - 1; y >= 0; y--) {
      for (let x = 0; x < canvas.width; x++) {
        const idx = (y * canvas.width + x) * 4;
        const alpha = data[idx + 3];
        if (alpha > 10) { // Threshold for faint shadows
          maxY = y;
          break outer;
        }
      }
    }

    // Add a tiny bit of padding (say 2 pixels) or just crop exactly at maxY
    const cropHeight = maxY + 1;

    console.log(`${imgName}: Original height ${img.height}, lowest opaque pixel at ${maxY}. Cropping to ${cropHeight}.`);

    if (cropHeight < img.height) {
      const croppedCanvas = createCanvas(img.width, cropHeight);
      const croppedCtx = croppedCanvas.getContext('2d');
      croppedCtx.drawImage(canvas, 0, 0, img.width, cropHeight, 0, 0, img.width, cropHeight);
      
      const buffer = croppedCanvas.toBuffer('image/png');
      fs.writeFileSync(imgPath, buffer);
      console.log(`Saved cropped ${imgName}`);
    } else {
      console.log(`No bottom padding found for ${imgName}`);
    }
  }
}

processImages().catch(console.error);

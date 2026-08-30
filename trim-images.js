const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const images = ['aarav.png', 'meera.png', 'isha.png', 'diya.png', 'kabir.png', 'rohan.png'];
const publicDir = path.join(__dirname, 'public');

async function processImages() {
  for (const img of images) {
    const inputPath = path.join(publicDir, img);
    const outputPath = path.join(publicDir, `trimmed_${img}`);

    console.log(`Processing ${img}...`);
    try {
      // Use sharp's trim function which removes transparent pixels from the edges
      await sharp(inputPath)
        .trim({ threshold: 0, background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .toFile(outputPath);
      
      // Replace original with trimmed
      fs.renameSync(outputPath, inputPath);
      console.log(`Successfully trimmed and replaced ${img}`);
    } catch (error) {
      console.error(`Error processing ${img}:`, error.message);
    }
  }
}

processImages();

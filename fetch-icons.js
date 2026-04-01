const fs = require('fs');
const https = require('https');
const path = require('path');

const sizes = [192, 256, 384, 512];
const outDir = path.join(__dirname, 'public', 'icons');

if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
}

console.log('Fetching PWA Icon Placeholders...');

sizes.forEach(size => {
    const filePath = path.join(outDir, `icon-${size}x${size}.png`);
    const file = fs.createWriteStream(filePath);

    // Generating a beautiful, solid Emerald green background with a white "V" (for Vault)
    // Matching the design identity
    const url = `https://placehold.co/${size}x${size}/10b981/ffffff.png?text=V&font=Montserrat`;

    https.get(url, (response) => {
        response.pipe(file);
        file.on('finish', () => {
            file.close();
            console.log(`Downloaded icon: ${size}x${size}`);
        });
    }).on('error', (err) => {
        fs.unlink(filePath, () => { });
        console.error(`Error downloading ${size}x${size}:`, err.message);
    });
});

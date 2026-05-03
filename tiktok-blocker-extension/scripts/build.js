const fs = require('fs');
const path = require('path');
const archiver = require('archiver');

const rootDir = path.join(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const manifestPath = path.join(rootDir, 'manifest.json');

// Files to include in the build
const buildFiles = [
  'manifest.json',
  'background.js',
  'content.js',
  'popup.html',
  'popup.js',
  'redirect.html',
  'icons/icon16.png',
  'icons/icon48.png',
  'icons/icon128.png',
  'icons/icon.svg'
];

function cleanDist() {
  if (fs.existsSync(distDir)) {
    fs.rmSync(distDir, { recursive: true, force: true });
    console.log('Cleaned dist directory');
  }
  fs.mkdirSync(distDir, { recursive: true });
}

function copyFiles() {
  console.log('Copying files to dist...');
  buildFiles.forEach(file => {
    const src = path.join(rootDir, file);
    const dest = path.join(distDir, file);
    const destDir = path.dirname(dest);

    if (!fs.existsSync(src)) {
      console.warn(`Warning: ${file} not found, skipping`);
      return;
    }

    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }

    fs.copyFileSync(src, dest);
    console.log(`  Copied: ${file}`);
  });
}

function createZip() {
  return new Promise((resolve, reject) => {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const zipName = `tiktok-blocker-v${manifest.version}.zip`;
    const zipPath = path.join(distDir, zipName);

    const output = fs.createWriteStream(zipPath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', () => {
      console.log(`\nCreated zip: ${zipName} (${archive.pointer()} bytes)`);
      resolve();
    });

    archive.on('error', (err) => reject(err));

    archive.pipe(output);
    archive.directory(distDir, false, (entry) => {
      // Don't add the zip file to itself
      if (entry.name.includes('.zip')) return false;
      return entry;
    });

    archive.finalize();
  });
}

async function build() {
  const shouldZip = process.argv.includes('--zip');

  console.log('Building TikTok Blocker Extension...\n');

  cleanDist();
  copyFiles();

  if (shouldZip) {
    console.log('\nCreating zip package...');
    await createZip();
  }

  console.log('\nBuild complete!');
}

build().catch(err => {
  console.error('Build failed:', err);
  process.exit(1);
});

const fs = require('fs');
const path = require('path');

const manifestPath = path.join(__dirname, '..', 'manifest.json');

function validateManifest() {
  console.log('Validating manifest.json...\n');

  if (!fs.existsSync(manifestPath)) {
    console.error('ERROR: manifest.json not found');
    process.exit(1);
  }

  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch (e) {
    console.error('ERROR: Invalid JSON in manifest.json');
    process.exit(1);
  }

  let errors = [];
  let warnings = [];

  // Required fields
  if (!manifest.manifest_version) {
    errors.push('Missing manifest_version');
  } else if (manifest.manifest_version !== 3) {
    warnings.push('manifest_version should be 3 for modern Chrome extensions');
  }

  if (!manifest.name) errors.push('Missing name');
  if (!manifest.version) errors.push('Missing version');
  if (!manifest.description) warnings.push('Missing description');

  // Icons
  if (!manifest.icons) {
    warnings.push('No icons defined');
  } else {
    ['16', '48', '128'].forEach(size => {
      if (!manifest.icons[size]) {
        warnings.push(`Missing icon for size ${size}`);
      } else {
        const iconPath = path.join(__dirname, '..', manifest.icons[size]);
        if (!fs.existsSync(iconPath)) {
          errors.push(`Icon file not found: ${manifest.icons[size]}`);
        }
      }
    });
  }

  // Background
  if (!manifest.background || !manifest.background.service_worker) {
    warnings.push('No background service worker defined');
  } else {
    const bgPath = path.join(__dirname, '..', manifest.background.service_worker);
    if (!fs.existsSync(bgPath)) {
      errors.push(`Background script not found: ${manifest.background.service_worker}`);
    }
  }

  // Action
  if (!manifest.action) {
    warnings.push('No action (popup) defined');
  } else if (manifest.action.default_popup) {
    const popupPath = path.join(__dirname, '..', manifest.action.default_popup);
    if (!fs.existsSync(popupPath)) {
      errors.push(`Popup file not found: ${manifest.action.default_popup}`);
    }
  }

  // Content scripts
  if (manifest.content_scripts) {
    manifest.content_scripts.forEach((script, i) => {
      if (!script.matches || script.matches.length === 0) {
        warnings.push(`Content script ${i} has no matches`);
      }
      if (script.js) {
        script.js.forEach(jsFile => {
          const jsPath = path.join(__dirname, '..', jsFile);
          if (!fs.existsSync(jsPath)) {
            errors.push(`Content script file not found: ${jsFile}`);
          }
        });
      }
    });
  }

  // Permissions
  if (!manifest.permissions) {
    warnings.push('No permissions defined');
  }

  // Report
  if (errors.length > 0) {
    console.error('ERRORS:');
    errors.forEach(e => console.error(`  ✗ ${e}`));
  }

  if (warnings.length > 0) {
    console.log('\nWARNINGS:');
    warnings.forEach(w => console.log(`  ⚠ ${w}`));
  }

  if (errors.length === 0 && warnings.length === 0) {
    console.log('✓ manifest.json is valid');
  } else if (errors.length === 0) {
    console.log(`\n✓ manifest.json is valid (${warnings.length} warnings)`);
  }

  if (errors.length > 0) {
    process.exit(1);
  }
}

validateManifest();

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ejs = require('ejs');

const projectRoot = path.resolve(__dirname, '..');
const javaScriptFiles = [
  path.join(projectRoot, 'app.js'),
  path.join(projectRoot, 'cloud-functions', 'index.js'),
  path.join(projectRoot, 'cloud-functions', '[[default]].js')
];

for (const filePath of javaScriptFiles) {
  const check = spawnSync(process.execPath, ['--check', filePath], {
    cwd: projectRoot,
    encoding: 'utf8'
  });
  if (check.stdout) process.stdout.write(check.stdout);
  if (check.stderr) process.stderr.write(check.stderr);
  if (check.error) throw check.error;
  if (check.status !== 0) process.exit(check.status || 1);
}

function findEjsFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return findEjsFiles(fullPath);
    return entry.isFile() && entry.name.endsWith('.ejs') ? [fullPath] : [];
  });
}

const viewsDirectory = path.join(projectRoot, 'views');
const templates = findEjsFiles(viewsDirectory);
let failed = false;

for (const templatePath of templates) {
  try {
    ejs.compile(fs.readFileSync(templatePath, 'utf8'), { filename: templatePath });
  } catch (error) {
    failed = true;
    console.error(`EJS template error in ${path.relative(projectRoot, templatePath)}:`);
    console.error(error.message);
  }
}

if (failed) process.exit(1);
console.log(`Build checks passed: server, EdgeOne routes, and ${templates.length} EJS templates compiled.`);
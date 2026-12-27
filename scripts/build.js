const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ejs = require('ejs');

const projectRoot = path.resolve(__dirname, '..');
const appCheck = spawnSync(process.execPath, ['--check', path.join(projectRoot, 'app.js')], {
  cwd: projectRoot,
  encoding: 'utf8'
});

if (appCheck.stdout) process.stdout.write(appCheck.stdout);
if (appCheck.stderr) process.stderr.write(appCheck.stderr);
if (appCheck.error) throw appCheck.error;
if (appCheck.status !== 0) process.exit(appCheck.status || 1);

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
console.log(`Build checks passed: app.js syntax and ${templates.length} EJS templates compiled.`);
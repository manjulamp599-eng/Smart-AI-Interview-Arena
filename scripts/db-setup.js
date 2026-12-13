const { spawnSync } = require('child_process');
const path = require('path');

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: path.join(__dirname, '..'),
    stdio: 'inherit',
    shell: true
  });
  if (result.status !== 0) throw new Error(`Command failed: ${command} ${args.join(' ')}`);
}

try {
  const backend = path.join(__dirname, '..', 'backend');
  run('npm', ['--prefix', backend, 'run', 'db:generate']);
  run('npm', ['--prefix', backend, 'run', 'db:deploy']);
  run('npm', ['--prefix', backend, 'run', 'db:seed']);
  console.log('Database setup complete.');
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

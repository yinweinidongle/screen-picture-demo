import { build } from 'esbuild';
import { basename, dirname } from 'node:path';

const options = {
  platform: 'browser',
  loader: { '.glb': 'binary', '.bin': 'binary' },
  target: 'es2022',
  bundle: true,
  minify: true,
  legalComments: 'inline',
};

if (process.argv[2] === '--series') {
  // One module graph for the web gallery. Each page only imports its own dependencies.
  const [, , , outdir, ...ids] = process.argv;
  const { metafile } = await build({
    ...options,
    entryPoints: Object.fromEntries(ids.map((id) => [id, 'src/screens/' + id + '/app.js'])),
    format: 'esm',
    splitting: true,
    outdir,
    entryNames: 'screen.[name].[hash]',
    chunkNames: 'shared.[hash]',
    metafile: true,
  });
  const files = {};
  for (const [name, output] of Object.entries(metafile.outputs)) {
    if (output.entryPoint) files[basename(dirname(output.entryPoint))] = basename(name);
  }
  process.stdout.write(JSON.stringify(files));
} else {
  // Standalone pages and single-screen builds must work without a module server.
  const { outputFiles } = await build({
    ...options,
    entryPoints: [process.argv[2]],
    format: process.argv[3] ?? 'iife',
    write: false,
  });
  process.stdout.write(outputFiles[0].contents);
}

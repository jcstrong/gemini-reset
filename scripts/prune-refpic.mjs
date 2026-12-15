// Vite copies everything under public/ into dist/, including public/refpic: about 16 MB of
// design reference screenshots (Super Mario Odyssey material) that the app never requests.
// Keep them in the repository for reference, but do not ship them with the site.
// Runs automatically after `npm run build` (see the "postbuild" script in package.json).
import { rmSync } from 'node:fs';

rmSync(new URL('../dist/refpic', import.meta.url), { recursive: true, force: true });

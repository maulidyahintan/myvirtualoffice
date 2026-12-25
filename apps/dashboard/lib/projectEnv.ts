// The dashboard does not load the project's .env (the office workers do), so what is filled in there is read here.
import fs from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';
import { rootDir } from '@kantor/shared';

type Environment = Record<string, string | undefined>;

/** The variables of a .env text, with those of the running process on top when they are not empty. */
export function mergeEnv(envText: string, processEnv: Environment): Environment {
  const filled = Object.entries(processEnv).filter(([, value]) => value?.trim());
  return { ...parseEnv(envText), ...Object.fromEntries(filled) };
}

/** The project's environment as the office workers see it. Holds secrets: never send it to the browser. */
export function projectEnv(): Environment {
  const file = path.join(rootDir(), '.env');
  return mergeEnv(fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '', process.env);
}

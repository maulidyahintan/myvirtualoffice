// The free Gemini TTS quota is counted per day in Pacific time: it refills at midnight in Los Angeles
// (15:00 WIB in winter, 14:00 WIB during US daylight saving time). Date math here is pure and tested.
import fs from 'node:fs';
import path from 'node:path';
import { paths, writeJsonAtomic } from './store.ts';

/** Google resets the Gemini API daily quotas at midnight Pacific time. */
export const QUOTA_TIME_ZONE = 'America/Los_Angeles';
const MS_PER_DAY = 86_400_000;

export interface AiVoiceUsage {
  /** Quota day "YYYY-MM-DD" in Pacific time. */
  date: string;
  requests: number;
  characters: number;
  /** TTS model that worked for this key */
  model?: string;
  /** Models whose daily free quota ran out today (each model has its own quota) */
  exhaustedModels?: string[];
  /** Set when every model's daily free quota ran out */
  exhaustedAt?: string;
  /** Voices made today per model (each model has its own small daily quota). */
  modelRequests?: Record<string, number>;
}

/** Calendar date ("YYYY-MM-DD") of an instant in a time zone. */
export function dateInZone(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(instant);
}

/** How far a time zone is ahead of UTC at an instant, in milliseconds (negative for the Americas). */
function zoneOffset(instant: Date, timeZone: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(instant)
      .map((p) => [p.type, Number(p.value)]),
  );
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/** The instant a local date starts (00:00) in a time zone, daylight saving time included. */
export function midnightInZone(date: string, timeZone: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  const guess = Date.UTC(year, month - 1, day);
  const first = guess - zoneOffset(new Date(guess), timeZone);
  // the offset can differ at the real midnight when daylight saving time changes that day
  return new Date(guess - zoneOffset(new Date(first), timeZone));
}

/** Quota day an instant belongs to. */
export function quotaDay(now = new Date()): string {
  return dateInZone(now, QUOTA_TIME_ZONE);
}

/** When the free quota refills next (the coming midnight in Pacific time). */
export function nextQuotaReset(now = new Date()): Date {
  const today = midnightInZone(quotaDay(now), QUOTA_TIME_ZONE);
  // noon of the next day is always in the next date, whatever the daylight saving shift
  return midnightInZone(quotaDay(new Date(today.getTime() + MS_PER_DAY + MS_PER_DAY / 2)), QUOTA_TIME_ZONE);
}

const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;

/** "±2 jam 15 menit" / "±40 menit" until an instant. */
export function formatWait(from: Date, to: Date): string {
  const minutes = Math.max(1, Math.round((to.getTime() - from.getTime()) / MS_PER_MINUTE));
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  if (!hours) return `±${rest} menit`;
  return rest ? `±${hours} jam ${rest} menit` : `±${hours} jam`;
}

/**
 * When the quota refills, for the owner: "hari ini pukul 15.00 WIB (±2 jam lagi)" or
 * "besok pukul 15.00 WIB (±20 jam lagi)", in the channel's time zone.
 */
export function quotaResetText(now: Date, timeZone: string): string {
  const reset = nextQuotaReset(now);
  const time = new Intl.DateTimeFormat('id-ID', { timeZone, hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }).format(reset);
  const sameDay = dateInZone(reset, timeZone) === dateInZone(now, timeZone);
  return `${sameDay ? 'hari ini' : 'besok'} pukul ${time} (${formatWait(now, reset)} lagi)`;
}

/**
 * A Google AI Studio key with its own free quota: the children's channel and tasnie.journey use different
 * projects, so one running out never stops the other.
 */
export type AiVoiceAccount = 'channel' | 'journey';

/** The environment variable holding each account's API key. */
export const AI_VOICE_KEY_ENV: Record<AiVoiceAccount, string> = { channel: 'GEMINI_API_KEY', journey: 'GEMINI_API_KEY_JOURNEY' };

const USAGE_FILE: Record<AiVoiceAccount, string> = { channel: 'suara-ai', journey: 'suara-ai-journey' };

/** Keys an account can hold: the main key and backups `<NAME>_2` … `<NAME>_5`, each a separate free project. */
export const MAX_AI_VOICE_KEYS = 5;

/** Environment variable of an account's key in `slot` (1 = the main key, 2… = backups). */
export const aiVoiceKeyEnv = (account: AiVoiceAccount, slot: number) => (slot === 1 ? AI_VOICE_KEY_ENV[account] : `${AI_VOICE_KEY_ENV[account]}_${slot}`);

/** One filled-in API key of an account. */
export interface AiVoiceKey {
  slot: number;
  env: string;
  key: string;
}

/** A filled-in key that is left out because an earlier variable holds the same one. */
export interface DuplicateAiVoiceKey {
  account: AiVoiceAccount;
  env: string;
  sameAs: string;
}

/** Whose key counts when two accounts hold the same one: the children's channel keeps it. */
const ACCOUNT_PRIORITY: readonly AiVoiceAccount[] = ['channel', 'journey'];

type KeyEnvironment = Record<string, string | undefined>;

/**
 * Sort the filled-in keys into the ones each account uses and the duplicates. The same key twice is one quota,
 * so counting it as two would let tasnie.journey use up the children's voices unseen.
 */
function sortAiVoiceKeys(env: KeyEnvironment): { keys: Record<AiVoiceAccount, AiVoiceKey[]>; duplicates: DuplicateAiVoiceKey[] } {
  const keys: Record<AiVoiceAccount, AiVoiceKey[]> = { channel: [], journey: [] };
  const duplicates: DuplicateAiVoiceKey[] = [];
  const firstHolder = new Map<string, string>();
  for (const account of ACCOUNT_PRIORITY) {
    for (let slot = 1; slot <= MAX_AI_VOICE_KEYS; slot++) {
      const name = aiVoiceKeyEnv(account, slot);
      const key = env[name]?.trim();
      if (!key) continue;
      const sameAs = firstHolder.get(key);
      if (sameAs) {
        duplicates.push({ account, env: name, sameAs });
      } else {
        firstHolder.set(key, name);
        keys[account].push({ slot, env: name, key });
      }
    }
  }
  return { keys, duplicates };
}

/**
 * The account's own keys, main key first: when one key's free quota runs out for the day, the next one speaks.
 * A key already held by an earlier variable (or by the children's channel) is left out. Google counts the quota
 * per project, so each key must come from a different Google AI Studio project.
 */
export const aiVoiceKeys = (account: AiVoiceAccount, env: KeyEnvironment = process.env): AiVoiceKey[] => sortAiVoiceKeys(env).keys[account];

/** Filled-in keys that are not used because they repeat another one, to warn the owner. */
export const duplicateAiVoiceKeys = (env: KeyEnvironment = process.env): DuplicateAiVoiceKey[] => sortAiVoiceKeys(env).duplicates;

/** Several keys' usage as one: voices added up; a model (or the day) is used up only when it is on every key. */
export function combineAiVoiceUsage(usages: readonly AiVoiceUsage[]): Pick<AiVoiceUsage, 'modelRequests' | 'exhaustedModels'> {
  const modelRequests: Record<string, number> = {};
  for (const usage of usages) {
    for (const [model, count] of Object.entries(usage.modelRequests ?? {})) modelRequests[model] = (modelRequests[model] ?? 0) + count;
  }
  const [first, ...others] = usages;
  const exhaustedModels = (first?.exhaustedModels ?? []).filter((model) => others.every((usage) => usage.exhaustedModels?.includes(model)));
  return { modelRequests, exhaustedModels: [...new Set(exhaustedModels)] };
}

/** Usage file of an account's key: `suara-ai-journey.json` for the main key, `suara-ai-journey-2.json` for a backup. */
export const aiVoiceUsageFile = (account: AiVoiceAccount, slot = 1) => `${USAGE_FILE[account]}${slot === 1 ? '' : `-${slot}`}.json`;

const usageFile = (account: AiVoiceAccount, slot: number) => path.join(paths.data(), aiVoiceUsageFile(account, slot));

/** Today's AI voice usage of one key; a file from an earlier quota day counts as a fresh day. */
export function aiVoiceUsage(now = new Date(), account: AiVoiceAccount = 'channel', slot = 1): AiVoiceUsage {
  const today = quotaDay(now);
  try {
    const usage = JSON.parse(fs.readFileSync(usageFile(account, slot), 'utf8')) as AiVoiceUsage;
    // a new quota day starts fresh: every model has its quota again, so none is remembered as the one in use
    return usage.date === today ? usage : { date: today, requests: 0, characters: 0 };
  } catch {
    // no usage yet (or an unreadable file): a fresh day
    return { date: today, requests: 0, characters: 0 };
  }
}

export function saveAiVoiceUsage(usage: AiVoiceUsage, account: AiVoiceAccount = 'channel', slot = 1): void {
  writeJsonAtomic(usageFile(account, slot), usage);
}

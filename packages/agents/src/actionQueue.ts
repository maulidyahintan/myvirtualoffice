// Building every new action one episode still needs, one after another: each build renders a sample clip, so they
// do not run side by side. A failed build is already noted on its request; the queue goes on with the next one.
import { actionsToBuild, listActionRequests, markBusy, markDone } from '@kantor/shared';

export interface ActionQueueResult {
  built: string[];
  failed: string[];
}

/** Build the episode's new actions that are not built yet, each under its own busy marker. */
export async function buildEpisodeActions(
  episodeId: string,
  build: (name: string) => Promise<unknown>,
  names: readonly string[] = actionsToBuild(listActionRequests(), episodeId),
): Promise<ActionQueueResult> {
  const result: ActionQueueResult = { built: [], failed: [] };
  for (const name of names) {
    const marker = `aksi-${name}`;
    markBusy(marker);
    try {
      await build(name);
      result.built.push(name);
    } catch (error) {
      // the builder noted why on the request and told the owner; the other actions can still be made
      console.error(`Aksi ${name} gagal dibuat: ${error instanceof Error ? error.message : String(error)}`);
      result.failed.push(name);
    } finally {
      markDone(marker);
    }
  }
  return result;
}

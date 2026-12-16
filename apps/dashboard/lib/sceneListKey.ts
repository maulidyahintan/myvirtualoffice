// React keys for the scene list on the episode page. Pure, unit-tested.

/**
 * The key of one scene row. It carries the number of scenes, so deleting (or adding) a scene gives every row a
 * new key: React then rebuilds the rows and their edit/delete panels start closed, instead of the next scene
 * moving into a row whose panel was left open.
 */
export function sceneRowKey(sceneCount: number, index: number): string {
  return `${sceneCount}-${index}`;
}

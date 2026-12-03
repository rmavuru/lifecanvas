export const focusStorageKey = "lifecanvas.focus.v1";
export const goalViewKey = "lifecanvas.goal-view";
export const reminderKey = "lifecanvas.backup-reminder";
export const generationKey = "lifecanvas.workspace-generation";
export const backupLimit = 20 * 1024 * 1024;

export function readLocal(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

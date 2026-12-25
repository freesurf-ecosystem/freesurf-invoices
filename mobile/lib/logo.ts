import * as FileSystem from "expo-file-system/legacy";

const SAVED_LOGO = /^logo_\d+\.\w+$/;

function fileName(uri: string): string {
  return uri.split("?")[0].split("/").pop() ?? "";
}

async function exists(uri: string): Promise<boolean> {
  try {
    return (await FileSystem.getInfoAsync(uri)).exists;
  } catch {
    return false;
  }
}

/** Copy a picked image out of the cache, which the system can empty at any time. */
export async function keepLogo(uri: string): Promise<string> {
  const ext = fileName(uri).match(/\.(\w+)$/)?.[1].toLowerCase() ?? "jpg";
  const saved = `${FileSystem.documentDirectory}logo_${Date.now()}.${ext}`;
  await FileSystem.copyAsync({ from: uri, to: saved });
  return saved;
}

/**
 * Turn a stored logo address into one that works now, or null if the file is gone.
 * iOS can move the app's folder on update, so stored file paths can't be trusted as they are.
 */
export async function findLogo(stored: string): Promise<string | null> {
  if (!stored.startsWith("file:")) return stored;
  const name = fileName(stored);
  if (SAVED_LOGO.test(name)) {
    const saved = `${FileSystem.documentDirectory}${name}`;
    return (await exists(saved)) ? saved : null;
  }
  // Saved by an older version, which kept the picker's temporary file
  for (const uri of [stored, `${FileSystem.cacheDirectory}ImagePicker/${name}`]) {
    if (await exists(uri)) return keepLogo(uri).catch(() => null);
  }
  return null;
}

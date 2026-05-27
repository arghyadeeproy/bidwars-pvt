import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { storage } from "./config";

/**
 * Upload a player image file and return the download URL.
 * @param {File} file
 * @param {string} playerId
 */
export async function uploadPlayerImage(file, playerId) {
  const storageRef = ref(storage, `players/${playerId}/${file.name}`);
  const snapshot = await uploadBytes(storageRef, file);
  return getDownloadURL(snapshot.ref);
}

/**
 * Delete a player image by its full gs:// or https:// URL.
 */
export async function deletePlayerImage(url) {
  try {
    const imageRef = ref(storage, url);
    await deleteObject(imageRef);
  } catch (e) {
    console.warn("Image delete failed:", e.message);
  }
}

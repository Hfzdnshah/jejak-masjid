import { Directory, File, Paths } from 'expo-file-system';

// The picker gives a temporary file that the system may delete later.
// Copy it into the app's own documents folder so the wall keeps it.
export async function savePhoto(tempUri: string): Promise<string> {
  const dir = new Directory(Paths.document, 'wall');
  dir.create({ idempotent: true, intermediates: true });
  const ext = tempUri.split('.').pop()?.split('?')[0] || 'jpg';
  const dest = new File(dir, `${Date.now()}.${ext}`);
  await new File(tempUri).copy(dest);
  return dest.uri;
}

/** The photo's bytes, for uploading. */
export async function readPhotoBytes(uri: string): Promise<Uint8Array> {
  return new File(uri).bytes();
}

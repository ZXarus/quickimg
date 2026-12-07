import { zipSync } from "fflate";

export async function zipFiles(files: File[]): Promise<File> {
  const entries: Record<string, Uint8Array> = {};

  await Promise.all(files.map(async (file) => {
    const buf = await file.arrayBuffer();
    // Deduplicate filenames by prefixing duplicates
    let name = file.name;
    let i = 1;
    while (name in entries) name = `${i++}_${file.name}`;
    entries[name] = new Uint8Array(buf);
  }));

  const zipped = zipSync(entries, { level: 0 }); // level 0 = store only, files are already compressed media
  return new File([zipped], "batch.zip", { type: "application/zip" });
}

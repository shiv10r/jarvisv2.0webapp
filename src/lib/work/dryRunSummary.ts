export function dryRunSummary(paths: string[]): string {
  if (paths.length === 0) {
    return "Nothing to delete";
  }

  const files = new Set<string>();
  for (const rawPath of paths) {
    files.add(rawPath.replace(/\\/g, "/"));
  }

  const folders = new Set<string>();
  for (const file of files) {
    const lastSlash = file.lastIndexOf("/");
    folders.add(lastSlash === -1 ? "." : file.slice(0, lastSlash));
  }

  const fileCount = files.size;
  const folderCount = folders.size;
  const fileNoun = fileCount === 1 ? "file" : "files";
  const folderNoun = folderCount === 1 ? "folder" : "folders";
  return `${fileCount} ${fileNoun} in ${folderCount} ${folderNoun}`;
}

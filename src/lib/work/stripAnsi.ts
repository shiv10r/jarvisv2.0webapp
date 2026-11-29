export function stripAnsi(text: string): string {
  return text.replace(/\u001b\[[0-9;]*[A-Za-z]|\u001b[@-Z\\_]/g, '');
}

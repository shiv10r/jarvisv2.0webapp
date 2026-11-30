export function validDeviceId(id: string): boolean {
  return typeof id === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{2,39}$/.test(id)
}

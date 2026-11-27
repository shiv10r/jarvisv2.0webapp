const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']

export function toSpeakable(text: string): string {
  let s = text.replace(/```[\s\S]*?```/g, ' The code is on screen. ')
  s = s.replace(/`([^`\n]+)`/g, (_m, code: string) => (/[\\/]|\.[a-z]\w{0,4}$/i.test(code) ? 'a file' : code))
  s = s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
  s = s.replace(/https?:\/\/\S+/g, 'a link')
  s = s.replace(/\*\*|__/g, '').replace(/^#{1,6}\s+/gm, '').replace(/^\s*[-*]\s+/gm, '')
  s = s.replace(/(\d+(?:\.\d+)?)%/g, '$1 percent')
  s = s.replace(/(?<![\d.])(\d{1,2})(?![\d.])/g, (m) => (Number(m) <= 20 ? WORDS[Number(m)] : m))
  return s.replace(/\s+/g, ' ').trim()
}

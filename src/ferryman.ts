// The ferryman keeps his red cuffs and the hook he used to call from the river.
const dyes: Record<string, string> = {
  k: '#1e1827',
  h: '#382637',
  b: '#744641',
  t: '#b26a44',
  p: '#e49a62',
  f: '#ffce89',
  r: '#b22c35',
  a: '#ef5631',
  s: '#e7c99a',
  g: '#345647',
  l: '#608052',
  d: '#20313a',
  y: '#fcd05c',
}
const coat = [
  '        kk  kk',
  '     kkkhhkkbhkk',
  '   kkbhhbbhbbhhhk',
  '  khhhkhhhhbbhhbhkk',
  '   khkkbhhhhhkhhhk',
  '  kkhhhkkhkkhkkhhhk',
  '   khhkpphpfkkphhk',
  '   kkhkffpffffphkk',
  '    ktkfkffffkfpkk',
  '    kpkpkpfffkppk',
  '      kkpfppfptk',
  '     kddkppppkkdk',
  '    klggdssssddggk',
  '   klgggkddydkgglgk',
  '   kggkgkkddkklgkggk',
  '  kgdkglgkddkglgkrrrk',
  '  krakglgkddkgdgkaark',
  '  kraktttyyytttbkpppk',
  '  kptkgbbykybbgbkkkk',
  '  kkkgggkkddkkgggk',
  '    klgkkdddddkkgk',
  '    kgkkdddkdddkggk',
  '   kkkkbddkkkddkbkk',
  '     ktttbk ktttbk',
  '     kbbbhk kbbbhk',
  '    kbbhhhk khhhbbk',
  '    kkkkkkk kkkkkkk',
]
export function ferryman(c: CanvasRenderingContext2D, x: number, y: number, time: number) {
  c.save()
  c.translate(Math.round(x) - 32, Math.round(y) - 81)
  c.scale(3, 3)
  const sway = Math.sin(time * 2.5) * 0.55
  c.fillStyle = dyes.k
  c.fillRect(19, 1, 2, 26)
  c.fillRect(18, -1, 4, 3)
  c.fillRect(17, 0, 2, 5)
  c.fillStyle = dyes.s
  c.fillRect(18, 0, 3, 1)
  c.fillRect(18, 1, 1, 3)
  c.fillStyle = dyes.t
  c.fillRect(19, 1, 1, 25)
  coat.forEach((line, j) => {
    for (let i = 0; i < line.length; i++) {
      if (line[i] === ' ') continue
      c.fillStyle = dyes[line[i]]
      c.fillRect(i, j + (j < 13 ? sway : 0), 1, 1.1)
    }
  })
  c.restore()
}

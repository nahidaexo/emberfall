// Keep the order stable. Sea charts and saved expedition keys refer to these berths.
export const portNames = {
  solcara: 'Solcara',
  skeld: 'Skeld',
  viridane: 'Viridane',
  nacreon: 'Nacreon',
  vespera: 'Vespera',
  cinnabar: 'Cinnabar',
  kestrel: 'Kestrel',
  halcyon: 'Halcyon',
} as const
export type Port = keyof typeof portNames
export const ports = Object.keys(portNames) as Port[]
export const isPort = (z: string): z is Port => Object.hasOwn(portNames, z)
export const portIndex = (z: string) => ports.indexOf(z as Port)
export const colors = ['#ffcd72', '#8fdfff', '#77edb8', '#d49eff', '#85aeff', '#ff8553', '#ffa9ce', '#5ff5ec']
export const governors = [
  'Ines',
  'Jarl Aud',
  'Regent Sen',
  'The Ferryman',
  'Astronomer Lio',
  'Queen Rhun',
  'Lady Nami',
  'Admiral Vale',
]
export const outer = [
  {
    mission: 'The orphan star',
    dungeon: 'Orrery of Ash',
    boss: 'astrolabe',
    relic: 'Glass Bearing',
    shore: 'frostgard',
    objective: 'Break two lines of star cutters',
    tokens: ['A bent lens', 'The pole star', 'A child’s chart'],
    speech:
      'I know that tune from the brass owl. The last note is missing. On my chart, every ship that heard it has turned toward a star that should not be there.',
    message:
      'Three lenses line up. A distress light blinks inside the false star. Two lines of cutters stand between us and the observatory.',
    descent:
      'The admiral has put a second sky inside the dome. Align its stars from dusk to dawn before the owl can turn the heavens again.',
    challenge: 'Astra · I gave them a star they could never lose.',
    after:
      'A child has scratched a course into the glass. It leads to the gap where the mapmaker put his thumb.',
    crown: 'The observatory now guides your convoys. Smugglers sail by moonlight.',
    free: 'The children open the dome to every ship, even the ones without flags.',
  },
  {
    mission: 'An anchor for the sun',
    dungeon: 'The Red Kiln',
    boss: 'crucible',
    relic: 'Hollow Rivet',
    shore: 'drakenshold',
    objective: 'Sink three coastal batteries',
    tokens: ['A mold', 'A tally stick', 'The broken chain'],
    speech:
      'When the Emperor borrowed an hour of sunlight, we cast the chain that held it. Yesterday the chain came back hot. Somebody is using our furnaces again.',
    message:
      'These marks are names. One for each person put to work below the tide. Destroy the three batteries and we can reach the foundry.',
    descent:
      'The furnace must cool or the whole harbor will go up. Feed the cold vents in pairs, then break the iron bull.',
    challenge: 'Ferrum · Every chain has a first link.',
    after:
      'Inside a hollow rivet is the list of workers. The last line reads “One child, no wages, name withheld.”',
    crown: 'The foundry makes armor for your crews. The queen asks for the first day off in forty years.',
    free: 'The smiths melt their chains into kettles and build a kitchen on the quay.',
  },
  {
    mission: 'Letters without ink',
    dungeon: 'Shrine of Falling Paper',
    boss: 'inkfox',
    relic: 'The Unsent Letter',
    shore: 'sylvaris',
    objective: 'Hunt both crimson flagships',
    tokens: ['A paper crane', 'A wet envelope', 'A red seal'],
    speech:
      'I send a letter to my sister every spring. This morning all twelve came back, folded into little boats. The ink was gone.',
    message:
      'Hold the papers to the light. Two admirals have been stealing the names of the living for their crew lists. Bring down both black sails.',
    descent:
      'The fox keeps what the sea erases. Catch the three drifting lanterns to draw her out of the shrine.',
    challenge: 'Sumi · Your sister wrote back every year.',
    after:
      'Nami opens the last letter. “I was the little girl in the kiln. They call me Nobody so the Bell will never find me.”',
    crown: 'Your couriers carry the mail under armed guard. Nami sends a single blank reply.',
    free: 'The first free mail ship sails at dawn. Every sailor brings a letter.',
  },
  {
    mission: 'The girl called Nobody',
    dungeon: 'The Last Lighthouse',
    boss: 'aureon',
    relic: 'The First Name',
    shore: 'stormhaven',
    objective: 'Defeat the admiral and his honor guard',
    tokens: ['A glass lens', 'A brass socket', 'An empty cradle'],
    speech:
      'When the girl turned the light away from the coast, the Bell lost her voice. I swore to keep every ship away, even a ship bringing her sister. Find what she left behind. Perhaps she meant for you to come.',
    message:
      'The lens fits the socket. In its beam, words appear on the cradle. “Let Nami in.” Vale looks out at his fleet. “Her command is older than that note. My men will fight you. So will I.”',
    descent:
      'Vale surrenders his sword. “Carry the glass, the iron, then the ink back to the light. The winged sentinel still obeys the frightened child who made him.”',
    challenge: 'Aureon · I promised her no one would come.',
    after:
      '“My name is Mina.” Nami sets the little boat in her sister’s palm. At the bottom, in Mara’s hand, is the first invitation Mina has ever received. “Come home.”',
    crown: 'Your banner flies from the lighthouse. Mina keeps the key.',
    free: 'Mina gives a key to each of the four captains. They take the watch in turns.',
  },
] as const
export const landfalls = [
  [
    'The well keeps humming',
    'The baker has found three copper stops on the old watercourse. Find them and listen for the verse below the salt.',
    'The last stop sings in a child’s voice. “Don’t let the light see me.”',
  ],
  [
    'A borrowed tune',
    'Three bells in the snow are ringing without hands. Follow their voices across the snow.',
    'The final bell carries the sound of a hammer striking a hollow rivet.',
  ],
  [
    'Roots in the post',
    'Three saplings on the quay have grown through someone’s letters. Read what the bark has kept.',
    'The branches spell a single word in the wind. Kestrel.',
  ],
  [
    'The empty berth',
    'A name is missing from the Pearl. Find three knots tied by the last watch below the tide.',
    'The ropes lead east to the last lighthouse. The drowned have been keeping a place for a living girl.',
  ],
] as const
export const berths = [
  [875, 1585],
  [745, 540],
  [1615, 1060],
  [1670, 1815],
  [1660, 340],
  [2480, 530],
  [2580, 1645],
  [2910, 1050],
  [300, 1100],
].map(([x, y], i) => ({ x, y, i, name: i === 8 ? 'Briar Glen' : portNames[ports[i]] }))
export const settledPort = (flags: string[], z: Port) =>
  flags.includes('crown-' + z) || flags.includes('free-' + z)
export function portLock(flags: string[], terms: string[], i: number) {
  if (i === 3 && !terms.slice(0, 3).every(Boolean))
    return 'Settle Solcara, Skeld and Viridane to raise Nacreon.'
  if (i === 7) {
    if (!flags.includes('song-home')) return 'Take the song home from Nacreon in the Harbor first.'
    if (!ports.slice(4, 7).every((p) => settledPort(flags, p)))
      return 'Settle Vespera, Cinnabar and Kestrel to find the lighthouse.'
  }
  return ''
}
export const finding = (z: string, j: number) => z + '-find-' + j
export const searched = (flags: string[], z: string) => [0, 1, 2].every((j) => flags.includes(finding(z, j)))
export function validPassage(
  mode: string,
  key: string,
  zone: string,
  flags: string[],
  origin: string,
  terms: string[],
) {
  if (mode === 'passage') return key === '' && zone === 'stormhaven'
  if (mode !== 'flotilla' && mode !== 'vault') return true
  const i = Number(key),
    k = outer[i],
    z = ports[i + 4]
  return (
    !!k &&
    String(i) === key &&
    zone === k.shore &&
    origin === z &&
    !portLock(flags, terms, i + 4) &&
    searched(flags, z) &&
    flags.includes('heard-' + z) &&
    (mode === 'flotilla' || flags.includes('fleet-' + z))
  )
}

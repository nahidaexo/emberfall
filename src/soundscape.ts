// Positional effects for travel and combat. No samples or network requests.
export type SpatialCue = 'knock' | 'scrape' | 'answer' | 'volley' | 'mortar' | 'fleet' | 'hit' | 'sink' | 'spray' | 'rescue' | 'dock' | 'boost'
  | 'boot' | 'gravel' | 'hoof' | 'parry' | 'dodge'

export class WorldAudio {
  private ctx = new AudioContext()
  private output = this.ctx.createGain()
  private surf = this.ctx.createGain()
  private noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 4, this.ctx.sampleRate)
  private next = new Map<SpatialCue, number>()
  private level = -1
  private silent = true

  constructor() {
    const a = this.ctx
    const samples = this.noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    const limiter = a.createDynamicsCompressor()
    limiter.threshold.value = -15
    limiter.ratio.value = 5
    limiter.attack.value = 0.004
    limiter.release.value = 0.19
    this.output.gain.value = 0
    this.output.connect(limiter).connect(a.destination)
    this.surf.gain.value = 0
    this.surf.connect(this.output)
    // The two breakers wash up at different intervals on opposite sides of the listener.
    for (const side of [-1, 1]) {
      const source = a.createBufferSource()
      source.buffer = this.noise
      source.loop = true
      const filter = a.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = side < 0 ? 610 : 1100
      const swell = a.createGain()
      swell.gain.value = 0.58
      const pan = a.createStereoPanner()
      pan.pan.value = side * 0.61
      source.connect(filter).connect(swell).connect(pan).connect(this.surf)
      const lfo = a.createOscillator()
      const depth = a.createGain()
      depth.gain.value = 0.36
      lfo.frequency.value = side < 0 ? 0.111 : 0.163
      lfo.connect(depth).connect(swell.gain)
      lfo.start()
      source.start(0, side < 0 ? 0 : 1.7)
    }
  }
  resume() {
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {})
  }
  mix(mute: boolean, level: number) {
    const t = this.ctx.currentTime
    if (mute !== this.silent) {
      this.silent = mute
      this.output.gain.setTargetAtTime(mute ? 0 : 0.74, t, 0.012)
    }
    if (level !== this.level) {
      this.level = level
      this.surf.gain.setTargetAtTime(level, t, 0.29)
    }
  }
  play(id: SpatialCue, x = 0, distance = 0) {
    const a = this.ctx
    const t = a.currentTime
    if (this.silent || a.state !== 'running' || (this.next.get(id) ?? 0) > t) return
    // A fleet can fire dozens of shots in a frame. Bound concurrent voices per effect.
    this.next.set(id, t + (id === 'spray' ? 0.21 : 0.115))
    const pan = a.createStereoPanner()
    pan.pan.value = Math.max(-0.9, Math.min(0.9, x / 880))
    pan.connect(this.output)
    const volume = 1 / (1 + Math.max(0, distance) / 780)
    const burst = (delay: number, seconds: number, amp: number, cutoff: number, tone = 0) => {
      const start = t + delay
      const envelope = a.createGain()
      envelope.gain.setValueAtTime(0, start)
      envelope.gain.linearRampToValueAtTime(amp * volume, start + 0.009)
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + seconds)
      envelope.connect(pan)
      if (tone) {
        const ping = a.createOscillator()
        ping.frequency.setValueAtTime(tone, start)
        ping.frequency.exponentialRampToValueAtTime(cutoff, start + seconds * 0.6)
        ping.connect(envelope)
        ping.start(start)
        ping.stop(start + seconds)
      } else {
        const source = a.createBufferSource()
        const filter = a.createBiquadFilter()
        source.buffer = this.noise
        filter.type = 'lowpass'
        filter.frequency.setValueAtTime(cutoff, start)
        filter.frequency.exponentialRampToValueAtTime(cutoff * 0.22, start + seconds)
        source.connect(filter).connect(envelope)
        source.start(start, Math.random() * 2, seconds)
      }
    }
    if (id === 'knock' || id === 'scrape' || id === 'answer') {
      const d = id === 'answer' ? 0.48 : 0
      burst(d, 0.09, 0.42, 3100)
      burst(d, 0.19, 0.32, 129, 220)
      if (id === 'scrape') burst(0.04, 0.54, 0.51, 2500)
    } else if (id === 'boot' || id === 'gravel' || id === 'hoof') {
      const hard = id === 'hoof'
      burst(0, 0.105, hard ? 0.15 : 0.066, hard ? 1740 : id === 'gravel' ? 3200 : 950)
      burst(0, 0.12, hard ? 0.068 : 0.035, 67, hard ? 186 : 101)
      if (hard) burst(0.052, 0.095, 0.092, 1400)
    } else if (id === 'parry') {
      burst(0, 0.118, 0.49, 7200)
      burst(0, 0.58, 0.126, 1130, 1134)
      burst(0.012, 0.34, 0.058, 2477, 2498)
    } else if (id === 'dodge') {
      burst(0, 0.25, 0.27, 1750)
      burst(0.05, 0.32, 0.21, 2960)
    } else if (id === 'rescue' || id === 'dock') {
      // Inharmonic partials of a signal bell, with a wood knock at the pier.
      const f = id === 'dock' ? 371 : 619
      burst(0, 0.17, 0.29, 1800)
      burst(0, 1.4, 0.16, f, f)
      burst(0, 0.65, 0.058, f * 2.71, f * 2.71)
    } else if (id === 'spray' || id === 'boost') {
      burst(0, 0.6, 0.22, 4600)
      burst(0.08, 1.1, 0.29, 1100)
    } else if (id === 'hit' || id === 'sink') {
      burst(0, 0.21, 0.61, 4400)
      burst(0.016, 0.46, 0.22, 52, 163)
      if (id === 'sink') burst(0.11, 1.7, 0.59, 840)
    } else {
      const count = id === 'fleet' ? 5 : id === 'volley' ? 3 : 1
      for (let j = 0; j < count; j++) {
        const delay = j * (id === 'fleet' ? 0.17 : 0.07)
        burst(delay, 0.32, 0.53, 3300 - j * 270)
        burst(delay, 0.57, 0.24, 39, id === 'mortar' ? 184 : 125 - j * 7)
        burst(delay + 0.085, 0.87, 0.32, 730)
      }
    }
  }
}

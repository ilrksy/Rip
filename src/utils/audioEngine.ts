// Lightweight procedural Web Audio ambient synthesizer + custom audio URL player
// Ensures every rip.ilrksy.com profile audio player produces genuine pleasant ambient music without broken external MP3 links.

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timer: number | null = null;
  private noiseNode: AudioBufferSourceNode | null = null;
  private customAudio: HTMLAudioElement | null = null;
  private isPlaying = false;
  private volume = 0.35;
  private currentTrackId = 'midnight_rain';

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
    if (this.customAudio) {
      this.customAudio.volume = this.volume;
    }
  }

  public progress(){
    const audio=this.customAudio;
    return audio?.duration ? audio.currentTime/audio.duration*100:0;
  }

  public stop() {
    this.isPlaying = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.noiseNode) {
      try {
        this.noiseNode.stop();
        this.noiseNode.disconnect();
      } catch {
        // ignore already stopped
      }
      this.noiseNode = null;
    }
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio.currentTime = 0;
      this.customAudio = null;
    }
  }

  public play(trackId: string, customUrl?: string) {
    this.stop();
    this.currentTrackId = trackId || 'midnight_rain';
    this.isPlaying = true;

    if (!customUrl && /^[a-z_]+$/.test(this.currentTrackId))customUrl=location.origin+'/assets/'+this.currentTrackId+'.mp3';
    if (customUrl && /^https?:\/\/.+/.test(customUrl.trim())) {
      const audio = new Audio(customUrl.trim());
      audio.loop = true;
      audio.volume = this.volume;
      this.customAudio = audio;
      audio.play().catch(() => {
        // Fallback to procedural synth if external URL blocks playback
        if(this.customAudio!==audio)return;
        this.customAudio = null;
        this.startSynth(this.currentTrackId);
      });
      return;
    }

    this.startSynth(this.currentTrackId);
  }

  private startSynth(trackId: string) {
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;

    const progressions: Record<string, { chords: number[][]; stepMs: number; wave: OscillatorType; rain: boolean }> = {
      midnight_rain: {
        chords: [
          [220.0, 261.63, 329.63, 392.0], // Am7
          [174.61, 220.0, 261.63, 329.63], // Fmaj7
          [196.0, 246.94, 293.66, 392.0], // G6
          [164.81, 196.0, 246.94, 293.66], // Em7
        ],
        stepMs: 3200,
        wave: 'sine',
        rain: true,
      },
      kyoto_rhodes: {
        chords: [
          [261.63, 329.63, 392.0, 493.88], // Cmaj7
          [220.0, 261.63, 329.63, 440.0], // Am9
          [293.66, 349.23, 440.0, 523.25], // Dm7
          [196.0, 246.94, 329.63, 392.0], // G13
        ],
        stepMs: 2600,
        wave: 'triangle',
        rain: false,
      },
      obsidian_drone: {
        chords: [
          [110.0, 164.81, 220.0, 329.63],
          [98.0, 146.83, 220.0, 293.66],
          [87.31, 130.81, 196.0, 261.63],
          [110.0, 164.81, 246.94, 329.63],
        ],
        stepMs: 4200,
        wave: 'sine',
        rain: true,
      },
      terminal_pulse: {
        chords: [
          [246.94, 293.66, 369.99, 440.0],
          [196.0, 246.94, 293.66, 369.99],
          [220.0, 277.18, 329.63, 440.0],
          [185.0, 220.0, 277.18, 369.99],
        ],
        stepMs: 2200,
        wave: 'triangle',
        rain: false,
      },
    };

    const config = progressions[trackId] || progressions.midnight_rain;

    if (config.rain) {
      this.startSoftRainTexture();
    }

    let step = 0;
    const triggerChord = () => {
      if (!this.isPlaying || !this.ctx || !this.masterGain) return;
      const chord = config.chords[step % config.chords.length];
      const now = this.ctx.currentTime;
      const dur = config.stepMs / 1000;

      chord.forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = config.wave;
        osc.frequency.setValueAtTime(freq, now + idx * 0.04);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(trackId === 'terminal_pulse' ? 1400 : 900, now);

        gain.gain.setValueAtTime(0.0001, now + idx * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.075, now + idx * 0.04 + 0.45);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.5);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        osc.start(now + idx * 0.04);
        osc.stop(now + dur + 0.6);
      });

      step += 1;
    };

    triggerChord();
    this.timer = window.setInterval(triggerChord, config.stepMs);
  }

  private startSoftRainTexture() {
    if (!this.ctx || !this.masterGain) return;
    const sampleRate = this.ctx.sampleRate;
    const bufferSize = sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 0.25;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100;
    filter.Q.value = 0.7;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.06;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start();
    this.noiseNode = noise;
  }
}

export const audioEngine = new AmbientAudioEngine();

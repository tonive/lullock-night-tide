(() => {
  class TideSound {
    context = null;
    master = null;
    level = 0;

    async wake() {
      if (!window.AudioContext) return false;
      try {
        if (!this.context) this.makeSound();
        if (this.context.state === 'suspended') await this.context.resume();
        return true;
      } catch {
        return false;
      }
    }

    makeSound() {
      const ctx = new AudioContext();
      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      this.context = ctx;
      this.master = master;

      // Low-pass noise adds a soft current underneath the sustained notes.
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      let previous = 0;
      for (let i = 0; i < samples.length; i++) {
        previous += (Math.random() * 2 - 1 - previous) * .052;
        const edge = Math.min(1, Math.min(i, samples.length - 1 - i) / 2050);
        samples[i] = previous * edge;
      }
      const current = ctx.createBufferSource();
      current.buffer = buffer;
      current.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 440;
      filter.Q.value = .35;
      current.connect(filter).connect(master);
      current.start();

      for (const [frequency, amplitude] of [[110, .12], [164.81, .067], [220, .031]]) {
        const note = ctx.createOscillator();
        const volume = ctx.createGain();
        note.frequency.value = frequency;
        volume.gain.value = amplitude;
        note.connect(volume).connect(master);
        note.start();
      }
    }

    setLevel(next) {
      if (!this.master || next === this.level || (next > 0 && Math.abs(next - this.level) < .0003)) return;
      this.level = next;
      this.master.gain.setTargetAtTime(next, this.context.currentTime, .44);
    }
  }

  window.LullockSound = TideSound;
})();

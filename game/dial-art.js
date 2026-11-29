(() => {
  const SIZE = 528;
  const TAU = 2 * Math.PI;
  const CENTER = [264, 256];
  const AMBER = '#cea377';
  const PALE = '#d0c09f';

  function seededPoints(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function circle(ctx, x, y, radius) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
  }

  function point(radius, angle) {
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  }

  function ring(ctx, radius, color, width = 1) {
    circle(ctx, 0, 0, radius);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function star(ctx, x, y, size, color) {
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.quadraticCurveTo(x + .6, y - .6, x + size, y);
    ctx.quadraticCurveTo(x + .6, y + .6, x, y + size);
    ctx.quadraticCurveTo(x - .6, y + .6, x - size, y);
    ctx.quadraticCurveTo(x - .6, y - .6, x, y - size);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function dialSurface() {
    const surface = document.createElement('canvas');
    surface.width = surface.height = 744;
    const ctx = surface.getContext('2d');
    ctx.scale(2, 2);
    ctx.translate(186, 186);
    ctx.save();
    circle(ctx, 0, 0, 176);
    ctx.clip();

    const enamel = ctx.createLinearGradient(-85, -165, 85, 170);
    enamel.addColorStop(0, '#2a4545');
    enamel.addColorStop(.47, '#2c5150');
    enamel.addColorStop(1, '#182c35');
    ctx.fillStyle = enamel;
    ctx.fillRect(-176, -176, 352, 352);

    const bloom = ctx.createRadialGradient(-42, -85, 2, -42, -85, 158);
    bloom.addColorStop(0, '#c3a48048');
    bloom.addColorStop(1, '#c3a48000');
    ctx.fillStyle = bloom;
    ctx.fillRect(-176, -176, 352, 352);

    const noise = seededPoints(127);
    for (let i = 0; i < 9200; i++) {
      const x = noise() * 352 - 176;
      const y = noise() * 352 - 176;
      const alpha = noise() * .12;
      ctx.fillStyle = i % 3 ? `rgba(213,204,169,${alpha})` : `rgba(7,19,28,${alpha * 1.8})`;
      ctx.fillRect(x, y, 1, 1);
    }

    // Quiet etched current lines wrap around the moon and into the brass seam.
    for (let i = 0; i < 31; i++) {
      const offset = i * 5.6;
      ctx.beginPath();
      for (let x = -180; x <= 181; x += 3) {
        const swell = Math.sin(x * .018 + i * .11) * (29 - i * .42);
        const shelf = Math.exp(-((x + 32) ** 2) / 4200) * (27 - i * 1.65);
        const y = -20 + offset + swell + shelf + Math.sin(x * .049 + i * .05) * 3.5;
        if (x === -180) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = i % 5 === 0 ? '#c0b08868' : '#96b5a94d';
      ctx.lineWidth = i % 5 === 0 ? .95 : .64;
      ctx.stroke();
    }

    const moon = ctx.createLinearGradient(-55, -111, -11, -61);
    moon.addColorStop(0, '#e0c69d');
    moon.addColorStop(1, '#9b8d74');
    ctx.beginPath();
    ctx.arc(-38, -81, 31, -1.09, 3.97);
    ctx.bezierCurveTo(-47, -87, -35, -105, -23.7, -108.5);
    ctx.closePath();
    ctx.fillStyle = moon;
    ctx.fill();
    circle(ctx, -38, -81, 41);
    ctx.setLineDash([.7, 3.8]);
    ctx.lineWidth = .65;
    ctx.strokeStyle = '#d7c5a585';
    ctx.stroke();
    ctx.setLineDash([]);

    const stars = seededPoints(5);
    for (let i = 0; i < 43; i++) {
      const x = -146 + stars() * 292;
      const y = -161 + stars() * 144;
      if (Math.hypot(x + 38, y + 81) < 44) continue;
      star(ctx, x, y, i % 11 === 0 ? 3.0 : .8 + stars() * .5, i % 3 ? '#b4c1aaba' : '#d8c19bbb');
    }

    ctx.beginPath();
    ctx.moveTo(22, 15);
    ctx.bezierCurveTo(50, -28, 82, 7, 109, 5);
    ctx.bezierCurveTo(129, 3, 146, -.3, 176, 0);
    ctx.strokeStyle = '#191e1ac7';
    ctx.lineWidth = 5.2;
    ctx.stroke();
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 2.15;
    ctx.stroke();
    star(ctx, 22, 15, 4.2, PALE);
    ctx.restore();

    ring(ctx, 180.5, '#0b171dc9', 6);
    ring(ctx, 178.0, '#6e928b', 1.1);
    ring(ctx, 173, '#b3ac8a80', .7);
    return surface;
  }

  function backdropStars(ctx, fade) {
    const rand = seededPoints(110);
    ctx.save();
    ctx.globalAlpha = .7 - fade * .35;
    for (let i = 0; i < 64; i++) {
      const x = (rand() - .5) * 516;
      const y = (rand() - .5) * 484;
      const size = rand();
      if (Math.hypot(x, y) < 232) continue;
      star(ctx, x, y, size > .91 ? 4.25 : 1.2, size > .91 ? '#c9aa81' : '#75948b');
    }
    ctx.restore();
  }

  function bezel(ctx) {
    circle(ctx, 0, 0, 226);
    const metal = ctx.createLinearGradient(-190, -210, 171, 210);
    metal.addColorStop(0, '#52645c');
    metal.addColorStop(.5, '#344b48');
    metal.addColorStop(1, '#182c33');
    ctx.fillStyle = metal;
    ctx.shadowColor = '#071217aa';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 17;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    ring(ctx, 225.5, '#829086ac', 1);
    ring(ctx, 221, '#b2aa8f45', .8);
    ring(ctx, 210.5, '#101c24b0', 1);
    ring(ctx, 184, '#c3aa7d55', .8);
    ring(ctx, 188.5, '#a3a68f4f', .55);
    for (let i = 0; i < 96; i++) {
      const a = TAU * i / 96;
      const major = i % 8 === 0;
      ctx.beginPath();
      ctx.moveTo(...point(major ? 198 : 203.5, a));
      ctx.lineTo(...point(208, a));
      ctx.strokeStyle = major ? '#d9bd92a8' : '#a0b4aa80';
      ctx.lineWidth = major ? 1.16 : .6;
      ctx.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const angle = -Math.PI / 2 + i * Math.PI / 2;
      star(ctx, ...point(217, angle), 3.4, '#cebd99ba');
    }
  }

  function seam(ctx, angle, strength, joined) {
    ctx.save();
    ctx.rotate(angle);
    const dialOpacity = ctx.globalAlpha;
    ctx.beginPath();
    ctx.moveTo(177, 0);
    ctx.bezierCurveTo(191, 0, 197, -7, 211, 0);
    ctx.lineWidth = 2.1;
    ctx.globalAlpha = dialOpacity * strength;
    ctx.strokeStyle = joined ? '#b9c9a7' : AMBER;
    ctx.stroke();
    ctx.globalAlpha = dialOpacity;

    if (strength > .5) {
      circle(ctx, 214, 0, 9);
      ctx.strokeStyle = joined ? '#b9c9a75c' : '#e8bd8e80';
      ctx.lineWidth = .85;
      ctx.stroke();
      circle(ctx, 214, 0, 3.35);
      ctx.fillStyle = joined ? '#b9c9a7' : '#e6b784';
      ctx.fill();
    } else {
      circle(ctx, 214, 0, 2);
      ctx.strokeStyle = '#a4aea47a';
      ctx.lineWidth = .85;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawDial(ctx, rotor, state) {
    backdropStars(ctx, state.night);
    ctx.save();
    ctx.globalAlpha = (1 - state.night * .49) * (1 - state.close);
    bezel(ctx);
    ctx.save();
    ctx.rotate(state.angle);
    ctx.drawImage(rotor, -186, -186, 372, 372);
    circle(ctx, 178.5, 0, 4);
    ctx.fillStyle = '#e3ba88';
    ctx.fill();
    ctx.restore();

    state.sites.forEach((angle, index) => {
      const joined = index < state.joined;
      const current = index === state.joined;
      seam(ctx, angle, joined ? .79 : current ? .72 + state.seat * .28 : .16, joined);
    });
    ctx.restore();
  }

  function drawBreath(ctx, state) {
    ctx.save();
    ctx.globalAlpha = state.close;
    const breath = state.breath;
    const radius = 39 + 32 * breath;
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 210);
    glow.addColorStop(0, '#899d852a');
    glow.addColorStop(.48, '#79948a14');
    glow.addColorStop(1, '#79948a00');
    ctx.fillStyle = glow;
    ctx.fillRect(-211, -211, 422, 422);

    ring(ctx, 204, '#71817b3b', .8);
    ring(ctx, 192, '#a29e803e', .8);
    ring(ctx, 161, '#667f7760', .8);
    ring(ctx, 129, '#748e8159', .8);
    ring(ctx, 96, '#9eaa8b69', .8);
    for (let i = 0; i < 24; i++) {
      const angle = TAU * i / 24;
      const major = i % 6 === 0;
      star(ctx, ...point(198, angle), major ? 4 : 1.3, major ? '#bc9e78a8' : '#889b8b83');
    }

    circle(ctx, 0, 0, radius);
    const pearl = ctx.createRadialGradient(-radius * .3, -radius * .4, 0, 0, 0, radius);
    pearl.addColorStop(0, '#dfc79b');
    pearl.addColorStop(.64, '#beae8b');
    pearl.addColorStop(1, '#8f9a84');
    ctx.fillStyle = pearl;
    ctx.fill();
    ring(ctx, radius + 8, '#c7b79285', .9);
    ctx.restore();
  }

  function painter(canvas) {
    const ctx = canvas.getContext('2d');
    const rotor = dialSurface();
    return (state) => {
      const size = Math.max(SIZE, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)));
      if (canvas.width !== size) canvas.width = canvas.height = size;
      const scale = size / SIZE;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.translate(...CENTER);
      if (state.close < 1) drawDial(ctx, rotor, state);
      if (state.close > 0) drawBreath(ctx, state);
    };
  }

  window.LullockArt = { painter };
})();

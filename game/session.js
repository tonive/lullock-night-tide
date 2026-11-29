(() => {
  const byId = (id) => document.getElementById(id);
  const dial = byId('dial');
  const paint = window.LullockArt.painter(dial);
  const audio = new window.LullockSound();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const degrees = Math.PI / 180;
  const sites = [-40, 68, 194].map((angle) => angle * degrees);
  const firstAngle = -112 * degrees;
  const titles = ['Meet the shore', 'Follow the tide', 'Let it settle'];
  const hints = [
    'Turn the dial until its gold thread meets the lit mark on the rim. Let the thread rest there.',
    'A new mark is lit. Carry the gold thread to it, and let the dial come to rest.',
    'Bring the thread to the last mark. Leave it there and let the tide go still.',
  ];
  const ambientLight = [0, .26, .51, .72];
  const heldKeys = new Map();
  const dots = [...byId('progress').querySelectorAll('i')];
  const step = 18 * degrees;
  const closeEnough = 9 * degrees;
  const state = {
    sites,
    phase: 'welcome',
    angle: firstAngle,
    target: firstAngle,
    joined: 0,
    seat: 0,
    night: 0,
    close: 0,
    breath: 0,
  };
  let pointer = null;
  let soundOn = true;
  let soundReady = false;
  let motionTime = 0;
  let breathTime = 0;
  let welcomeTime = 0;
  let lastFrame = 0;

  function deltaAngle(from, to) {
    return Math.atan2(Math.sin(to - from), Math.cos(to - from));
  }

  function approach(value, aim, dt, rate) {
    return value + (aim - value) * (1 - Math.exp(-dt * rate));
  }

  function ease(fraction) {
    return fraction * fraction * (3 - 2 * fraction);
  }

  function setCopy(id, value) {
    const element = byId(id);
    if (element.textContent !== value) element.textContent = value;
  }

  function describePosition() {
    if (state.phase !== 'puzzle' || state.joined === sites.length) return;
    const distance = deltaAngle(state.target, sites[state.joined]);
    const direction = Math.abs(distance) < closeEnough ? 'Aligned. Let the dial rest.'
      : distance < 0 ? 'Turn left toward the lit mark.' : 'Turn right toward the lit mark.';
    setCopy('dial-help', direction);
  }

  function updateProgress() {
    dots.forEach((dot, index) => {
      dot.dataset.state = index < state.joined ? 'joined' : index === state.joined ? 'next' : '';
    });
    const label = state.phase === 'puzzle' ? `${state.joined} of 3 seams joined` : 'Three tidal seams';
    setCopy('progress-label', label);
    byId('progress').setAttribute('aria-label', label);
  }

  function showPuzzleStage() {
    setCopy('chapter', ['First seam', 'Second seam', 'Final seam'][state.joined]);
    setCopy('title', titles[state.joined]);
    setCopy('description', hints[state.joined]);
    setCopy('instrument-label', 'Follow the gold thread');
    setCopy('input-hint', 'Arrow keys or drag to turn');
    updateProgress();
    describePosition();
  }

  function changePhase(phase) {
    state.phase = phase;
    document.body.dataset.phase = phase;
    const playing = phase === 'puzzle';
    const breathing = phase === 'breathe';
    byId('begin').hidden = phase !== 'welcome' && phase !== 'done';
    byId('ending-action').hidden = !breathing;
    byId('breath-state').hidden = !breathing;
    byId('turns').hidden = !playing;
    byId('instructions').hidden = phase !== 'welcome' && !playing;
    byId('progress').hidden = breathing || phase === 'done';

    if (phase === 'welcome') {
      setCopy('chapter', 'A bedtime puzzle');
      setCopy('title', 'The Night Tide');
      setCopy('description', 'Turn an inlaid tide dial and join its lines to the shore. With each seam, the room grows quieter.');
      setCopy('instrument-label', 'The tide dial');
      byId('begin').firstChild.textContent = 'Begin the tide ';
      updateProgress();
    } else if (playing) {
      showPuzzleStage();
    } else if (breathing) {
      breathTime = 0;
      setCopy('dial-help', '');
      setCopy('chapter', 'The shore is still');
      setCopy('title', 'Let the day go');
      setCopy('description', 'Follow the light for two easy breaths, at whatever pace feels right.');
      setCopy('breath-state', 'Breathe in');
      setCopy('instrument-label', 'The shore is still');
    } else {
      setCopy('chapter', 'The tide is out');
      setCopy('title', 'Goodnight');
      setCopy('description', 'Let your next breath find its own rhythm.');
      setCopy('instrument-label', '');
      byId('begin').firstChild.textContent = 'Return to the tide ';
    }
    byId('title').focus({ preventScroll: true });
  }

  async function wakeAudio() {
    if (!soundOn) return;
    const ready = await audio.wake();
    if (!ready) {
      soundOn = false;
      syncSoundButton();
    }
    soundReady = ready;
  }

  function syncSoundButton() {
    byId('sound').setAttribute('aria-pressed', String(soundOn));
    setCopy('sound-label', soundOn ? 'Sound on' : 'Sound off');
    if (!soundOn) audio.setLevel(0);
  }

  byId('sound').addEventListener('click', () => {
    soundOn = !soundOn;
    syncSoundButton();
    if (state.phase === 'puzzle' || state.phase === 'breathe') void wakeAudio();
  });

  byId('begin').addEventListener('click', () => {
    if (state.phase === 'done') {
      state.joined = 0;
      state.target = firstAngle;
      state.angle = firstAngle;
      state.seat = 0;
      motionTime = 0;
      welcomeTime = 0;
      changePhase('welcome');
      return;
    }
    if (state.phase !== 'welcome') return;
    state.target = firstAngle;
    void wakeAudio();
    changePhase('puzzle');
  });

  byId('ending-action').addEventListener('click', () => changePhase('done'));

  function canTurn() {
    return state.phase === 'puzzle' && state.joined < sites.length;
  }

  function turn(amount) {
    if (!canTurn()) return;
    state.target += amount;
    state.seat = 0;
    describePosition();
  }

  byId('left').addEventListener('click', () => turn(-step));
  byId('right').addEventListener('click', () => turn(step));

  window.addEventListener('keydown', (event) => {
    if (!canTurn() || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    if (event.repeat || heldKeys.has(event.key)) return;
    const direction = event.key === 'ArrowLeft' ? -1 : 1;
    heldKeys.set(event.key, { direction, delay: .46 });
    turn(step * direction);
  });

  window.addEventListener('keyup', (event) => heldKeys.delete(event.key));
  window.addEventListener('blur', () => {
    heldKeys.clear();
    releasePointer();
  });

  function pointerOnDial(event) {
    const rect = dial.getBoundingClientRect();
    const x = event.clientX - (rect.left + rect.width / 2);
    const y = event.clientY - (rect.top + rect.height * (256 / 528));
    return { angle: Math.atan2(y, x), radius: Math.hypot(x, y) / rect.width };
  }

  dial.addEventListener('pointerdown', (event) => {
    if (!canTurn() || pointer || !event.isPrimary || event.button !== 0) return;
    const { angle, radius } = pointerOnDial(event);
    if (radius < .08 || radius > .438) return;
    pointer = { id: event.pointerId, angle };
    dial.setPointerCapture(event.pointerId);
    dial.classList.add('dragging');
  });

  dial.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointer?.id) return;
    const { angle, radius } = pointerOnDial(event);
    if (radius < .075) {
      pointer.angle = null;
      return;
    }
    if (pointer.angle !== null) turn(deltaAngle(pointer.angle, angle));
    pointer.angle = angle;
  });

  function releasePointer(event) {
    if (!pointer || (event && pointer.id !== event.pointerId)) return;
    const id = pointer.id;
    pointer = null;
    dial.classList.remove('dragging');
    if (dial.hasPointerCapture(id)) dial.releasePointerCapture(id);
  }

  dial.addEventListener('pointerup', releasePointer);
  dial.addEventListener('pointercancel', releasePointer);
  dial.addEventListener('lostpointercapture', releasePointer);
  document.addEventListener('visibilitychange', () => {
    heldKeys.clear();
    releasePointer();
    if (document.hidden) audio.setLevel(0);
  });

  function steer(dt) {
    if (!canTurn()) return;
    if (pointer || heldKeys.size) motionTime += dt;
    for (const held of heldKeys.values()) {
      held.delay -= dt;
      if (held.delay <= 0) turn(held.direction * 24 * degrees * dt);
    }

    const site = sites[state.joined];
    const nearSite = Math.abs(deltaAngle(state.angle, site)) <= closeEnough;
    const nearInput = Math.abs(deltaAngle(state.target, site)) <= closeEnough;
    if (pointer || heldKeys.size || !nearSite || !nearInput) {
      state.seat = 0;
      return;
    }
    state.target += deltaAngle(state.target, site);
    state.seat = Math.min(1, state.seat + dt / .95);
    if (state.seat < 1) return;
    state.joined++;
    state.seat = 0;
    if (state.joined < sites.length) showPuzzleStage();
    else changePhase('breathe');
  }

  function followBreath(dt) {
    breathTime += dt;
    if (breathTime >= 20) {
      changePhase('done');
      return;
    }
    const position = breathTime % 10;
    const inhale = position < 4;
    const breath = inhale ? ease(position / 4) : 1 - ease((position - 4) / 6);
    state.breath = reducedMotion.matches ? .38 : breath;
    setCopy('breath-state', inhale ? 'Breathe in' : 'Breathe out');
  }

  function frame(now) {
    const dt = lastFrame && !document.hidden ? Math.min(.05, (now - lastFrame) / 1000) : 0;
    lastFrame = now;
    if (state.phase === 'welcome' && !reducedMotion.matches) {
      welcomeTime += dt;
      state.target = firstAngle + Math.sin(welcomeTime * .16) * 5 * degrees;
    }
    if (state.phase === 'puzzle') steer(dt);
    if (state.phase === 'breathe') followBreath(dt);

    const offset = state.target - state.angle;
    const turnLimit = 31 * degrees * dt;
    state.angle += reducedMotion.matches ? offset : Math.max(-turnLimit, Math.min(turnLimit, offset * 5 * dt));

    const nightTarget = state.phase === 'breathe' || state.phase === 'done' ? .94
      : ambientLight[state.joined] + Math.min(.09, motionTime * .0018);
    const closeTarget = state.phase === 'breathe' || state.phase === 'done' ? 1 : 0;
    if (state.phase === 'done') state.breath = approach(state.breath, .19, dt, 1.1);
    state.night = approach(state.night, nightTarget, dt, .65);
    state.close = approach(state.close, closeTarget, dt, .82);
    if (Math.abs(closeTarget - state.close) < .001) state.close = closeTarget;
    document.documentElement.style.setProperty('--night', state.night.toFixed(4));

    let level = 0;
    if (soundOn && soundReady && !document.hidden) {
      if (state.phase === 'puzzle') level = .10 * Math.pow(1 - state.night, 1.65);
      if (state.phase === 'breathe') level = .10 * Math.pow(1 - state.night, 1.65) * Math.max(0, 1 - breathTime / 11);
    }
    audio.setLevel(level);
    paint(state);
    requestAnimationFrame(frame);
  }

  updateProgress();
  requestAnimationFrame(frame);
})();

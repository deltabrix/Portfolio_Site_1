/* Maria’s Adventure — touch, flight and the journey clock. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('world');
  const ctx = canvas.getContext('2d', {alpha: false});
  const root = $('adventure');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pointers = new Set(), keys = new Set();
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const smooth = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
  const startAltitude = -710;
  const entranceDuration = 1;
  const forwardPace = 1.4;
  const riseSpeed = 340.6;
  const sinkSpeed = 73.2;
  const airDiveSpeed = 245;
  const chewDuration = .52;
  const state = {
    mode: 'opening', altitude: startAltitude, camera: startAltitude, minAltitude: -1450, maxAltitude: 720,
    velocity: 0, travelSpeed: 0, travel: 0, shoreTravel: 0, time: 0,
    air: false, wings: 0, mount: 0, bite: 0, held: false, sound: true,
    width: 0, height: 0, scale: 1, clothPhase: 0, hairPhase: 0, elapsed: 0,
    splashAge: Infinity, splashOffset: 0, splashTravel: 0, splashStrength: 1,
  };
  const music = $('bgm');
  const pauseButton = $('pause');
  const pauseOverlay = $('pause-overlay');
  const resumeButton = $('resume');
  const letter = $('birthday-letter');
  const ending = $('ending');
  const envelope = $('birthday-envelope');
  let effects;
  let effectsOutput;
  let splashNoise;
  let foreground = !document.hidden;
  let openingAudioInterrupted = false;
  let playRequest = 0;
  let lastTime = null;
  let lastViewport;
  let lastPhonePortrait;
  const touchDisplay = matchMedia('(pointer: coarse)');
  function resize() {
    const {width, height} = root.getBoundingClientRect();
    const mobileLandscape = touchDisplay.matches && width > height && height <= 520;
    const dpr = Math.min(devicePixelRatio || 1, mobileLandscape ? 1.4 : 1.75);
    if (!width || !height || (lastViewport?.width === width && lastViewport.height === height && lastViewport.dpr === dpr)) return false;
    lastViewport = {width, height, dpr};
    state.scale = Math.max(.48, height / 760);
    state.width = width / state.scale;
    state.height = height / state.scale;
    // Keep the camera height-based, but size the cast against the portrait
    // viewport in CSS pixels. A mobile browser's bars can change height on turn.
    let portraitWidth = Math.min(width, height);
    let portraitHeight = Math.max(width, height);
    if (touchDisplay.matches) {
      const displayLength = Math.max(screen.width, screen.height);
      if (width <= height) {
        lastPhonePortrait = {width, height, displayLength};
      } else if (lastPhonePortrait?.displayLength === displayLength) {
        portraitWidth = lastPhonePortrait.width;
        portraitHeight = lastPhonePortrait.height;
      }
    }
    const portraitScale = Math.max(.48, portraitHeight / 760);
    state.actorViewportWidth = portraitWidth / portraitScale;
    state.actorScale = portraitScale / state.scale;
    state.rasterScale = state.scale * dpr;
    const rasterWidth = Math.round(width * dpr), rasterHeight = Math.round(height * dpr);
    if (canvas.width !== rasterWidth || canvas.height !== rasterHeight) {
      canvas.width = rasterWidth;
      canvas.height = rasterHeight;
    }
    // Use the actual integer backing dimensions to recover a uniform scale
    // on screen even when the browser lays out a fractional CSS viewport.
    ctx.setTransform(rasterWidth / state.width, 0, 0, rasterHeight / state.height, 0, 0);
    JourneyOcean.resize(state);
    return true;
  }

  function surfaceY() {
    return state.height * .5 + state.camera;
  }
  function clearInput() {
    pointers.clear(); keys.clear();
    state.held = false;
  }

  function update(dt) {
    state.time += dt;
    // Advance a single playhead across the waterline so wet fabric gradually
    // picks up the breeze. A frame change never changes the character anchor.
    const wind = state.wings;
    const cadence = .73 + .22 * wind + .06 * Math.min(1, Math.abs(state.velocity) / 131);
    state.clothPhase = (state.clothPhase + dt * cadence) % 1;
    // Loose hair follows a separate clock, with more drag underwater.
    state.hairPhase = (state.hairPhase + dt * (.76 + .38 * wind)) % 1;
    const baseSpeed = clamp(state.width * .45, 255, 635) * (reducedMotion ? .62 : 1);
    // Build up the extra forward speed just above the waterline.
    const takeoff = clamp((state.altitude - 24) / 72, 0, 1);
    const flightPace = takeoff * takeoff * (3 - 2 * takeoff);
    const speed = baseSpeed * forwardPace * (1 + .30 * flightPace);
    state.travelSpeed = speed;
    const first = state.elapsed === 0;
    state.travel += dt * speed;
    if (surfaceY() > -18) state.shoreTravel += dt * speed;
    state.elapsed += dt;
    const diving = state.air && !state.held;
    const descent = diving ? airDiveSpeed : sinkSpeed;
    let targetSpeed = state.held ? riseSpeed : -descent;
    targetSpeed = clamp(targetSpeed, (state.minAltitude - state.altitude) * 2, (state.maxAltitude - state.altitude) * 2);
    let response = diving ? 6.5 : 4;
    // The water bleeds off the entry speed over the first part of the dive.
    // A press can still reverse immediately through the usual rise control.
    if (!state.held && targetSpeed === -sinkSpeed && state.velocity < targetSpeed) response = 1.8;
    state.velocity = smooth(state.velocity, targetSpeed, response, dt);
    state.altitude = clamp(state.altitude + state.velocity * dt, state.minAltitude, state.maxAltitude);
    const wasAir = state.air;
    const localHeight = state.altitude + JourneyEnvironment.wave(state.width * (state.width < state.height ? .36 : .34), state);
    if (localHeight > 8) state.air = true;
    if (localHeight < -8) state.air = false;
    if (wasAir !== state.air) {
      state.splashAge = 0;
      state.splashTravel = state.travel;
      const shorePose = JourneyArt.pose(state, surfaceY());
      const contact = state.air ? shorePose.turtleX - .10 * shorePose.turtleWidth : -22;
      state.splashOffset = contact * shorePose.size;
      state.splashStrength = clamp(Math.abs(state.velocity) / (state.air ? riseSpeed : sinkSpeed), .65, 1);
      playCrossingSound(state.air, state.splashStrength);
    }
    // One reversible timeline lets a quick dip interrupt the hop without a snap.
    state.mount = clamp(state.mount + dt * (state.air ? 1 / .98 : -1 / .78), 0, 1);
    state.wings = smooth(state.wings, state.air ? 1 : 0, 4.7, dt);
    state.bite = state.air ? 0 : Math.max(0, state.bite - dt / chewDuration);
    state.splashAge += dt;
    state.camera = smooth(state.camera, state.altitude, 2.45, dt);
    const surface = surfaceY();
    JourneyTreats.update(dt, state, JourneyArt.pose(state, surface), surface, speed, first, playPickupSound);
  }

  function render() {
    const surface = surfaceY();
    const pose = JourneyArt.pose(state, surface);
    let arrival = pose;
    if (!reducedMotion && state.elapsed < entranceDuration) {
      // Clear the left edge with the entire pair, including the turtle's head.
      // Only the pair and its wake slide in. Collectibles stay in world space.
      const startX = -180 * pose.size - 4;
      const remaining = 1 - state.elapsed / entranceDuration;
      arrival = {...pose, x: pose.x + (startX - pose.x) * remaining ** 3};
    }
    JourneyEnvironment.background(ctx, state, surface);
    JourneyEnvironment.foreground(ctx, state, surface);
    JourneyParticles.draw(ctx, state, surface, reducedMotion);
    JourneyArt.wake(ctx, state, arrival, surface);
    JourneyTreats.draw(ctx, state, pose, surface);
    JourneyArt.characters(ctx, state, arrival, reducedMotion, surface);
    JourneyWildlife.foreground(ctx, state, surface);
    JourneyEnvironment.surfaceFinish(ctx, state, surface);
    JourneyArt.splash(ctx, state, pose, surface);
  }
  function frame(ms) {
    if (state.mode === 'ending') return;
    const dt = lastTime === null ? 0 : clamp((ms - lastTime) / 1000, 0, .25);
    lastTime = ms;
    if (state.mode === 'playing' && !document.hidden && !letter.open) {
      // A slow paint at the waterline still covers the full elapsed distance.
      // Short physics steps keep the turtle and pickups in contact on that frame.
      const steps = Math.ceil(dt * forwardPace / .05);
      for (let i = 0; i < steps; i++) update(dt / steps);
      render();
    }
    requestAnimationFrame(frame);
  }

  function syncInput() {
    state.held = pointers.size > 0 || keys.size > 0;
  }

  function setForeground(active) {
    foreground = active && !document.hidden;
    if (state.mode === 'opening') {
      if (!foreground && !music.paused) {
        openingAudioInterrupted = true;
        music.pause();
      }
      return;
    }
    if (state.mode === 'ending') {
      syncAudio();
      return;
    }
    const next = pauseOverlay.hidden ? (foreground ? 'playing' : 'suspended') : 'paused';
    if (state.mode === next) return;
    state.mode = next;
    lastTime = null;
    clearInput();
    syncAudio();
  }

  function setPaused(paused) {
    if (state.mode === 'opening' || state.mode === 'ending' || letter.open) return;
    pauseOverlay.hidden = !paused;
    const label = paused ? 'Resume game' : 'Pause game';
    pauseButton.setAttribute('aria-label', label);
    pauseButton.setAttribute('aria-expanded', String(paused));
    pauseButton.title = label;
    canvas.inert = paused;
    envelope.inert = paused;
    setForeground(foreground);
    (paused ? resumeButton : canvas).focus({preventScroll: true});
  }

  root.addEventListener('pointerdown', e => {
    if (state.mode !== 'playing' && state.mode !== 'suspended') return;
    if (e.target.closest('button') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (document.hidden || letter.open) return;
    setForeground(true);
    e.preventDefault();
    canvas.focus({preventScroll: true});
    pointers.add(e.pointerId);
    syncInput();
    syncAudio();
    try { root.setPointerCapture(e.pointerId); } catch {}
  });

  function release(e) {
    const wasHeld = pointers.delete(e.pointerId);
    syncInput();
    // Touch browsers can grant media activation at the end of the first tap.
    if (wasHeld && e.type === 'pointerup') syncAudio();
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  root.addEventListener('lostpointercapture', release);

  document.addEventListener('keydown', e => {
    if (state.mode !== 'playing' && state.mode !== 'suspended') return;
    if (e.code !== 'Space' && e.code !== 'ArrowUp') return;
    if (document.hidden || letter.open || (e.code === 'Space' && e.target.closest('button'))) return;
    e.preventDefault();
    if (e.repeat) return;
    setForeground(true);
    keys.add(e.code);
    syncInput();
    syncAudio();
  });
  document.addEventListener('keyup', e => {
    if (keys.delete(e.code)) syncInput();
  });

  window.addEventListener('blur', () => setForeground(false));
  window.addEventListener('focus', () => setForeground(true));
  window.addEventListener('pagehide', () => setForeground(false));
  window.addEventListener('pageshow', () => setForeground(true));
  document.addEventListener('visibilitychange', () => setForeground(!document.hidden));
  root.addEventListener('contextmenu', e => e.preventDefault());
  function syncViewport() {
    if (resize() && state.mode !== 'opening' && state.mode !== 'ending') render();
  }
  window.addEventListener('resize', syncViewport);
  window.visualViewport?.addEventListener('resize', syncViewport);
  if (typeof ResizeObserver === 'function') new ResizeObserver(syncViewport).observe(root);

  function syncSoundButton() {
    const button = $('sound');
    const label = state.sound ? 'Mute sound' : 'Unmute sound';
    button.classList.toggle('sound-on', state.sound);
    button.setAttribute('aria-pressed', String(state.sound));
    button.setAttribute('aria-label', label);
    button.title = label;
  }

  function syncAudio() {
    const active = state.mode === 'playing' || state.mode === 'ending';
    if (!state.sound || !active || !foreground || document.hidden) {
      playRequest++;
      music.pause();
      if (effects && effects.state !== 'closed') effects.suspend().catch(() => {});
      return;
    }

    if (music.paused) {
      const request = ++playRequest;
      music.play().catch(error => {
        if (request !== playRequest || error.name === 'AbortError' || error.name === 'NotAllowedError') return;
        state.sound = false;
        syncSoundButton();
        syncAudio();
        console.warn('Background music could not play.', error);
      });
    }
    resumeEffects();
  }
  function resumeEffects() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!effects && AudioCtx) {
      try {
        effects = new AudioCtx();
        effectsOutput = effects.createGain();
        effectsOutput.gain.value = 1.3;
        effectsOutput.connect(effects.destination);
      } catch { return; }
    }
    if (effects?.state === 'suspended') effects.resume().catch(() => {});
  }
  function playCrossingSound(up, strength) {
    if (!state.sound || effects?.state !== 'running') return;
    const ac = effects;
    // A short spray on the way out, a lower, heavier wash on the way in.
    if (!splashNoise) {
      splashNoise = ac.createBuffer(1, Math.ceil(ac.sampleRate * .5), ac.sampleRate);
      const samples = splashNoise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const noise = ac.createBufferSource();
    const water = ac.createBiquadFilter();
    const volume = ac.createGain();
    const now = ac.currentTime, end = now + (up ? .36 : .48);
    noise.buffer = splashNoise;
    water.type = 'lowpass';
    water.frequency.setValueAtTime(up ? 4200 : 2700, now);
    water.frequency.exponentialRampToValueAtTime(up ? 620 : 230, end);
    volume.gain.setValueAtTime(.0001, now);
    volume.gain.exponentialRampToValueAtTime((up ? .18 : .23) * strength, now + .018);
    volume.gain.exponentialRampToValueAtTime(.0001, end);
    noise.connect(water).connect(volume).connect(effectsOutput);
    noise.onended = () => { noise.disconnect(); water.disconnect(); volume.disconnect(); };
    noise.start(now);
    noise.stop(end);
    [0,.18,.38].forEach((delay,i)=>{
      const o=ac.createOscillator(),g=ac.createGain(),at=ac.currentTime+delay;
      o.frequency.value=(up?[523.25,659.25,783.99]:[659.25,523.25,392])[i];
      g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.056,at+.02);g.gain.exponentialRampToValueAtTime(.001,at+1.3);
      o.connect(g);g.connect(effectsOutput);o.start(at);o.stop(at+1.4);
    });
  }

  function playPickupSound(kind) {
    if (!state.sound || effects?.state !== 'running' || state.mode !== 'playing') return;
    const cake = kind === 'cake';
    const now = effects.currentTime;
    // Two short bell notes for cake, one rising bubble for kelp.
    const notes = cake ? [[660, 665, 0, .12], [880, 888, .06, .16]] :
      [[390, 710, 0, .11]];
    for (const [from, to, delay, duration] of notes) {
      const start = now + delay;
      const tone = effects.createOscillator();
      const envelope = effects.createGain();
      tone.type = cake ? 'triangle' : 'sine';
      tone.frequency.setValueAtTime(from, start);
      tone.frequency.exponentialRampToValueAtTime(to, start + duration * .75);
      envelope.gain.setValueAtTime(.0001, start);
      envelope.gain.exponentialRampToValueAtTime(cake ? .12 : .16, start + .008);
      envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
      tone.connect(envelope);
      envelope.connect(effectsOutput);
      tone.onended = () => { tone.disconnect(); envelope.disconnect(); };
      tone.start(start);
      tone.stop(start + duration);
    }
  }
  $('sound').addEventListener('click', () => {
    state.sound = !state.sound;
    syncSoundButton();
    syncAudio();
  });

  pauseButton.addEventListener('click', () => setPaused(pauseOverlay.hidden));
  resumeButton.addEventListener('click', () => setPaused(false));

  envelope.addEventListener('click', () => {
    if (envelope.hidden || letter.open || state.mode === 'paused') return;
    clearInput();
    letter.showModal();
    envelope.classList.add('is-read');
    syncAudio();
    BirthdayConfetti.start($('birthday-confetti'));
  });
  function showEnding() {
    if (!letter.open) return;
    state.mode = 'ending';
    clearInput();
    BirthdayConfetti.stop();

    let glyphIndex = 0;
    for (const line of ending.querySelectorAll('.ending-line')) {
      const words = line.textContent.split(' ');
      line.replaceChildren();
      words.forEach((word, index) => {
        if (index) line.append(' ');
        const group = document.createElement('span');
        group.className = 'ending-word';
        for (const glyph of word) {
          const span = document.createElement('span');
          span.className = 'ending-glyph';
          span.style.setProperty('--letter-index', glyphIndex++);
          span.textContent = glyph;
          group.append(span);
        }
        line.append(group);
      });
    }
    root.classList.add('ending');
    ending.hidden = false;
    letter.close();
    $('ending-message').focus({preventScroll: true});
    syncAudio();
  }

  letter.addEventListener('click', showEnding);
  letter.addEventListener('cancel', event => {
    event.preventDefault();
    showEnding();
  });
  $('ending-restart').addEventListener('click', () => window.location.reload());

  resize();
  JourneyTreats.reset();
  // Start fetching and decoding the paintings during the beach opening. On a
  // slow connection the first underwater layer takes priority; other layers
  // paint as soon as they arrive without delaying the player's first touch.
  const spritesReady = JourneyArt.ready.catch(error => console.error(error));
  const firstReef = JourneyOcean.ready;
  beachStart.then(async ({playback}) => {
    if (foreground) resumeEffects();
    // On slow connections keep the painting visible until the music starts.
    // If the track is unreachable, allow a silent start and a manual retry.
    let timer;
    const timeout = new Promise(resolve => { timer = setTimeout(() => resolve(false), 6000); });
    const musicReady = Promise.race([playback, timeout]).then(playing => {
      clearTimeout(timer);
      if (!playing && !openingAudioInterrupted) {
        music.pause();
        state.sound = false;
        syncSoundButton();
      }
    });
    let artworkTimer;
    const artworkLimit = new Promise(resolve => { artworkTimer = setTimeout(resolve, 3000); });
    await Promise.all([musicReady, spritesReady, Promise.race([firstReef, artworkLimit])]);
    clearTimeout(artworkTimer);
    state.mode = foreground && !document.hidden ? 'playing' : 'suspended';
    lastTime = null;
    render();
    root.classList.remove('opening');
    if (state.mode === 'playing') canvas.focus({preventScroll: true});
    syncAudio();
    requestAnimationFrame(frame);
  });
})();

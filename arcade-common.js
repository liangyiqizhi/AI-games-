(function () {
  let paused = document.hidden;
  let muted = false;
  let audioContext = null;
  let restoreFocus = null;
  const activeKeys = new Map();
  const pauseListeners = new Set();

  function emitKey(key, pressed) {
    if (paused && pressed) return;
    document.dispatchEvent(new KeyboardEvent(pressed ? 'keydown' : 'keyup', {
      key,
      bubbles: true,
      cancelable: true
    }));
  }

  function setPaused(next, reason) {
    if (paused === next) return;
    if (next) restoreFocus = document.activeElement;
    paused = next;
    pauseOverlay.hidden = !paused;
    pauseButton.textContent = paused ? '继续' : '暂停';
    pauseButton.setAttribute('aria-label', paused ? '继续游戏' : '暂停游戏');
    pauseOverlay.setAttribute('aria-hidden', String(!paused));
    if (paused) {
      for (const key of activeKeys.keys()) emitKey(key, false);
      activeKeys.clear();
      if (!document.hidden) resumeButton.focus();
    } else if (restoreFocus && restoreFocus.isConnected) {
      restoreFocus.focus();
      restoreFocus = null;
    }
    pauseListeners.forEach(listener => listener(paused, reason));
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) setPaused(true, 'visibility');
    else if (paused) resumeButton.focus();
  });

  const controls = document.createElement('div');
  controls.className = 'arcade-global-controls';
  controls.setAttribute('aria-label', '游戏控制');

  const pauseButton = document.createElement('button');
  pauseButton.className = 'arcade-control-button';
  pauseButton.type = 'button';
  pauseButton.textContent = paused ? '继续' : '暂停';
  pauseButton.setAttribute('aria-label', paused ? '继续游戏' : '暂停游戏');
  pauseButton.addEventListener('click', () => setPaused(!paused, 'user'));

  const soundButton = document.createElement('button');
  soundButton.className = 'arcade-control-button';
  soundButton.type = 'button';
  soundButton.textContent = '🔊';
  soundButton.setAttribute('aria-label', '关闭音效');
  soundButton.addEventListener('click', () => {
    muted = !muted;
    soundButton.textContent = muted ? '🔇' : '🔊';
    soundButton.setAttribute('aria-label', muted ? '开启音效' : '关闭音效');
  });
  const existingSoundButton = document.getElementById('soundButton');
  if (existingSoundButton) {
    existingSoundButton.classList.add('arcade-control-button');
    existingSoundButton.setAttribute('aria-label', '关闭音效');
    existingSoundButton.addEventListener('click', () => {
      muted = !muted;
      existingSoundButton.textContent = muted ? '🔇' : '🔊';
      existingSoundButton.setAttribute('aria-label', muted ? '开启音效' : '关闭音效');
    });
    controls.append(pauseButton, existingSoundButton);
  } else {
    controls.append(pauseButton, soundButton);
  }

  const pauseOverlay = document.createElement('div');
  pauseOverlay.className = 'arcade-pause-overlay';
  pauseOverlay.hidden = !paused;
  pauseOverlay.setAttribute('aria-hidden', String(!paused));
  pauseOverlay.innerHTML = '<section class="arcade-pause-panel" role="dialog" aria-modal="true" aria-labelledby="arcadePauseTitle"><h2 id="arcadePauseTitle">游戏已暂停</h2><p>游戏进度与计时已冻结。</p><button class="arcade-resume-button" type="button">继续游戏</button></section>';
  const resumeButton = pauseOverlay.querySelector('button');
  resumeButton.addEventListener('click', () => setPaused(false, 'user'));
  window.addEventListener('keydown', event => {
    if (paused && event.key === 'Tab') {
      event.preventDefault();
      resumeButton.focus();
      return;
    }
    if (event.key === 'Escape') setPaused(!paused, 'user');
  });

  const header = document.querySelector('.topbar, .mini-header, .arcade-header');
  if (header) header.appendChild(controls);
  document.body.appendChild(pauseOverlay);

  function holdKey(key, pointerId) {
    if (paused) return;
    const pointers = activeKeys.get(key) || new Set();
    if (pointers.size === 0) emitKey(key, true);
    pointers.add(pointerId);
    activeKeys.set(key, pointers);
  }

  function releaseKey(key, pointerId) {
    const pointers = activeKeys.get(key);
    if (!pointers) return;
    pointers.delete(pointerId);
    if (pointers.size === 0) {
      activeKeys.delete(key);
      emitKey(key, false);
    }
  }

  function createTouchControls(container, mode, actions) {
    if (!container) return;
    container.classList.add('arcade-touch-controls', `touch-mode-${mode}`);
    const keyButton = (key, label, className) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `touch-key ${className || ''}`;
      button.textContent = label;
      button.setAttribute('aria-label', label);
      button.addEventListener('pointerdown', event => {
        event.preventDefault();
        if (button.setPointerCapture) button.setPointerCapture(event.pointerId);
        holdKey(key, event.pointerId);
      });
      const release = event => releaseKey(key, event.pointerId);
      button.addEventListener('pointerup', release);
      button.addEventListener('pointercancel', release);
      button.addEventListener('lostpointercapture', release);
      return button;
    };

    if (mode === 'dpad') {
      const pad = document.createElement('div');
      pad.className = 'touch-dpad';
      pad.append(
        keyButton('ArrowUp', '↑', 'dpad-up'),
        keyButton('ArrowLeft', '←', 'dpad-left'),
        keyButton('ArrowDown', '↓', 'dpad-down'),
        keyButton('ArrowRight', '→', 'dpad-right')
      );
      container.appendChild(pad);
    } else {
      const joystick = document.createElement('div');
      joystick.className = 'touch-joystick';
      joystick.setAttribute('role', 'group');
      joystick.setAttribute('aria-label', '左右移动摇杆');
      const thumb = document.createElement('span');
      thumb.className = 'joystick-thumb';
      joystick.appendChild(thumb);
      let direction = null;
      let pointerId = null;
      const end = event => {
        if (pointerId !== event.pointerId) return;
        if (direction) releaseKey(direction, pointerId);
        direction = null;
        pointerId = null;
        thumb.style.transform = '';
      };
      joystick.addEventListener('pointerdown', event => {
        event.preventDefault();
        pointerId = event.pointerId;
        if (joystick.setPointerCapture) joystick.setPointerCapture(pointerId);
        updateJoystick(event);
      });
      joystick.addEventListener('pointermove', event => {
        if (pointerId === event.pointerId) updateJoystick(event);
      });
      joystick.addEventListener('pointerup', end);
      joystick.addEventListener('pointercancel', end);
      joystick.addEventListener('lostpointercapture', end);
      function updateJoystick(event) {
        const rect = joystick.getBoundingClientRect();
        const dx = Math.max(-35, Math.min(35, event.clientX - rect.left - rect.width / 2));
        const dy = Math.max(-35, Math.min(35, event.clientY - rect.top - rect.height / 2));
        thumb.style.transform = `translate(${dx}px, ${dy}px)`;
        const next = Math.abs(dx) < 10 ? null : dx < 0 ? 'ArrowLeft' : 'ArrowRight';
        if (direction !== next) {
          if (direction) releaseKey(direction, pointerId);
          direction = next;
          if (direction) holdKey(direction, pointerId);
        }
      }
      container.appendChild(joystick);
    }

    if (actions && actions.length) {
      const actionGroup = document.createElement('div');
      actionGroup.className = 'touch-actions';
      actions.forEach(action => actionGroup.appendChild(keyButton(action.key, action.label, action.className)));
      container.appendChild(actionGroup);
    }
  }

  function playTone(frequency, duration, type) {
    if (muted) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!audioContext) audioContext = new AudioContext();
    if (audioContext.state === 'suspended') {
      audioContext.resume().catch(error => console.error('游戏音频启动失败：', error));
    }
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type || 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.055, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  }

  function startLoop(update, draw) {
    let lastTime = 0;
    function frame(timestamp) {
      const dt = lastTime ? Math.min(.05, (timestamp - lastTime) / 1000) : 0;
      lastTime = timestamp;
      if (!paused && !document.hidden) update(dt);
      draw();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  window.ArcadeCommon = Object.freeze({
    Input: Object.freeze({
      createTouchControls,
      pressKey: (key, token) => holdKey(key, token),
      releaseKey: (key, token) => releaseKey(key, token)
    }),
    Loop: Object.freeze({ start: startLoop }),
    Fx: Object.freeze({ playTone, isMuted: () => muted }),
    Store: Object.freeze({
      get: key => localStorage.getItem(key),
      set: (key, value) => localStorage.setItem(key, value),
      remove: key => localStorage.removeItem(key)
    }),
    Draw: Object.freeze({
      clamp: (value, min, max) => Math.max(min, Math.min(max, value))
    }),
    Pause: Object.freeze({
      isPaused: () => paused,
      onChange(listener) {
        pauseListeners.add(listener);
        return () => pauseListeners.delete(listener);
      }
    })
  });
})();

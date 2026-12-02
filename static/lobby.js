/* Shared waiting-room behavior. Game rules and membership stay on the server. */
(() => {
  const room = document.querySelector('.game-lobby');
  if (!room || room.dataset.active === '0' || !room.dataset.statusUrl) return;
  const conquestRoom=room.hasAttribute?.('data-conquest-lobby');
  if(conquestRoom)import('./conquest/audio/scene-sound.js').then(({bindLobbySound})=>bindLobbySound(room)).catch(()=>{});
  const settings = room.querySelector('[data-lobby-settings]');
  const hint = settings?.querySelector('[data-lobby-autosave]');
  const colorForm = room.querySelector('[data-conquest-color]');
  const colorHint = colorForm?.querySelector('[data-color-hint]');
  const colorInputs = [...(colorForm?.querySelectorAll('[data-own-color]') || [])];
  let colorPending = 0;
  const syncOwnColor = state => {
    if (!colorForm) return;
    const mine = state.members.find(member => String(member.id) === colorForm.dataset.colorMember);
    if (!mine) return;
    for (const input of colorInputs) {
      const occupied = state.members.find(member => member.color === input.dataset.color &&
        String(member.id) !== String(mine.id) && !String(member.id).startsWith('bot-'));
      input.checked = input.dataset.color === mine.color;
      input.disabled = Boolean(occupied);
      const caption = input.dataset.colorName + (occupied ? ` · belegt von ${occupied.name}` : '');
      input.setAttribute('aria-label', caption);
      input.closest('label').title = caption;
    }
  };
  let pending = Promise.resolve();
  let saving = 0;
  let dirty = false;
  let failed = false;
  let submitting = false;
  let starting = false;
  let failureMessage = '';
  let timer;

  const readStatus = async () => {
    const response = await fetch(room.dataset.statusUrl, {cache: 'no-store', headers: {Accept: 'application/json'}});
    if (!response.ok) {
      const error = new Error('status');
      error.status = response.status;
      throw error;
    }
    return response.json();
  };
  const adoptSettings = (state, updateColor = true) => {
    if (updateColor) syncOwnColor(state);
    if (state.revision != null) room.dataset.revision = String(state.revision);
    if (state.rounds != null) room.dataset.rounds = String(state.rounds);
    if (state.player_limit != null) room.querySelector('[data-lobby-occupancy]').textContent = `${state.members.length}/${state.player_limit} Plätze belegt`;
    for (const member of state.members || []) {
      if (!member.color) continue;
      const seat = room.querySelector(`[data-lobby-member="${member.id}"] .game-lobby-seat`);
      if (seat) {
        seat.style.setProperty('--lobby-seat-color', member.color);
        seat.style.setProperty('--lobby-seat-ink', member.color === '#ffe05a' ? '#24190b' : '#fff8e1');
        const label = seat.hasAttribute?.('data-lobby-colored-name') ? member.name : member.army_name;
        seat.querySelector('[data-lobby-seat-label]').textContent = `${member.seat} · ${label}`;
      }
    }
    if (state.name != null) {
      room.dataset.lobbyName = state.name;
      room.querySelector('[data-lobby-title]').textContent = state.name;
      document.title = `${state.name} · ${room.querySelector('.game-name').textContent}`;
    }
  };
  const save = (form = settings, notice = hint) => {
    if (form === settings) { clearTimeout(timer); dirty = false; }
    const ownColor = form === colorForm;
    const body = new FormData(form);
    if (ownColor) colorPending++;
    saving += 1;
    if (notice) notice.textContent = 'Speichert …';
    pending = pending.then(async () => {
      try {
        const response = await fetch(form.dataset.settingsUrl, {method: 'POST', body, headers: {Accept: 'application/json'}});
        if (!response.ok) {
          const details = typeof response.json === 'function' ? await response.json().catch(() => ({})) : {};
          throw new Error(details.error || 'Speichern fehlgeschlagen. Bitte erneut versuchen.');
        }
        adoptSettings(await readStatus(), colorPending === (ownColor ? 1 : 0));
        failed = false;
      } catch (error) {
        failed = true;
        failureMessage = error.message;
        if (ownColor) try { adoptSettings(await readStatus(), colorPending === 1); } catch (_) {}
      } finally {
        saving -= 1;
        if (ownColor) colorPending--;
        if (notice) notice.textContent = failed ? failureMessage : 'Gespeichert.';
      }
    });
    return pending;
  };
  settings?.addEventListener('input', event => {
    dirty = true;
    if (hint) hint.textContent = 'Wird übernommen …';
    if (event.target.matches('input[name="name"], input[type="number"]')) {
      clearTimeout(timer);
      timer = setTimeout(save, 500);
    }
  });
  settings?.addEventListener('change', () => save());
  colorForm?.addEventListener('change', () => save(colorForm, colorHint));
  colorForm?.addEventListener('submit', event => { event.preventDefault(); return save(colorForm, colorHint); });
  settings?.addEventListener('submit', async event => {
    if (submitting) return;
    event.preventDefault();
    if (starting) return;
    starting = true;
    const submitter = event.submitter;
    // Include the last edit even if blur/change has not fired, then drain all saves.
    await save();
    if (failed) { starting = false; return; }
    submitting = true;
    if (submitter?.hasAttribute?.('data-lobby-seat-action')) {
      // Save colors/options first. Reload keeps the same room and does not play
      // the tavern entrance again for every added computer.
      try {
        const body = new FormData(settings);
        if (submitter.name) body.set(submitter.name, submitter.value);
        const response = await fetch(submitter.formAction, {method: 'POST', body, headers: {Accept: 'application/json'}});
        if (!response.ok) {
          const details = await response.json().catch(() => ({}));
          throw new Error(details.error || 'Der Botplatz konnte nicht geändert werden. Bitte erneut versuchen.');
        }
        window.location.reload();
      } catch (error) {
        submitting = starting = false;
        if (hint) hint.textContent = error.message;
        setTimeout(poll, 1000);
      }
      return;
    }
    settings.requestSubmit(submitter);
  });

  const poll = async () => {
    if (submitting) return;
    try {
      const state = await readStatus();
      if(conquestRoom)document.dispatchEvent(new CustomEvent('conquest:lobby-state',{detail:{status:state.status}}));
      // An own save must never reload the form and discard the next edit.
      if (!saving && !dirty && !failed) {
        const changed = state.status !== room.dataset.lobbyState ||
          String(state.members.length) !== room.dataset.memberCount ||
          (room.dataset.memberSignature != null && state.members.map(member => member.id).join(',') !== room.dataset.memberSignature) ||
          (state.host_user_id != null && String(state.host_user_id) !== room.dataset.lobbyHost) ||
          (state.revision != null && String(state.revision) !== room.dataset.revision) ||
          (state.rounds != null && String(state.rounds) !== room.dataset.rounds) ||
          (state.name != null && state.name !== room.dataset.lobbyName);
        if (changed) {
          if (state.status === 'closed' && room.dataset.overviewUrl) window.location.assign(room.dataset.overviewUrl);
          else window.location.reload();
          return;
        }
      }
    } catch (error) {
      if ([401, 403, 404, 410].includes(error.status)) {
        if (room.dataset.overviewUrl) window.location.assign(room.dataset.overviewUrl);
        else window.location.reload();
        return;
      }
      // Keep the room and unsaved inputs during a temporary interruption.
    }
    setTimeout(poll, 1000);
  };
  setTimeout(poll, 1000);
})();

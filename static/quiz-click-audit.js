/* Optional click geometry only: no pointer tracking, extra requests, or scoring. */
(() => {
  "use strict";
  const form = document.getElementById("answer-form");
  if (!form) return;
  const selector = ".choice, .match-option, .order-list li, .estimate-input input, button[type=submit]";
  const started = performance.now();
  const events = [];
  let lastKey = null;
  let lastLabel = null;
  let submitted = false;
  const kind = (target) => target.matches("button[type=submit]") ? "submit"
    : target.matches(".choice") ? "choice"
    : target.matches(".match-option") ? "match"
    : target.matches(".order-list li") ? "order" : "estimate";
  const measure = (target, event, method) => {
    const item = {kind: kind(target), method,
      target_index: Array.from(form.querySelectorAll(selector)).indexOf(target),
      elapsed_ms: Math.round(performance.now() - started)};
    if (["mouse", "touch", "pen"].includes(method)) {
      const rect = target.getBoundingClientRect();
      item.x = event.clientX;
      item.y = event.clientY;
      item.rect = {left: rect.left, top: rect.top, width: rect.width, height: rect.height};
    }
    return item;
  };
  const save = () => {
    let input = form.querySelector("input[name=_quiz_click_audit]");
    if (!input) {
      input = document.createElement("input");
      input.type = "hidden";
      input.name = "_quiz_click_audit";
      form.append(input);
    }
    input.value = JSON.stringify({version: 1, events});
  };
  form.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      lastKey = {target: event.target, key: event.key, time: performance.now()};
    }
  }, {capture: true});
  form.addEventListener("click", (event) => {
    const target = event.target.closest(selector);
    if (!target || !form.contains(target) || target.disabled) return;
    // A label can forward another click to its radio input. Count the physical
    // label activation once, and keep the visible label as the measured box.
    if (event.target.matches("input[type=radio]") && target.matches(".choice")
      && lastLabel && lastLabel.target === target && event.timeStamp - lastLabel.time < 100) return;
    if (target.matches(".choice") && !event.target.matches("input[type=radio]")) {
      lastLabel = {target, time: event.timeStamp};
    }
    const recentKey = lastKey && performance.now() - lastKey.time < 1500
      && (lastKey.target === target || target.contains(lastKey.target)
        || (kind(target) === "submit" && lastKey.key === "Enter"));
    const method = ["mouse", "touch", "pen"].includes(event.pointerType) ? event.pointerType
      : event.detail > 0 ? "mouse" : recentKey ? "keyboard" : "non_pointer";
    events.push(measure(target, event, method));
    if (events.length > 16) events.shift();
    submitted = kind(target) === "submit";
    save();
  }, {capture: true});
  form.addEventListener("submit", (event) => {
    const target = event.submitter || form.querySelector("button[type=submit]");
    if (!target) return;
    if (!submitted) {
      const keyboard = lastKey && performance.now() - lastKey.time < 1500;
      events.push(measure(target, null, keyboard ? "keyboard" : "non_pointer"));
      if (events.length > 16) events.shift();
    }
    save();
    submitted = false;
  }, {capture: true});
})();

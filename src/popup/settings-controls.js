// Shared control builders. Each host supplies its state, save and refresh callbacks.
function mkDefaultsFor(ext) {
  const out = {};
  for (const setting of ext.settings || []) {
    if (setting.type === "header") continue;
    out[setting.key] = mkSettingValue(setting, setting.default);
  }
  return out;
}

function mkSettingNumber(setting, value) {
  const numeric = Number(value);
  const fallback = Number(setting.default);
  const clamped = Number.isFinite(numeric) ? numeric : fallback;
  return Math.min(Number(setting.max), Math.max(Number(setting.min), clamped));
}

function mkSettingValue(setting, value) {
  if (setting.type === "text") {
    const text = value == null ? "" : String(value);
    return text.slice(0, Number(setting.maxLength) || 200);
  }
  if (setting.type === "toggle") {
    if (typeof value === "string") return !/^(false|0|off|no)$/i.test(value.trim());
    return value == null ? Boolean(setting.default) : Boolean(value);
  }
  if (setting.type === "select") {
    const allowed = (setting.options || []).map((option) => String(option.value));
    const chosen = value == null ? "" : String(value);
    return allowed.indexOf(chosen) !== -1 ? chosen : String(setting.default);
  }
  if (setting.type === "file") {
    if (typeof value === "string") return !/^(false|0|off|no|)$/i.test(value.trim());
    return value === true || value === 1;
  }
  return mkSettingNumber(setting, value);
}

function mkValuesFor(ext) {
  const saved = mkState.settings[ext.id] || {};
  const defaults = mkDefaultsFor(ext);
  const out = { ...saved };
  for (const setting of ext.settings || []) {
    if (setting.type === "header") continue;
    out[setting.key] = mkSettingValue(setting, saved[setting.key] == null ? defaults[setting.key] : saved[setting.key]);
  }
  const savedTrue = (value) => value === true || value === 1 || String(value).toLowerCase() === "true";
  if (saved.wordRenderer == null && savedTrue(saved.amllWordTracks)) out.wordRenderer = "amll";
  if (saved.lineRenderer == null && savedTrue(saved.spicyLineTracks)) out.lineRenderer = "spicy";
  return out;
}

function mkConditionTrue(values, condition) {
  if (!condition) return true;
  if (Array.isArray(condition)) return condition.some((entry) => mkConditionTrue(values, entry));
  if (typeof condition === "string") return Boolean(values[condition]);
  if (typeof condition !== "object") return Boolean(condition);
  if (condition.key) {
    if (Object.prototype.hasOwnProperty.call(condition, "value")) {
      return String(values[condition.key]) === String(condition.value);
    }
    if (Object.prototype.hasOwnProperty.call(condition, "equals")) {
      return String(values[condition.key]) === String(condition.equals);
    }
    if (Object.prototype.hasOwnProperty.call(condition, "oneOf")) {
      return (condition.oneOf || []).map(String).indexOf(String(values[condition.key])) !== -1;
    }
    if (Object.prototype.hasOwnProperty.call(condition, "not")) {
      return !mkConditionTrue(values, condition.not);
    }
    return Boolean(values[condition.key]);
  }
  if (Array.isArray(condition.all)) return condition.all.every((entry) => mkConditionTrue(values, entry));
  if (Array.isArray(condition.any)) return condition.any.some((entry) => mkConditionTrue(values, entry));
  return true;
}

function mkFormatSetting(setting, value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return String(value == null ? "" : value);
  switch (setting.display) {
    case "percent":
      return Math.round(number * 100) + "%";
    case "pixels":
      return Math.round(number) + " px";
    case "passes":
      return number + (number === 1 ? " pass" : " passes");
    case "seconds":
      return number + "s";
    case "milliseconds":
      return number + " ms";
    case "minutes":
      return number + " min";
    case "decimal":
      return number.toFixed(2);
    default:
      return String(number);
  }
}

function mkChevron() {
  const chev = document.createElement("span");
  chev.className = "mk-chev";
  chev.setAttribute("aria-hidden", "true");
  return chev;
}

const MK_FONT_MIME = { ttf: "font/ttf", otf: "font/otf", woff: "font/woff", woff2: "font/woff2" };

function mkReadFontFile(file) {
  return new Promise((resolve, reject) => {
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    const mime = MK_FONT_MIME[ext];
    if (!mime) return reject(new Error("Use a .ttf, .otf, .woff or .woff2 font."));
    if (file.size > 8 * 1024 * 1024) return reject(new Error("Font file is too large (8 MB max)."));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.onload = () => {
      // Re-wrap in a typed Blob so a font that arrives with an empty file.type
      // still gets a real font/... MIME; the extension's sanitiser rejects
      // `data:;base64` URLs.
      const blob = new Blob([reader.result], { type: mime });
      const asUrl = new FileReader();
      asUrl.onerror = () => reject(new Error("Could not read that file."));
      asUrl.onload = () => resolve(String(asUrl.result));
      asUrl.readAsDataURL(blob);
    };
    reader.readAsArrayBuffer(file);
  });
}

function mkFontSection(ext, values) {
  const section = document.createElement("div");
  section.className = "mk-set-section";
  const head = document.createElement("button");
  head.type = "button";
  head.className = "mk-set-group mk-set-toggle";
  head.setAttribute("aria-expanded", "false");
  const label = document.createElement("span");
  label.textContent = "Custom font";
  head.append(label, mkChevron());
  const body = document.createElement("div");
  body.className = "mk-set-collapse";
  body.setAttribute("aria-hidden", "true");
  body.setAttribute("inert", "");
  const rows = document.createElement("div");
  rows.className = "mk-set-rows";

  const row = document.createElement("div");
  row.className = "mk-set";
  const main = document.createElement("div");
  main.className = "mk-set-main";
  const rowLabel = document.createElement("span");
  rowLabel.className = "mk-set-label";
  rowLabel.textContent = "Lyrics font";
  const hint = document.createElement("span");
  hint.className = "mk-set-hint";
  const hintText = "Load a .ttf, .otf, .woff or .woff2 file (8 MB max).";
  hint.textContent = hintText;
  main.append(rowLabel, hint);

  const ctl = document.createElement("div");
  ctl.className = "mk-set-ctl";
  const status = document.createElement("span");
  status.className = "mk-set-value";
  const choose = document.createElement("button");
  choose.type = "button";
  choose.className = "mk-btn";
  const clear = document.createElement("button");
  clear.type = "button";
  clear.className = "mk-btn";
  clear.textContent = "Default";
  ctl.append(status, choose, clear);
  row.append(main, ctl);
  rows.append(row);

  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = ".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2";
  fileInput.hidden = true;
  rows.append(fileInput);

  const paint = () => {
    const custom = typeof values.customFont === "string" && values.customFont !== "";
    status.textContent = custom ? "Custom" : "Default";
    choose.textContent = custom ? "Replace" : "Choose";
    clear.hidden = !custom;
    hint.textContent = hintText;
    hint.classList.remove("is-error");
  };
  paint();

  choose.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = "";
    if (!file) return;
    status.textContent = "Reading…";
    try {
      const dataUrl = await mkReadFontFile(file);
      const check = new FontFace("ym-popup-font-check-" + Date.now(), 'url("' + dataUrl + '")');
      await check.load();
      values.customFont = dataUrl;
      mksaveValues(ext, values);
      paint();
    } catch (error) {
      status.textContent = "Error";
      hint.textContent = error && error.message ? error.message : "Could not read that font.";
      hint.classList.add("is-error");
    }
  });
  clear.addEventListener("click", () => {
    values.customFont = "";
    mksaveValues(ext, values);
    paint();
  });

  head.addEventListener("click", () => {
    const open = head.getAttribute("aria-expanded") !== "true";
    head.setAttribute("aria-expanded", open ? "true" : "false");
    head.classList.toggle("is-open", open);
    body.classList.toggle("open", open);
    body.setAttribute("aria-hidden", open ? "false" : "true");
    if (open) body.removeAttribute("inert");
    else body.setAttribute("inert", "");
  });

  body.append(rows);
  section.append(head, body);
  return section;
}

function mkBuildSettings(ext, fileControl) {
  const values = mkValuesFor(ext);
  const block = document.createElement("div");
  block.className = "mk-settings";
  const syncers = [];

  const syncAll = () => {
    for (const entry of syncers) {
      const setting = entry.setting;
      const visible = setting.childOf
        ? Boolean(values[setting.childOf])
        : mkConditionTrue(values, setting.visibleWhen);
      entry.row.hidden = !visible;
      const blocked = Boolean(setting.disabledWhen && mkConditionTrue(values, setting.disabledWhen));
      entry.row.classList.toggle("is-disabled", blocked);
      if (entry.control) entry.control.disabled = blocked;
    }
  };

  let target = block;
  for (const setting of (ext.settings || [])) {
    if (setting.type === "header") {
      if (setting.collapsible) {
        const section = document.createElement("div");
        section.className = "mk-set-section";
        const head = document.createElement("button");
        head.type = "button";
        head.className = "mk-set-group mk-set-toggle";
        head.setAttribute("aria-expanded", "false");
        const label = document.createElement("span");
        label.textContent = setting.label;
        head.append(label, mkChevron());
        const body = document.createElement("div");
        body.className = "mk-set-collapse";
        body.setAttribute("aria-hidden", "true");
        body.setAttribute("inert", "");
        const rows = document.createElement("div");
        rows.className = "mk-set-rows";
        body.append(rows);
        section.append(head, body);
        target = rows;
        block.append(section);
        head.addEventListener("click", () => {
          const open = head.getAttribute("aria-expanded") !== "true";
          head.setAttribute("aria-expanded", open ? "true" : "false");
          head.classList.toggle("is-open", open);
          body.classList.toggle("open", open);
          body.setAttribute("aria-hidden", open ? "false" : "true");
          if (open) body.removeAttribute("inert");
          else body.setAttribute("inert", "");
        });
      } else {
        const heading = document.createElement("h3");
        heading.className = "mk-set-group";
        heading.textContent = setting.label;
        block.append(heading);
        target = block;
      }
      continue;
    }

    const row = document.createElement("div");
    row.className = "mk-set";
    row.dataset.setting = setting.key;
    const main = document.createElement("div");
    main.className = "mk-set-main";
    const label = document.createElement("span");
    label.className = "mk-set-label";
    label.textContent = setting.label || setting.key;
    main.append(label);
    if (setting.note) {
      const hint = document.createElement("span");
      hint.className = "mk-set-hint";
      hint.textContent = setting.note;
      main.append(hint);
    }
    row.append(main);

    const ctl = document.createElement("div");
    ctl.className = "mk-set-ctl";
    const entry = { row, setting, control: null };

    if (setting.type === "file") {
      const value = document.createElement("span");
      value.className = "mk-set-value";
      value.textContent = values[setting.key] ? "Set" : "None";
      if (fileControl) fileControl(ctl, values, syncAll);
      else ctl.append(value, mkButton("Open", mkOpenPanel));
    } else if (setting.type === "toggle") {
      const sw = document.createElement("button");
      sw.type = "button";
      sw.className = "switch";
      sw.setAttribute("role", "switch");
      sw.setAttribute("aria-checked", String(Boolean(values[setting.key])));
      sw.setAttribute("aria-label", setting.label || setting.key);
      sw.addEventListener("click", () => {
        values[setting.key] = !values[setting.key];
        sw.setAttribute("aria-checked", String(Boolean(values[setting.key])));
        mksaveValues(ext, values);
        syncAll();
      });
      ctl.append(sw);
      entry.control = sw;
    } else if (setting.type === "select") {
      const select = document.createElement("select");
      select.className = "mk-select";
      select.setAttribute("aria-label", setting.label || setting.key);
      for (const option of setting.options || []) {
        const opt = document.createElement("option");
        opt.value = String(option.value);
        opt.textContent = option.label || String(option.value);
        select.append(opt);
      }
      select.value = String(values[setting.key]);
      select.addEventListener("change", () => {
        values[setting.key] = mkSettingValue(setting, select.value);
        mksaveValues(ext, values);
        syncAll();
      });
      ctl.append(select);
      entry.control = select;
    } else if (setting.type === "text") {
      const input = document.createElement("input");
      input.className = "mk-text";
      input.type = "text";
      input.value = values[setting.key];
      input.maxLength = Number(setting.maxLength) || 200;
      input.setAttribute("aria-label", setting.label || setting.key);
      input.addEventListener("change", () => {
        values[setting.key] = mkSettingValue(setting, input.value);
        input.value = values[setting.key];
        mksaveValues(ext, values);
      });
      ctl.append(input);
      entry.control = input;
    } else {
      const output = document.createElement("span");
      output.className = "mk-set-value";
      output.textContent = mkFormatSetting(setting, values[setting.key]);
      const input = document.createElement("input");
      input.className = "mk-range";
      input.type = "range";
      input.min = setting.min;
      input.max = setting.max;
      input.step = setting.step || 1;
      input.value = values[setting.key];
      input.setAttribute("aria-label", setting.label || setting.key);
      const paint = () => {
        const numeric = Number(input.value);
        const min = Number(setting.min);
        const max = Number(setting.max);
        const percent = max > min ? ((numeric - min) / (max - min)) * 100 : 0;
        input.style.setProperty("--v", percent + "%");
        output.textContent = mkFormatSetting(setting, numeric);
      };
      paint();
      input.addEventListener("input", paint);
      input.addEventListener("change", () => {
        values[setting.key] = mkSettingValue(setting, input.value);
        input.value = values[setting.key];
        paint();
        mksaveValues(ext, values);
        syncAll();
      });
      ctl.append(input, output);
      entry.control = input;
    }

    row.append(ctl);
    target.append(row);
    syncers.push(entry);
  }

  if (ext.id === "ytmod-spicy-lyrics") {
    block.append(mkFontSection(ext, values));
  }

  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "mk-reset";
  reset.textContent = "Reset to defaults";
  reset.addEventListener("click", () => {
    const defaults = mkDefaultsFor(ext);
    for (const key of Object.keys(defaults)) values[key] = defaults[key];
    if (ext.id === "ytmod-spicy-lyrics") {
      values.customFont = "";
    }
    mksaveValues(ext, values);
    mkRenderDetail();
  });
  block.append(reset);
  syncAll();
  return block;
}

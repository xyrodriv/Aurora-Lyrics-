// Preserve Aurora's shared settings model and change events behind a custom listbox.
(() => {
  let current, anchorTop, reveal;
  const motionAllowed = () =>
    document.body.classList.contains("market")
      ? !document.documentElement.classList.contains("still")
      : matchMedia("(prefers-reduced-motion:no-preference)").matches;
  const menu = document.createElement("div");
  menu.id = "aurora-options";
  menu.className = "option-menu";
  menu.setAttribute("role", "listbox");
  menu.hidden = true;
  document.body.append(menu);

  function hide() {
    reveal?.cancel();
    reveal = null;
    menu.hidden = true;
  }
  function close() {
    if (!current) return;
    current.setAttribute("aria-expanded", "false");
    current = null;
    menu.inert = true;
    if (!reveal || !motionAllowed()) return hide();
    const closing = reveal;
    closing.onfinish = () => {
      if (reveal === closing) hide();
    };
    closing.reverse();
  }
  function enhance(select) {
    if (select.dataset.enhanced) return;
    select.dataset.enhanced = "true";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice";
    button.setAttribute("aria-haspopup", "listbox");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-controls", menu.id);
    const label =
      select.getAttribute("aria-label") ||
      select.closest("label")?.querySelector("span")?.firstChild?.textContent ||
      "Setting";
    const sync = () => {
      button.textContent = select.selectedOptions[0]?.textContent || "Choose";
      button.setAttribute("aria-label", label + ", " + button.textContent);
      button.disabled = select.disabled;
    };
    select.hidden = true;
    select.after(button);
    select.addEventListener("change", sync);
    sync();
    function open() {
      if (current === button) return close();
      close();
      hide();
      menu.inert = false;
      current = button;
      button.setAttribute("aria-expanded", "true");
      menu.setAttribute("aria-label", label);
      menu.replaceChildren();
      for (const option of select.options) {
        const item = document.createElement("button");
        item.type = "button";
        item.setAttribute("role", "option");
        item.setAttribute("aria-selected", option.selected);
        item.tabIndex = -1;
        item.disabled = option.disabled;
        item.textContent = option.textContent;
        item.onclick = () => {
          close();
          button.focus({ preventScroll: true });
          if (option.selected) return;
          select.value = option.value;
          select.dispatchEvent(new Event("change", { bubbles: true }));
        };
        menu.append(item);
      }
      menu.style.maxHeight = "330px";
      menu.hidden = false;
      const r = button.getBoundingClientRect();
      anchorTop = r.top;
      menu.style.minWidth = r.width + "px";
      const above = r.bottom + menu.offsetHeight > innerHeight - 10 && r.top > innerHeight - r.bottom;
      menu.style.maxHeight = Math.min(330, above ? r.top - 14 : innerHeight - r.bottom - 14) + "px";
      menu.style.left =
        Math.max(8, Math.min(innerWidth - menu.offsetWidth - 8, r.right - menu.offsetWidth)) + "px";
      menu.style.top = (above ? r.top - menu.offsetHeight - 6 : r.bottom + 6) + "px";
      if (motionAllowed()) {
        menu.style.transformOrigin = above ? "bottom center" : "top center";
        reveal = menu.animate(
          [
            { opacity: 0, transform: above ? "translateY(4px) scale(.97)" : "translateY(-4px) scale(.97)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 180, easing: "cubic-bezier(.25,.6,.35,1)", fill: "both" },
        );
      }
      menu.querySelector("[aria-selected=true]")?.focus({ preventScroll: true });
      menu.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" });
    }
    button.onclick = open;
    button.onkeydown = (e) => {
      if (["ArrowDown", "ArrowUp"].includes(e.key)) {
        e.preventDefault();
        open();
      }
    };
  }
  menu.onkeydown = (e) => {
    const items = [...menu.querySelectorAll("button:enabled")];
    let i = items.indexOf(document.activeElement);
    if (e.key === "Escape" || e.key === "Tab") {
      e.stopPropagation();
      current?.focus({ preventScroll: true });
      close();
      return;
    }
    if (e.key === "Home") i = 0;
    else if (e.key === "End") i = items.length - 1;
    else if (e.key === "ArrowDown") i++;
    else if (e.key === "ArrowUp") i--;
    else if (e.key.length === 1 && e.key !== " ") {
      const match = items.findIndex((b) => b.textContent.toLowerCase().startsWith(e.key.toLowerCase()));
      if (match < 0) return;
      i = match;
    } else return;
    e.preventDefault();
    e.stopPropagation();
    items[(i + items.length) % items.length]?.focus();
  };
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (current && !menu.contains(e.target) && current !== e.target) close();
    },
    true,
  );
  document.addEventListener(
    "scroll",
    (e) => {
      if (
        current &&
        !menu.contains(e.target) &&
        Math.abs(current.getBoundingClientRect().top - anchorTop) > 1
      )
        close();
    },
    true,
  );
  window.addEventListener("resize", close);
  window.addEventListener("blur", close);
  function scan(root) {
    if (root.nodeType !== 1) return;
    if (root.matches("select")) enhance(root);
    root.querySelectorAll("select").forEach(enhance);
  }
  new MutationObserver((records) => {
    if (current && !current.isConnected) close();
    for (const r of records) {
      if (r.type === "attributes" && r.target.matches("select[data-enhanced]"))
        r.target.nextElementSibling.disabled = r.target.disabled;
      else r.addedNodes.forEach(scan);
    }
  }).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["disabled"],
  });
  scan(document.body);
})();

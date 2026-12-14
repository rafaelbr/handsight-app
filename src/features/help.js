// Small accessibility helpers for the inline help popovers.
//
// In the panel layout the help is a floating card over the panel body: the
// button finds it by the id it already announced with aria-describedby. The
// card is absolutely positioned, so opening it never shifts the settings
// underneath; Escape, a click outside and a second click on the "?" close it.

function popFor(button) {
  const id = button.getAttribute("aria-describedby");
  if (id) {
    const byId = document.getElementById(id);
    if (byId && byId.classList.contains("help-pop")) return byId;
  }
  const next = button.nextElementSibling;
  if (next && next.classList.contains("help-pop")) return next;
  return null;
}

export function initHelp() {
  const popovers = document.querySelectorAll(".help-pop");
  const buttons = document.querySelectorAll(".help");

  function closeAll() {
    popovers.forEach((pop) => pop.classList.remove("open"));
    buttons.forEach((button) => button.setAttribute("aria-expanded", "false"));
  }

  buttons.forEach((button) => {
    const pop = popFor(button);
    if (!pop) return;

    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-controls", pop.id);

    button.addEventListener("click", (event) => {
      // The document listener below also sees this click; stopping here keeps
      // the popover that was just opened from being closed by it.
      event.stopPropagation();
      const isOpen = pop.classList.contains("open");
      closeAll();
      if (!isOpen) {
        pop.classList.add("open");
        button.setAttribute("aria-expanded", "true");
      }
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeAll();
  });

  document.addEventListener("click", (event) => {
    if (!event.target.closest(".help") && !event.target.closest(".help-pop")) closeAll();
  });
}

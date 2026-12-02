(() => {
  const VIEWPORT_GAP = 8;
  const OFFSET = 8;
  const ARROW_INSET = 8;
  let tooltip = null;
  let activeTrigger = null;
  let content = null;
  const resizeObserver = new ResizeObserver(positionTooltip);

  function getTooltip() {
    if (tooltip) return tooltip;
    tooltip = document.createElement("div");
    tooltip.className = "viewport-tooltip";
    tooltip.setAttribute("role", "tooltip");
    tooltip.hidden = true;
    content = document.createElement("div");
    content.className = "viewport-tooltip-content";
    tooltip.append(content);
    resizeObserver.observe(tooltip);
    document.body.append(tooltip);
    return tooltip;
  }

  function tooltipText(trigger) {
    const { tooltip: label, tooltipDetail: detail } = trigger.dataset;
    return detail ? `${label}\n${detail}` : label;
  }

  function placeTooltip(left, top, side, triggerRect, tooltipRect) {
    tooltip.style.top = `${top}px`;
    tooltip.style.left = `${left}px`;
    const horizontal = side === "top" || side === "bottom";
    const target = horizontal
      ? triggerRect.left + triggerRect.width / 2 - left
      : triggerRect.top + triggerRect.height / 2 - top;
    const size = horizontal ? tooltipRect.width : tooltipRect.height;
    const offset = Math.max(ARROW_INSET, Math.min(target, size - ARROW_INSET));
    tooltip.dataset.arrowSide = side;
    tooltip.style.setProperty("--tooltip-arrow-offset", `${offset - 1}px`);
    // Hide the arrow if viewport clamping makes the tooltip overlap its trigger.
    const separated = side === "left" ? left >= triggerRect.right
      : side === "right" ? left + tooltipRect.width <= triggerRect.left
      : side === "top" ? top >= triggerRect.bottom
      : top + tooltipRect.height <= triggerRect.top;
    tooltip.classList.toggle("viewport-tooltip--no-arrow", !separated);
  }

  function positionTooltip() {
    if (!activeTrigger || !tooltip || tooltip.hidden) return;

    const triggerRect = activeTrigger.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = document.documentElement.clientHeight;
    const isMenuButton = activeTrigger.classList.contains("popup-menu-btn");
    const isRtl = document.documentElement.dir === "rtl";

    if (isMenuButton) {
      const right = triggerRect.right + OFFSET;
      const leftOfTrigger = triggerRect.left - OFFSET - tooltipRect.width;
      const fitsRight = right + tooltipRect.width <= viewportWidth - VIEWPORT_GAP;
      const fitsLeft = leftOfTrigger >= VIEWPORT_GAP;
      const showRight = isRtl ? !fitsLeft && fitsRight : fitsRight || !fitsLeft;
      const preferredLeft = showRight ? right : leftOfTrigger;
      const left = Math.max(
        VIEWPORT_GAP,
        Math.min(preferredLeft, viewportWidth - tooltipRect.width - VIEWPORT_GAP)
      );
      const top = Math.max(
        VIEWPORT_GAP,
        Math.min(
          triggerRect.top + (triggerRect.height - tooltipRect.height) / 2,
          viewportHeight - tooltipRect.height - VIEWPORT_GAP
        )
      );

      placeTooltip(left, top, showRight ? "left" : "right", triggerRect, tooltipRect);
      return;
    }

    const canShowAbove = triggerRect.top - OFFSET - tooltipRect.height >= VIEWPORT_GAP;
    const preferredTop = canShowAbove
      ? triggerRect.top - OFFSET - tooltipRect.height
      : triggerRect.bottom + OFFSET;
    const top = Math.max(
      VIEWPORT_GAP,
      Math.min(preferredTop, viewportHeight - tooltipRect.height - VIEWPORT_GAP)
    );
    const left = Math.max(
      VIEWPORT_GAP,
      Math.min(
        triggerRect.left + (triggerRect.width - tooltipRect.width) / 2,
        viewportWidth - tooltipRect.width - VIEWPORT_GAP
      )
    );

    placeTooltip(left, top, canShowAbove ? "bottom" : "top", triggerRect, tooltipRect);
  }

  function show(trigger) {
    if (!trigger || trigger.matches(":disabled")) return;
    const label = trigger.dataset.tooltip;
    if (!label) return;
    if (activeTrigger !== trigger) {
      if (activeTrigger) resizeObserver.unobserve(activeTrigger);
      resizeObserver.observe(trigger);
    }
    activeTrigger = trigger;
    const element = getTooltip();
    element.style.visibility = "hidden";
    element.style.top = "0";
    element.style.left = "0";
    content.textContent = tooltipText(trigger);
    element.hidden = false;
    positionTooltip();
    element.style.visibility = "";
  }

  function hide(trigger) {
    if (trigger && trigger !== activeTrigger) return;
    if (activeTrigger) resizeObserver.unobserve(activeTrigger);
    activeTrigger = null;
    if (tooltip) tooltip.hidden = true;
  }

  function findTrigger(target) {
    const trigger = target instanceof Element ? target.closest("[data-tooltip]") : null;
    if (!trigger || trigger.matches(":disabled")) {
      return null;
    }
    return trigger;
  }

  document.addEventListener("pointerover", (event) => show(findTrigger(event.target)));
  document.addEventListener("pointerout", (event) => {
    const trigger = findTrigger(event.target);
    if (trigger && !trigger.contains(event.relatedTarget)) hide(trigger);
  });
  document.addEventListener("focusin", (event) => show(findTrigger(event.target)));
  document.addEventListener("focusout", (event) => {
    const trigger = findTrigger(event.target);
    if (trigger && !trigger.contains(event.relatedTarget)) hide(trigger);
  });
  window.addEventListener("resize", positionTooltip);
  document.addEventListener("scroll", positionTooltip, true);

  document.body.classList.add("viewport-tooltips-ready");
})();

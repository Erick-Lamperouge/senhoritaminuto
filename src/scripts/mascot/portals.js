export function createPortalController({ left, right, interaction, clamp }) {
  const globals = [left, right];

  function resetGlobal(portal) {
    portal.classList.remove('is-open', 'future-color', 'anchored');
    portal.style.left = '';
    portal.style.right = '';
    portal.style.top = '';
  }

  function closeGlobals() {
    globals.forEach(closeGlobal);
  }

  function closeInteraction() {
    interaction.classList.remove('active', 'power-portal');
  }

  function closeAll() {
    closeGlobals();
    closeInteraction();
  }

  function positionGlobal(portal, x, y) {
    portal.classList.add('anchored');
    portal.style.right = 'auto';
    portal.style.left = `${clamp(x, 6, Math.max(6, window.innerWidth - 96))}px`;
    portal.style.top = `${clamp(y, 52, Math.max(52, window.innerHeight - 52))}px`;
  }

  function openGlobal(portal, { x, y, future = false } = {}) {
    // Place a closed portal before starting its opening transition. Reusing an
    // endpoint must never animate it through the default middle of the screen.
    portal.classList.add('portal-reset');
    resetGlobal(portal);
    if (Number.isFinite(x) && Number.isFinite(y)) positionGlobal(portal, x, y);
    portal.classList.toggle('future-color', future);
    portal.getBoundingClientRect?.();
    portal.classList.remove('portal-reset');
    portal.classList.add('is-open');
  }

  function closeGlobal(portal) {
    // Keep the coordinates and anchor while the portal fades out. Clearing
    // them here used to move the still-visible portal to its CSS fallback.
    portal.classList.remove('is-open', 'future-color');
  }

  function openInteraction({ power = false } = {}) {
    interaction.classList.toggle('power-portal', power);
    interaction.classList.add('active');
  }

  return {
    closeAll,
    closeGlobals,
    openGlobal,
    closeGlobal,
    openInteraction,
    closeInteraction,
  };
}

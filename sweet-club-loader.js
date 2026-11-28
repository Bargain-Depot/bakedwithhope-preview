/* Sweet Club: customer sign-in can be tested before public registration opens.
 * Keep account creation off until final verification. */
(async () => {
  const root = document.getElementById('sweetClub');
  if (!root) return;
  try {
    const { sweetClubConfig } = await import('./sweet-club-config.js?v=2');
    const fullyOpen = sweetClubConfig.enabled === true;
    const existingAccountLogin = sweetClubConfig.loginEnabled === true;
    if (!fullyOpen && !existingAccountLogin) return;

    await import('./rewards-preview.js?v=6');

    const sectionText = root.querySelector('.club-grid > div > p:not(.club-steps)');
    if (sectionText) sectionText.textContent = fullyOpen
      ? 'Create your free account, see your verified purchases, and earn one free Signature Pack every 10 punches. Each completed order earns one punch.'
      : 'Sweet Club is in testing. If you already have a verified account, you can log in and view your digital punch card. New registrations are coming soon.';

    const button = root.querySelector('[data-club-open]');
    if (button) button.textContent = fullyOpen ? 'My Sweet Club ♡' : 'Log in to Sweet Club ♡';

    const note = root.querySelector('.club-card .club-note');
    if (note) note.textContent = fullyOpen
      ? 'Every verified completed order earns one punch. Rewards appear in your account automatically at 10 punches. Ask Tina about transferring an existing paper card.'
      : 'Early access for existing verified accounts. This is a working digital punch card, but new account registration and public launch are not open yet.';
  } catch (error) {
    console.error('Sweet Club initialization failed:', error);
    const disabled = document.querySelector('.club-launch-note');
    if (disabled) disabled.textContent =
      'Sweet Club login could not be loaded. Please refresh the page or try again later. No account information was submitted.';
  }
})();

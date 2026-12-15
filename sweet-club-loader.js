/* Sweet Club membership loader. Feature flags control registration and login. */
(async () => {
  const root = document.getElementById('sweetClub');
  if (!root) return;
  try {
    const { sweetClubConfig } = await import('./sweet-club-config.js?v=3');
    const fullyOpen = sweetClubConfig.enabled === true;
    const existingAccountLogin = sweetClubConfig.loginEnabled === true;
    if (!fullyOpen && !existingAccountLogin) return;

    await import('./rewards-preview.js?v=9');

    const sectionText = root.querySelector('.club-grid > div > p:not(.club-steps)');
    if (sectionText) sectionText.textContent = fullyOpen
      ? 'Join Sweet Club for a digital punch card. Earn one punch for each eligible completed order after bakery verification, and get a free Signature Pack of 4 mini cakes every 10 punches.'
      : 'Sweet Club is in testing. If you already have a verified account, you can log in and view your digital punch card. New registrations are coming soon.';

    const button = root.querySelector('[data-club-open]');
    if (button) button.textContent = fullyOpen ? 'My Sweet Club ♡' : 'Log in to Sweet Club ♡';

    const note = root.querySelector('.club-card .club-note');
    if (note) note.textContent = fullyOpen
      ? 'One verified completed order earns one punch. At 10 punches, your free Signature Pack reward appears here. Contact Baked with Hope to arrange reward pickup; existing paper cards can be transferred by the owner.'
      : 'Early access for existing verified accounts. This is a working digital punch card, but new account registration and public launch are not open yet.';
  } catch (error) {
    console.error('Sweet Club initialization failed:', error);
    const disabled = document.querySelector('.club-launch-note');
    if (disabled) disabled.textContent =
      'Sweet Club login could not be loaded. Please refresh the page or try again later. No account information was submitted.';
  }
})();

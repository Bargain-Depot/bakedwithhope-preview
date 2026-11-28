/* Sweet Club rollout controls.
 * loginEnabled permits existing verified member accounts to sign in and view
 * their own records during controlled testing.
 * enabled remains OFF until end-to-end launch tests are complete.
 * No private credentials or service account keys belong in this file. */
export const sweetClubConfig = Object.freeze({
  enabled: false,
  loginEnabled: true,
  accountUrl: 'https://bakedwithhope.com/orders.html#sweetClub',
  rewardThreshold: 10
});

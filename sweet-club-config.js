/* Sweet Club LIVE.
 * Public registration and existing-member sign-in are enabled.
 * Staff confirms eligible completed orders before awarding any punches.
 * Keep private admin credentials out of public files. */
export const sweetClubConfig = Object.freeze({
  enabled: true,
  loginEnabled: true,
  accountUrl: 'https://bakedwithhope.com/orders.html#sweetClub',
  rewardThreshold: 10
});

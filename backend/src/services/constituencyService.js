const { CATEGORIES, SENTIMENTS, STATUSES } = require('../constants');
const HttpError = require('../utils/httpError');

module.exports = ({ constituencyRepository }) => ({
  getOverview() {
    const profile = constituencyRepository.getProfile();
    if (!profile) throw new HttpError(404, 'Constituency profile not found. Run the seed script.');
    const wards = constituencyRepository.getWards();
    return {
      profile,
      totals: {
        wards: wards.length,
        voters: wards.reduce((s, w) => s + w.totalVoters, 0),
        booths: wards.reduce((s, w) => s + w.boothCount, 0),
      },
      wards,
      meta: { categories: CATEGORIES, sentiments: SENTIMENTS, statuses: STATUSES },
    };
  },
});

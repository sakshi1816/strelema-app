const { SENTIMENTS } = require('../constants');

const pct = (n, d) => (d ? Math.round((n / d) * 1000) / 10 : 0);
const STATUS_KEY = { Pending: 'pending', 'In Progress': 'inProgress', Resolved: 'resolved' };

module.exports = ({ constituencyRepository, analyticsRepository }) => ({
  getAnalytics() {
    const wards = constituencyRepository.getWards().map((w) => ({
      ...w, outreachPercent: pct(w.votersContacted, w.totalVoters),
      grievances: 0, pending: 0, inProgress: 0, resolved: 0, issueMap: {},
    }));
    const byId = new Map(wards.map((w) => [w.id, w]));
    analyticsRepository.wardCategoryStatusCounts().forEach((r) => {
      const w = byId.get(r.wardId);
      if (!w) return;
      w.grievances += r.count;
      w[STATUS_KEY[r.status]] += r.count;
      w.issueMap[r.category] = (w.issueMap[r.category] || 0) + r.count;
    });
    wards.forEach((w) => {
      w.issues = Object.entries(w.issueMap).map(([category, count]) => ({ category, count }))
        .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));
      w.topIssue = w.issues[0] || null;
      delete w.issueMap;
    });

    const contacted = wards.reduce((s, w) => s + w.votersContacted, 0);
    const totalVoters = wards.reduce((s, w) => s + w.totalVoters, 0);
    const sum = (k) => wards.reduce((s, w) => s + w[k], 0);
    const total = sum('grievances');
    const counts = Object.fromEntries(analyticsRepository.sentimentCounts().map((r) => [r.label, r.count]));

    return {
      outreach: { contacted, totalVoters, percent: pct(contacted, totalVoters) },
      grievanceStatus: {
        total, pending: sum('pending'), inProgress: sum('inProgress'), resolved: sum('resolved'),
        resolvedPercent: pct(sum('resolved'), total),
      },
      sentiment: SENTIMENTS.map((label) => ({ label, count: counts[label] || 0, percent: pct(counts[label] || 0, total) })),
      topWardIssues: wards.filter((w) => w.topIssue)
        .map((w) => ({ ward: w.name, category: w.topIssue.category, count: w.topIssue.count }))
        .sort((a, b) => b.count - a.count),
      wards,
    };
  },
});

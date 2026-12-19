const toWard = (r) => r && ({
  id: r.id, name: r.name, totalVoters: r.total_voters,
  boothCount: r.booth_count, votersContacted: r.voters_contacted,
});

module.exports = (db) => ({
  getProfile() {
    const r = db.prepare('SELECT * FROM constituency_profile WHERE id = 1').get();
    return r && { leaderName: r.leader_name, constituency: r.constituency, city: r.city, state: r.state };
  },
  getWards: () => db.prepare('SELECT * FROM wards ORDER BY name').all().map(toWard),
  findWard: (id) => toWard(db.prepare('SELECT * FROM wards WHERE id = ?').get(id)),
});

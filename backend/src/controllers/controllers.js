// Thin HTTP layer: parse request -> call service -> shape response.
module.exports = ({ authService, constituencyService, analyticsService, grievanceService }) => ({
  login: (req, res) => res.json(authService.login(req.body && req.body.username, req.body && req.body.password)),
  constituency: (req, res) => res.json(constituencyService.getOverview()),
  analytics: (req, res) => res.json(analyticsService.getAnalytics()),
  listGrievances: (req, res) => res.json(grievanceService.list(req.query)),
  createGrievance: (req, res) => {
    const { data, replayed } = grievanceService.create(req.body, req.get('Idempotency-Key'));
    if (replayed) res.set('Idempotent-Replayed', 'true');
    res.status(replayed ? 200 : 201).json({ data, replayed });
  },
  updateStatus: (req, res) => res.json({ data: grievanceService.updateStatus(req.params.id, req.body && req.body.status) }),
});

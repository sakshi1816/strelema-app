const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const { ROLES } = require('../constants');

module.exports = (db) => {
  // Composition root: wires Repository -> Service -> Controller.
  const repos = {
    constituencyRepository: require('../repositories/constituencyRepository')(db),
    grievanceRepository: require('../repositories/grievanceRepository')(db),
    analyticsRepository: require('../repositories/analyticsRepository')(db),
    userRepository: require('../repositories/userRepository')(db),
  };
  const services = {
    authService: require('../services/authService')(repos),
    constituencyService: require('../services/constituencyService')(repos),
    analyticsService: require('../services/analyticsService')(repos),
    grievanceService: require('../services/grievanceService')(repos),
  };
  const c = require('../controllers/controllers')(services);
  const wrap = (fn) => (req, res, next) => { try { fn(req, res); } catch (e) { next(e); } };

  const r = express.Router();
  r.get('/health', (req, res) => res.json({ status: 'ok' }));
  r.post('/auth/login', wrap(c.login));
  r.get('/constituency', wrap(c.constituency));
  r.get('/analytics', wrap(c.analytics));
  r.get('/grievances', wrap(c.listGrievances));
  r.post('/grievances', wrap(c.createGrievance));
  r.patch('/grievances/:id/status', authenticate, requireRole(ROLES.ADMIN, ROLES.COORDINATOR), wrap(c.updateStatus));
  return r;
};

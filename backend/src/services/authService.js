const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const HttpError = require('../utils/httpError');

module.exports = ({ userRepository }) => ({
  login(username, password) {
    if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
      throw new HttpError(400, 'Username and password are required');
    }
    const user = userRepository.findByUsername(username.trim());
    // Same message for unknown user / wrong password to avoid user enumeration.
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      throw new HttpError(401, 'Invalid username or password');
    }
    const token = jwt.sign({ sub: user.id, role: user.role, name: user.display_name }, config.jwtSecret, {
      algorithm: 'HS256', expiresIn: config.jwtExpiresIn,
    });
    return { token, user: { id: user.id, username: user.username, name: user.display_name, role: user.role } };
  },
});

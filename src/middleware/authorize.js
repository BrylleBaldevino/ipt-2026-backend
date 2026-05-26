const jwt = require('jsonwebtoken');
const db = require('../helpers/db');

const Role = { Admin: 'Admin', User: 'User' };

function authorize(roles = []) {
  if (typeof roles === 'string') roles = [roles];

  return [
    async (req, res, next) => {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Unauthorized: no token' });
      }

      const token = authHeader.split(' ')[1];
      try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        const account = await db.Account.findByPk(payload.id);
        if (!account) return res.status(401).json({ message: 'Unauthorized' });

        req.user = account;
        req.user.ownsToken = (token) =>
          db.RefreshToken.findOne({ where: { token, accountId: account.id } });

        if (roles.length && !roles.includes(account.role)) {
          return res.status(403).json({ message: 'Forbidden: insufficient role' });
        }
        next();
      } catch (err) {
        return res.status(401).json({ message: 'Unauthorized: token invalid or expired' });
      }
    },
  ];
}

module.exports = { authorize, Role };
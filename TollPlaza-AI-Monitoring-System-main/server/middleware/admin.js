module.exports = (req, res, next) => {
  if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'ADMIN')) {
    return res.status(403).json({ message: 'Access denied: Administrator privileges required.' });
  }
  next();
};


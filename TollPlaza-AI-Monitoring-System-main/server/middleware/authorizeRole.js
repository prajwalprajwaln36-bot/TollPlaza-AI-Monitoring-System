module.exports = (roles) => {
  const allowedRoles = Array.isArray(roles) ? roles : [roles];
  
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authorization denied: User not authenticated.' });
    }

    const userRole = req.user.role ? req.user.role.toUpperCase() : '';
    const hasRole = allowedRoles.some(role => role.toUpperCase() === userRole || (role.toLowerCase() === 'admin' && userRole === 'ADMIN') || (role.toLowerCase() === 'user' && userRole === 'OPERATOR'));

    if (!hasRole) {
      return res.status(403).json({ message: `Access denied: Role ${req.user.role} is not authorized for this resource.` });
    }
    next();
  };
};

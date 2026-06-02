module.exports = {
  validateEmail: (email) => {
    if (!email || typeof email !== 'string') return 'Email is required';
    const trimmed = email.trim();
    if (trimmed.length === 0) return 'Email cannot be empty';
    if (trimmed.length < 5) return 'Email must be at least 5 characters';
    if (trimmed.length > 100) return 'Email must not exceed 100 characters';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return 'Invalid email format';
    return null;
  },

  validateUsername: (username) => {
    if (!username || typeof username !== 'string') return 'Username is required';
    const trimmed = username.trim();
    if (trimmed.length === 0) return 'Username cannot be empty';
    if (trimmed.length < 3) return 'Username must be at least 3 characters';
    if (trimmed.length > 50) return 'Username must not exceed 50 characters';
    if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) return 'Username can only contain letters, numbers, underscore, and hyphen';
    return null;
  },

  validatePassword: (password) => {
    if (!password || typeof password !== 'string') return 'Password is required';
    if (password.length < 6) return 'Password must be at least 6 characters';
    if (password.length > 255) return 'Password must not exceed 255 characters';
    return null;
  },

  validateVehicleId: (vehicle_id) => {
    if (vehicle_id === undefined || vehicle_id === null) return 'Vehicle ID is required';
    const id = Number(vehicle_id);
    if (!Number.isInteger(id) || id <= 0) return 'Vehicle ID must be a positive integer';
    return null;
  },

  validateReason: (reason) => {
    if (!reason || typeof reason !== 'string') return 'Reason is required';
    const trimmed = reason.trim();
    if (trimmed.length === 0) return 'Reason cannot be empty';
    if (trimmed.length < 5) return 'Reason must be at least 5 characters';
    if (trimmed.length > 1000) return 'Reason must not exceed 1000 characters';
    return null;
  }
};
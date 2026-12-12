
const adminMiddleware = (req, res, next) => {
  if (
    !req.user ||
    !req.user.id ||
    req.user.role !== "Admin"
  ) {
    return res.status(403).json({
      message: "Access denied. Admins only.",
    });
  }

  next();
};

module.exports = adminMiddleware;

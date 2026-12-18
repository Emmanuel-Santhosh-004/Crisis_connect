export function notFoundHandler(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.name === "MulterError") {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ message: "Uploaded image must be smaller than 5 MB" });
    }
    return res.status(400).json({ message: err.message });
  }

  if (err?.message && err.message.includes("Only JPEG, PNG, and WebP")) {
    return res.status(400).json({ message: err.message });
  }

  if (err?.name === "ValidationError") {
    const firstMessage = Object.values(err.errors)[0]?.message || "Validation failed";
    return res.status(400).json({ message: firstMessage });
  }

  const status = err.statusCode || 500;
  res.status(status).json({
    message: err.message || "Internal server error"
  });
}

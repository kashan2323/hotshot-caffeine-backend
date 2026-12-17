export function sendSuccess(res, data, statusCode = 200, message = 'OK') {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

export function sendPaginated(res, data, pagination, message = 'OK') {
  return res.status(200).json({
    success: true,
    message,
    data,
    pagination,
  });
}

export function buildPagination(total, page, limit) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

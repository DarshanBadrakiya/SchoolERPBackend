const paginate = (query, page = 1, limit = 10) => {
  const skip = (page - 1) * limit;
  return {
    skip,
    limit: Number(limit),
    page: Number(page),
  };
};

const paginationResponse = (total, page, limit) => {
  return {
    total,
    page: Number(page),
    limit: Number(limit),
    totalPages: Math.ceil(total / limit),
    hasNextPage: page < Math.ceil(total / limit),
    hasPrevPage: page > 1,
  };
};

module.exports = { paginate, paginationResponse };
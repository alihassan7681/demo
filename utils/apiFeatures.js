/**
 * Build Mongoose query with filter, search, sort, pagination.
 * @param {import('mongoose').Query} query - Mongoose query
 * @param {object} queryString - req.query
 */
class APIFeatures {
  constructor(query, queryString) {
    this.query = query;
    this.queryString = queryString;
  }

  filter() {
    const excluded = ["page", "limit", "sort", "search", "fields", "keyword"];
    const q = { ...this.queryString };
    excluded.forEach((k) => delete q[k]);

    let queryStr = JSON.stringify(q);
    queryStr = queryStr.replace(/\b(gte|gt|lte|lt)\b/g, (m) => `$${m}`);
    const parsed = JSON.parse(queryStr);

    if (Object.keys(parsed).length) {
      this.query = this.query.find(parsed);
    }
    return this;
  }

  search(searchFields = ["name", "brand"]) {
    const keyword = this.queryString.search || this.queryString.keyword;
    if (keyword) {
      const or = searchFields.map((f) => ({ [f]: { $regex: keyword, $options: "i" } }));
      this.query = this.query.find({ $or: or });
    }
    return this;
  }

  sort() {
    if (this.queryString.sort) {
      const sortBy = this.queryString.sort.split(",").join(" ");
      this.query = this.query.sort(sortBy);
    } else {
      this.query = this.query.sort("-createdAt");
    }
    return this;
  }

  limitFields() {
    if (this.queryString.fields) {
      const fields = this.queryString.fields.split(",").join(" ");
      this.query = this.query.select(fields);
    }
    return this;
  }

  paginate() {
    const page = Math.max(1, parseInt(this.queryString.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(this.queryString.limit, 10) || 10));
    const skip = (page - 1) * limit;
    this.query = this.query.skip(skip).limit(limit);
    this.page = page;
    this.limit = limit;
    this.skip = skip;
    return this;
  }
}

/**
 * @param {number} page
 * @param {number} limit
 */
export const getPagination = (page = 1, limit = 10) => {
  const p = Math.max(1, parseInt(page, 10) || 1);
  const l = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (p - 1) * l;
  return { page: p, limit: l, skip };
};

export default APIFeatures;

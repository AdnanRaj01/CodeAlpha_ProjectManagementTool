import ApiError from '../utils/ApiError.js';

// schema = z.object({ body?, params?, query? })
const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse({ body: req.body, params: req.params, query: req.query });
  if (!result.success) {
    const errors = result.error.issues.map((i) => ({
      field: i.path.slice(1).join('.'),
      message: i.message,
    }));
    return next(new ApiError(400, errors[0]?.message || 'Validation failed', errors));
  }
  if (result.data.body) req.body = result.data.body; // cleaned body (unknown keys removed)
  next();
};

export default validate;
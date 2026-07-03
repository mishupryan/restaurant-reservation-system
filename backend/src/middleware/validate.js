import { ApiError } from "../utils/ApiError.js";

// Generic middleware factory: given a Zod schema, validates req.body and
// replaces it with the parsed (typed/trimmed) data, or forwards a 400 error
// with field-level details.
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const details = result.error.issues.map(
      (issue) => `${issue.path.join(".")}: ${issue.message}`
    );
    return next(new ApiError(400, "Validation failed", details));
  }
  req.body = result.data;
  next();
};

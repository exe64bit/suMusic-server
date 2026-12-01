import ApiError from "../utils/ApiError.js";

/**
 * Validates request body, query, and/or params against Zod schemas.
 * Parsed values are stored on req.validated (and req.body is replaced when present).
 */
export function validate(schemas) {
  return (req, _res, next) => {
    const errors = [];
    const validated = { ...(req.validated || {}) };

    for (const part of ["params", "query", "body"]) {
      const schema = schemas[part];
      if (!schema) {
        continue;
      }

      const result = schema.safeParse(req[part]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          const path = issue.path.join(".");
          errors.push({
            field: path ? `${part}.${path}` : part,
            message: issue.message,
          });
        }
        continue;
      }

      validated[part] = result.data;
      if (part === "body") {
        req.body = result.data;
      }
    }

    if (errors.length > 0) {
      return next(new ApiError(400, "Validation failed", errors));
    }

    req.validated = validated;
    return next();
  };
}

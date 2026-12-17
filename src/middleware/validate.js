import { validationResult } from 'express-validator';
import ApiError from '../utils/ApiError.js';

export function validate(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const details = result.array().map((error) => ({
    field: error.path || error.param,
    message: error.msg,
  }));

  return next(ApiError.badRequest('Validation failed.', details));
}

export default validate;

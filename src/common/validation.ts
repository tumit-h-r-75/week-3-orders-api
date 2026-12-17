import {
  HttpStatus,
  UnprocessableEntityException,
  type ValidationError,
  ValidationPipe,
} from '@nestjs/common';
import type { FieldErrorDto } from './dto/error-response.dto.js';

/** Turns class-validator's nested errors into a flat list: items.0.quantity -> [...] */
export function flattenValidationErrors(
  errors: ValidationError[],
  parent = '',
): FieldErrorDto[] {
  return errors.flatMap((err) => {
    const field = parent ? `${parent}.${err.property}` : err.property;
    const own = err.constraints
      ? [{ field, errors: Object.values(err.constraints) }]
      : [];
    const nested = err.children?.length
      ? flattenValidationErrors(err.children, field)
      : [];
    return [...own, ...nested];
  });
}

export function createValidationPipe() {
  return new ValidationPipe({
    whitelist: true, // strip fields the DTO doesn't declare
    forbidNonWhitelisted: true, // ...and complain about them instead of silently dropping
    transform: true, // query strings -> numbers/dates as declared in the DTO
    errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
    exceptionFactory: (errors) =>
      new UnprocessableEntityException({
        message: 'Validation failed',
        details: flattenValidationErrors(errors),
      }),
  });
}

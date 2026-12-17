import { ValidateIf } from 'class-validator';

/**
 * Field may be left out, but if it is sent it must pass the other rules.
 * Unlike @IsOptional(), this does not let `null` slip through.
 */
export const OptionalNotNull = () =>
  ValidateIf((_obj: object, value: unknown) => value !== undefined);

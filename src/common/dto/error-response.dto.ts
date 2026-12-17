import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class FieldErrorDto {
  @ApiProperty({ example: 'items.0.quantity' })
  field: string;

  @ApiProperty({ example: ['quantity must not be less than 1'] })
  errors: string[];
}

/** Every error from the API has this shape, no matter where it came from. */
export class ErrorResponseDto {
  @ApiProperty({ example: 422 })
  statusCode: number;

  @ApiProperty({ example: 'Unprocessable Entity' })
  error: string;

  @ApiProperty({ example: 'Validation failed' })
  message: string;

  @ApiPropertyOptional({
    type: [FieldErrorDto],
    description:
      'Only present for validation errors: which field failed and why',
  })
  details?: FieldErrorDto[];
}

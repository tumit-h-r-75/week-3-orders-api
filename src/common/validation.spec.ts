import type { ValidationError } from '@nestjs/common';
import { toPage } from './pagination.js';
import { flattenValidationErrors } from './validation.js';

describe('flattenValidationErrors', () => {
  it('turns nested class-validator errors into field paths', () => {
    const quantity = {
      property: 'quantity',
      constraints: { min: 'quantity must not be less than 1' },
      children: [],
    } as ValidationError;
    const firstItem = {
      property: '0',
      children: [quantity],
    } as ValidationError;
    const items = {
      property: 'items',
      children: [firstItem],
    } as ValidationError;
    const email = {
      property: 'email',
      constraints: { isEmail: 'email must be an email' },
      children: [],
    } as ValidationError;

    expect(flattenValidationErrors([email, items])).toEqual([
      { field: 'email', errors: ['email must be an email'] },
      {
        field: 'items.0.quantity',
        errors: ['quantity must not be less than 1'],
      },
    ]);
  });
});

describe('toPage', () => {
  it('says if there is a next page', () => {
    expect(toPage([1, 2], 45, 2, 20).hasNext).toBe(true); // 40 of 45 seen
    expect(toPage([1], 45, 3, 20).hasNext).toBe(false);
  });
});

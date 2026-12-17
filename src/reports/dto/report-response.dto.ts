import { ApiProperty } from '@nestjs/swagger';

export class MonthlyRevenueRowDto {
  @ApiProperty({ example: '2026-03' }) month: string;
  @ApiProperty({ example: 65 }) orders: number;
  @ApiProperty({ example: 6246500 }) revenueCents: number;
}

export class TopCustomerRowDto {
  @ApiProperty({ example: 181 }) customerId: number;
  @ApiProperty({ example: 'Rodrigo Koch' }) name: string;
  @ApiProperty({ example: 9 }) orders: number;
  @ApiProperty({ example: 1536300 }) spentCents: number;
}

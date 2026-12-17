import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsString, Length, MaxLength } from 'class-validator';
import { OptionalNotNull } from '../../common/optional.js';

export class CreateUserDto {
  @ApiProperty({ example: 'rahim@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Rahim Uddin' })
  @IsString()
  @Length(2, 100)
  name: string;

  @ApiPropertyOptional({ example: '+8801700000000' })
  @OptionalNotNull()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiPropertyOptional({ example: 'House 12, Road 5, Dhanmondi, Dhaka' })
  @OptionalNotNull()
  @IsString()
  @MaxLength(255)
  address?: string;
}

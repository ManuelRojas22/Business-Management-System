import { IsEmail, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  email = '';

  @ApiProperty({ example: 'securePassword123' })
  @IsString()
  password = '';
}
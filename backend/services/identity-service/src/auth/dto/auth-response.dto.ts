import { ApiProperty } from '@nestjs/swagger';

export class UserResponseDto {
  @ApiProperty()
  id = '';

  @ApiProperty()
  email = '';

  @ApiProperty()
  name: string | null = null;

  @ApiProperty()
  isActive = false;

  @ApiProperty()
  createdAt = new Date();

  @ApiProperty()
  updatedAt = new Date();

  static fromEntity(user: {
    id: string;
    email: string;
    name: string | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): UserResponseDto {
    const dto = new UserResponseDto();
    dto.id = user.id;
    dto.email = user.email;
    dto.name = user.name;
    dto.isActive = user.isActive;
    dto.createdAt = user.createdAt;
    dto.updatedAt = user.updatedAt;
    return dto;
  }
}

export class AuthResponseDto {
  @ApiProperty()
  user: UserResponseDto;

  @ApiProperty()
  accessToken = '';

  @ApiProperty()
  refreshToken = '';

  constructor(user: UserResponseDto, accessToken: string, refreshToken: string) {
    this.user = user;
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
  }
}
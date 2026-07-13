import { ApiProperty } from '@nestjs/swagger';

export class TokenDto {
  @ApiProperty({ description: 'Jeton JWT à utiliser en Bearer token' })
  accessToken: string;
}

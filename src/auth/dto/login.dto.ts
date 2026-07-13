import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    description: "Username ou adresse email de l'utilisateur",
    example: 'john.doe',
  })
  @IsString()
  @IsNotEmpty()
  username: string;

  @ApiProperty({ description: 'Mot de passe', example: 'S3cr3t!' })
  @IsString()
  @IsNotEmpty()
  password: string;
}

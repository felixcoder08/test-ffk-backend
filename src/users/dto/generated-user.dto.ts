import { ApiProperty } from '@nestjs/swagger';

export class GeneratedUserDto {
  @ApiProperty({ example: 'Awa' })
  firstName: string;

  @ApiProperty({ example: 'Kone' })
  lastName: string;

  @ApiProperty({
    example: '1992-04-17',
    description: 'Date au format ISO (YYYY-MM-DD)',
  })
  birthDate: string;

  @ApiProperty({ example: 'Abidjan' })
  city: string;

  @ApiProperty({ example: 'CI', description: 'Code pays ISO 3166-1 alpha-2' })
  country: string;

  @ApiProperty({ example: 'https://avatars.githubusercontent.com/u/1234' })
  avatar: string;

  @ApiProperty({ example: 'FFK Technologies' })
  company: string;

  @ApiProperty({ example: 'Lead Developer' })
  jobPosition: string;

  @ApiProperty({ example: '+225 07 00 00 00 01' })
  mobile: string;

  @ApiProperty({ example: 'awa.kone' })
  username: string;

  @ApiProperty({ example: 'awa.kone@example.ci' })
  email: string;

  @ApiProperty({
    example: 'p4ssW0rd',
    description:
      'Mot de passe aléatoire entre 6 et 10 caractères (en clair uniquement dans le fichier généré)',
  })
  password: string;

  @ApiProperty({ example: 'user', enum: ['admin', 'user'] })
  role: string;
}

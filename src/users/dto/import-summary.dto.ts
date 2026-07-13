import { ApiProperty } from '@nestjs/swagger';

export class ImportSummaryDto {
  @ApiProperty({
    description: "Nombre total d'enregistrements dans le fichier",
  })
  total: number;

  @ApiProperty({ description: "Nombre d'enregistrements importés avec succès" })
  imported: number;

  @ApiProperty({
    description:
      "Nombre d'enregistrements non importés (doublons ou données invalides)",
  })
  notImported: number;
}

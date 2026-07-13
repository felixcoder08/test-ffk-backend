import {
  Controller,
  Get,
  Param,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { JwtPayload } from '../auth/jwt-payload.interface';
import { GenerateUsersQueryDto } from './dto/generate-users-query.dto';
import { GeneratedUserDto } from './dto/generated-user.dto';
import { ImportSummaryDto } from './dto/import-summary.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { UserGeneratorService } from './user-generator.service';
import { UsersService } from './users.service';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly generatorService: UserGeneratorService,
  ) {}

  @Get('generate')
  @ApiOperation({
    summary: 'Générer des utilisateurs fictifs',
    description:
      "Génère un fichier JSON d'utilisateurs fictifs. Le header Content-Disposition déclenche le téléchargement automatique dans le navigateur.",
  })
  @ApiResponse({ status: 200, type: [GeneratedUserDto] })
  generate(
    @Query() query: GenerateUsersQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): GeneratedUserDto[] {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="users-${Date.now()}.json"`,
    );
    return this.generatorService.generate(query.count);
  }

  @Post('batch')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({
    summary: 'Importer des utilisateurs',
    description:
      "Importe un fichier JSON d'utilisateurs en base. Les doublons (email ou username) sont comptés comme non importés. Les mots de passe sont hachés avant stockage.",
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: "Fichier JSON contenant un tableau d'utilisateurs",
        },
      },
    },
  })
  @ApiResponse({ status: 201, type: ImportSummaryDto })
  @ApiResponse({
    status: 400,
    description: 'Fichier manquant ou JSON invalide',
  })
  importUsers(
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<ImportSummaryDto> {
    return this.usersService.importUsers(file);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consulter mon profil' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  @ApiResponse({ status: 401, description: 'Token manquant ou invalide' })
  getMe(@CurrentUser() user: JwtPayload): Promise<UserResponseDto> {
    return this.usersService.getMe(user);
  }

  @Get(':username')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Consulter le profil d'un utilisateur",
    description:
      'Un admin peut consulter tous les profils ; un user uniquement le sien.',
  })
  @ApiParam({ name: 'username' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  @ApiResponse({ status: 401, description: 'Token manquant ou invalide' })
  @ApiResponse({ status: 403, description: 'Accès refusé (rôle insuffisant)' })
  @ApiResponse({ status: 404, description: 'Utilisateur introuvable' })
  getByUsername(
    @Param('username') username: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<UserResponseDto> {
    return this.usersService.getByUsername(username, user);
  }
}

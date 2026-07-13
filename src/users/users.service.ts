import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, User } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { JwtPayload } from '../auth/jwt-payload.interface';
import { PrismaService } from '../prisma/prisma.service';
import { ImportSummaryDto } from './dto/import-summary.dto';
import { UserResponseDto } from './dto/user-response.dto';

const BCRYPT_ROUNDS = 10;

const REQUIRED_STRING_FIELDS = [
  'firstName',
  'lastName',
  'city',
  'country',
  'avatar',
  'company',
  'jobPosition',
  'mobile',
  'username',
  'email',
  'password',
] as const;

type ImportRecord = Record<(typeof REQUIRED_STRING_FIELDS)[number], string> & {
  birthDate: string;
  role: string;
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async importUsers(file?: Express.Multer.File): Promise<ImportSummaryDto> {
    if (!file) {
      throw new BadRequestException('Le champ "file" est requis');
    }

    let records: unknown;
    try {
      records = JSON.parse(file.buffer.toString('utf-8'));
    } catch {
      throw new BadRequestException(
        "Le fichier fourni n'est pas un JSON valide",
      );
    }
    if (!Array.isArray(records)) {
      throw new BadRequestException(
        "Le fichier doit contenir un tableau d'utilisateurs",
      );
    }

    let imported = 0;
    for (const record of records) {
      try {
        const user = this.validateRecord(record);
        await this.prisma.user.create({
          data: {
            ...user,
            birthDate: new Date(user.birthDate),
            password: await bcrypt.hash(user.password, BCRYPT_ROUNDS),
          },
        });
        imported++;
      } catch (error) {
        // P2002 : contrainte unique violée (email ou username en doublon)
        const isDuplicate =
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002';
        const isInvalid = error instanceof BadRequestException;
        if (!isDuplicate && !isInvalid) {
          throw error;
        }
      }
    }

    return {
      total: records.length,
      imported,
      notImported: records.length - imported,
    };
  }

  async getMe(requester: JwtPayload): Promise<UserResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { email: requester.email },
    });
    if (!user) {
      throw new NotFoundException('Utilisateur introuvable');
    }
    return this.toResponse(user);
  }

  async getByUsername(
    username: string,
    requester: JwtPayload,
  ): Promise<UserResponseDto> {
    if (requester.role !== 'admin' && requester.username !== username) {
      throw new ForbiddenException(
        'Accès refusé : vous ne pouvez consulter que votre propre profil',
      );
    }

    const user = await this.prisma.user.findUnique({ where: { username } });
    if (!user) {
      throw new NotFoundException(`Utilisateur "${username}" introuvable`);
    }
    return this.toResponse(user);
  }

  private validateRecord(record: unknown): ImportRecord {
    if (typeof record !== 'object' || record === null) {
      throw new BadRequestException('Enregistrement invalide');
    }
    const candidate = record as Record<string, unknown>;

    for (const field of REQUIRED_STRING_FIELDS) {
      if (typeof candidate[field] !== 'string' || candidate[field] === '') {
        throw new BadRequestException(`Champ "${field}" manquant ou invalide`);
      }
    }
    if (
      typeof candidate.birthDate !== 'string' ||
      Number.isNaN(Date.parse(candidate.birthDate))
    ) {
      throw new BadRequestException('Champ "birthDate" manquant ou invalide');
    }
    if (candidate.role !== 'admin' && candidate.role !== 'user') {
      throw new BadRequestException('Champ "role" doit être "admin" ou "user"');
    }

    return candidate as ImportRecord;
  }

  private toResponse(user: User): UserResponseDto {
    const { password: _password, ...safe } = user;
    return safe;
  }
}

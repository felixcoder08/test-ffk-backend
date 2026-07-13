import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { JwtPayload } from '../auth/jwt-payload.interface';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from './users.service';

const validRecord = {
  firstName: 'Awa',
  lastName: 'Kone',
  birthDate: '1992-04-17',
  city: 'Abidjan',
  country: 'CI',
  avatar: 'https://example.com/avatar.png',
  company: 'FFK',
  jobPosition: 'Developer',
  mobile: '+2250700000001',
  username: 'awa.kone',
  email: 'awa.kone@example.ci',
  password: 'secret123',
  role: 'user',
};

const storedUser = {
  id: '5f1c7f2e-9d4a-4b8e-a1c3-2e6b8d9f0a11',
  ...validRecord,
  birthDate: new Date('1992-04-17'),
  password: '$2a$10$hash',
  createdAt: new Date('2026-01-01'),
};

function makeFile(content: unknown): Express.Multer.File {
  return {
    buffer: Buffer.from(
      typeof content === 'string' ? content : JSON.stringify(content),
    ),
  } as Express.Multer.File;
}

function duplicateError(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
    code: 'P2002',
    clientVersion: 'test',
  });
}

describe('UsersService', () => {
  let service: UsersService;
  let prisma: { user: { create: jest.Mock; findUnique: jest.Mock } };

  beforeEach(async () => {
    prisma = { user: { create: jest.fn(), findUnique: jest.fn() } };

    const moduleRef = await Test.createTestingModule({
      providers: [UsersService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = moduleRef.get(UsersService);
  });

  describe('importUsers', () => {
    it('importe les enregistrements valides et retourne le résumé', async () => {
      prisma.user.create.mockResolvedValue(storedUser);

      const summary = await service.importUsers(
        makeFile([
          validRecord,
          { ...validRecord, username: 'x', email: 'x@y.z' },
        ]),
      );

      expect(summary).toEqual({ total: 2, imported: 2, notImported: 0 });
    });

    it('hache le mot de passe avant stockage', async () => {
      prisma.user.create.mockResolvedValue(storedUser);

      await service.importUsers(makeFile([validRecord]));

      const [[{ data }]] = prisma.user.create.mock.calls as [
        [{ data: { password: string } }],
      ];
      expect(data.password).not.toBe(validRecord.password);
      expect(data.password).toMatch(/^\$2[aby]\$/); // format bcrypt
    });

    it('compte les doublons comme non importés sans interrompre le lot', async () => {
      prisma.user.create
        .mockResolvedValueOnce(storedUser)
        .mockRejectedValueOnce(duplicateError())
        .mockResolvedValueOnce(storedUser);

      const summary = await service.importUsers(
        makeFile([validRecord, validRecord, validRecord]),
      );

      expect(summary).toEqual({ total: 3, imported: 2, notImported: 1 });
    });

    it('compte les enregistrements invalides comme non importés', async () => {
      prisma.user.create.mockResolvedValue(storedUser);
      const invalid = { ...validRecord, role: 'superadmin' };

      const summary = await service.importUsers(
        makeFile([validRecord, invalid]),
      );

      expect(summary).toEqual({ total: 2, imported: 1, notImported: 1 });
    });

    it('rejette un fichier qui ne contient pas du JSON valide', async () => {
      await expect(service.importUsers(makeFile('not-json'))).rejects.toThrow(
        BadRequestException,
      );
    });

    it("rejette un JSON qui n'est pas un tableau", async () => {
      await expect(
        service.importUsers(makeFile({ hello: 'world' })),
      ).rejects.toThrow("Le fichier doit contenir un tableau d'utilisateurs");
    });

    it("rejette l'absence de fichier", async () => {
      await expect(service.importUsers(undefined)).rejects.toThrow(
        'Le champ "file" est requis',
      );
    });
  });

  describe('getMe', () => {
    const requester: JwtPayload = {
      sub: storedUser.id,
      email: storedUser.email,
      username: storedUser.username,
      role: 'user',
    };

    it('retourne le profil sans le mot de passe', async () => {
      prisma.user.findUnique.mockResolvedValue(storedUser);

      const profile = await service.getMe(requester);

      expect(profile.email).toBe(storedUser.email);
      expect(profile).not.toHaveProperty('password');
    });

    it("lève 404 si l'utilisateur du token n'existe plus", async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.getMe(requester)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getByUsername', () => {
    const admin: JwtPayload = {
      sub: '0a2b4c6d-8e0f-4a2b-9c1d-3e5f7a9b1c2d',
      email: 'admin@example.ci',
      username: 'admin',
      role: 'admin',
    };
    const user: JwtPayload = {
      sub: storedUser.id,
      email: storedUser.email,
      username: storedUser.username,
      role: 'user',
    };

    it("permet à un admin de consulter n'importe quel profil", async () => {
      prisma.user.findUnique.mockResolvedValue(storedUser);

      const profile = await service.getByUsername('awa.kone', admin);

      expect(profile.username).toBe('awa.kone');
      expect(profile).not.toHaveProperty('password');
    });

    it('permet à un user de consulter son propre profil', async () => {
      prisma.user.findUnique.mockResolvedValue(storedUser);

      await expect(
        service.getByUsername('awa.kone', user),
      ).resolves.toBeDefined();
    });

    it("interdit à un user de consulter le profil d'un autre", async () => {
      await expect(service.getByUsername('someone.else', user)).rejects.toThrow(
        ForbiddenException,
      );
      expect(prisma.user.findUnique).not.toHaveBeenCalled();
    });

    it('lève 404 pour un username inconnu', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.getByUsername('ghost', admin)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});

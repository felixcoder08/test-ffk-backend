import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: { user: { findFirst: jest.Mock } };
  let jwtService: { signAsync: jest.Mock };

  const storedUser = {
    id: '5f1c7f2e-9d4a-4b8e-a1c3-2e6b8d9f0a11',
    email: 'awa.kone@example.ci',
    username: 'awa.kone',
    role: 'user',
    password: bcrypt.hashSync('secret123', 10),
  };

  beforeEach(async () => {
    prisma = { user: { findFirst: jest.fn() } };
    jwtService = { signAsync: jest.fn().mockResolvedValue('signed-jwt') };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
  });

  it('retourne un accessToken pour des identifiants valides', async () => {
    prisma.user.findFirst.mockResolvedValue(storedUser);

    const result = await service.login({
      username: 'awa.kone',
      password: 'secret123',
    });

    expect(result).toEqual({ accessToken: 'signed-jwt' });
    expect(jwtService.signAsync).toHaveBeenCalledWith(
      expect.objectContaining({ email: storedUser.email }),
    );
  });

  it("accepte l'email comme identifiant de connexion", async () => {
    prisma.user.findFirst.mockResolvedValue(storedUser);

    await service.login({
      username: 'awa.kone@example.ci',
      password: 'secret123',
    });

    expect(prisma.user.findFirst).toHaveBeenCalledWith({
      where: {
        OR: [
          { username: 'awa.kone@example.ci' },
          { email: 'awa.kone@example.ci' },
        ],
      },
    });
  });

  it('rejette un mot de passe incorrect', async () => {
    prisma.user.findFirst.mockResolvedValue(storedUser);

    await expect(
      service.login({ username: 'awa.kone', password: 'wrong' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejette un utilisateur inconnu avec le même message', async () => {
    prisma.user.findFirst.mockResolvedValue(null);

    await expect(
      service.login({ username: 'ghost', password: 'whatever' }),
    ).rejects.toThrow('Informations de connexion invalides');
  });
});

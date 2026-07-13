import { UserGeneratorService } from './user-generator.service';

describe('UserGeneratorService', () => {
  const service = new UserGeneratorService();

  it('génère exactement le nombre demandé', () => {
    expect(service.generate(25)).toHaveLength(25);
  });

  it('génère des utilisateurs conformes au format attendu', () => {
    const [user] = service.generate(1);
    const anyString = expect.any(String) as string;

    expect(user).toEqual(
      expect.objectContaining({
        firstName: anyString,
        lastName: anyString,
        city: anyString,
        avatar: anyString,
        company: anyString,
        jobPosition: anyString,
        mobile: anyString,
        username: anyString,
        email: expect.stringContaining('@') as string,
      }),
    );
    expect(user.birthDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(user.country).toMatch(/^[A-Z]{2}$/);
  });

  it('génère des mots de passe entre 6 et 10 caractères', () => {
    for (const user of service.generate(50)) {
      expect(user.password.length).toBeGreaterThanOrEqual(6);
      expect(user.password.length).toBeLessThanOrEqual(10);
    }
  });

  it('ne génère que les rôles "admin" ou "user"', () => {
    for (const user of service.generate(50)) {
      expect(['admin', 'user']).toContain(user.role);
    }
  });

  it("ne génère pas de doublons de username ni d'email dans un lot", () => {
    const users = service.generate(200);
    const usernames = new Set(users.map((u) => u.username.toLowerCase()));
    const emails = new Set(users.map((u) => u.email.toLowerCase()));

    expect(usernames.size).toBe(users.length);
    expect(emails.size).toBe(users.length);
  });
});

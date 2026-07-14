import { faker } from '@faker-js/faker';
import { Injectable } from '@nestjs/common';
import { GeneratedUserDto } from './dto/generated-user.dto';

@Injectable()
export class UserGeneratorService {
  generate(count: number): GeneratedUserDto[] {
    // Génère un tableau d'utilisateurs fictifs avec des données aléatoires, en s'assurant que les noms d'utilisateur et les emails sont uniques.
    const usedUsernames = new Set<string>();
    const usedEmails = new Set<string>();

    return Array.from({ length: count }, () => {
      const firstName = faker.person.firstName();
      const lastName = faker.person.lastName();

      let username = faker.internet.username({ firstName, lastName });
      while (usedUsernames.has(username.toLowerCase())) {
        username = `${username}${faker.number.int({ min: 1, max: 9999 })}`;
      }
      usedUsernames.add(username.toLowerCase());

      let email = faker.internet.email({ firstName, lastName });
      while (usedEmails.has(email.toLowerCase())) {
        email = faker.internet.email({
          firstName,
          lastName: `${lastName}${faker.number.int({ min: 1, max: 9999 })}`,
        });
      }
      usedEmails.add(email.toLowerCase());

      return {
        firstName,
        lastName,
        birthDate: faker.date
          .birthdate({ min: 18, max: 65, mode: 'age' })
          .toISOString()
          .slice(0, 10),
        city: faker.location.city(),
        country: faker.location.countryCode('alpha-2'),
        avatar: faker.image.avatar(),
        company: faker.company.name(),
        jobPosition: faker.person.jobTitle(),
        mobile: faker.phone.number({ style: 'international' }),
        username,
        email,
        password: faker.internet.password({
          length: faker.number.int({ min: 6, max: 10 }),
        }),
        role: faker.helpers.arrayElement(['admin', 'user']),
      };
    });
  }
}

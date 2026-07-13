import { Module } from '@nestjs/common';
import { UserGeneratorService } from './user-generator.service';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  controllers: [UsersController],
  providers: [UsersService, UserGeneratorService],
})
export class UsersModule {}

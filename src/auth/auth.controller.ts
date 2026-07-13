import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { TokenDto } from './dto/token.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Authentification',
    description:
      "Authentifie un utilisateur par username ou email et retourne un token JWT contenant l'email de l'utilisateur.",
  })
  @ApiResponse({ status: 200, type: TokenDto })
  @ApiResponse({
    status: 401,
    description: 'Informations de connexion invalides',
  })
  login(@Body() dto: LoginDto): Promise<TokenDto> {
    return this.authService.login(dto);
  }
}

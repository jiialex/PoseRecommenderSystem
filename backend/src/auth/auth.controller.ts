import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';

@ApiTags('Authentication')
@Controller('api/v1/auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('register')
  register(@Body() body: Record<string, unknown>) {
    return this.auth.register(body);
  }

  @Post('login')
  login(@Body() body: Record<string, unknown>) {
    return this.auth.login(body);
  }

  @Post('logout')
  logout() {
    return { loggedOut: true };
  }
}

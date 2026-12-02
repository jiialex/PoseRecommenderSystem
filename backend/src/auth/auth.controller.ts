import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';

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

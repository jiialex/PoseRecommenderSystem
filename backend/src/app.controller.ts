import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Health')
@Controller()
export class AppController {
  @Get()
  root() {
    return {
      name: 'POSELY API',
      status: 'online',
      frontend: 'http://localhost:3000',
      endpoints: {
        poses: '/api/v1/poses',
        recommendations: '/api/v1/recommendations',
        login: '/api/v1/auth/login',
        register: '/api/v1/auth/register',
      },
    };
  }
}

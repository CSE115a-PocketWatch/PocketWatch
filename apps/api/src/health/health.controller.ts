import { Controller, Get } from '@nestjs/common';

// Lets the hosting service check that the API is running. No sign-in needed.
@Controller('health')
export class HealthController {
  @Get()
  check(): { status: string } {
    return { status: 'ok' };
  }
}

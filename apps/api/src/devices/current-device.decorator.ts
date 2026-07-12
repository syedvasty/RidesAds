import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthenticatedDevice } from './device-auth.guard';
export const CurrentDevice = createParamDecorator((_data: unknown, context: ExecutionContext): AuthenticatedDevice => context.switchToHttp().getRequest<{ device: AuthenticatedDevice }>().device);

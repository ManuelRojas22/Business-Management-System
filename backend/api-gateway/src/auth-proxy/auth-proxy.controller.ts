import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  Res,
  HttpCode,
  HttpStatus,
  BadGatewayException,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AuthProxyService } from './auth-proxy.service';
import { JwtAuthGuard } from './jwt-auth.guard';

@ApiTags('auth')
@Controller('auth')
export class AuthProxyController {
  constructor(private readonly proxyService: AuthProxyService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  async register(
    @Body() body: unknown,
    @Res() res: Response,
  ): Promise<void> {
    await this.proxyRequest('POST', '/auth/register', body, res);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login user' })
  async login(
    @Body() body: unknown,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    await this.proxyRequest('POST', '/auth/login', body, res, req.headers.cookie);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  async refresh(
    @Body() body: unknown,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    await this.proxyRequest('POST', '/auth/refresh', body, res, req.headers.cookie);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout user' })
  async logout(
    @Body() body: unknown,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    await this.proxyRequest('POST', '/auth/logout', body, res, req.headers.cookie);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile' })
  async me(
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    await this.proxyRequest('GET', '/auth/me', undefined, res, req.headers.cookie);
  }

  private async proxyRequest(
    method: string,
    path: string,
    body: unknown,
    res: Response,
    cookie?: string,
  ): Promise<void> {
    try {
      const headers: Record<string, string> = {};
      if (cookie) {
        headers.cookie = cookie;
      }

      const response = await this.proxyService.forwardRequest(method, path, body, headers);

      res.status(response.status);

      const excludedHeaders = ['content-length', 'transfer-encoding', 'connection'];
      Object.entries(response.headers).forEach(([key, value]) => {
        if (!excludedHeaders.includes(key.toLowerCase())) {
          res.setHeader(key, value);
        }
      });

      // Forward set-cookie headers
      const setCookie = response.headers['set-cookie'];
      if (setCookie) {
        const cookies = Array.isArray(setCookie) ? setCookie : [setCookie];
        cookies.forEach((cookie) => {
          res.append('set-cookie', cookie);
        });
      }

      res.json(response.data);
    } catch (error) {
      throw new BadGatewayException('Failed to connect to identity service', { cause: error });
    }
  }
}
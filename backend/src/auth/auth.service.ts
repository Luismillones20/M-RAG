import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
  ) {}

  async register(registerDto: RegisterDto) {
    const { email, password, company_id, role_id } = registerDto;

    const existingUser = await this.usersService.findByEmail(email, company_id);
    if (existingUser) {
      throw new BadRequestException('User with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await this.usersService.create({
      email,
      password_hash: hashedPassword,
      company_id,
      role_id,
    });

    const fullUser = await this.usersService.findById(user.id);
    const roleName = (fullUser as any)?.role?.name || '';

    const token = this.jwtService.sign({
      sub: user.id,
      email: user.email,
      company_id: user.company_id,
      role_id: user.role_id,
      role_name: roleName,
    });

    return {
      access_token: token,
      user: {
        id: user.id,
        email: user.email,
        company_id: user.company_id,
        role_id: user.role_id,
        role_name: roleName,
      },
    };
  }

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;

    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const fullUser = await this.usersService.findById(user.id);
    const roleName = (fullUser as any)?.role?.name || '';

    const token = this.jwtService.sign({
      sub: user.id,
      email: user.email,
      company_id: user.company_id,
      role_id: user.role_id,
      role_name: roleName,
    });

    return {
      access_token: token,
      user: {
        id: user.id,
        email: user.email,
        company_id: user.company_id,
        role_id: user.role_id,
        role_name: roleName,
      },
    };
  }

  validateToken(token: string) {
    return this.jwtService.verify(token);
  }
}

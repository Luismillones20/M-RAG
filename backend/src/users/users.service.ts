import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(userData: Partial<User>) {
    const user = this.usersRepository.create(userData);
    return this.usersRepository.save(user);
  }

  async findByEmail(email: string, company_id?: string) {
    const where: any = { email };
    if (company_id) {
      where.company_id = company_id;
    }
    return this.usersRepository.findOne({ where });
  }

  async findById(id: string) {
    return this.usersRepository.findOne({
      where: { id },
      relations: ['role', 'company'],
      // password_hash must never reach the client — this is exposed directly via GET /users/:id.
      select: {
        id: true,
        email: true,
        company_id: true,
        role_id: true,
        created_at: true,
        updated_at: true,
        role: true,
        company: true,
      },
    });
  }
}

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Company } from './entities/company.entity';

@Injectable()
export class CompaniesService {
  constructor(
    @InjectRepository(Company)
    private companiesRepository: Repository<Company>,
  ) {}

  async create(name: string) {
    const company = this.companiesRepository.create({ name });
    return this.companiesRepository.save(company);
  }

  async findAll() {
    return this.companiesRepository.find();
  }

  async findById(id: string) {
    return this.companiesRepository.findOne({
      where: { id },
      relations: ['roles', 'users'],
    });
  }
}

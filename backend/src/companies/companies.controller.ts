import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { CompaniesService } from './companies.service';

@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Post()
  async create(@Body() data: any) {
    return this.companiesService.create(data.name);
  }

  @Get()
  async findAll() {
    return this.companiesService.findAll();
  }
}

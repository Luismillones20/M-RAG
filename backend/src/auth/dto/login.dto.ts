import { IsEmail, IsString, IsOptional, IsUUID } from 'class-validator';

export class LoginDto {
  @IsEmail()
  declare email: string;

  @IsString()
  declare password: string;

  @IsOptional()
  @IsUUID()
  declare company_id?: string;
}

import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateTableDto {
  @ApiProperty({ example: 'Sufa-1' })
  @IsString()
  @IsNotEmpty()
  tableNumber: string;

  @ApiProperty({ required: false, example: 'Yozgi maydon' })
  @IsOptional()
  @IsString()
  hallName?: string;
}

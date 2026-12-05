import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

// Shared pagination and ordering for every list endpoint
export class PageQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  page: number = 0;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  size: number = 10;

  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  order: 'ASC' | 'DESC' = 'ASC';
}

export class ListReferencesDto extends PageQueryDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  sourceType?: string;

  @IsOptional()
  @IsIn(['title', 'publicationYear'])
  sortBy: 'title' | 'publicationYear' = 'title';
}

export class ListCropsDto extends PageQueryDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsIn(['nameAr', 'nameEn'])
  sortBy: 'nameAr' | 'nameEn' = 'nameAr';
}

export class ListLandmarksDto extends PageQueryDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsIn(['name', 'type'])
  sortBy: 'name' | 'type' = 'name';
}

export class ListHeritageDto extends PageQueryDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsIn(['name', 'category'])
  sortBy: 'name' | 'category' = 'name';
}

export class ListEventsDto extends PageQueryDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  fromYear?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  toYear?: number;

  @IsOptional()
  @IsIn(['startYear', 'title'])
  sortBy: 'startYear' | 'title' = 'startYear';
}
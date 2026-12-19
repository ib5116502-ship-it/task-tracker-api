import { IsEnum, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { TaskStatus } from '../task-status.enum';

export class TasksQueryDto extends PaginationQueryDto {
  /** Фильтр по статусу */
  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;
}

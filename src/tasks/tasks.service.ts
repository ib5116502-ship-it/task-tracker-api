import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { promises as fs } from 'fs';
import { join } from 'path';
import { Repository } from 'typeorm';
import { Attachment } from '../attachments/attachment.entity';
import { paginate } from '../common/dto/pagination-query.dto';
import { CreateTaskDto } from './dto/create-task.dto';
import { TasksQueryDto } from './dto/tasks-query.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { Task } from './task.entity';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(
    @InjectRepository(Task) private readonly tasks: Repository<Task>,
    @InjectRepository(Attachment) private readonly attachments: Repository<Attachment>,
    private readonly config: ConfigService,
  ) {}

  create(userId: number, dto: CreateTaskDto) {
    return this.tasks.save(this.tasks.create({ ...dto, authorId: userId }));
  }

  async findAll(userId: number, q: TasksQueryDto) {
    const [data, total] = await this.tasks.findAndCount({
      where: { authorId: userId, ...(q.status ? { status: q.status } : {}) },
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    });
    return paginate(data, total, q.page, q.limit);
  }

  async findOne(id: number, userId: number) {
    const task = await this.tasks.findOne({ where: { id }, relations: { attachments: true } });
    return this.assertOwner(task, userId);
  }

  /** Находит задачу и проверяет, что она принадлежит пользователю (404 / 403) */
  async findOwned(id: number, userId: number) {
    const task = await this.tasks.findOne({ where: { id } });
    return this.assertOwner(task, userId);
  }

  async update(id: number, userId: number, dto: UpdateTaskDto) {
    const task = await this.findOwned(id, userId);
    Object.assign(task, dto);
    return this.tasks.save(task);
  }

  async remove(id: number, userId: number) {
    const task = await this.findOwned(id, userId);
    const files = await this.attachments.find({ where: { taskId: id } });
    await this.tasks.remove(task); // вложения удалятся каскадом в БД
    const dir = this.config.get('UPLOAD_DIR') || 'uploads';
    await Promise.all(
      files.map((f) =>
        fs.unlink(join(dir, f.filename)).catch((e) => this.logger.warn(`Не удалось удалить файл ${f.filename}: ${e.message}`)),
      ),
    );
  }

  private assertOwner(task: Task | null, userId: number): Task {
    if (!task) throw new NotFoundException('Задача не найдена');
    if (task.authorId !== userId) throw new ForbiddenException('Это не ваша задача');
    return task;
  }
}

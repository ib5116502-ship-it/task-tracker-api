import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { promises as fs } from 'fs';
import { join } from 'path';
import { Repository } from 'typeorm';
import { paginate, PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { TasksService } from '../tasks/tasks.service';
import { Attachment } from './attachment.entity';

@Injectable()
export class AttachmentsService {
  private readonly logger = new Logger(AttachmentsService.name);
  private readonly dir: string;

  constructor(
    @InjectRepository(Attachment) private readonly repo: Repository<Attachment>,
    private readonly tasks: TasksService,
    config: ConfigService,
  ) {
    this.dir = config.get('UPLOAD_DIR') || 'uploads';
  }

  pathOf(a: Attachment) {
    return join(this.dir, a.filename);
  }

  async upload(taskId: number, userId: number, file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Файл не передан (поле "file")');
    try {
      await this.tasks.findOwned(taskId, userId);
    } catch (e) {
      await this.removeFile(file.filename); // Multer уже сохранил файл — убираем
      throw e;
    }
    // Multer отдаёт имя в latin1 — возвращаем нормальную кодировку (кириллица)
    const originalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
    return this.repo.save(
      this.repo.create({ originalName, filename: file.filename, mimeType: file.mimetype, size: file.size, taskId }),
    );
  }

  async findByTask(taskId: number, userId: number, q: PaginationQueryDto) {
    await this.tasks.findOwned(taskId, userId);
    const [data, total] = await this.repo.findAndCount({
      where: { taskId },
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    });
    return paginate(data, total, q.page, q.limit);
  }

  async findOwned(id: number, userId: number) {
    const a = await this.repo.findOne({ where: { id }, relations: { task: true } });
    if (!a) throw new NotFoundException('Вложение не найдено');
    if (a.task.authorId !== userId) throw new ForbiddenException('Это не ваше вложение');
    return a;
  }

  async remove(id: number, userId: number) {
    const a = await this.findOwned(id, userId);
    await this.repo.delete(id);
    await this.removeFile(a.filename);
  }

  private async removeFile(filename: string) {
    await fs.unlink(join(this.dir, filename)).catch((e) => this.logger.warn(`Не удалось удалить ${filename}: ${e.message}`));
  }
}

import { BadRequestException, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { TypeOrmModule } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { existsSync, mkdirSync } from 'fs';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { TasksModule } from '../tasks/tasks.module';
import { Attachment } from './attachment.entity';
import { AttachmentsController } from './attachments.controller';
import { AttachmentsService } from './attachments.service';

const ALLOWED_MIME = new Set([
  'image/png', 'image/jpeg', 'image/gif', 'image/webp',
  'application/pdf', 'text/plain', 'application/zip',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

@Module({
  imports: [
    TypeOrmModule.forFeature([Attachment]),
    TasksModule,
    MulterModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const dir = config.get('UPLOAD_DIR') || 'uploads';
        if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
        return {
          storage: diskStorage({
            destination: dir,
            filename: (_req, file, cb) => cb(null, randomUUID() + extname(file.originalname).toLowerCase()),
          }),
          limits: { fileSize: Number(config.get('MAX_FILE_SIZE_MB') || 5) * 1024 * 1024, files: 1 },
          fileFilter: (_req, file, cb) =>
            ALLOWED_MIME.has(file.mimetype)
              ? cb(null, true)
              : cb(new BadRequestException(`Тип файла ${file.mimetype} не разрешён`), false),
        };
      },
    }),
  ],
  controllers: [AttachmentsController],
  providers: [AttachmentsService],
})
export class AttachmentsModule {}

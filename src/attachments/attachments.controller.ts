import {
  Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Query, Res,
  UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { AttachmentsService } from './attachments.service';

@ApiTags('Attachments')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Нет или неверный JWT' })
@UseGuards(JwtAuthGuard)
@Controller()
export class AttachmentsController {
  constructor(private readonly attachments: AttachmentsService) {}

  @Post('tasks/:id/attachments')
  @ApiOperation({ summary: 'Загрузить файл к задаче (multipart, поле "file")' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: { type: 'object', required: ['file'], properties: { file: { type: 'string', format: 'binary' } } },
  })
  @UseInterceptors(FileInterceptor('file'))
  upload(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) taskId: number,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.attachments.upload(taskId, user.id, file);
  }

  @Get('tasks/:id/attachments')
  @ApiOperation({ summary: 'Список вложений задачи (пагинация)' })
  list(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) taskId: number, @Query() query: PaginationQueryDto) {
    return this.attachments.findByTask(taskId, user.id, query);
  }

  @Get('attachments/:id/download')
  @ApiOperation({ summary: 'Скачать вложение' })
  async download(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number, @Res() res: Response) {
    const a = await this.attachments.findOwned(id, user.id);
    res.download(this.attachments.pathOf(a), a.originalName);
  }

  @Delete('attachments/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Удалить вложение' })
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.attachments.remove(id, user.id);
  }
}

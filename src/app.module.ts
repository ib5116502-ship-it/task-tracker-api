import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AttachmentsModule } from './attachments/attachments.module';
import { AuthModule } from './auth/auth.module';
import { buildDbOptions } from './database/db.config';
import { TasksModule } from './tasks/tasks.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({ ...buildDbOptions(process.env), migrationsRun: true, autoLoadEntities: true }),
    }),
    UsersModule,
    AuthModule,
    TasksModule,
    AttachmentsModule,
  ],
})
export class AppModule {}

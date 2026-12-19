import 'dotenv/config';
import { DataSource } from 'typeorm';
import { buildDbOptions } from './db.config';

// Используется только TypeORM CLI (миграции)
export default new DataSource(buildDbOptions(process.env));

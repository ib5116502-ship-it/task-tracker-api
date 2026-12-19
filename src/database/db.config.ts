import { join } from 'path';
import { DataSourceOptions } from 'typeorm';

export function buildDbOptions(env: NodeJS.ProcessEnv): DataSourceOptions {
  const common = {
    entities: [join(__dirname, '..', '**', '*.entity{.ts,.js}')],
    migrations: [join(__dirname, 'migrations', '*{.ts,.js}')],
    synchronize: false,
  };

  if (env.DB_TYPE === 'sqlite') {
    return {
      // sql.js — SQLite на WebAssembly: не требует компиляции (Python/Visual Studio)
      type: 'sqljs',
      location: env.DB_SQLITE_PATH || 'database.sqlite',
      autoSave: true,
      ...common,
    };
  }

  return {
    type: 'postgres',
    host: env.DB_HOST || 'localhost',
    port: Number(env.DB_PORT) || 5432,
    username: env.DB_USER || 'postgres',
    password: env.DB_PASSWORD || 'postgres',
    database: env.DB_NAME || 'task_tracker',
    ...common,
  };
}

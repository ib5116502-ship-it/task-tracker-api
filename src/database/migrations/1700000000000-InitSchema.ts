import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class InitSchema1700000000000 implements MigrationInterface {
  name = 'InitSchema1700000000000';

  public async up(q: QueryRunner): Promise<void> {
    // Тип даты отличается между PostgreSQL и SQLite
    const ts = q.connection.options.type === 'postgres' ? 'timestamp' : 'datetime';
    const now = 'CURRENT_TIMESTAMP';
    const id = {
      name: 'id',
      type: 'integer',
      isPrimary: true,
      isGenerated: true,
      generationStrategy: 'increment' as const,
    };

    await q.createTable(
      new Table({
        name: 'users',
        columns: [
          id,
          { name: 'email', type: 'varchar', length: '255', isUnique: true },
          { name: 'password', type: 'varchar', length: '255' },
          { name: 'name', type: 'varchar', length: '100' },
          { name: 'createdAt', type: ts, default: now },
        ],
      }),
    );

    await q.createTable(
      new Table({
        name: 'tasks',
        columns: [
          id,
          { name: 'title', type: 'varchar', length: '200' },
          { name: 'description', type: 'text', isNullable: true },
          { name: 'status', type: 'varchar', length: '20', default: "'todo'" },
          { name: 'authorId', type: 'integer' },
          { name: 'createdAt', type: ts, default: now },
          { name: 'updatedAt', type: ts, default: now },
        ],
        indices: [{ name: 'IDX_tasks_author_status', columnNames: ['authorId', 'status'] }],
        foreignKeys: [
          {
            columnNames: ['authorId'],
            referencedTableName: 'users',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
        ],
      }),
    );

    await q.createTable(
      new Table({
        name: 'attachments',
        columns: [
          id,
          { name: 'originalName', type: 'varchar', length: '255' },
          { name: 'filename', type: 'varchar', length: '255' },
          { name: 'mimeType', type: 'varchar', length: '100' },
          { name: 'size', type: 'integer' },
          { name: 'taskId', type: 'integer' },
          { name: 'createdAt', type: ts, default: now },
        ],
        indices: [{ name: 'IDX_attachments_task', columnNames: ['taskId'] }],
        foreignKeys: [
          {
            columnNames: ['taskId'],
            referencedTableName: 'tasks',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
        ],
      }),
    );
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.dropTable('attachments');
    await q.dropTable('tasks');
    await q.dropTable('users');
  }
}

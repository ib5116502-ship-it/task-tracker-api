# Task Tracker API (NestJS)

Учебная практика, вариант 1 — трекер задач с вложениями.

**Стек:** NestJS 11, TypeORM, PostgreSQL (или SQLite для локальной разработки), JWT + Passport, Multer, class-validator, Swagger.

## Быстрый старт

```bash
npm install
cp .env.example .env        # при необходимости отредактируйте

# вариант А: PostgreSQL
docker compose up -d        # поднимет postgres на :5432

# вариант Б: SQLite (без Docker) — в .env поставьте DB_TYPE=sqlite

npm run migration:run       # применить миграции (также применяются автоматически при старте)
npm run start:dev
```

- API: http://localhost:3000
- Swagger: http://localhost:3000/docs (кнопка **Authorize** → вставить JWT)

## Переменные окружения

| Переменная | Описание | По умолчанию |
|---|---|---|
| `PORT` | порт API | 3000 |
| `DB_TYPE` | `postgres` или `sqlite` | postgres |
| `DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME` | параметры PostgreSQL | см. `.env.example` |
| `DB_SQLITE_PATH` | файл SQLite | database.sqlite |
| `JWT_SECRET` | секрет подписи JWT (**обязателен**) | — |
| `JWT_EXPIRES_IN` | время жизни токена | 1d |
| `UPLOAD_DIR` | папка для файлов | uploads |
| `MAX_FILE_SIZE_MB` | максимальный размер файла | 5 |

## Миграции

```bash
npm run migration:run        # применить
npm run migration:revert     # откатить последнюю
npm run migration:show       # статус
npm run migration:generate -- src/database/migrations/Name   # сгенерировать по изменениям entity
```

Начальная миграция написана через `QueryRunner`/`Table`, поэтому работает и на PostgreSQL, и на SQLite.

## Эндпоинты

| Метод | URL | Описание | Защита |
|---|---|---|---|
| POST | `/auth/register` | Регистрация, возвращает JWT | — |
| POST | `/auth/login` | Вход, возвращает JWT | — |
| POST | `/tasks` | Создать задачу | JWT |
| GET | `/tasks?page=&limit=&status=` | Свои задачи (пагинация, фильтр) | JWT |
| GET | `/tasks/:id` | Задача с вложениями | JWT |
| PATCH | `/tasks/:id` | Обновить свою задачу | JWT |
| DELETE | `/tasks/:id` | Удалить задачу (и её файлы) | JWT |
| POST | `/tasks/:id/attachments` | Загрузить файл (multipart, поле `file`) | JWT |
| GET | `/tasks/:id/attachments?page=&limit=` | Вложения задачи | JWT |
| GET | `/attachments/:id/download` | Скачать вложение (доп.) | JWT |
| DELETE | `/attachments/:id` | Удалить вложение | JWT |

Статусы задачи: `todo`, `in_progress`, `done`.
Формат списков: `{ "data": [...], "meta": { "total", "page", "limit", "totalPages" } }`.
Формат ошибок: `{ "statusCode", "error", "message", "path", "timestamp" }`.

## Структура

```
src/
  auth/         регистрация, логин, JwtStrategy, JwtAuthGuard
  users/        сущность User
  tasks/        сущность Task, CRUD, пагинация, фильтр
  attachments/  сущность Attachment, загрузка через Multer
  common/       пагинация, @CurrentUser, глобальный фильтр ошибок
  database/     конфиг БД, data-source для CLI, миграции
```

## Что учтено

- Пароли хешируются (bcrypt), хеш не возвращается из API (`select: false`).
- Чужая задача/вложение → `403`, несуществующая → `404`.
- Загрузка: белый список MIME-типов, лимит размера, уникальные имена на диске (uuid), корректная кириллица в имени.
- При удалении задачи или вложения файлы удаляются с диска.
- `ValidationPipe` с `whitelist` и `forbidNonWhitelisted`.

import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.table('activities', (table) => {
    table.string('reminder_time').nullable();   // "HH:MM" 24h
    table.integer('reminder_day').nullable();   // 0-6 for weekly, 1-31 for monthly
  });

  await knex.schema.table('todo_day_configs', (table) => {
    table.string('reminder_time').nullable();
    table.integer('reminder_repeat').notNullable().defaultTo(1); // repeat by default
  });

  await knex.schema.table('todo_date_configs', (table) => {
    table.string('reminder_time').nullable(); // always one-time
  });

  await knex.schema.table('todo_items', (table) => {
    table.string('reminder_time').nullable();
    table.integer('reminder_repeat').notNullable().defaultTo(0); // one-time by default
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.table('activities', (table) => {
    table.dropColumn('reminder_time');
    table.dropColumn('reminder_day');
  });

  await knex.schema.table('todo_day_configs', (table) => {
    table.dropColumn('reminder_time');
    table.dropColumn('reminder_repeat');
  });

  await knex.schema.table('todo_date_configs', (table) => {
    table.dropColumn('reminder_time');
  });

  await knex.schema.table('todo_items', (table) => {
    table.dropColumn('reminder_time');
    table.dropColumn('reminder_repeat');
  });
}

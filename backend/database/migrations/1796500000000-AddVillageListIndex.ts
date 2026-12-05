import { MigrationInterface, QueryRunner, TableIndex } from 'typeorm';

// The village list filters on deleted_at and orders by name_ar. Without this
// index MySQL reads and sorts the whole table for every page.
export class AddVillageListIndex1796500000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createIndex(
      'villages',
      new TableIndex({
        name: 'idx_villages_active_name',
        columnNames: ['deleted_at', 'name_ar'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropIndex('villages', 'idx_villages_active_name');
  }
}
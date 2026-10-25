import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateVillageCrops1760592000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'village_crops',
        columns: [
          { name: 'village_id', type: 'bigint', isPrimary: true },
          { name: 'crop_id', type: 'bigint', isPrimary: true },
          { name: 'notes', type: 'text', isNullable: true },
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'village_crops',
      new TableForeignKey({
        name: 'FK_village_crops_village',
        columnNames: ['village_id'],
        referencedTableName: 'villages',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );

    await queryRunner.createForeignKey(
      'village_crops',
      new TableForeignKey({
        name: 'FK_village_crops_crop',
        columnNames: ['crop_id'],
        referencedTableName: 'crops',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropForeignKey('village_crops', 'FK_village_crops_crop');
    await queryRunner.dropForeignKey('village_crops', 'FK_village_crops_village');
    await queryRunner.dropTable('village_crops', true);
  }
}
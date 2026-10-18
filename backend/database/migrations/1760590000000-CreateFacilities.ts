import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
} from 'typeorm';

export class CreateFacilities1760590000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'facilities',
        columns: [
          {
            name: 'id',
            type: 'bigint',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          { name: 'village_id', type: 'bigint', isNullable: false },
          { name: 'name', type: 'varchar', length: '200', isNullable: false },
          { name: 'type', type: 'varchar', length: '60', isNullable: false },
          { name: 'description', type: 'text', isNullable: true },
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'facilities',
      new TableForeignKey({
        name: 'FK_facilities_village',
        columnNames: ['village_id'],
        referencedTableName: 'villages',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropForeignKey('facilities', 'FK_facilities_village');
    await queryRunner.dropTable('facilities', true);
  }
}
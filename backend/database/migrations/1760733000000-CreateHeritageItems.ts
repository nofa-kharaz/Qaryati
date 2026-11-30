
import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreateHeritageItems1760733000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'heritage_items',
        columns: [
          {
            name: 'id',
            type: 'bigint',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'village_id',
            type: 'bigint',
            isNullable: false,
          },
          {
            name: 'name',
            type: 'varchar',
            length: '255',
            isNullable: false,
          },
          {
            name: 'category',
            type: 'varchar',
            length: '50',
            isNullable: false,
          },
          {
            name: 'description',
            type: 'text',
            isNullable: false,
          },
          {
            name: 'reference_id',
            type: 'bigint',
            isNullable: true,
          },
        ],
      }),
    );

    await queryRunner.createIndex(
      'heritage_items',
      new TableIndex({
        name: 'IDX_heritage_items_village_category',
        columnNames: ['village_id', 'category'],
      }),
    );

    await queryRunner.createForeignKey(
      'heritage_items',
      new TableForeignKey({
        name: 'FK_heritage_items_village',
        columnNames: ['village_id'],
        referencedTableName: 'villages',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );

    await queryRunner.createForeignKey(
      'heritage_items',
      new TableForeignKey({
        name: 'FK_heritage_items_reference',
        columnNames: ['reference_id'],
        referencedTableName: 'references',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('heritage_items');
  }
}

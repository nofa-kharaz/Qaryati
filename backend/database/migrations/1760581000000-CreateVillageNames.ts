
import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
} from 'typeorm';

export class CreateVillageNames1760581000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'village_names',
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
            length: '150',
            isNullable: false,
          },
          {
            name: 'language_code',
            type: 'varchar',
            length: '10',
            isNullable: true,
          },
          {
            name: 'name_type',
            type: 'varchar',
            length: '30',
            isNullable: false,
          },
          {
            name: 'valid_from_year',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'valid_to_year',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'reference_id',
            type: 'bigint',
            isNullable: true,
          },
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'village_names',
      new TableForeignKey({
        name: 'FK_village_names_village',
        columnNames: ['village_id'],
        referencedTableName: 'villages',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );

    await queryRunner.createForeignKey(
      'village_names',
      new TableForeignKey({
        name: 'FK_village_names_reference',
        columnNames: ['reference_id'],
        referencedTableName: 'references',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('village_names', true);
  }
}


import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreateHistoricalEvents1760731000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'historical_events',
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
          },
          {
            name: 'title',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'description',
            type: 'text',
          },
          {
            name: 'start_year',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'end_year',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'period_label',
            type: 'varchar',
            length: '150',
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

    await queryRunner.createIndex(
      'historical_events',
      new TableIndex({
        name: 'IDX_historical_events_village_year',
        columnNames: ['village_id', 'start_year'],
      }),
    );

    await queryRunner.createForeignKey(
      'historical_events',
      new TableForeignKey({
        columnNames: ['village_id'],
        referencedTableName: 'villages',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );

    await queryRunner.createForeignKey(
      'historical_events',
      new TableForeignKey({
        columnNames: ['reference_id'],
        referencedTableName: 'references',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('historical_events');
  }
}

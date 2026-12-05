import { MigrationInterface, QueryRunner, TableIndex } from 'typeorm';

export class AddPopulationIndexes1760740000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createIndex(
      'population_records',
      new TableIndex({
        name: 'IDX_population_village_year',
        columnNames: ['village_id', 'year'],
      }),
    );

    await queryRunner.createIndex(
      'population_records',
      new TableIndex({
        name: 'UQ_population_village_year_reference',
        columnNames: ['village_id', 'year', 'reference_id'],
        isUnique: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropIndex(
      'population_records',
      'UQ_population_village_year_reference',
    );
    await queryRunner.dropIndex(
      'population_records',
      'IDX_population_village_year',
    );
  }
}
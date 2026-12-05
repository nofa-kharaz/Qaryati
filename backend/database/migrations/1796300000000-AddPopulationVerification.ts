import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddPopulationVerification1796300000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumns('population_records', [
      new TableColumn({
        name: 'status',
        type: 'varchar',
        length: '20',
        isNullable: false,
        default: "'PENDING'",
      }),
      new TableColumn({
        name: 'verified_by',
        type: 'bigint',
        isNullable: true,
      }),
      new TableColumn({
        name: 'verified_at',
        type: 'datetime',
        isNullable: true,
      }),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('population_records', 'verified_at');
    await queryRunner.dropColumn('population_records', 'verified_by');
    await queryRunner.dropColumn('population_records', 'status');
  }
}

import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreateLandmarks1760732000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'landmarks',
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
            name: 'name',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'type',
            type: 'varchar',
            length: '50',
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'location_description',
            type: 'text',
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
      'landmarks',
      new TableIndex({
        name: 'IDX_landmarks_village_type',
        columnNames: ['village_id', 'type'],
      }),
    );

    await queryRunner.createForeignKey(
      'landmarks',
      new TableForeignKey({
        columnNames: ['village_id'],
        referencedTableName: 'villages',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );

    await queryRunner.createForeignKey(
      'landmarks',
      new TableForeignKey({
        columnNames: ['reference_id'],
        referencedTableName: 'references',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('landmarks');
  }
}

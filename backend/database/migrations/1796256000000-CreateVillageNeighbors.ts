
import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreateVillageNeighbors1796256000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'village_neighbors',
        columns: [
          {
            name: 'village_id',
            type: 'bigint',
            isPrimary: true,
          },
          {
            name: 'neighbor_village_id',
            type: 'bigint',
            isPrimary: true,
          },
          {
            name: 'created_at',
            type: 'datetime',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    await queryRunner.createIndex(
      'village_neighbors',
      new TableIndex({
        name: 'IDX_VILLAGE_NEIGHBORS_NEIGHBOR',
        columnNames: ['neighbor_village_id'],
      }),
    );

    await queryRunner.createForeignKey(
      'village_neighbors',
      new TableForeignKey({
        columnNames: ['village_id'],
        referencedTableName: 'villages',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createForeignKey(
      'village_neighbors',
      new TableForeignKey({
        columnNames: ['neighbor_village_id'],
        referencedTableName: 'villages',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('village_neighbors', true);
  }
}

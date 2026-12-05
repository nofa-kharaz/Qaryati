import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateNearbyCities1796400000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'village_nearby_cities',
        columns: [
          {
            name: 'id',
            type: 'bigint',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          { name: 'village_id', type: 'bigint' },
          { name: 'name_ar', type: 'varchar', length: '150' },
          { name: 'name_en', type: 'varchar', length: '150', isNullable: true },
          {
            name: 'distance_km',
            type: 'decimal',
            precision: 6,
            scale: 2,
            isNullable: true,
          },
        ],
        uniques: [
          {
            name: 'UQ_nearby_city_village_name',
            columnNames: ['village_id', 'name_ar'],
          },
        ],
        foreignKeys: [
          {
            columnNames: ['village_id'],
            referencedTableName: 'villages',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('village_nearby_cities');
  }
}
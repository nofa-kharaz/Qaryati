
import {
  Entity,
  PrimaryColumn,
  CreateDateColumn,
} from 'typeorm';

@Entity('village_neighbors')
export class VillageNeighbor {
  @PrimaryColumn({ name: 'village_id', type: 'bigint' })
  villageId: string;

  @PrimaryColumn({
    name: 'neighbor_village_id',
    type: 'bigint',
  })
  neighborVillageId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

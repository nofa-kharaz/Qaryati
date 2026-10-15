
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Reference } from './references.entity';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class ReferencesService {
  constructor(
    @InjectRepository(Reference)
    private readonly referencesRepository: Repository<Reference>,
    private readonly auditService: AuditService,
    private readonly dataSource: DataSource,
  ) {}

  // CREATE - Add reference with Audit
  async create(data: {
    title: string;
    author?: string;
    sourceType: string;
    url?: string;
    publicationYear?: number;
  }): Promise<Reference> {
    if (!data.title?.trim() || !data.sourceType?.trim()) {
      throw new BadRequestException(
        'Title and source type are required',
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Reference);

      const reference = repository.create({
        title: data.title.trim(),
        author: data.author ?? null,
        sourceType: data.sourceType.trim(),
        url: data.url ?? null,
        publicationYear: data.publicationYear ?? null,
      });

      const saved = await repository.save(reference);

      await this.auditService.logChange(
        {
          actorId: null,
          entityType: 'references',
          entityId: saved.id,
          action: 'CREATE',
          changeDetails: {
            title: saved.title,
            sourceType: saved.sourceType,
          },
        },
        manager,
      );

      return saved;
    });
  }

  // READ - Get all references
  async findAll(): Promise<Reference[]> {
    return this.referencesRepository.find();
  }

  // READ - Get one reference
  async findOne(id: string): Promise<Reference> {
    const reference = await this.referencesRepository.findOneBy({ id });

    if (!reference) {
      throw new NotFoundException('Reference not found');
    }

    return reference;
  }

  // UPDATE - Modify reference with Audit
  async update(
    id: string,
    data: Partial<
      Pick<
        Reference,
        'title' | 'author' | 'sourceType' | 'url' | 'publicationYear'
      >
    >,
  ): Promise<Reference> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Reference);

      const reference = await repository.findOneBy({ id });

      if (!reference) {
        throw new NotFoundException('Reference not found');
      }

      const before = {
        title: reference.title,
        author: reference.author,
        sourceType: reference.sourceType,
        url: reference.url,
        publicationYear: reference.publicationYear,
      };

      if (data.title !== undefined && !data.title?.trim()) {
        throw new BadRequestException('Title cannot be empty');
      }

      if (data.sourceType !== undefined && !data.sourceType?.trim()) {
        throw new BadRequestException('Source type cannot be empty');
      }

      Object.assign(reference, data);

      const updated = await repository.save(reference);

      await this.auditService.logChange(
        {
          actorId: null,
          entityType: 'references',
          entityId: id,
          action: 'UPDATE',
          changeDetails: {
            before,
            after: {
              title: updated.title,
              author: updated.author,
              sourceType: updated.sourceType,
              url: updated.url,
              publicationYear: updated.publicationYear,
            },
          },
        },
        manager,
      );

      return updated;
    });
  }

  // DELETE - Remove reference with Audit
  async remove(id: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Reference);

      const reference = await repository.findOneBy({ id });

      if (!reference) {
        throw new NotFoundException('Reference not found');
      }

      const before = {
        title: reference.title,
        sourceType: reference.sourceType,
      };

      await repository.remove(reference);

      await this.auditService.logChange(
        {
          actorId: null,
          entityType: 'references',
          entityId: id,
          action: 'DELETE',
          changeDetails: { before },
        },
        manager,
      );
    });
  }
}

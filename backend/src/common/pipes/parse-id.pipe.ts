import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';

@Injectable()
export class ParseIdPipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata) {
    const isIdParam =
      metadata.type === 'param' && /(^id|Id)$/.test(metadata.data ?? '');

    if (isIdParam && !/^[1-9]\d{0,17}$/.test(String(value))) {
      throw new BadRequestException(`${metadata.data} must be a positive integer`);
    }
    return value;
  }
}
import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { diskStorage } from 'multer';
import { extname } from 'path';

/**
 * Disk storage for uploaded dish images. Files land in ./uploads and are served
 * statically at /uploads/<name> (see main.ts). A UUID filename avoids clashes;
 * only images up to 5 MB are accepted.
 */
export const imageMulterOptions = {
  storage: diskStorage({
    destination: './uploads',
    filename: (_req, file, cb) =>
      cb(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (
    _req: unknown,
    file: { mimetype: string },
    cb: (error: Error | null, acceptFile: boolean) => void,
  ) => {
    if (!/^image\/(jpe?g|png|webp)$/.test(file.mimetype)) {
      return cb(
        new BadRequestException('Faqat rasm (jpg, png, webp) yuklash mumkin'),
        false,
      );
    }
    cb(null, true);
  },
};

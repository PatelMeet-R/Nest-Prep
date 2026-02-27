import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { v2 as cloudinary } from 'cloudinary';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import { PrismaService } from 'src/prisma/prisma.service';
@Injectable()
export class FileUploadService {
  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    cloudinary.config({
      cloud_name: this.config.get<string>('CLOUDINARY_CLOUD_NAME'),
      api_key: this.config.get<string>('CLOUDINARY_API_KEY'),
      api_secret: this.config.get<string>('CLOUDINARY_API_SECRET'),
    });
  }
  async uploadFile(file: Express.Multer.File) {
    try {
      const uploadResult = await this.uploadToCloudinary(file.path);
      const newlySavedFile = await this.prisma.file.create({
        data: {
          filename: file.originalname,
          publicId: uploadResult.public_id,
          url: uploadResult.secure_url,
        },
      });
      fs.unlinkSync(file.path);
      return newlySavedFile;
    } catch (error) {
      // removing in case of any error --> this file local folder
      if (file.path && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
      throw new InternalServerErrorException(
        'File Upload Failed! please try again after some time',
      );
    }
  }
  private uploadToCloudinary(filePath: string): Promise<any> {
    return new Promise((resolve, reject) => {
      cloudinary.uploader.upload(filePath, (error, result) => {
        if (error) reject(error);
        resolve(result);
      });
    });
  }

  async deleteFile(fileId: string) {
    try {
      const file = await this.prisma.file.findUnique({
        where: { id: fileId },
      });

      if (!file) {
        throw new Error('File not found ! Please try with a different file id');
      }
      await cloudinary.uploader.destroy(file.publicId);
      await this.prisma.file.delete({
        where: { id: fileId },
      });
      return {
        message: 'File deleted successfully',
      };
    } catch (e) {
      throw new InternalServerErrorException(
        'File deletion Failed! please try again after some time',
      );
    }
  }
}

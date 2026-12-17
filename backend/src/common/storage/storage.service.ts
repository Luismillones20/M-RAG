import { Injectable } from '@nestjs/common';
import { Client } from 'minio';
import { createMinioClient } from './minio.config';
import { Readable } from 'stream';

@Injectable()
export class StorageService {
  private minioClient: Client;

  constructor() {
    this.minioClient = createMinioClient();
  }

  async uploadFile(
    bucketName: string,
    objectName: string,
    stream: Readable,
    size: number,
  ): Promise<string> {
    await this.ensureBucketExists(bucketName);

    await this.minioClient.putObject(bucketName, objectName, stream, size);

    return `s3://${bucketName}/${objectName}`;
  }

  async deleteFile(bucketName: string, objectName: string): Promise<void> {
    await this.minioClient.removeObject(bucketName, objectName);
  }

  async getFileStream(bucketName: string, objectName: string): Promise<Readable> {
    return this.minioClient.getObject(bucketName, objectName);
  }

  private async ensureBucketExists(bucketName: string): Promise<void> {
    const exists = await this.minioClient.bucketExists(bucketName);
    if (!exists) {
      await this.minioClient.makeBucket(bucketName, 'us-east-1');
    }
  }
}

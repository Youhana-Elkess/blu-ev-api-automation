import { BaseClient } from './base.client';
import { APIResponse } from '@playwright/test';
import fs from 'fs';
import path from 'path';

export class KycClient extends BaseClient {
  /**
   * METHOD: uploadDocuments
   * WHAT IT DOES: Uploads multiple documents as multipart/form-data.
   * Logic matches the .NET list binding: Documents[0].File, Documents[0].DocumentTypeId
   */
  async uploadDocuments(authToken: string, files: { typeId: number, filePath: string }[]): Promise<APIResponse> {
    const multipartData: any = {};

    files.forEach((file, index) => {
      multipartData[`Documents[${index}].DocumentTypeId`] = file.typeId.toString();
      multipartData[`Documents[${index}].File`] = {
        name: path.basename(file.filePath),
        mimeType: 'image/jpeg',
        buffer: fs.readFileSync(file.filePath),
      };
    });

    return await this.request.post('/gateway/usermanagement-apis/api/user-management/kyc/documents/user/upload', {
      headers: {
        'Authorization': authToken,
        'X-Country': 'EG',
        'accept-language': 'ar-SA',
        'version': '2.4.4.staging',
        'buildNumber': '129',
        'OperatingSystem': 'android',
      },
      multipart: multipartData
    });
  }
}

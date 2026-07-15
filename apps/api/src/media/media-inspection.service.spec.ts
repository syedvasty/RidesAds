import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { assertMediaSignature } from './media-inspection.service';

describe('media signature inspection',()=>{
  it.each([
    ['image/jpeg',Buffer.from([0xff,0xd8,0xff,0x00])],
    ['image/png',Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])],
    ['application/pdf',Buffer.from('%PDF-1.7')],
    ['video/mp4',Buffer.from([0,0,0,0,...Buffer.from('ftyp')])],
  ])('accepts a valid %s signature',(mime,bytes)=>expect(()=>assertMediaSignature(bytes,mime)).not.toThrow());
  it('rejects an executable renamed as an image',()=>expect(()=>assertMediaSignature(Buffer.from('MZ executable'),'image/png')).toThrow(BadRequestException));
  it('rejects unsupported declared types',()=>expect(()=>assertMediaSignature(Buffer.from('content'),'application/zip')).toThrow(BadRequestException));
});

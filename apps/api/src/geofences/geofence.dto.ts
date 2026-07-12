import { IsIn, IsObject, IsOptional, IsString, Length } from 'class-validator';
export class CreateGeofenceDto {
  @IsString() @Length(2, 120) name!: string;
  @IsIn(['AIRPORT','DOWNTOWN','STADIUM','EVENT_VENUE','HOTEL_ZONE','UNIVERSITY_ZONE','DISTRICT','CUSTOM']) kind!: string;
  @IsObject() geoJson!: Record<string, unknown>;
  @IsOptional() @IsString() @Length(2, 100) city?: string;
  @IsOptional() @IsString() @Length(2, 2) state?: string;
}

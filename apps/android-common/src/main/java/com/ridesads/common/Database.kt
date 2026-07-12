package com.ridesads.common

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Entity(tableName="content") data class ContentEntity(@PrimaryKey val id:String,val position:Int,val kind:String,val campaignId:String?,val creativeId:String?,val title:String,val body:String?,val durationSeconds:Int,val remoteUrl:String?,val localPath:String?,val destinationUrl:String?,val muted:Boolean,val manifestVersion:String)
@Entity(tableName="telemetry",indices=[Index(value=["idempotencyKey"],unique=true)]) data class TelemetryEntity(@PrimaryKey(autoGenerate=true) val rowId:Long=0,val idempotencyKey:String,val type:String,val occurredAt:String,val rideSessionId:String?,val payloadJson:String)
@Entity(tableName="sync_state") data class SyncStateEntity(@PrimaryKey val key:String,val value:String)

@Dao interface DisplayDao {
  @Query("SELECT * FROM content ORDER BY position") fun observeContent():Flow<List<ContentEntity>>
  @Query("SELECT * FROM content ORDER BY position") suspend fun content():List<ContentEntity>
  @Insert(onConflict=OnConflictStrategy.REPLACE) suspend fun insertContent(items:List<ContentEntity>)
  @Query("DELETE FROM content") suspend fun clearContent()
  @Transaction suspend fun replaceContent(items:List<ContentEntity>) { clearContent(); insertContent(items) }
  @Insert(onConflict=OnConflictStrategy.IGNORE) suspend fun buffer(event:TelemetryEntity)
  @Query("SELECT * FROM telemetry ORDER BY rowId LIMIT :limit") suspend fun pending(limit:Int=100):List<TelemetryEntity>
  @Query("DELETE FROM telemetry WHERE rowId IN (:ids)") suspend fun deleteEvents(ids:List<Long>)
  @Insert(onConflict=OnConflictStrategy.REPLACE) suspend fun putState(state:SyncStateEntity)
  @Query("SELECT value FROM sync_state WHERE `key`=:key") suspend fun state(key:String):String?
}
@Database(entities=[ContentEntity::class,TelemetryEntity::class,SyncStateEntity::class],version=1,exportSchema=true)
abstract class RidesAdsDatabase:RoomDatabase(){ abstract fun displayDao():DisplayDao }

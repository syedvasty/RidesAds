package com.ridesads.common

import retrofit2.http.*

interface RidesAdsApi {
  @POST("api/v1/auth/login") suspend fun login(@Body request:LoginRequest):AuthTokens
  @POST("api/v1/auth/refresh") suspend fun refresh(@Body request:RefreshRequest):AuthTokens
  @POST("api/v1/auth/logout") suspend fun logout(@Body request:RefreshRequest)
  @GET("api/v1/drivers/me") suspend fun driverProfile():Map<String,Any?>
  @PUT("api/v1/drivers/me") suspend fun updateDriver(@Body request:DriverProfileRequest):Map<String,Any?>
  @POST("api/v1/drivers/me/documents") suspend fun addDriverDocument(@Body request:DriverDocumentRequest):DriverDocumentRegistration
  @POST("api/v1/drivers/me/documents/{id}/upload-complete") suspend fun completeDriverDocument(@Path("id") id:String):Map<String,Any?>
  @POST("api/v1/drivers/me/verification/submit") suspend fun submitDriverVerification():Map<String,Any?>
  @GET("api/v1/devices/mine") suspend fun driverDevices():List<Map<String,Any?>>
  @POST("api/v1/devices/pairings") suspend fun createDriverPairing(@Body request:PairingRequest):Map<String,Any?>
  @GET("api/v1/driver/sessions") suspend fun driverSessions():Map<String,Any?>
  @POST("api/v1/driver/sessions/work/start") suspend fun startWork():Map<String,Any?>
  @POST("api/v1/driver/sessions/work/stop") suspend fun stopWork():Map<String,Any?>
  @POST("api/v1/driver/sessions/passenger/start") suspend fun startPassenger(@Body request:StartRideRequest):Map<String,Any?>
  @POST("api/v1/driver/sessions/passenger/{id}/end") suspend fun endPassenger(@Path("id") id:String):Map<String,Any?>
  @GET("api/v1/finance/driver/earnings") suspend fun driverEarnings():Map<String,Any?>
  @GET("api/v1/notifications") suspend fun notifications():List<Map<String,Any?>>
  @POST("api/v1/notifications/{id}/read") suspend fun readNotification(@Path("id") id:String)
  @GET("api/v1/support/tickets") suspend fun supportTickets():List<Map<String,Any?>>
  @POST("api/v1/support/tickets") suspend fun createSupportTicket(@Body request:SupportTicketRequest):Map<String,Any?>
  @POST("api/v1/devices/register") suspend fun register(@Body request:RegisterDeviceRequest):RegisteredDevice
  @POST("api/v1/devices/pairings/claim") suspend fun claim(@Body request:ClaimPairingRequest):PairingResponse
  @GET("api/v1/display/manifest") suspend fun manifest(@Query("latitude") latitude:Double,@Query("longitude") longitude:Double,@Query("accuracyMeters") accuracy:Double?,@Query("knownVersion") knownVersion:String?):ManifestResponse
  @POST("api/v1/display/heartbeat") suspend fun heartbeat(@Body request:HeartbeatRequest):Map<String,Any>
  @POST("api/v1/display/telemetry/batch") suspend fun telemetry(@Body request:TelemetryBatch):TelemetryResult
}

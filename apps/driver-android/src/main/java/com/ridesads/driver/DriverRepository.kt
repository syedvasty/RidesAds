package com.ridesads.driver

import android.content.Context
import com.ridesads.common.*

class DriverRepository(context: Context) {
  private val app = context.applicationContext as DriverApplication
  private val api = app.api
  val signedIn get() = app.credentials.accessToken != null

  suspend fun login(email: String, password: String) = runCatching {
    val tokens = api.login(LoginRequest(email, password)); app.credentials.accessToken = tokens.accessToken; app.credentials.refreshToken = tokens.refreshToken
  }
  suspend fun logout() = runCatching { app.credentials.refreshToken?.let { api.logout(RefreshRequest(it)) } }.also { app.credentials.clearUserSession() }
  suspend fun refresh() = runCatching { val token=app.credentials.refreshToken ?: error("No refresh token"); val next=api.refresh(RefreshRequest(token));app.credentials.accessToken=next.accessToken;app.credentials.refreshToken=next.refreshToken }
  suspend fun profile() = api.driverProfile()
  suspend fun saveProfile(request: DriverProfileRequest) = api.updateDriver(request)
  suspend fun addDocument(request: DriverDocumentRequest) = api.addDriverDocument(request)
  suspend fun submitVerification() = api.submitDriverVerification()
  suspend fun devices() = api.driverDevices()
  suspend fun createPairing(deviceId:String) = api.createDriverPairing(PairingRequest(deviceId))
  suspend fun sessions() = api.driverSessions()
  suspend fun startWork() = api.startWork()
  suspend fun stopWork() = api.stopWork()
  suspend fun startPassenger(deviceId:String) = api.startPassenger(StartRideRequest(deviceId))
  suspend fun endPassenger(id:String) = api.endPassenger(id)
  suspend fun earnings() = api.driverEarnings()
  suspend fun notifications() = api.notifications()
  suspend fun markNotificationRead(id:String) = api.readNotification(id)
  suspend fun tickets() = api.supportTickets()
  suspend fun createTicket(subject:String,message:String) = api.createSupportTicket(SupportTicketRequest("TECHNICAL",subject,message))
}

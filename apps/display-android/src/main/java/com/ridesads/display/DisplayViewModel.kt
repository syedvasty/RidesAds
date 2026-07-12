package com.ridesads.display

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.ridesads.common.ContentEntity
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch

class DisplayViewModel(app:Application):AndroidViewModel(app){
  private val repo=DisplayRepository(app); private val credentials=(app as DisplayApplication).credentials
  val content=repo.content.stateIn(viewModelScope,SharingStarted.WhileSubscribed(5000),emptyList()); private val _index=MutableStateFlow(0); val index=_index.asStateFlow(); val paired get()=credentials.deviceToken!=null
  fun claim(code:String,token:String,onResult:(Boolean)->Unit)=viewModelScope.launch { runCatching { repo.claim(code,token) }.onSuccess { onResult(true) }.onFailure { onResult(false) } }
  fun shown(item:ContentEntity)=viewModelScope.launch { repo.buffer("PLAYBACK_STARTED",mapOf("contentId" to item.id,"campaignId" to item.campaignId,"creativeId" to item.creativeId)) }
  fun completed(item:ContentEntity){ viewModelScope.launch { repo.buffer("PLAYBACK_COMPLETED",mapOf("contentId" to item.id,"campaignId" to item.campaignId,"creativeId" to item.creativeId)) }; _index.value=if(content.value.isEmpty())0 else (_index.value+1)%content.value.size }
  fun heartbeat(isPlaying:Boolean)=viewModelScope.launch { runCatching { repo.heartbeat(null,foreground=true,isPlaying=isPlaying) } }
}

package com.ridesads.display

import android.os.Bundle
import android.view.View
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import coil.compose.AsyncImage
import com.ridesads.common.ContentEntity
import kotlinx.coroutines.delay
import androidx.compose.ui.viewinterop.AndroidView
import androidx.media3.common.MediaItem
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView
import androidx.compose.foundation.Image
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import com.google.zxing.BarcodeFormat
import com.google.zxing.MultiFormatWriter

class MainActivity:ComponentActivity(){ override fun onCreate(savedInstanceState:Bundle?){super.onCreate(savedInstanceState);enableEdgeToEdge();window.decorView.systemUiVisibility=View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_KEEP_SCREEN_ON;setContent{RidesAdsDisplay()}} }
@Composable fun RidesAdsDisplay(vm:DisplayViewModel= viewModel()){ MaterialTheme(colorScheme=darkColorScheme(primary=Color(0xFF2F8CFF),secondary=Color(0xFF22D3B6),background=Color(0xFF07111F),surface=Color(0xFF101E30))){ Surface(Modifier.fillMaxSize()){ if(!vm.paired)PairingScreen(vm) else PlaylistScreen(vm) } } }
@Composable private fun PairingScreen(vm:DisplayViewModel){ var code by remember{mutableStateOf("")};var token by remember{mutableStateOf("")};var error by remember{mutableStateOf(false)}; Column(Modifier.fillMaxSize().padding(48.dp),verticalArrangement=Arrangement.Center,horizontalAlignment=Alignment.CenterHorizontally){Text("Pair this passenger display",fontSize=36.sp,fontWeight=FontWeight.Bold);Spacer(Modifier.height(24.dp));OutlinedTextField(code,{code=it.take(6)},label={Text("6-digit code")});OutlinedTextField(token,{token=it},label={Text("Pairing token")});if(error)Text("Pairing failed or expired",color=MaterialTheme.colorScheme.error);Button(onClick={vm.claim(code,token){ok->error=!ok}},modifier=Modifier.padding(20.dp)){Text("Pair display")}} }
@Composable private fun PlaylistScreen(vm:DisplayViewModel){val items by vm.content.collectAsState();val index by vm.index.collectAsState();LaunchedEffect(Unit){while(true){vm.heartbeat(items.isNotEmpty());delay(30_000)}};if(items.isEmpty()){Box(Modifier.fillMaxSize(),contentAlignment=Alignment.Center){Text("RidesAds is syncing local content…",fontSize=30.sp)}}else{val item=items[index.coerceIn(items.indices)];LaunchedEffect(item.id){vm.shown(item);delay(item.durationSeconds*1000L);vm.completed(item)};ContentCard(item)} }
@Composable private fun ContentCard(item:ContentEntity){Box(Modifier.fillMaxSize().background(Color(0xFF07111F)).padding(42.dp)){Row(Modifier.fillMaxSize(),verticalAlignment=Alignment.CenterVertically){Column(Modifier.weight(1f)){Text(if(item.kind.contains("VIDEO")||item.kind.contains("IMAGE")||item.kind=="QR_OFFER")"SPONSORED" else "RIDESADS LOCAL",color=Color(0xFF22D3B6),fontWeight=FontWeight.Bold);Text(item.title,fontSize=48.sp,lineHeight=54.sp,fontWeight=FontWeight.Bold);item.body?.let{Text(it,fontSize=24.sp,color=Color(0xFFB8C8D9),modifier=Modifier.padding(top=18.dp))};item.destinationUrl?.let{Text("Scan the offer on screen",fontSize=22.sp,color=Color(0xFF2F8CFF),modifier=Modifier.padding(top=22.dp))}};MediaPanel(item,Modifier.weight(1f).fillMaxHeight())}} }
@Composable private fun MediaPanel(item:ContentEntity,modifier:Modifier){ when { item.kind=="SHORT_VIDEO"&&item.localPath!=null->VideoPanel(item.localPath,modifier,item.muted);item.destinationUrl!=null->QrPanel(item.destinationUrl,modifier);item.localPath!=null->AsyncImage(model=java.io.File(item.localPath),contentDescription=item.title,contentScale=ContentScale.Fit,modifier=modifier) } }
@Composable private fun VideoPanel(path:String,modifier:Modifier,muted:Boolean){val context=androidx.compose.ui.platform.LocalContext.current;val player=remember(path){ExoPlayer.Builder(context).build().apply{setMediaItem(MediaItem.fromUri(android.net.Uri.fromFile(java.io.File(path))));volume=if(muted)0f else 1f;repeatMode=ExoPlayer.REPEAT_MODE_ONE;prepare();playWhenReady=true}};DisposableEffect(player){onDispose{player.release()}};AndroidView(factory={PlayerView(it).apply{useController=false;this.player=player}},modifier=modifier)}
@Composable private fun QrPanel(value:String,modifier:Modifier){val bitmap=remember(value){val matrix=MultiFormatWriter().encode(value,BarcodeFormat.QR_CODE,600,600);android.graphics.Bitmap.createBitmap(600,600,android.graphics.Bitmap.Config.RGB_565).apply{for(x in 0 until 600)for(y in 0 until 600)setPixel(x,y,if(matrix[x,y])android.graphics.Color.BLACK else android.graphics.Color.WHITE)}};Image(bitmap.asImageBitmap(),contentDescription="QR code for offer",modifier=modifier,contentScale=ContentScale.Fit)}

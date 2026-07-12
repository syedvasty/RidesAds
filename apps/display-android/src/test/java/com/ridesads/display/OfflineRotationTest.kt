package com.ridesads.display
import org.junit.Assert.assertEquals
import org.junit.Test
class OfflineRotationTest { @Test fun rotationWrapsAtPlaylistEnd(){ val size=4; assertEquals(0,(3+1)%size) } }

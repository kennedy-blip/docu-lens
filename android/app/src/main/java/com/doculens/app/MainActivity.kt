package com.doculens.app

import android.os.Bundle
import android.content.pm.ApplicationInfo
import android.webkit.WebView
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(DocumentSharePlugin::class.java)
        WebView.setWebContentsDebuggingEnabled((applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0)
        super.onCreate(savedInstanceState)
    }
}

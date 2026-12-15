package com.doculens.app

import android.content.ClipData
import android.content.Intent
import android.util.Base64
import androidx.core.content.FileProvider
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.File
import java.util.UUID

@CapacitorPlugin(name = "DocumentShare")
class DocumentSharePlugin : Plugin() {
    private val allowedTypes = setOf("application/pdf", "text/html", "text/plain", "application/json", "application/zip", "image/png")
    private val maxBytes = 20 * 1024 * 1024

    @PluginMethod
    fun shareDocument(call: PluginCall) {
        val filename = call.getString("filename") ?: return call.reject("Filename is required", "INVALID_FILENAME")
        val mime = call.getString("mimeType") ?: return call.reject("MIME type is required", "INVALID_MIME")
        val encoded = call.getString("base64") ?: return call.reject("Content is required", "INVALID_CONTENT")
        if (filename.length !in 1..180 || filename == "." || filename == ".." || filename.contains('/') || filename.contains('\\') || filename.any { it.isISOControl() }) return call.reject("Invalid filename", "INVALID_FILENAME")
        if (mime !in allowedTypes) return call.reject("Unsupported MIME type", "INVALID_MIME")
        if (encoded.length > ((maxBytes + 2L) / 3L) * 4L) return call.reject("Document exceeds the 20 MiB native sharing limit", "PAYLOAD_TOO_LARGE")
        try {
            val bytes = Base64.decode(encoded, Base64.NO_WRAP)
            if (bytes.isEmpty() || bytes.size > maxBytes) return call.reject("Document is empty or exceeds the 20 MiB native sharing limit", "INVALID_CONTENT")
            // Each share gets a unique private directory so later exports never replace an active share.
            val directory = File(context.cacheDir, "doculens-shares/${UUID.randomUUID()}")
            if (!directory.mkdirs()) return call.reject("Could not create share cache", "STORAGE_ERROR")
            val file = File(directory, filename)
            file.writeBytes(bytes)
            val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
            val send = Intent(Intent.ACTION_SEND).apply {
                type = mime
                putExtra(Intent.EXTRA_STREAM, uri)
                clipData = ClipData.newRawUri(filename, uri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            activity.startActivity(Intent.createChooser(send, "Share document"))
            call.resolve(JSObject().put("opened", true))
        } catch (e: IllegalArgumentException) {
            call.reject("Invalid base64 content", "INVALID_CONTENT", e)
        } catch (e: Exception) {
            call.reject("Unable to open the share sheet: ${e.message}", "SHARE_FAILED", e)
        }
    }
}

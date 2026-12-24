package com.kv5e.sangrah;

import android.Manifest;
import android.app.ActivityManager;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;

import com.getcapacitor.BridgeActivity;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;

public class MainActivity extends BridgeActivity {
    private static final int REQ_PERMISSIONS = 1001;
    private File pendingCameraFile;
    private ActivityResultLauncher<Uri> takePictureLauncher;

    private void dispatchCameraResult(String base64, String error) {
        runOnUiThread(() -> {
            WebView wv = getBridge() != null ? getBridge().getWebView() : null;
            if (wv == null) return;
            String js;
            if (base64 != null) {
                js = "window.__sangrahCameraResult && window.__sangrahCameraResult('" + base64 + "', null);";
            } else {
                String safeErr = error == null ? "" : error.replace("'", "\\'").replace("\n", " ");
                js = "window.__sangrahCameraResult && window.__sangrahCameraResult(null, '" + safeErr + "');";
            }
            wv.evaluateJavascript(js, null);
        });
    }

    private void applyRecentsIdentity() {
        try {
            android.graphics.Bitmap icon = BitmapFactory.decodeResource(getResources(), R.drawable.kvs_recents_logo);
            if (icon != null) {
                setTaskDescription(new ActivityManager.TaskDescription("संग्रह · Sangrah", icon, Color.parseColor("#603132")));
            }
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        applyRecentsIdentity();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyRecentsIdentity();
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        takePictureLauncher = registerForActivityResult(new ActivityResultContracts.TakePicture(), success -> {
            File file = pendingCameraFile;
            pendingCameraFile = null;
            if (!Boolean.TRUE.equals(success) || file == null || !file.exists()) {
                if (file != null && file.exists()) file.delete();
                dispatchCameraResult(null, "cancelled");
                return;
            }
            new Thread(() -> {
                try (FileInputStream fis = new FileInputStream(file);
                     ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
                    byte[] buf = new byte[16384];
                    int n;
                    while ((n = fis.read(buf)) != -1) {
                        bos.write(buf, 0, n);
                    }
                    String b64 = Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP);
                    file.delete();
                    dispatchCameraResult(b64, null);
                } catch (Exception e) {
                    file.delete();
                    dispatchCameraResult(null, e.getMessage());
                }
            }).start();
        });
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        applyRecentsIdentity();

        requestRuntimePermissionsIfNeeded();

        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView != null) {
            webView.addJavascriptInterface(new SangrahNativeBridge(), "SangrahNative");
        }

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView wv = getBridge() != null ? getBridge().getWebView() : null;
                if (wv != null && wv.canGoBack()) {
                    wv.goBack();
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                }
            }
        });
    }

    private void requestRuntimePermissionsIfNeeded() {
        List<String> missing = new ArrayList<>();
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            missing.add(Manifest.permission.CAMERA);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.READ_MEDIA_IMAGES) != PackageManager.PERMISSION_GRANTED) {
                missing.add(Manifest.permission.READ_MEDIA_IMAGES);
            }
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                missing.add(Manifest.permission.POST_NOTIFICATIONS);
            }
        } else {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.READ_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                missing.add(Manifest.permission.READ_EXTERNAL_STORAGE);
            }
        }
        if (!missing.isEmpty()) {
            ActivityCompat.requestPermissions(this, missing.toArray(new String[0]), REQ_PERMISSIONS);
        }
    }

    public class SangrahNativeBridge {
        @JavascriptInterface
        public void capturePhoto() {
            runOnUiThread(() -> {
                try {
                    if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                        ActivityCompat.requestPermissions(MainActivity.this, new String[]{Manifest.permission.CAMERA}, REQ_PERMISSIONS);
                        dispatchCameraResult(null, "Please allow Camera permission and tap Take Photo again.");
                        return;
                    }
                    File photoFile = new File(getCacheDir(), "sangrah_cam_" + System.currentTimeMillis() + ".jpg");
                    pendingCameraFile = photoFile;
                    Uri photoUri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".fileprovider", photoFile);
                    takePictureLauncher.launch(photoUri);
                } catch (Exception e) {
                    dispatchCameraResult(null, e.getMessage());
                }
            });
        }

        @JavascriptInterface
        public boolean savePdfBase64(String filename, String base64Data) {
            try {
                String cleanName = (filename == null || filename.trim().isEmpty())
                        ? "Sangrah-Notebook.pdf"
                        : filename.replaceAll("[^a-zA-Z0-9._-]", "_");
                byte[] pdfBytes = Base64.decode(base64Data, Base64.DEFAULT);

                Uri savedUri = null;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Downloads.DISPLAY_NAME, cleanName);
                    values.put(MediaStore.Downloads.MIME_TYPE, "application/pdf");
                    values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Sangrah");
                    savedUri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (savedUri != null) {
                        try (OutputStream os = getContentResolver().openOutputStream(savedUri)) {
                            if (os != null) os.write(pdfBytes);
                        }
                    }
                } else {
                    File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "Sangrah");
                    if (!dir.exists()) dir.mkdirs();
                    File outFile = new File(dir, cleanName);
                    try (FileOutputStream fos = new FileOutputStream(outFile)) {
                        fos.write(pdfBytes);
                    }
                    savedUri = FileProvider.getUriForFile(
                            MainActivity.this,
                            getPackageName() + ".fileprovider",
                            outFile
                    );
                }

                final Uri openUri = savedUri;
                runOnUiThread(() -> {
                    Toast.makeText(MainActivity.this, "Saved PDF to Downloads/Sangrah/" + cleanName, Toast.LENGTH_LONG).show();
                    if (openUri != null) {
                        try {
                            Intent viewIntent = new Intent(Intent.ACTION_VIEW);
                            viewIntent.setDataAndType(openUri, "application/pdf");
                            viewIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(Intent.createChooser(viewIntent, "Open PDF"));
                        } catch (Exception ignored) {
                            // No PDF viewer installed; file is already saved in Downloads/Sangrah
                        }
                    }
                });
                return true;
            } catch (Exception e) {
                runOnUiThread(() ->
                        Toast.makeText(MainActivity.this, "Could not save PDF: " + e.getMessage(), Toast.LENGTH_LONG).show()
                );
                return false;
            }
        }
    }
}

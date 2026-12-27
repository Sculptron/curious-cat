package com.sculptron.curiouscat;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.media.AudioManager;
import android.speech.RecognizerIntent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;

/**
 * The small things no ready-made plugin covers: asking a question out loud, and
 * whether the phone is on silent. Speech uses the phone's own voice window, so
 * the app never needs microphone permission.
 */
@CapacitorPlugin(name = "CatPhone")
public class CatPhonePlugin extends Plugin {

    private Intent speech() {
        return new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(
            RecognizerIntent.EXTRA_LANGUAGE_MODEL,
            RecognizerIntent.LANGUAGE_MODEL_FREE_FORM
        );
    }

    @PluginMethod
    public void canListen(PluginCall call) {
        boolean available = speech().resolveActivity(getContext().getPackageManager()) != null;
        call.resolve(new JSObject().put("available", available));
    }

    @PluginMethod
    public void listen(PluginCall call) {
        Intent intent = speech().putExtra(RecognizerIntent.EXTRA_PROMPT, call.getString("prompt", ""));
        try {
            startActivityForResult(call, intent, "heard");
        } catch (android.content.ActivityNotFoundException e) {
            call.reject("No voice window on this phone");
        }
    }

    @ActivityCallback
    private void heard(PluginCall call, ActivityResult result) {
        if (call == null) return;
        String text = "";
        if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
            ArrayList<String> said = result.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (said != null && !said.isEmpty()) text = said.get(0);
        }
        call.resolve(new JSObject().put("text", text));
    }

    /** Colours the window behind the page, so no black shows at its edges. */
    @PluginMethod
    public void paint(PluginCall call) {
        int color = Color.parseColor(call.getString("color", "#2A1430"));
        getBridge().executeOnMainThread(() -> {
            getActivity().getWindow().getDecorView().setBackgroundColor(color);
            call.resolve();
        });
    }

    @PluginMethod
    public void quiet(PluginCall call) {
        AudioManager audio = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        call.resolve(new JSObject().put("quiet", audio.getRingerMode() != AudioManager.RINGER_MODE_NORMAL));
    }
}

package com.sculptron.curiouscat;

import android.content.pm.ActivityInfo;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(CatPhonePlugin.class);
        super.onCreate(savedInstanceState);
        // Draw behind the clock and the gesture bar on every Android version, not only 15 and later.
        SystemBarStyle clear = SystemBarStyle.dark(Color.TRANSPARENT);
        EdgeToEdge.enable(this, clear, clear);
        holdUpright(getResources().getConfiguration());
    }

    @Override
    public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        holdUpright(config);
    }

    /**
     * Phones stay upright. Unfolded phones and tablets turn freely, because
     * Android puts black bars beside an app that insists on one direction there.
     */
    private void holdUpright(Configuration config) {
        int wanted = config.smallestScreenWidthDp < 600
            ? ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
            : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED;
        if (getRequestedOrientation() != wanted) setRequestedOrientation(wanted);
    }
}

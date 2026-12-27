package com.sculptron.curiouscat;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(CatPhonePlugin.class);
        super.onCreate(savedInstanceState);
    }
}

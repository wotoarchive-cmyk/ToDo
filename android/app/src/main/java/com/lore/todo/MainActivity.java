package com.lore.todo;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppearancePlugin.class);
        super.onCreate(savedInstanceState);
        // tema scelto nell'app, non quello del dispositivo
        AppearancePlugin.paint(this, getBridge().getWebView());
    }
}

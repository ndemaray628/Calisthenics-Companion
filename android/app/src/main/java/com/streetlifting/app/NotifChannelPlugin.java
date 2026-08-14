package com.streetlifting.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Creates the rest-timer-complete notification channel wired to the device's
// actual default ALARM sound (not notification sound) over the alarm audio
// stream, so it rings like the phone's own Clock/Timer app rather than a
// generic notification chime. Also posts/updates the ongoing rest-timer
// notification natively so it can use
// Android's chronometer view: the system ticks the displayed countdown itself
// (no repeated notify() calls, so no re-popping), we only post once per real
// state change (start/pause/resume/reset).
@CapacitorPlugin(name = "NotifChannel")
public class NotifChannelPlugin extends Plugin {

    private static final int ONGOING_ID = 1001;
    private static final String ACTION_PAUSE = "com.streetlifting.app.REST_TIMER_PAUSE";
    private static final String ACTION_RESET = "com.streetlifting.app.REST_TIMER_RESET";

    private BroadcastReceiver receiver;

    @Override
    public void load() {
        super.load();
        receiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                String action = intent.getAction();
                JSObject data = new JSObject();
                if (ACTION_PAUSE.equals(action)) data.put("actionId", "pause");
                else if (ACTION_RESET.equals(action)) data.put("actionId", "reset");
                else return;
                notifyListeners("restTimerAction", data);
            }
        };
        IntentFilter filter = new IntentFilter();
        filter.addAction(ACTION_PAUSE);
        filter.addAction(ACTION_RESET);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getContext().registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            getContext().registerReceiver(receiver, filter);
        }
    }

    @PluginMethod
    public void createAlarmChannel(PluginCall call) {
        String id = call.getString("id");
        String name = call.getString("name");
        String description = call.getString("description", "");
        Integer importance = call.getInt("importance", NotificationManager.IMPORTANCE_HIGH);
        boolean vibration = Boolean.TRUE.equals(call.getBoolean("vibration", true));

        if (id == null || name == null) {
            call.reject("id and name are required");
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(id, name, importance);
            channel.setDescription(description);
            channel.enableVibration(vibration);

            Context ctx = getContext();
            Uri alarmSound = RingtoneManager.getActualDefaultRingtoneUri(ctx, RingtoneManager.TYPE_ALARM);
            if (alarmSound == null) {
                alarmSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
            }
            if (alarmSound != null) {
                AudioAttributes attrs = new AudioAttributes.Builder()
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .build();
                channel.setSound(alarmSound, attrs);
            }

            NotificationManager manager = ctx.getSystemService(NotificationManager.class);
            manager.createNotificationChannel(channel);
        }
        call.resolve();
    }

    @PluginMethod
    public void showOngoing(PluginCall call) {
        String channelId = call.getString("channelId");
        if (channelId == null) {
            call.reject("channelId is required");
            return;
        }
        String title = call.getString("title", "Rest timer");
        String body = call.getString("body", "");
        boolean counting = Boolean.TRUE.equals(call.getBoolean("counting", false));
        int secondsLeft = call.getInt("secondsLeft", 0);

        Context ctx = getContext();
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent pausePI = PendingIntent.getBroadcast(
            ctx, 101, new Intent(ACTION_PAUSE).setPackage(ctx.getPackageName()), piFlags
        );
        PendingIntent resetPI = PendingIntent.getBroadcast(
            ctx, 102, new Intent(ACTION_RESET).setPackage(ctx.getPackageName()), piFlags
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(ctx, channelId)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle(title)
            .setContentText(body)
            .setOngoing(true)
            .setAutoCancel(false)
            .setOnlyAlertOnce(true)
            .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
            .addAction(0, "Pause / Resume", pausePI)
            .addAction(0, "Reset", resetPI);

        if (counting) {
            builder.setWhen(System.currentTimeMillis() + Math.max(0, secondsLeft) * 1000L);
            builder.setUsesChronometer(true);
            builder.setChronometerCountDown(true);
        }

        try {
            NotificationManagerCompat.from(ctx).notify(ONGOING_ID, builder.build());
        } catch (SecurityException e) { /* notifications not permitted */ }
        call.resolve();
    }

    @PluginMethod
    public void cancelOngoing(PluginCall call) {
        NotificationManagerCompat.from(getContext()).cancel(ONGOING_ID);
        call.resolve();
    }
}
